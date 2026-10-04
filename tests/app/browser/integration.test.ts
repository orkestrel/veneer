import type { Face } from '../../../app/browser/types.js'
import { STATECHART_ATTRIBUTES, requireValue, waitForCondition, waitForText } from '@orkestrel/test'
import {
	MEDIA_STAGE,
	releaseMedia,
	buildCensus,
	buildContrast,
	buildEscapes,
	clickAccessible,
	clickAccessibleWithin,
	createHarness,
	createJournal,
	createPortfolio,
	describeFocus,
	describeTree,
	expandCaptures,
	extractStyles,
	hoverAccessible,
	isReachable,
	isRendered,
	matchesColor,
	mount,
	pressKeys,
	readCensus,
	readContrast,
	readFocus,
	readName,
	readPage,
	readPerception,
	readRefusal,
	readRole,
	readRootToken,
	readStates,
	readStyle,
	readValue,
	resolveAccessible,
	resolveAccessibleWithin,
	resolveRendered,
	traverseAccessible,
	typeAccessible,
	waitForFrame,
	waitForAnimations,
	waitForState,
} from '@orkestrel/test/browser'
import { UNDECLARED_CLASS_NAMES } from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { commands, page } from 'vitest/browser'
import { afterAll, afterEach, assert, beforeAll, describe, expect, inject, it } from 'vitest'
import {
	FACES,
	GROUPS,
	SECTIONS,
	TAILWIND_CLASSES,
	THEMES,
	TITLE,
} from '../../../app/browser/constants.js'
import { collectNames } from '../../../app/browser/helpers.js'
import { unexcluded } from '../../../app/browser/recipe.json'
import { ICONS } from '../../../app/browser/templates.js'
import {
	BODY_BACKGROUNDS,
	COMPONENT_TABLES,
	collectShowcaseControls,
	collectShowcaseTabStops,
	walkShowcaseFocus,
	readShowcasePointer,
	guardShowcaseScenarios,
	collectShowcaseReferences,
	collectMissingShowcaseClasses,
	collectShowcaseScrollers,
	parkShowcasePointer,
	DISABLED_SPECIMENS,
	readDisabledSpecimen,
	observeShowcaseStability,
	settleShowcaseScroll,
	collectFrozenShowcase,
	readFrozenShowcase,
	FACE_SCENARIOS,
	executeShowcaseHarness,
	JOURNEY_PLACEMENTS,
	FROZEN_CONTROLS,
	LEAKED_VALUES,
	REFUSED_CONTROLS,
	TAILWIND_READINGS,
	THEME_LABELS,
	THEME_SCENARIOS,
	applyFace,
	buildJourney,
	indexByName,
	buildComponent,
	buildPairScenarios,
	collectBootstrapGroups,
	collectContrastSubjects,
	collectDepartures,
	collectOverlays,
	countDialogs,
	destroyShowcase,
	parseTheme,
	readFace,
	readSelection,
	readSurface,
	readShowcaseChrome,
	readOpenShowcase,
	readTailwind,
	readTheme,
	resolveExpectation,
	startJourneyVeneer,
	traverseFocus,
	waitForPaint,
} from '../../setupBrowser.js'
import { adoptSheet } from '../../setupStyles.js'

const VARIANT = inject('variant')
const VARIANTS = inject('variants')
const CAPTURE = inject('capture')
const OWN = requireValue(VARIANTS.find(({ name }) => name === VARIANT))
const THEME = requireValue(parseTheme(VARIANT))
const STATES: readonly string[] = Object.freeze([
	'arrival',
	'contents-index',
	...SECTIONS.map(({ id }) => id),
	'group-rhythm',
	'tailwindcss-face',
])
// The Helpers group runs many short sections back to back, so its block shows the page's rhythm.
const RHYTHM_GROUP = 'Helpers'
const PORTFOLIO = createPortfolio({
	states: STATES,
	variants: VARIANTS,
	variant: VARIANT,
	directory: inject('directory'),
	enabled: CAPTURE,
})
const FAMILIES: ReadonlySet<string> = new Set([
	'Journey',
	'Refusal',
	...(VARIANTS.length > 1 ? ['Matrix'] : []),
	'Statechart',
	...(CAPTURE ? ['Capture'] : []),
])
const ICON_TOKENS: readonly string[] = Object.keys(ICONS).map((name) => `bi-${name}`)
const REGISTRY: readonly string[] = collectNames(CLASS_NAMES.bootstrap)
const JOURNAL = createJournal()
const proven = new Set<string>()
const placed = new Set<string>()
const rows: string[] = []

beforeAll(async () => {
	JOURNAL.start()
	if (!CAPTURE) assert.deepEqual(await commands.showcaseFiles(), [])
})
afterAll(() => JOURNAL.stop())

afterEach(async () => {
	try {
		destroyShowcase()
		if (document.documentElement.hasAttribute(MEDIA_STAGE)) await releaseMedia()
		history.replaceState(null, '', `${location.pathname}${location.search}`)
	} finally {
		await parkShowcasePointer()
	}
})

describe('showcase journeys', () => {
	it('J1 arrives on the showcase and reads its header, state, and contents', async () => {
		try {
			await buildJourney(OWN, CAPTURE)
			startJourneyVeneer()
			expect(document.getElementById('navs-tabs-disabled-tab')?.tabIndex).toBe(-1)
			const heading = page.getByRole('heading', { name: 'Veneer', exact: true, level: 1 }).element()
			expect(isRendered(heading)).toBe(true)
			expect(document.title).toBe(TITLE)
			expect(readPerception('Showcase state')).toBe(`Bootstrap only, ${THEME} color mode`)
			expect(readStates(resolveRendered('button', 'Bootstrap only'))).toContain('pressed=true')
			expect(readStates(resolveRendered('button', 'Bootstrap with Tailwind'))).toContain(
				'pressed=false',
			)
			expect(readStates(resolveRendered('button', THEME_LABELS[THEME]))).toContain('pressed=true')
			expect(
				readStates(resolveRendered('button', THEME_LABELS[THEME === 'light' ? 'dark' : 'light'])),
			).toContain('pressed=false')
			const contents = readPerception('Contents')
			expect(contents).toContain('LAYOUT Containers Grid Columns Gutters')
			expect(contents).toContain('BOOTSTRAP WITH TAILWIND Tailwind on Bootstrap markup')
			JOURNAL.record('arrive', TITLE, readPerception('Showcase state'))
			placed.add('arrival')
			await PORTFOLIO.place('arrival', page.getByRole('banner').element())
			const index = [
				...page
					.getByRole('region', { name: 'Contents', exact: true })
					.element()
					.querySelectorAll('nav'),
			].filter((navigation) => isRendered(navigation))
			expect(index).toHaveLength(1)
			placed.add('contents-index')
			await PORTFOLIO.place('contents-index', requireValue(index[0]))
			proven.add('Journey')
		} finally {
			await parkShowcasePointer()
		}
	})

	it('J2 reaches the skip link, the four header buttons, the contents, and a specimen field by keyboard', async () => {
		try {
			await buildJourney(OWN, false)
			// Theme selection focuses its header button; real reverse traversal returns to the entry.
			await pressKeys(`{Shift>}${'{Tab}'.repeat(THEME === 'light' ? 3 : 4)}{/Shift}`)
			for (const [role, name] of [
				['link', 'Skip to content'],
				['button', 'Bootstrap only'],
				['button', 'Bootstrap with Tailwind'],
				['button', 'Light'],
				['button', 'Dark'],
				['link', 'Containers'],
			] as const) {
				const focused = requireValue(document.activeElement)
				expect(isReachable(focused)).toBe(true)
				expect(isRendered(focused)).toBe(true)
				expect([readRole(focused), readName(focused)]).toEqual([role, name])
				JOURNAL.record('tab', name, readFocus() ?? '')
				if (name !== 'Containers') await pressKeys('{Tab}')
			}
			const field = await traverseFocus('textbox', 'Email address')
			expect(document.activeElement).toBe(field)
			expect(readRole(field)).toBe('textbox')
			JOURNAL.record('tab', 'Email address', readRole(field) ?? '')
			await buildJourney(OWN, false)
			await pressKeys(`{Shift>}${'{Tab}'.repeat(THEME === 'light' ? 3 : 4)}{/Shift}`)
			expect(readFocus()).toBe('Skip to content')
			await pressKeys('{Enter}')
			await waitForCondition('focus lands on the main region', () => {
				const focused = document.activeElement
				return focused !== null && readRole(focused) === 'main'
			})
			JOURNAL.record('press', 'Enter on Skip to content', 'main')
			proven.add('Journey')
		} finally {
			await parkShowcasePointer()
		}
	}, 120_000)

	it('J3 browses every section through the contents', async () => {
		try {
			// The fragment landing reads the same rest position at reduced motion; the last section keeps the default-motion landing in every variant.
			await buildJourney(OWN, CAPTURE)
			startJourneyVeneer()
			expect(document.getElementById('navs-tabs-disabled-tab')?.tabIndex).toBe(-1)
			const headings = indexByName('heading', { level: 3 })
			const regions = indexByName('region')
			const margins: number[] = []
			const contents = page.getByRole('region', { name: 'Contents', exact: true }).element()
			for (const section of SECTIONS) {
				expect(contents.contains(resolveRendered('link', section.title))).toBe(true)
				const heading = headings(section.title)
				if (!CAPTURE && section === SECTIONS.at(-1)) {
					if (document.documentElement.hasAttribute(MEDIA_STAGE)) await releaseMedia()
				}
				expect(
					CAPTURE ||
						section !== SECTIONS.at(-1) ||
						getComputedStyle(document.documentElement).scrollBehavior === 'smooth',
				).toBe(true)
				const before = heading.getBoundingClientRect().top
				expect(CAPTURE || section === SECTIONS[0] || before >= innerHeight / 4).toBe(true)
				if (!CAPTURE && section !== SECTIONS[0]) {
					margins.push(before - innerHeight / 4)
				}
				await clickAccessible('link', section.title)
				// A section at a fractional offset scrolls its heading up to a pixel above the viewport edge.
				await waitForCondition(
					`the ${section.title} heading lands in the upper quarter of the viewport`,
					() => {
						const top = heading.getBoundingClientRect().top
						return isRendered(heading) && top > -1 && top < innerHeight / 4
					},
					{ budget: 5000 },
				)
				JOURNAL.record('click', section.title, location.hash)
				await settleShowcaseScroll()
				const region = regions(section.title)
				const scrollers = collectShowcaseScrollers(region)
				if (section.id === 'overflow' && OWN.width === 390)
					assert.include(
						scrollers,
						page.getByRole('region', { name: 'Overflow values', exact: true }).element(),
					)
				const unhinted = scrollers
					.filter((scroller) => {
						const hint = scroller.previousElementSibling
						return hint === null || hint.localName !== 'p' || !isRendered(hint)
					})
					.map((scroller) => scroller.getAttribute('aria-labelledby'))
				expect(unhinted).toEqual([])
				placed.add(section.id)
				await PORTFOLIO.place(section.id, region)
			}
			if (!CAPTURE)
				JOURNAL.record('measure', 'minimum heading margin', String(Math.min(...margins)))
			const rhythm = page
				.getByRole('heading', { name: RHYTHM_GROUP, exact: true, level: 2 })
				.element().parentElement
			expect(rhythm?.querySelectorAll(':scope > section').length).toBeGreaterThan(1)
			placed.add('group-rhythm')
			await PORTFOLIO.place('group-rhythm', requireValue(rhythm))
			proven.add('Journey')
		} finally {
			await parkShowcasePointer()
		}
	}, 240_000)

	it('J4 compares the two stylesheet sets through the Stylesheets buttons', async () => {
		try {
			await buildJourney(OWN, CAPTURE)
			startJourneyVeneer()
			expect(document.getElementById('navs-tabs-disabled-tab')?.tabIndex).toBe(-1)
			expect(TAILWIND_READINGS.map(readTailwind)).toEqual(
				TAILWIND_READINGS.map((reading) => resolveExpectation(reading, 'bootstrap', OWN.width)),
			)
			await clickAccessible('button', 'Bootstrap with Tailwind')
			await waitForState('button', 'Bootstrap with Tailwind', 'pressed=true')
			await waitForState('button', 'Bootstrap only', 'pressed=false')
			await waitForText(
				'the status names the Tailwind stylesheet set',
				() => readPerception('Showcase state'),
				`Bootstrap with Tailwind, ${THEME} color mode`,
				{ exact: true, absent: 'Bootstrap only' },
			)
			await waitForPaint()
			expect(TAILWIND_READINGS.map(readTailwind)).toEqual(
				TAILWIND_READINGS.map((reading) => resolveExpectation(reading, 'tailwindcss', OWN.width)),
			)
			JOURNAL.record('click', 'Bootstrap with Tailwind', readPerception('Showcase state'))
			placed.add('tailwindcss-face')
			await PORTFOLIO.place(
				'tailwindcss-face',
				page.getByRole('region', { name: 'Tailwind on Bootstrap markup', exact: true }).element(),
			)
			await clickAccessible('button', 'Bootstrap only')
			await waitForText(
				'the status names the Bootstrap stylesheet set',
				() => readPerception('Showcase state'),
				`Bootstrap only, ${THEME} color mode`,
				{ exact: true, absent: 'Bootstrap with Tailwind' },
			)
			await waitForPaint()
			expect(TAILWIND_READINGS.map(readTailwind)).toEqual(
				TAILWIND_READINGS.map((reading) => resolveExpectation(reading, 'bootstrap', OWN.width)),
			)
			proven.add('Journey')
		} finally {
			await parkShowcasePointer()
		}
	})

	it('J6 speaks no engine vocabulary under either stylesheet set', async () => {
		try {
			await buildJourney(OWN, false)
			const before = readPage()
			expect(before).toContain('Veneer')
			expect(before).not.toMatch(LEAKED_VALUES)
			await applyFace('tailwindcss')
			const after = readPage()
			expect(after).toContain('Bootstrap with Tailwind, ')
			expect(after).not.toMatch(LEAKED_VALUES)
			proven.add('Journey')
		} finally {
			await parkShowcasePointer()
		}
	})

	// No color mode changes what this reads; each width keeps one reading, in opposite themes.
	it.each(JOURNEY_PLACEMENTS.shared.filter((variant) => variant === VARIANT))(
		'J7 fills, checks, picks, slides, follows, and submits specimen controls with no engine',
		async () => {
			try {
				await buildJourney(OWN, false)
				await typeAccessible('Email address', 'ines@larkspur.example')
				expect(readValue('textbox', 'Email address')).toBe('ines@larkspur.example')
				await typeAccessible('Delivery notes', 'Ring the gate bell')
				expect(readValue('textbox', 'Delivery notes')).toBe('Ring the gate bell')

				await traverseAccessible('Destination port')
				await pressKeys('{ArrowDown}')
				expect(readValue('combobox', 'Destination port')).toBe('Gdańsk')

				await clickAccessible('checkbox', 'Require a signature')
				await waitForState('checkbox', 'Require a signature', 'checked')
				expect(readStates(resolveRendered('checkbox', 'Insure the shipment'))).toContain('checked')
				await clickAccessible('radio', 'Express, next day')
				await waitForState('radio', 'Express, next day', 'checked')
				await waitForState('radio', 'Standard, 3 to 5 days', 'checked', { absent: true })
				await clickAccessible('switch', 'Weekly digest')
				await waitForState('switch', 'Weekly digest', 'checked')

				await traverseAccessible('Refrigerated')
				await pressKeys(' ')
				await waitForState('checkbox', 'Refrigerated', 'checked')
				expect(readStates(resolveRendered('checkbox', 'Fragile'))).toContain('checked')

				await traverseAccessible('Pallet count')
				await pressKeys('{ArrowRight}')
				expect(readValue('slider', 'Pallet count')).toBe('19')

				await typeAccessible('Work email', 'ops@larkspur.example')
				expect(readValue('textbox', 'Work email')).toBe('ops@larkspur.example')
				JOURNAL.record('type', 'Work email', readValue('textbox', 'Work email'))

				resolveAccessible('link', 'Open the export')
				const linked = { x: scrollX, y: scrollY, href: location.href }
				await clickAccessible('link', 'Open the export')
				await waitForFrame()
				expect({ x: scrollX, y: scrollY, href: location.href }).toEqual(linked)

				resolveAccessible('button', 'Book shipment')
				const submitted = { x: scrollX, y: scrollY, href: location.href }
				await clickAccessible('button', 'Book shipment')
				await waitForFrame()
				expect({ x: scrollX, y: scrollY, href: location.href }).toEqual(submitted)
				expect(readValue('textbox', 'Work email')).toBe('ops@larkspur.example')
				JOURNAL.record('submit', 'Book shipment', location.href)
				proven.add('Journey')
			} finally {
				await parkShowcasePointer()
			}
		},
		120_000,
	)
	// No color mode changes what this reads; each width keeps one reading, in opposite themes.
	it.each(JOURNEY_PLACEMENTS.shared.filter((variant) => variant === VARIANT))(
		'J8 drives the engine through the component sections and opens nothing on arrival',
		async () => {
			try {
				await buildJourney(OWN, VARIANT === 'light-390')
				expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(VARIANT !== 'light-390')
				const engine = startJourneyVeneer()
				try {
					expect(collectOverlays()).toEqual([])
					expect(countDialogs()).toBe(0)

					expect(readPerception('Alerts')).toContain('Unsaved changes.')
					await clickAccessibleWithin('Alerts', 'button', 'Close')
					await waitForCondition(
						'the dismissible alert leaves the Alerts section',
						() => !readPerception('Alerts').includes('Unsaved changes.'),
					)
					expect(await collectMissingShowcaseClasses()).toEqual([])
					await clickAccessibleWithin('Live examples', 'button', 'Dismiss notice')
					await waitForCondition(
						'the live notice leaves',
						() => !readPerception('Live examples').includes('This is an example notice.'),
					)
					expect(await collectMissingShowcaseClasses()).toEqual([])

					await clickAccessible('button', 'Desktop alerts')
					await waitForState('button', 'Desktop alerts', 'pressed=true')
					expect(readStates(resolveRendered('button', 'Email updates'))).toContain('pressed=true')

					await clickAccessible('button', 'Next route')
					await waitForState('button', 'Route 2', 'current')
					await waitForState('button', 'Route 1', 'current', { absent: true })
					await waitForPaint()

					await clickAccessible('button', 'Returns and exchanges')
					await waitForState('button', 'Returns and exchanges', 'expanded')
					await waitForState('button', 'Shipping and delivery', 'collapsed')
					await waitForPaint()
					expect(readPerception('Accordion')).toContain('Unworn items return free of charge')
					await clickAccessible('button', 'Returns and exchanges')
					await waitForState('button', 'Returns and exchanges', 'collapsed')
					await waitForPaint()

					const before = location.href
					await clickAccessible('button', 'Export')
					await waitForState('button', 'Export', 'expanded')
					await clickAccessible('link', 'CSV file')
					await waitForState('button', 'Export', 'collapsed')
					expect(location.href).toBe(before)

					await clickAccessible('button', 'Open the archive dialog')
					await waitForCondition(
						'the archive dialog opens',
						() => countDialogs('Archive the harbor project?') === 1,
					)
					await waitForPaint()
					expect(readPerception('Archive the harbor project?')).toContain(
						'Archiving moves the 42 project files to cold storage.',
					)
					expect(collectOverlays()).toHaveLength(1)
					await pressKeys('{Escape}')
					await waitForCondition(
						'Escape closes the archive dialog',
						() => countDialogs('Archive the harbor project?') === 0,
					)
					await waitForPaint()
					// Focus returns at the close completion, after the backdrop fade, as in Bootstrap.
					await waitForCondition(
						'closing the archive dialog restores focus to its opener',
						() => readFocus() === 'Open the archive dialog',
					)
					expect(readFocus()).toBe('Open the archive dialog')
					await clickAccessible('button', 'Open the archive dialog')
					await waitForCondition(
						'the archive dialog opens again',
						() => countDialogs('Archive the harbor project?') === 1,
					)
					await waitForPaint()
					await clickAccessible('button', 'Close')
					await waitForCondition(
						'the close button closes the archive dialog',
						() => countDialogs('Archive the harbor project?') === 0,
					)
					await waitForPaint()

					// The engine takes an unselected tab out of the Tab order, so the arrow keys reach it.
					for (const [selected, key, next] of [
						['Shipment', '{ArrowRight}', 'History'],
						['Route', '{ArrowRight}', 'Customs'],
						['Stock', '{ArrowDown}', 'Inbound'],
					] as const) {
						await clickAccessible('tab', selected)
						await pressKeys(key)
						await waitForState('tab', next, 'selected=true')
						expect(readFocus()).toBe(next)
						expect(
							readStates(page.getByRole('tab', { name: selected, exact: true }).element()),
						).toContain('selected=false')
						await waitForPaint()
					}
					expect(readPerception('History')).toBe('Created on 2026-09-29 and paid on 2026-09-30.')

					await clickAccessible('button', 'Show the upload toast')
					await waitForPaint()
					await waitForText(
						'the upload toast shows',
						() => readPerception('Uploads'),
						'The customs invoice finished uploading.',
					)
					await clickAccessible('button', 'Close the upload toast')
					await waitForCondition(
						'the upload toast hides',
						() =>
							readRefusal('button', 'Close the upload toast') ===
							'Interactive target "Close the upload toast" is not visible and focus-reachable',
					)

					await hoverAccessible('button', 'Hint above')
					await waitForState('button', 'Hint above', 'described')
					expect(
						page.getByRole('tooltip', { name: 'Tooltip on top', exact: true }).elements(),
					).toHaveLength(1)
					await hoverAccessible('button', 'Hint below')
					await waitForState('button', 'Hint above', 'described', { absent: true })
					await waitForState('button', 'Hint below', 'described')

					await clickAccessible('button', 'Delivery status')
					await waitForState('button', 'Delivery status', 'described')
					expect(page.getByRole('tooltip', { name: /^Out for delivery/ }).elements()).toHaveLength(
						1,
					)
					await clickAccessible('button', 'Delivery status')
					await waitForState('button', 'Delivery status', 'described', { absent: true })

					await clickAccessible('button', 'Open the end panel')
					await waitForCondition('the end panel opens', () => countDialogs('Order summary') === 1)
					await waitForPaint()
					await pressKeys('{Escape}')
					await waitForCondition(
						'Escape closes the end panel',
						() => countDialogs('Order summary') === 0,
					)
					await waitForPaint()
					await clickAccessible('button', 'Open the end panel')
					await waitForCondition(
						'the end panel opens again',
						() => countDialogs('Order summary') === 1,
					)
					await waitForPaint()
					await clickAccessible('button', 'Close')
					await waitForCondition(
						'the close button closes the end panel',
						() => countDialogs('Order summary') === 0,
					)
					await waitForPaint()
					expect(collectOverlays()).toEqual([])
					JOURNAL.record('drive', 'live components', readFocus() ?? '')
				} finally {
					engine.destroy()
				}
				proven.add('Journey')
			} finally {
				await parkShowcasePointer()
			}
		},
		120_000,
	)
})

describe('showcase refusals', () => {
	it.each(JOURNEY_PLACEMENTS.shared.filter((variant) => variant === VARIANT))(
		'reaches every rendered enabled control through its native Tab and pointer routes',
		async () => {
			try {
				await buildJourney(OWN, false)
				startJourneyVeneer()
				const stops = collectShowcaseTabStops()
				await clickAccessible('button', 'Light')
				await pressKeys('{Shift>}{Tab}{Tab}{Tab}{/Shift}')
				const reached = await walkShowcaseFocus()
				expect(stops.length).toBeGreaterThan(0)
				expect(stops.filter((control) => !reached.includes(control)).map(readName)).toEqual([])
				const controls = collectShowcaseControls()
				const withheld = controls.filter((control) =>
					control.matches(':disabled, .disabled, [aria-disabled="true"]'),
				)
				expect(withheld.length).toBeGreaterThan(0)
				expect(withheld.filter(isReachable).map(readName)).toEqual([])
				const blocked: string[] = []
				for (const control of controls.filter((candidate) => !withheld.includes(candidate))) {
					if (getComputedStyle(control).pointerEvents === 'none') {
						if (control instanceof HTMLInputElement && control.classList.contains('btn-check')) {
							assert.equal(await readShowcasePointer(requireValue(control.labels?.[0])), true)
							continue
						}
						assert.isNotNull(control.closest('#interactions'))
						continue
					}
					if (control.matches('.visually-hidden-focusable')) continue
					if (!(await readShowcasePointer(control))) blocked.push(readName(control))
				}
				expect(blocked).toEqual([])
				proven.add('Refusal')
			} finally {
				await parkShowcasePointer()
			}
		},
		120_000,
	)
	it.each(JOURNEY_PLACEMENTS.shared.filter((variant) => variant === VARIANT))(
		'keeps every shipped disabled engine route unchanged after activation',
		async () => {
			try {
				try {
					for (const specimen of DISABLED_SPECIMENS) {
						await buildJourney(OWN, false)
						startJourneyVeneer()
						if ('opener' in specimen) {
							await clickAccessible('button', specimen.opener)
							await waitForAnimations(requireValue(document.getElementById(specimen.target)))
						} else await clickAccessible('button', THEME_LABELS[THEME])
						const trigger = requireValue(document.getElementById(specimen.id))
						const roving = trigger.matches('[role="tab"]')
						if (roving) {
							assert.equal(getComputedStyle(trigger).pointerEvents, 'none')
							assert.equal(trigger.tabIndex, -1)
						} else {
							if ('opener' in specimen) {
								await walkShowcaseFocus((focused) => focused === trigger)
							} else trigger.focus()
							assert.equal(trigger.tabIndex, 0)
							assert.equal(document.activeElement, trigger)
						}
						const before = readDisabledSpecimen(specimen)
						// Bootstrap removes these tabs from both pointer hit testing and keyboard order.
						// The default action route is the explicit claim-11 ruling in this unit's brief.
						await observeShowcaseStability(
							[trigger, requireValue(document.getElementById(specimen.target))],
							trigger.getAttribute('data-bs-dismiss') ??
								trigger.getAttribute('data-bs-toggle') ??
								'',
							async () => {
								if (roving) trigger.click()
								else await pressKeys('{Enter}')
							},
						)
						assert.equal(readDisabledSpecimen(specimen), before, specimen.id)
						if ('opener' in specimen) {
							await pressKeys('{Escape}')
							await waitForCondition(
								'the refusal fixture closes before replacement',
								() => !isRendered(requireValue(document.getElementById(specimen.target))),
							)
						}
					}
				} finally {
					await parkShowcasePointer()
					destroyShowcase()
				}
				proven.add('Refusal')
			} finally {
				await parkShowcasePointer()
			}
		},
		120_000,
	)
	it('refuses disabled and aria-disabled controls and the fieldset-disabled form', async () => {
		try {
			await buildJourney(OWN, false)
			expect(REFUSED_CONTROLS.map(([role, name]) => readRefusal(role, name))).toEqual(
				REFUSED_CONTROLS.map(
					([, name]) => `Interactive target "${name}" is not visible and focus-reachable`,
				),
			)
			expect(readRefusal('button', 'Bootstrap with Tailwind')).toBeUndefined()
			expect(readRefusal('textbox', 'Email address')).toBeUndefined()
			proven.add('Refusal')
		} finally {
			await parkShowcasePointer()
		}
	})

	// No color mode changes what this reads; each width keeps one reading, in opposite themes.
	it.each(JOURNEY_PLACEMENTS.shared.filter((variant) => variant === VARIANT))(
		'leaves every frozen-state specimen where it was drawn when the engine runs',
		async () => {
			try {
				await buildJourney(OWN, false)
				const frozen = collectFrozenShowcase()
				expect(frozen.some((element) => element.matches('.nav-link.active'))).toBe(true)
				expect(frozen.some((element) => element.matches('.alert-dismissible'))).toBe(true)
				const before = readFrozenShowcase(frozen)
				const engine = startJourneyVeneer()
				try {
					expect(readFrozenShowcase(frozen)).toEqual(before)
					for (const root of frozen) {
						const controls = [root, ...root.querySelectorAll('button, a[href], [tabindex]')].filter(
							(element) => isReachable(element),
						)
						for (const control of controls) {
							await page.elementLocator(control).click()
							await waitForPaint()
							expect(readFrozenShowcase(frozen)).toEqual(before)
							await pressKeys('{Enter}')
							await waitForPaint()
							expect(readFrozenShowcase(frozen)).toEqual(before)
							await pressKeys('{Escape}')
							await waitForPaint()
							expect(readFrozenShowcase(frozen)).toEqual(before)
						}
					}
					await clickAccessible('button', THEME_LABELS[THEME])
					await waitForPaint()
					expect(readFrozenShowcase(frozen)).toEqual(before)
					await pressKeys('{Escape}')
					await waitForPaint()
					expect(readFrozenShowcase(frozen)).toEqual(before)
					await page.viewport(OWN.width === 390 ? 1280 : 390, OWN.height)
					await waitForPaint()
					expect(readFrozenShowcase(frozen)).toEqual(before)
					for (const [region, name, states] of FROZEN_CONTROLS) {
						expect(readStates(resolveAccessibleWithin(region, 'button', name))).toEqual(states)
						await clickAccessibleWithin(region, 'button', name)
						await waitForPaint()
						expect(readStates(resolveAccessibleWithin(region, 'button', name))).toEqual(states)
						JOURNAL.record('click', name, states.join(' '))
					}
					expect(collectOverlays()).toEqual([])
					expect(countDialogs()).toBe(0)
				} finally {
					await parkShowcasePointer()
					await page.viewport(OWN.width, OWN.height)
					engine.destroy()
				}
				proven.add('Refusal')
			} finally {
				await parkShowcasePointer()
			}
		},
		120_000,
	)
})

describe('showcase matrix', () => {
	it('compares paired open engine states under both faces and switches a shown popover', async () => {
		try {
			for (const table of COMPONENT_TABLES.filter((entry) => entry.variant === VARIANT)) {
				const row = requireValue(
					table.scenarios.find(({ transition }) => transition.from !== transition.to),
				)
				const readings: Array<ReturnType<typeof readSurface>> = []
				for (const face of ['bootstrap', 'tailwindcss'] as const) {
					await buildJourney(OWN, false)
					await applyFace(face)
					const context = await buildComponent(row, OWN)
					await row.arrange(context, row.transition.from)
					await row.act(context, row.transition.event)
					await row.assert(context, row.transition.to)
					if (table.family === 'popover') {
						await clickAccessible('button', THEME_LABELS[THEME])
						await parkShowcasePointer()
					}
					await settleShowcaseScroll()
					readings.push(await readOpenShowcase(context))
					expect(collectShowcaseReferences()).toEqual([])
					if (table.family === 'popover') {
						await applyFace(face === 'bootstrap' ? 'tailwindcss' : 'bootstrap')
						await clickAccessible('button', THEME_LABELS[THEME])
						await parkShowcasePointer()
						await row.assert(context, row.transition.to)
						await settleShowcaseScroll()
						assert.deepEqual(
							collectDepartures(requireValue(readings.at(-1)), await readOpenShowcase(context)),
							[],
							table.family,
						)
					}
					if (
						table.family === 'modal' ||
						table.family === 'offcanvas' ||
						table.family.startsWith('responsive-offcanvas')
					) {
						await row.arrange(context, 'hidden')
						await row.assert(context, 'hidden')
					}
				}
				assert.deepEqual(
					collectDepartures(requireValue(readings[0]), requireValue(readings[1])),
					[],
					table.family,
				)
			}
			proven.add('Matrix')
		} finally {
			await parkShowcasePointer()
		}
	}, 120_000)
	it('reads the resolved values under its declared variant and both stylesheet sets', async () => {
		try {
			await buildJourney(OWN, true)
			const variant = OWN
			const theme = THEME
			expect([innerWidth, innerHeight]).toEqual([variant.width, variant.height])
			expect(readTheme()).toBe(theme)
			expect(readFace()).toBe('bootstrap')
			// Fixed expected tokens prove theme distinction and width invariance across project runs.
			expect(matchesColor(readRootToken('--bs-body-bg'), BODY_BACKGROUNDS[theme])).toBe(true)
			expect(
				matchesColor(
					readRootToken('--bs-body-bg'),
					BODY_BACKGROUNDS[theme === 'light' ? 'dark' : 'light'],
				),
			).toBe(false)
			expect(
				matchesColor(readStyle(document.body, 'background-color'), BODY_BACKGROUNDS[theme]),
			).toBe(true)

			const blocks = collectBootstrapGroups()
			const images = blocks.filter(({ id }) => id === 'object-fit' || id === 'stretched-link')
			expect(blocks.map(({ id }) => id)).toEqual(
				GROUPS.filter(({ id }) => id !== 'tailwindcss').flatMap((group) => [
					`group-${group.id}`,
					...SECTIONS.filter((section) => section.group === group.id).map(({ id }) => id),
				]),
			)
			const surfaces = new Map<Face, ReturnType<typeof readSurface>>()
			const chrome = new Map<Face, ReadonlyArray<ReturnType<typeof readSurface>>>()
			for (const face of ['bootstrap', 'tailwindcss'] as const) {
				await applyFace(face)
				const values = TAILWIND_READINGS.map(readTailwind)
				expect(values).toEqual(
					TAILWIND_READINGS.map((reading) => resolveExpectation(reading, face, variant.width)),
				)
				rows.push(
					...TAILWIND_READINGS.map(
						(reading, index) =>
							`${variant.name} ${face} ${reading.specimen} ${reading.subject} ${reading.property}: ${values[index]}`,
					),
				)
				const control = buildCensus()
				mount(control.root)
				try {
					const census = readCensus(document.body)
					expect(census.elements).toBeGreaterThan(REGISTRY.length)
					expect(new Set(census.tokens)).toEqual(
						new Set([
							...REGISTRY,
							UNDECLARED_CLASS_NAMES.slide,
							...TAILWIND_CLASSES,
							...ICON_TOKENS,
							'bi',
							control.mark,
							control.token,
						]),
					)
					expect(census.undeclared).toEqual(
						[
							...(face === 'bootstrap' ? TAILWIND_CLASSES : ['md:flex', 'mt-[1rem]']),
							UNDECLARED_CLASS_NAMES.slide,
							...ICON_TOKENS,
							control.mark,
							control.token,
						].sort(),
					)
				} finally {
					control.root.remove()
				}
				surfaces.set(face, readSurface(blocks))
				await clickAccessible('button', THEME_LABELS[THEME])
				await parkShowcasePointer()
				await waitForPaint()
				chrome.set(face, [
					await readShowcaseChrome('bootstrap'),
					await readShowcaseChrome('tailwindcss'),
				])
			}
			const sized = readSurface(images)
			const reverted = adoptSheet('@layer base { img { height: revert } }')
			try {
				await waitForPaint()
				const dropped = collectDepartures(sized, readSurface(images))
				expect(
					new Set(
						dropped.filter(({ property }) => property === 'height').map(({ block }) => block),
					),
				).toEqual(new Set(['object-fit', 'stretched-link']))
			} finally {
				reverted.release()
			}
			await applyFace('bootstrap')

			const departures = collectDepartures(
				requireValue(surfaces.get('bootstrap')),
				requireValue(surfaces.get('tailwindcss')),
			)
			expect(departures).toEqual([])
			for (const [index, before] of requireValue(chrome.get('bootstrap')).entries()) {
				expect(collectDepartures(before, requireValue(chrome.get('tailwindcss')?.[index]))).toEqual(
					[],
				)
			}
			surfaces.clear()
			rows.push(
				`${variant.name} face invariance over ${blocks.length} blocks: ${departures.length} departures`,
			)

			const collapse = collectBootstrapGroups().filter(({ id }) => id === 'collapse')
			const plain = readSurface(collapse)
			const adopted = adoptSheet(unexcluded)
			try {
				await waitForPaint()
				const values = TAILWIND_READINGS.map(readTailwind)
				expect(values).toEqual(
					TAILWIND_READINGS.map((reading) =>
						resolveExpectation(reading, 'unexcluded', variant.width),
					),
				)
				rows.push(
					...TAILWIND_READINGS.map(
						(reading, index) =>
							`${variant.name} unexcluded ${reading.specimen} ${reading.subject} ${reading.property}: ${values[index]}`,
					),
				)
				const controlled = collectDepartures(plain, readSurface(collapse))
				expect(
					controlled.some(
						({ block, property, before, after }) =>
							block === 'collapse' &&
							property === 'visibility' &&
							before === 'visible' &&
							after === 'collapse',
					),
				).toBe(true)
			} finally {
				adopted.release()
			}
			await waitForPaint()

			expect(extractStyles(document.body)).toEqual([])
			const escapes = buildEscapes('veneer-bootstrap')
			mount(escapes.root)
			try {
				expect(extractStyles(document.body)).toEqual([
					escapes.inline.outerHTML,
					escapes.embedded.outerHTML,
					escapes.permitted.outerHTML,
				])
			} finally {
				escapes.root.remove()
			}

			const subjects = collectContrastSubjects()
			const ratios = subjects.map((subject) => readContrast(subject))
			expect(ratios.filter((ratio) => ratio < 4.5)).toEqual([])
			rows.push(
				...subjects.map(
					(subject, index) =>
						`${variant.name} contrast ${subject.localName}: ${ratios[index]?.toFixed(2)}`,
				),
			)
			const contrast = buildContrast(4.5)
			mount(contrast.root)
			try {
				expect(readContrast(contrast.refused)).toBeLessThan(4.5)
				expect(readContrast(contrast.accepted)).toBeGreaterThanOrEqual(4.5)
			} finally {
				contrast.root.remove()
			}
			proven.add('Matrix')
		} finally {
			await parkShowcasePointer()
		}
	}, 300_000)
})

describe('showcase statecharts', () => {
	it.each(
		[
			{
				family: 'face',
				variants: JOURNEY_PLACEMENTS.face,
				scenarios: FACE_SCENARIOS,
				state: readFace,
			},
			{
				family: 'theme',
				variants: JOURNEY_PLACEMENTS.theme,
				scenarios: THEME_SCENARIOS,
				state: readTheme,
			},
			{
				family: 'pair',
				variants: JOURNEY_PLACEMENTS.pair,
				scenarios: buildPairScenarios(FACES, THEMES),
				state: readSelection,
			},
		].filter((table) => table.variants.includes(VARIANT)),
	)(
		'drives the $family header table through the header buttons',
		async (table) => {
			try {
				await buildJourney(OWN, false)
				const harness = createHarness({ ...table, build: () => buildJourney(OWN, false) })
				try {
					expect(harness.total).toBe(4)
					expect(harness.root.getAttribute(STATECHART_ATTRIBUTES.total)).toBe('4')
					expect(harness.status).toBe('idle')
					const failures = await executeShowcaseHarness(harness)
					expect(collectShowcaseReferences()).toEqual([])
					assert.deepEqual(failures, [], failures.join('\n'))
					expect(harness.failures).toEqual([])
					expect(harness.status).toBe('passed')
					expect(harness.failed).toBe(0)
					expect(harness.passed).toBe(harness.total)
					expect(harness.root.getAttribute(STATECHART_ATTRIBUTES.status)).toBe('passed')
					expect(harness.root.getAttribute(STATECHART_ATTRIBUTES.passed)).toBe('4')
					expect(harness.root.getAttribute(STATECHART_ATTRIBUTES.failed)).toBe('0')
				} catch (cause) {
					console.error(
						'Showcase statechart failed',
						JSON.stringify({
							variant: VARIANT,
							family: table.family,
							status: harness.status,
							failures: harness.failures,
							markup: harness.root.outerHTML,
						}),
					)
					throw cause
				} finally {
					harness.destroy()
				}
				proven.add('Statechart')
			} finally {
				await parkShowcasePointer()
			}
		},
		120_000,
	)

	it.each(
		COMPONENT_TABLES.filter((table) => table.variant === VARIANT).flatMap((table) =>
			(table.motion ? [true, false] : [true]).map((motion) => ({ ...table, motion })),
		),
	)(
		'drives the $family table through its controls with motion=$motion',
		async (table) => {
			try {
				await buildJourney(OWN, table.motion)
				const scenarios = guardShowcaseScenarios(table)
				const harness = createHarness({
					scenarios,
					build: (scenario) =>
						buildComponent(requireValue(scenarios.find((row) => row === scenario)), OWN),
					state: table.state,
				})
				try {
					expect(table.scenarios.length).toBeGreaterThan(0)
					expect(harness.total).toBe(table.scenarios.length)
					expect(harness.root.getAttribute(STATECHART_ATTRIBUTES.total)).toBe(
						String(table.scenarios.length),
					)
					expect(harness.status).toBe('idle')
					const failures = await executeShowcaseHarness(harness)
					expect(collectShowcaseReferences()).toEqual([])
					expect(await collectMissingShowcaseClasses()).toEqual([])
					assert.deepEqual(failures, [], failures.join('\n'))
					expect(harness.failures).toEqual([])
					expect(harness.status).toBe('passed')
					expect(harness.failed).toBe(0)
					expect(harness.passed).toBe(harness.total)
					expect(harness.root.getAttribute(STATECHART_ATTRIBUTES.status)).toBe('passed')
					expect(harness.root.getAttribute(STATECHART_ATTRIBUTES.passed)).toBe(
						String(harness.total),
					)
					expect(harness.root.getAttribute(STATECHART_ATTRIBUTES.failed)).toBe('0')
					proven.add('Statechart')
				} catch (cause) {
					console.error(
						'Showcase statechart failed',
						JSON.stringify({
							variant: VARIANT,
							family: table.family,
							motion: table.motion,
							status: harness.status,
							failures: harness.failures,
							markup: harness.root.outerHTML,
						}),
					)
					throw cause
				} finally {
					harness.destroy()
				}
			} finally {
				await parkShowcasePointer()
			}
		},
		10_000 + Math.max(...COMPONENT_TABLES.map(({ scenarios }) => scenarios.length)) * 2500,
	)
})

describe('showcase portfolio', () => {
	it.skipIf(CAPTURE)('writes no capture when the isolated output is disabled', async () => {
		try {
			await buildJourney(OWN, false)
			await PORTFOLIO.place('arrival', page.getByRole('banner').element())
			expect(await commands.showcaseFiles()).toEqual([])
		} finally {
			await parkShowcasePointer()
		}
	})
	it('places every registered state and writes the variant artifact', async () => {
		try {
			await buildJourney(OWN, false)
			const files = expandCaptures(STATES, VARIANTS)
			expect(PORTFOLIO.files).toEqual(files)
			expect(new Set(files).size).toBe(files.length)
			expect(files.length).toBe(STATES.length * VARIANTS.length)
			expect(placed).toEqual(new Set(STATES))
			const written = PORTFOLIO.paths.map((path) => path.replaceAll('\\', '/').split('/').at(-1))
			expect(written).toEqual(CAPTURE ? [...expandCaptures(STATES, [OWN])] : [])
			if (!CAPTURE) assert.deepEqual(await commands.showcaseFiles(), [])
			if (CAPTURE) proven.add('Capture')
			await commands.writeFile(
				`tmp/journey/${VARIANT}.txt`,
				[
					`# ${VARIANT}`,
					'',
					'## Accessible tree of the banner and the contents',
					describeTree(page.getByRole('banner').element()),
					describeTree(page.getByRole('region', { name: 'Contents', exact: true }).element()),
					'',
					'## Focus order of the banner',
					describeFocus(page.getByRole('banner').element()),
					'',
					'## Resolved values',
					...rows,
					'',
					'## Journal',
					...JOURNAL.steps.map(({ action, trigger, result }) => `${action} ${trigger}: ${result}`),
					...JOURNAL.output,
					'',
					'## Captures',
					...written.map((name) => name ?? ''),
					'',
				].join('\n'),
			)
			expect(proven).toEqual(FAMILIES)
		} finally {
			await parkShowcasePointer()
		}
	})
})

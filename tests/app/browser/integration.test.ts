import type { Face } from '../../../app/browser/types.js'
import type {
	ComponentSurface,
	PartitionMemo,
	PartitionOptions,
	PartitionSubject,
} from '../../setupBrowser.js'
import {
	STATECHART_ATTRIBUTES,
	requireValue,
	waitForCondition,
	waitForText,
	waitForDelay,
} from '@orkestrel/test'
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
import {
	UNDECLARED_CLASS_NAMES,
	createBootstrapPlugins,
	createCopierPlugin,
	createDragPlugin,
	createVeneer,
} from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { commands, page, userEvent } from 'vitest/browser'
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
import liftedBootstrap from '../../../dist/src/bootstrap/index.css?raw'
import tunedBootstrap from '../../../dist/src/tailwindcss/index.css?raw'
import tokenRecord from '../../fixtures/tailwindcss/tokens.json'
import { readTokenRecord } from '../../setup.js'
import { recipe, unexcluded } from '../../../app/browser/recipe.json'
import { shared } from '../../fixtures/tailwindcss/comparison.json'
import { ICONS } from '../../../app/browser/templates.js'
import {
	BODY_BACKGROUNDS,
	collectOverflows,
	readProgressLengths,
	PROGRESS_FILL_SELECTOR,
	SPECIMEN_SELECTOR,
	COMPONENT_TABLES,
	COMPONENT_WAIT,
	collectShowcaseControls,
	collectShowcaseTabStops,
	walkShowcaseFocus,
	readShowcasePointer,
	guardShowcaseScenarios,
	collectShowcaseReferences,
	collectMissingShowcaseClasses,
	collectShowcaseScrollers,
	parkShowcasePointer,
	readStrayTipPanels,
	DISABLED_SPECIMENS,
	readDisabledSpecimen,
	observeShowcaseStability,
	settleShowcaseScroll,
	settleScrollspy,
	collectFrozenShowcase,
	readFrozenShowcase,
	FACE_SCENARIOS,
	FACE_LABELS,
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
	openContents,
	clickContents,
	collectPartition,
	collectComponentSignatures,
	collectComponentPreservation,
	collectCurationCopies,
	collectPreservationIndex,
	readPartitionRules,
	readTokenScales,
	mapReading,
	collectOverlays,
	countDialogs,
	destroyShowcase,
	parseTheme,
	readFace,
	readSelection,
	readEngineOutput,
	readTailwindSet,
	readTheme,
	resolveExpectation,
	resolveSpecimen,
	startJourneyVeneer,
	traverseFocus,
	waitForPaint,
} from '../../setupBrowser.js'
import {
	adoptSheet,
	mapTokenSheet,
	INHERITED_LONGHANDS,
	matchesExcludedDeparture,
	matchesInvisibleDeparture,
	matchesLayoutDeparture,
	matchesTypographyDeparture,
	readClassLonghands,
	readLonghands,
	resolveDepartureExclusion,
	scanSheetRules,
} from '../../setupStyles.js'

const VARIANT = inject('variant')
const VARIANTS = inject('variants')
const CAPTURE = inject('capture')
const OWN = requireValue(VARIANTS.find(({ name }) => name === VARIANT))
const THEME = requireValue(parseTheme(VARIANT))
const STATES: readonly string[] = Object.freeze([
	'arrival',
	'contents-drawer',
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
const UTILITIES: readonly string[] = collectNames(CLASS_NAMES.bootstrap.utilities)
const SHARED_UTILITIES: readonly string[] = shared.filter((name) => UTILITIES.includes(name))
const SHARED_COMPONENTS: readonly string[] = shared.filter((name) => !UTILITIES.includes(name))
const JOURNAL = createJournal()
const proven = new Set<string>()
const placed = new Set<string>()
const rows: string[] = []

// Curated reboot copies sit in the Bootstrap layer above preflight.
function stripCuration(sheet: CSSStyleSheet): number {
	let removed = 0
	for (const { rule, layer } of scanSheetRules(sheet)) {
		if (
			!(rule instanceof CSSStyleRule) ||
			layer !== 'bootstrap' ||
			!rule.selectorText.includes(':where(')
		)
			continue
		const parent = rule.parentRule
		if (!(parent instanceof CSSGroupingRule))
			throw new Error('The curation control has no grouping rule')
		parent.deleteRule(Array.from(parent.cssRules).indexOf(rule))
		removed += 1
	}
	return removed
}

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
	it('reorders the native sortable list by pointer and keyboard under every face', async () => {
		await buildJourney(OWN, CAPTURE)
		const scope = createVeneer(document, {
			plugins: [...createBootstrapPlugins(), createDragPlugin()],
		})
		const list = page.getByRole('list', { name: 'Dispatch priorities', exact: true }).element()
		const painted: string[] = []
		const observer = new MutationObserver((records) => {
			for (const record of records) painted.push(record.oldValue ?? '')
		})
		observer.observe(list, {
			attributes: true,
			subtree: true,
			attributeFilter: ['class'],
			attributeOldValue: true,
		})
		try {
			for (const { value: face } of FACES) {
				await applyFace(face)
				painted.length = 0
				await userEvent.dragAndDrop(
					resolveRendered('button', 'Move Review orders'),
					resolveRendered('button', 'Move Prepare labels'),
					{
						targetPosition: {
							x: 10,
							y:
								resolveRendered('button', 'Move Prepare labels').getBoundingClientRect().height *
								0.75,
						},
					},
				)
				expect(painted.some((classes) => classes.split(' ').includes('opacity-50'))).toBe(true)
				expect(
					painted.some((classes) =>
						['border-bottom', 'border-primary', 'border-2'].every((name) =>
							classes.split(' ').includes(name),
						),
					),
				).toBe(true)
				const liveClasses = painted.flatMap((classes) => classes.split(' ')).filter(Boolean)
				expect(liveClasses.filter((name) => !REGISTRY.includes(name))).toEqual([])
				expect(
					Array.from(list.children).filter((item) =>
						item.matches('.opacity-50, .border-top, .border-bottom, .border-primary, .border-2'),
					),
				).toEqual([])
				expect(
					Array.from(
						page.getByRole('list', { name: 'Dispatch priorities', exact: true }).element().children,
					)
						.filter((child) => readRole(child) === 'listitem')
						.map((child) => readName(child)),
				).toEqual([
					'Prepare labels',
					'Review orders',
					'Pack parcels',
					'Book collection',
					'Confirm dispatch',
				])
				expect(readPerception('Sort status')).toBe('Moved to position 2 of 5')
				await clickAccessible('button', 'Move Review orders')
				await pressKeys('{Alt>}{ArrowDown}{/Alt}')
				expect(
					Array.from(
						page.getByRole('list', { name: 'Dispatch priorities', exact: true }).element().children,
					)
						.filter((child) => readRole(child) === 'listitem')
						.map((child) => readName(child)),
				).toEqual([
					'Prepare labels',
					'Pack parcels',
					'Review orders',
					'Book collection',
					'Confirm dispatch',
				])
				expect(document.activeElement).toBe(resolveAccessible('button', 'Move Review orders'))
				expect(readPerception('Sort status')).toBe('Moved to position 3 of 5')
				await pressKeys('{Alt>}{ArrowUp}{ArrowUp}{/Alt}')
			}
		} finally {
			observer.disconnect()
			scope.destroy()
		}
	}, 60_000)

	// Source-order conflicts are independent of theme and viewport, so one variant owns the census.
	it.each(VARIANT === 'light-1280' ? [VARIANT] : [])(
		'refuses opposite-order shared utility pairs in every showcase specimen',
		async () => {
			const pairs = [
				'invisible visible',
				'order-0 order-first',
				'order-1 order-first',
				'order-2 order-first',
				'order-3 order-first',
				'order-4 order-first',
				'order-5 order-first',
				'float-end float-start',
				'float-none float-start',
				'flex-nowrap flex-wrap',
				'overflow-scroll overflow-visible',
				'overflow-x-scroll overflow-x-visible',
				'overflow-y-scroll overflow-y-visible',
				'bg-transparent bg-white',
				'text-center text-end',
				'text-center text-start',
				'text-end text-start',
				'align-bottom align-middle',
				'align-bottom align-top',
				'align-middle align-top',
				'align-text-bottom align-top',
				'align-text-top align-top',
				'text-nowrap text-wrap',
				'shadow-lg shadow-sm',
				'shadow-none shadow-sm',
			]
			const bootstrap = new CSSStyleSheet()
			bootstrap.replaceSync(liftedBootstrap)
			const tailwind = new CSSStyleSheet()
			tailwind.replaceSync(recipe)
			const original = scanSheetRules(bootstrap).flatMap(({ rule }) =>
				rule instanceof CSSStyleRule &&
				/^\.[\w-]+$/u.test(rule.selectorText) &&
				rule.cssText.includes('!important')
					? [rule]
					: [],
			)
			const utilities = scanSheetRules(tailwind).flatMap(({ rule, layer }) =>
				layer === 'utilities' &&
				rule instanceof CSSStyleRule &&
				/^\.[\w-]+$/u.test(rule.selectorText)
					? [rule.selectorText.slice(1)]
					: [],
			)
			const derived = new Set<string>()
			for (const [index, left] of original.entries()) {
				const first = left.selectorText.slice(1)
				if (!SHARED_UTILITIES.includes(first)) continue
				for (const right of original.slice(index + 1)) {
					const second = right.selectorText.slice(1)
					if (
						!SHARED_UTILITIES.includes(second) ||
						utilities.indexOf(first) <= utilities.indexOf(second)
					)
						continue
					if (
						Array.from(left.style).some(
							(property) =>
								!property.startsWith('--') &&
								right.style.getPropertyValue(property) !== '' &&
								left.style.getPropertyValue(property) !== right.style.getPropertyValue(property),
						)
					)
						derived.add([first, second].sort().join(' '))
				}
			}
			expect([...derived].sort()).toEqual([...pairs].sort())
			await buildJourney(OWN, CAPTURE)
			const selector = pairs
				.map((pair) =>
					pair
						.split(' ')
						.map((name) => `.${name}`)
						.join(''),
				)
				.join(',')
			const main = page.getByRole('main').element()
			expect([...main.querySelectorAll(selector)].map((element) => element.className)).toEqual([])
			const control = requireValue(main.querySelector('.flex-nowrap'))
			control.classList.add('flex-wrap')
			try {
				expect([...main.querySelectorAll(selector)]).toEqual([control])
			} finally {
				control.classList.remove('flex-wrap')
			}
			console.info(
				'Opposite-order census',
				JSON.stringify({
					pairs: pairs.length,
					population: main.querySelectorAll('[class]').length,
					conflicts: 0,
					control: 1,
				}),
			)
		},
	)

	it.each(OWN.width === 1280 ? ['layer', 'return'] : ['capture'])(
		're-seats the live Scrollspy after the %s face transition',
		async (transition) => {
			await buildJourney(OWN, CAPTURE)
			startJourneyVeneer()
			const demo = requireValue(document.querySelector<HTMLElement>('#engine-demo'))
			const sections = ['feedback', 'disclosure', 'overlays', 'motion']
			await settleScrollspy(demo, sections)
			for (const face of ['bootstrap', 'tailwindcss'] as const) {
				await applyFace(face)
				await settleScrollspy(demo, sections)
				if (transition === 'capture') {
					const section = page.getByRole('region', { name: 'Position utilities', exact: true })
					assert.isAbove(section.element().getBoundingClientRect().height, OWN.height)
					await section.screenshot({ save: false })
					await page
						.getByRole('region', { name: 'Live components', exact: true })
						.screenshot({ save: false })
					await settleScrollspy(demo, sections)
				}
			}
			if (transition === 'return') {
				await applyFace('bootstrap')
				await settleScrollspy(demo, sections)
			}
			const active = [...document.querySelectorAll('#example-navigation .nav-link.active')].map(
				(link) => link.textContent,
			)
			console.info(
				'Scrollspy face transition',
				JSON.stringify({ variant: VARIANT, transition, active, scrollTop: demo.scrollTop }),
			)
			expect(active).toEqual(['Feedback'])
		},
	)

	it('copies the Tailwind recipe through the copy button under every face', async () => {
		await buildJourney(OWN, CAPTURE)
		const scope = createVeneer(document, {
			plugins: [...createBootstrapPlugins(), createCopierPlugin()],
		})
		const paste = document.createElement('textarea')
		paste.setAttribute('aria-label', 'Paste recipe')
		document.body.append(paste)
		try {
			for (const { value: face } of FACES) {
				await applyFace(face)
				await typeAccessible('Paste recipe', `Uncopied ${face}`)
				await pressKeys('{Control>}a{/Control}')
				await pressKeys('{Control>}c{/Control}')
				await clickAccessible('button', 'Copy recipe')
				await waitForText(
					'copy succeeds',
					() => readPerception('Tailwind on Bootstrap markup'),
					'Copied',
					{ absent: 'Copy failed' },
				)
				expect(readPerception('Copy status')).toBe('Copied')
				await clickAccessible('textbox', 'Paste recipe')
				await pressKeys('{Control>}a{/Control}')
				await pressKeys('{Control>}v{/Control}')
				expect(readValue('textbox', 'Paste recipe')).toBe(
					resolveAccessible('region', 'Tailwind recipe').textContent.trim(),
				)
			}
		} finally {
			paste.remove()
			scope.destroy()
		}
	}, 60_000)

	it.each(JOURNEY_PLACEMENTS.containment.filter((variant) => variant === VARIANT))(
		'keeps every specimen inside its figure under every face at both widths',
		async () => {
			try {
				for (const width of [1280, 390]) {
					await buildJourney({ ...OWN, width }, true)
					expect(document.body.querySelectorAll(SPECIMEN_SELECTOR).length).toBeGreaterThan(0)
					for (const { value: face } of FACES) {
						await applyFace(face)
						const findings = collectOverflows(document.body)
						console.info('Containment', JSON.stringify({ variant: VARIANT, width, face, findings }))
						expect.soft(findings, `${width} ${face}`).toStrictEqual([])
					}
					destroyShowcase()
				}
			} finally {
				destroyShowcase()
				await page.viewport(OWN.width, OWN.height)
			}
		},
		120_000,
	)
	it.each(JOURNEY_PLACEMENTS.progress.filter((variant) => variant === VARIANT))(
		'paints progress bars at their announced fraction under every face',
		async () => {
			try {
				for (const width of [1280, 390]) {
					await buildJourney({ ...OWN, width }, true)
					for (const { value: face } of FACES) {
						await applyFace(face)
						const readings = readProgressLengths(document.body)
						expect(readings.some((row) => row.property === 'fill')).toBe(true)
						expect(readings.some((row) => row.property === 'segment')).toBe(true)
						console.info('Progress', JSON.stringify({ variant: VARIANT, width, face, readings }))
						expect
							.soft(
								readings.filter((row) => Math.abs(row.actual - row.expected) > 1),
								`${width} ${face}`,
							)
							.toStrictEqual([])
					}
					const track = requireValue(
						page.getByRole('progressbar', { name: 'Upload progress', exact: true }).elements()[0],
					)
					const fill = requireValue(track.querySelector(PROGRESS_FILL_SELECTOR))
					const classes = fill.className
					try {
						fill.classList.remove('col-3')
						fill.classList.add('w-50')
						await waitForPaint()
						const broken = readProgressLengths(document.body).filter(
							(row) => Math.abs(row.actual - row.expected) > 1,
						)
						console.info('Progress control', JSON.stringify({ variant: VARIANT, width, broken }))
						expect(broken).not.toStrictEqual([])
					} finally {
						fill.className = classes
					}
					await waitForPaint()
					expect
						.soft(
							readProgressLengths(document.body).filter(
								(row) => Math.abs(row.actual - row.expected) > 1,
							),
						)
						.toStrictEqual([])
					destroyShowcase()
				}
			} finally {
				destroyShowcase()
				await page.viewport(OWN.width, OWN.height)
			}
		},
		120_000,
	)
	it('J1 arrives on the showcase and reads its header, state, and contents', async () => {
		try {
			await buildJourney(OWN, CAPTURE)
			startJourneyVeneer()
			expect(document.getElementById('navs-tabs-disabled-tab')?.tabIndex).toBe(-1)
			const heading = page.getByRole('heading', { name: 'Veneer', exact: true, level: 1 }).element()
			expect(isRendered(heading)).toBe(true)
			expect(document.title).toBe(TITLE)
			expect(readPerception('Showcase state')).toBe(`Bootstrap, ${THEME} color mode`)
			expect(readStates(resolveRendered('button', 'Bootstrap'))).toContain('pressed=true')
			expect(readStates(resolveRendered('button', 'Tailwind, no layer'))).toContain('pressed=false')
			expect(readStates(resolveRendered('button', 'Tailwind + layer'))).toContain('pressed=false')
			expect(readStates(resolveRendered('button', THEME_LABELS[THEME]))).toContain('pressed=true')
			expect(
				readStates(resolveRendered('button', THEME_LABELS[THEME === 'light' ? 'dark' : 'light'])),
			).toContain('pressed=false')
			const summary = requireValue(
				document.querySelector('summary[aria-controls="contents-panel"]'),
			)
			expect(isRendered(summary)).toBe(OWN.width === 390)
			if (OWN.width === 390) {
				assert.equal(readRole(summary), 'button')
				assert.equal(readName(summary), 'Contents')
				assert.include(readStates(summary), 'collapsed')
				assert.throws(
					() => resolveRendered('link', 'Containers'),
					'Interactive target "Containers" is not visible and focus-reachable',
				)
				await openContents()
				JOURNAL.record('open', 'Contents', 'expanded')
			}
			// The fixed drawer paints outside its zero-height region wrapper at narrow widths.
			const panel = requireValue(document.getElementById('contents-panel'))
			expect(isRendered(panel)).toBe(true)
			const contents = panel.innerText.replaceAll(/\s+/g, ' ').trim()
			expect(contents).toContain('LAYOUT Containers Grid Columns Gutters')
			expect(contents).toContain('TAILWIND Tailwind on Bootstrap markup')
			if (OWN.width === 390) {
				const header = page.getByRole('banner').element().getBoundingClientRect()
				const group = page.getByRole('group', { name: 'Stylesheets', exact: true }).element()
				const box = group.getBoundingClientRect()
				const buttons = [...FACES, ...THEMES].map(({ label }) => ({
					label,
					box: resolveRendered('button', label).getBoundingClientRect().toJSON(),
				}))
				assert.equal(
					new Set(buttons.slice(0, FACES.length).map(({ box: button }) => button.top)).size,
					1,
				)
				assert.isAtMost(box.right, innerWidth)
				assert.isAtMost(header.height, innerHeight * 0.3)
				for (const { label, box: button } of buttons) {
					const style = getComputedStyle(resolveRendered('button', label))
					assert.closeTo(
						button.height,
						Number.parseFloat(style.lineHeight) +
							Number.parseFloat(style.paddingTop) +
							Number.parseFloat(style.paddingBottom) +
							Number.parseFloat(style.borderTopWidth) +
							Number.parseFloat(style.borderBottomWidth),
						0.1,
					)
				}
				JOURNAL.record(
					'measure',
					'390 header',
					JSON.stringify({ header: header.toJSON(), group: box.toJSON(), buttons }),
				)
				console.info(
					'390 header',
					JSON.stringify({
						variant: VARIANT,
						header: header.toJSON(),
						group: box.toJSON(),
						buttons,
					}),
				)
			}
			JOURNAL.record('arrive', TITLE, readPerception('Showcase state'))
			placed.add('arrival')
			await PORTFOLIO.place('arrival', page.getByRole('banner').element())
			placed.add('contents-drawer')
			await PORTFOLIO.place(
				'contents-drawer',
				requireValue(document.getElementById('contents-panel')),
			)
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

	it('J2 reaches the skip link, the five header buttons, the contents, and a specimen field by keyboard', async () => {
		try {
			await buildJourney(OWN, false)
			// Theme selection focuses its header button; real reverse traversal returns to the entry.
			await pressKeys(`{Shift>}${'{Tab}'.repeat(THEME === 'light' ? 4 : 5)}{/Shift}`)
			for (const [role, name] of [
				['link', 'Skip to content'],
				['button', 'Bootstrap'],
				['button', 'Tailwind, no layer'],
				['button', 'Tailwind + layer'],
				['button', 'Light'],
				['button', 'Dark'],
				...(OWN.width === 390 ? [['button', 'Contents'] as const] : []),
				['link', 'Containers'],
			] as const) {
				const focused = requireValue(document.activeElement)
				expect(isReachable(focused)).toBe(true)
				expect(isRendered(focused)).toBe(true)
				expect([readRole(focused), readName(focused)]).toEqual([role, name])
				JOURNAL.record('tab', name, readFocus() ?? '')
				if (name === 'Contents') {
					assert.include(readStates(focused), 'collapsed')
					await pressKeys('{Enter}')
					const panel = requireValue(document.getElementById('contents-panel'))
					await waitForCondition(
						'the Contents drawer settles open after Enter',
						() =>
							readStyle(panel, 'visibility') === 'visible' &&
							panel.classList.contains('show') &&
							!panel.classList.contains('showing') &&
							!panel.classList.contains('hiding'),
						COMPONENT_WAIT,
					)
					assert.include(readStates(focused), 'expanded')
					JOURNAL.record('press', 'Enter on Contents', 'expanded')
				}
				if (name !== 'Containers') await pressKeys('{Tab}')
			}
			if (OWN.width === 390) {
				await pressKeys('{Escape}')
				const panel = requireValue(document.getElementById('contents-panel'))
				await waitForCondition(
					'the Contents drawer settles folded after Escape',
					() =>
						readStyle(panel, 'visibility') === 'hidden' &&
						!['show', 'showing', 'hiding'].some((name) => panel.classList.contains(name)),
					COMPONENT_WAIT,
				)
				const summary = requireValue(
					document.querySelector('summary[aria-controls="contents-panel"]'),
				)
				assert.equal(document.activeElement, summary)
				assert.include(readStates(summary), 'collapsed')
				JOURNAL.record('press', 'Escape on Contents', 'collapsed')
			}
			const field = await traverseFocus('textbox', 'Email address')
			expect(document.activeElement).toBe(field)
			expect(readRole(field)).toBe('textbox')
			JOURNAL.record('tab', 'Email address', readRole(field) ?? '')
			await buildJourney(OWN, false)
			await pressKeys(`{Shift>}${'{Tab}'.repeat(THEME === 'light' ? 4 : 5)}{/Shift}`)
			expect(readFocus()).toBe('Skip to content')
			await pressKeys('{Enter}')
			await waitForCondition(
				'focus lands on the main region',
				() => {
					const focused = document.activeElement
					return focused !== null && readRole(focused) === 'main'
				},
				COMPONENT_WAIT,
			)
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
				await openContents()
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
				await clickContents(section.title)
				if (OWN.width === 390) {
					assert.include(
						readStates(
							requireValue(document.querySelector('summary[aria-controls="contents-panel"]')),
						),
						'collapsed',
					)
					assert.equal(
						readStyle(requireValue(document.getElementById('contents-panel')), 'visibility'),
						'hidden',
					)
				}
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
						const hint =
							scroller.closest('#overflow td .ratio.ratio-1x1')?.previousElementSibling ??
							scroller.previousElementSibling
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

	// Four contending browser variants might push this complete face cycle past the 15-second default.
	it('J4 compares the three faces through the Stylesheets buttons', async () => {
		const started = performance.now()
		try {
			await buildJourney(OWN, CAPTURE)
			startJourneyVeneer()
			expect(document.getElementById('navs-tabs-disabled-tab')?.tabIndex).toBe(-1)
			expect(readTailwindSet(TAILWIND_READINGS)).toEqual(
				TAILWIND_READINGS.map((reading) => resolveExpectation(reading, 'bootstrap', OWN.width)),
			)
			let previous: Face = 'bootstrap'
			for (const face of ['unexcluded', 'tailwindcss', 'bootstrap'] as const) {
				await clickAccessible('button', FACE_LABELS[face])
				for (const { value, label } of FACES)
					await waitForState('button', label, `pressed=${value === face}`)
				await waitForText(
					`the status names the ${face} face`,
					() => readPerception('Showcase state'),
					`${FACE_LABELS[face]}, ${THEME} color mode`,
					{ exact: true, absent: FACE_LABELS[previous] },
				)
				await waitForPaint()
				expect(readTailwindSet(TAILWIND_READINGS)).toEqual(
					TAILWIND_READINGS.map((reading) => resolveExpectation(reading, face, OWN.width)),
				)
				JOURNAL.record('click', FACE_LABELS[face], readPerception('Showcase state'))
				if (face === 'tailwindcss') {
					placed.add('tailwindcss-face')
					await PORTFOLIO.place(
						'tailwindcss-face',
						page
							.getByRole('region', { name: 'Tailwind on Bootstrap markup', exact: true })
							.element(),
					)
				}
				previous = face
			}
			proven.add('Journey')
		} finally {
			console.info(
				'Face journey duration',
				JSON.stringify({ variant: VARIANT, seconds: (performance.now() - started) / 1000 }),
			)
			await parkShowcasePointer()
		}
	}, 60_000)

	it('J6 speaks no engine vocabulary under each face', async () => {
		try {
			await buildJourney(OWN, false)
			const before = readPage()
			expect(before).toContain('Veneer')
			expect(before).not.toMatch(LEAKED_VALUES)
			for (const { value, label } of FACES) {
				await applyFace(value)
				const after = readPage()
				expect(after).toContain(`${label}, `)
				expect(after).not.toMatch(LEAKED_VALUES)
			}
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
						COMPONENT_WAIT,
					)
					expect(await collectMissingShowcaseClasses()).toEqual([])
					await clickAccessibleWithin('Live examples', 'button', 'Dismiss notice')
					await waitForCondition(
						'the live notice leaves',
						() => !readPerception('Live examples').includes('This is an example notice.'),
						COMPONENT_WAIT,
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
						COMPONENT_WAIT,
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
						COMPONENT_WAIT,
					)
					await waitForPaint()
					// Focus returns at the close completion, after the backdrop fade, as in Bootstrap.
					await waitForCondition(
						'closing the archive dialog restores focus to its opener',
						() => readFocus() === 'Open the archive dialog',
						COMPONENT_WAIT,
					)
					expect(readFocus()).toBe('Open the archive dialog')
					await clickAccessible('button', 'Open the archive dialog')
					await waitForCondition(
						'the archive dialog opens again',
						() => countDialogs('Archive the harbor project?') === 1,
						COMPONENT_WAIT,
					)
					await waitForPaint()
					await clickAccessible('button', 'Close')
					await waitForCondition(
						'the close button closes the archive dialog',
						() => countDialogs('Archive the harbor project?') === 0,
						COMPONENT_WAIT,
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
					await waitForCondition(
						'the upload toast finishes showing',
						() => {
							const toast = page
								.getByRole('status', { name: 'Uploads', exact: true, includeHidden: true })
								.element()
							return toast.classList.contains('show') && !toast.classList.contains('showing')
						},
						COMPONENT_WAIT,
					)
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
						COMPONENT_WAIT,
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
					await waitForCondition(
						'the end panel opens',
						() => countDialogs('Order summary') === 1,
						COMPONENT_WAIT,
					)
					await waitForPaint()
					await pressKeys('{Escape}')
					await waitForCondition(
						'Escape closes the end panel',
						() => countDialogs('Order summary') === 0,
						COMPONENT_WAIT,
					)
					await waitForPaint()
					await clickAccessible('button', 'Open the end panel')
					await waitForCondition(
						'the end panel opens again',
						() => countDialogs('Order summary') === 1,
						COMPONENT_WAIT,
					)
					await waitForPaint()
					await clickAccessible('button', 'Close')
					await waitForCondition(
						'the close button closes the end panel',
						() => countDialogs('Order summary') === 0,
						COMPONENT_WAIT,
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
				await pressKeys('{Shift>}{Tab}{Tab}{Tab}{Tab}{/Shift}')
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
							await waitForAnimations(
								requireValue(document.getElementById(specimen.target)),
								COMPONENT_WAIT,
							)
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
								COMPONENT_WAIT,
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
			expect(readRefusal('button', 'Tailwind + layer')).toBeUndefined()
			expect(readRefusal('button', 'Tailwind, no layer')).toBeUndefined()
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
	it('compares paired open engine states under bootstrap, unexcluded, and tailwindcss, reads the documented collapse departure, and switches a shown popover', async () => {
		const began = performance.now()
		try {
			for (const table of COMPONENT_TABLES.filter((entry) => entry.variant === VARIANT)) {
				const row = requireValue(
					table.scenarios.find(({ transition }) => transition.from !== transition.to),
				)
				const readings: Array<Awaited<ReturnType<typeof readEngineOutput>>> = []
				const disclosure =
					table.family === 'collapse' ||
					table.family === 'accordion' ||
					table.family.startsWith('navbar-')
				for (const face of ['bootstrap', 'unexcluded', 'tailwindcss'] as const) {
					await buildJourney(OWN, false)
					// The shared arranger reads panel text, which the middle face deliberately hides.
					if (!disclosure || face !== 'unexcluded') await applyFace(face)
					const context = await buildComponent(row, OWN)
					await row.arrange(context, row.transition.from)
					if (disclosure && face === 'unexcluded') await applyFace(face)
					// The faces' sub-pixel heights move the trigger, and anchor positioning picks its fallback from where it sits.
					const trigger =
						context.buttons?.get(context.control) ?? context.tabs?.get(context.control)
					if (trigger !== undefined && isRendered(trigger)) {
						trigger.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'nearest' })
						await settleShowcaseScroll()
					}
					await row.act(context, row.transition.event)
					if (disclosure) {
						assert.equal(table.state(context), row.transition.to)
						const panels = [...requireValue(context.buttons).values()]
							.filter((button) => readStates(button).includes('expanded'))
							.map((button) =>
								requireValue(
									document.getElementById(requireValue(button.getAttribute('aria-controls'))),
								),
							)
						assert.isAbove(panels.length, 0)
						for (const panel of panels) {
							await waitForAnimations(panel, COMPONENT_WAIT)
							assert.equal(
								readStyle(panel, 'visibility'),
								face === 'unexcluded' ? 'collapse' : 'visible',
							)
						}
						if (face === 'unexcluded') {
							const started = performance.now()
							const sheet = requireValue(
								[...document.styleSheets].find(
									(entry) =>
										entry.ownerNode instanceof Element &&
										entry.ownerNode.id === 'veneer-unexcluded',
								),
							)
							const rules = scanSheetRules(sheet).filter(
								({ rule }) => rule instanceof CSSStyleRule && rule.selectorText === '.collapse',
							)
							assert.lengthOf(rules, 1)
							const rule = requireValue(rules[0]).rule
							const parent = rule.parentRule
							if (!(parent instanceof CSSGroupingRule))
								throw new Error('Collapse utility has no layer')
							const index = [...parent.cssRules].indexOf(rule)
							const text = rule.cssText
							parent.deleteRule(index)
							try {
								for (const panel of panels) {
									assert.equal(readStyle(panel, 'visibility'), 'visible')
									assert.throws(
										() =>
											assert.equal(
												readStyle(panel, 'visibility'),
												'collapse',
												'documented collapse departure',
											),
										/documented collapse departure/,
									)
								}
							} finally {
								parent.insertRule(text, index)
							}
							for (const panel of panels) assert.equal(readStyle(panel, 'visibility'), 'collapse')
							console.info(
								'Collapse exclusion control',
								JSON.stringify({
									variant: VARIANT,
									family: table.family,
									panels: panels.map((panel) => panel.id),
									milliseconds: performance.now() - started,
								}),
							)
						}
					}
					if (!disclosure || face !== 'unexcluded') await row.assert(context, row.transition.to)
					if (table.family === 'popover') {
						await clickAccessible('button', THEME_LABELS[THEME])
						await parkShowcasePointer()
					}
					await settleShowcaseScroll()
					readings.push(await readEngineOutput(context))
					expect(collectShowcaseReferences()).toEqual([])
					if (table.family === 'popover') {
						for (const { value } of FACES.filter(({ value: candidate }) => candidate !== face)) {
							await applyFace(value)
							await clickAccessible('button', THEME_LABELS[THEME])
							await parkShowcasePointer()
							await row.assert(context, row.transition.to)
							await settleShowcaseScroll()
							assert.deepEqual(
								await readEngineOutput(context),
								requireValue(readings.at(-1)),
								table.family,
							)
						}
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
				for (const reading of readings.slice(1))
					assert.deepEqual(reading, readings[0], table.family)
				rows.push(`${VARIANT} engine ${table.family}: three equal faces`)
				console.info(
					'Engine equality',
					JSON.stringify({ variant: VARIANT, family: table.family, faces: readings.length }),
				)
			}
			proven.add('Matrix')
		} finally {
			console.info(
				'Paired engine duration',
				JSON.stringify({ variant: VARIANT, seconds: (performance.now() - began) / 1000 }),
			)
			await parkShowcasePointer()
		}
	}, 120_000)
	it('reads resolved values, Tailwind readings, the census, and contrast under its declared variant', async () => {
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
			expect(blocks.map(({ id }) => id)).toEqual(
				GROUPS.filter(({ id }) => id !== 'tailwindcss').flatMap((group) => [
					`group-${group.id}`,
					...SECTIONS.filter((section) => section.group === group.id).map(({ id }) => id),
				]),
			)
			for (const { value: face } of FACES) {
				await applyFace(face)
				const values = readTailwindSet(TAILWIND_READINGS)
				console.info(
					'Journey Tailwind readings',
					JSON.stringify({ variant: VARIANT, face, values }),
				)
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
					console.info(
						'Face census',
						JSON.stringify({ variant: VARIANT, face, undeclared: census.undeclared }),
					)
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
			}
			await applyFace('bootstrap')
			await waitForPaint()

			const sticky = requireValue(document.querySelector<HTMLElement>('.sticky-lg-top'))
			const height = page.getByRole('banner').element().getBoundingClientRect().height
			expect([...sticky.style]).toEqual(['top', 'max-height'])
			expect(sticky.style.top).toBe(`${height}px`)
			expect(readStyle(sticky, 'max-height')).toBe(`${innerHeight - height}px`)
			expect(extractStyles(document.body)).toEqual([sticky.outerHTML])
			const escapes = buildEscapes('veneer-bootstrap')
			mount(escapes.root)
			try {
				expect(extractStyles(document.body)).toEqual([
					sticky.outerHTML,
					escapes.inline.outerHTML,
					escapes.embedded.outerHTML,
					escapes.permitted.outerHTML,
				])
			} finally {
				escapes.root.remove()
			}

			await applyFace('tailwindcss')
			await openContents()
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
	// Open-state scoping bounds repeated style reads while retaining nodes created only by the engine.
	it.each(JOURNEY_PLACEMENTS.preservation.filter(({ variant }) => variant === VARIANT))(
		'attributes every component departure of the tailwindcss face to a declared cause other than preflight at $width px',
		async ({ width }) => {
			const started = performance.now()
			const failures: string[] = []
			const mapped = mapTokenSheet(liftedBootstrap, readTokenRecord(tokenRecord), 'band')
			try {
				for (const theme of ['light', 'dark']) {
					for (const state of [
						'closed',
						'tooltip',
						'popover',
						'dropdown',
						'modal',
						'offcanvas',
						'toast',
					]) {
						const reading = {
							...requireValue(VARIANTS.find(({ name }) => name === theme + '-1280')),
							name: theme + '-' + width,
							width,
						}
						const measured = performance.now()
						await buildJourney(reading, true)
						const scenario =
							state === 'closed'
								? undefined
								: requireValue(
										requireValue(
											COMPONENT_TABLES.find(({ family }) => family === state),
										).scenarios.find(
											({ transition }) =>
												transition.from !== transition.to &&
												['shown', 'expanded=true'].includes(transition.to) &&
												(state !== 'tooltip' || transition.event === 'focus'),
										),
									)
						const context =
							scenario === undefined ? undefined : await buildComponent(scenario, reading)
						if (scenario !== undefined && context !== undefined) {
							await scenario.arrange(context, scenario.transition.from)
							await scenario.act(context, scenario.transition.event)
							await scenario.assert(context, scenario.transition.to)
						}
						const trigger =
							context === undefined
								? undefined
								: requireValue(
										context.buttons?.get(
											state === 'toast' ? requireValue(context.opener) : context.control,
										),
									)
						// Static specimens share roles and names; only the engine's bound panel belongs to this state.
						const panels =
							state === 'closed'
								? []
								: state === 'tooltip' || state === 'popover' || state === 'toast'
									? [
											requireValue(
												document.getElementById(
													requireValue(
														requireValue(trigger).getAttribute(
															state === 'toast' ? 'aria-controls' : 'aria-describedby',
														),
													),
												),
											),
										]
									: document.querySelectorAll(
											state === 'dropdown'
												? '.dropdown-menu.show[data-popper-placement]'
												: `.${state}.show[aria-modal="true"]`,
										)
						expect(panels).toHaveLength(state === 'closed' ? 0 : 1)
						const panel = panels[0]
						const backdrops =
							state === 'modal'
								? document.body.querySelectorAll(':scope > div.modal-backdrop.fade.show')
								: state === 'offcanvas'
									? requireValue(requireValue(panel).parentElement).querySelectorAll(
											':scope > div.offcanvas-backdrop.fade.show',
										)
									: []
						expect(backdrops).toHaveLength(state === 'modal' || state === 'offcanvas' ? 1 : 0)
						const headers =
							state === 'popover' ? requireValue(panel).querySelectorAll('h3.popover-header') : []
						expect(headers).toHaveLength(state === 'popover' ? 1 : 0)
						await parkShowcasePointer()
						try {
							await waitForCondition(
								'no engine tip panel outside the bound state remains',
								() => readStrayTipPanels(panel).length === 0,
								COMPONENT_WAIT,
							)
						} catch (cause) {
							throw new Error(
								`Engine tip panels outside the bound state remain: ${readStrayTipPanels(panel)
									.map((stray) => `id=${stray.id} class=${stray.classList.value}`)
									.join('; ')}`,
								{ cause },
							)
						}
						const lifted = new CSSStyleSheet()
						lifted.replaceSync(liftedBootstrap)
						const populationSheet = new CSSStyleSheet()
						populationSheet.replaceSync(tunedBootstrap)
						const parsed = await readPartitionRules([populationSheet])
						const collected = collectComponentSignatures(
							document.body,
							collectNames(CLASS_NAMES.bootstrap.components),
							requireValue(parsed.get(populationSheet)),
						)
						const main = page.getByRole('main').element()
						const signatures = collected
							.map(({ key, elements }) => ({
								key,
								elements: elements.filter((element) =>
									state === 'closed'
										? main.contains(element)
										: element === trigger ||
											panel?.contains(element) === true ||
											[...backdrops].includes(element),
								),
							}))
							.filter(({ elements }) => elements.length > 0)
						const excluded =
							collected.flatMap(({ elements }) => elements).length -
							signatures.flatMap(({ elements }) => elements).length
						expect(signatures.length).toBeGreaterThan(0)
						const population = signatures.flatMap(({ elements }) => elements)
						for (const backdrop of backdrops) expect(population).toContain(backdrop)
						const readers = new Set(signatures.map(({ elements }) => requireValue(elements[0])))
						for (const element of [...readers]) {
							for (
								let ancestor = element.parentElement;
								ancestor !== null;
								ancestor = ancestor.parentElement
							)
								readers.add(ancestor)
						}
						const ordered = [...readers]
						const baselineSheet = requireValue(document.getElementById('veneer-bootstrap'))
						const originalBaseline = baselineSheet.textContent
						baselineSheet.textContent = mapped
						const surfaces = new Map<string, ComponentSurface>()
						for (const face of ['bootstrap', 'tailwindcss'] as const) {
							if (state === 'closed') await applyFace(face)
							else {
								// Keep the same open panel while measuring sheets; overlays make the face buttons unreachable.
								baselineSheet.textContent = face === 'bootstrap' ? mapped : recipe
							}
							// Smooth scrolling would keep scheduling placement corrections after the frame wait.
							window.scrollTo({ left: 0, top: 0, behavior: 'instant' })
							await settleShowcaseScroll()
							await waitForPaint()
							// Placement has no settle signal. Its resize observer can queue a correction for the next frame.
							await waitForDelay()
							await waitForPaint()
							await waitForDelay()
							const animations = document
								.getAnimations()
								.filter((animation) => animation.playState === 'running')
							for (const animation of animations) {
								animation.pause()
								animation.currentTime = 0
							}
							try {
								const boxes = new Set<Element>()
								const text = new Set<Element>()
								for (const element of population) {
									const box = element.getBoundingClientRect()
									if (element.getClientRects().length > 0 && box.width > 0 && box.height > 0)
										boxes.add(element)
									if (
										element instanceof HTMLElement &&
										element.checkVisibility() &&
										element.innerText.trim() !== ''
									)
										text.add(element)
								}
								for (const backdrop of backdrops) {
									expect(ordered).toContain(backdrop)
									for (const property of ['position', 'background-color', 'color', 'opacity'])
										expect(readLonghands(backdrop).get(property)).toBeTruthy()
								}
								surfaces.set(face, {
									boxes,
									text,
									values: new Map(ordered.map((element) => [element, readLonghands(element)])),
								})
							} finally {
								for (const animation of animations) animation.play()
							}
						}
						if (state === 'closed') baselineSheet.textContent = originalBaseline
						const before = requireValue(surfaces.get('bootstrap'))
						const after = requireValue(surfaces.get('tailwindcss'))
						const served =
							state === 'closed'
								? requireValue(document.getElementById('veneer-tailwindcss'))
								: baselineSheet
						if (!(served instanceof HTMLStyleElement))
							throw new Error('The recipe is not a style element')
						const options = {
							sheets: [requireValue(served.sheet)],
							lifted,
							shared: new Set(SHARED_UTILITIES),
							tailwind: TAILWIND_CLASSES,
						}
						const index = collectPreservationIndex(signatures, [...options.sheets, options.lifted])
						const result = collectComponentPreservation(signatures, before, after, {
							...options,
							index,
						})
						const copies = collectCurationCopies(
							signatures,
							result.departures,
							requireValue(served.sheet),
						)
						const admitted = result.departures.filter(({ cause }) => cause === 'admitted')
						const rejected = result.departures.filter(
							({ cause }) => cause === 'preflight' || cause === 'unattributed',
						)
						const expected = ['dl.row', 'dd.col-sm-9', 'dd.col-sm-8'].map(
							(element) => `${element} margin-bottom`,
						)
						const observed = admitted.map(
							(departure) =>
								`${departure.element}.${departure.classes.join('.')} ${departure.longhand}`,
						)
						const missing =
							state === 'closed' ? expected.filter((key) => !observed.includes(key)) : []
						const summary = {
							width,
							theme,
							state,
							elements: population.length,
							signatures: signatures.length,
							boxes: before.boxes.size,
							excluded,
							causes: result.causes,
							copies: { tested: copies.tested, hits: copies.hits.length },
							exclusions: result.exclusions,
							propagated: result.propagated,
							lost: result.lost.length,
							missing: missing.length,
							undeclared: [
								...new Set(
									(state === 'closed'
										? [main]
										: [requireValue(trigger), requireValue(panel)]
									).flatMap((root) => readCensus(root).undeclared),
								),
							].sort(),
						}
						console.info('Component preservation', JSON.stringify(summary))
						console.info(
							'Component preservation state duration',
							JSON.stringify({
								width,
								theme,
								state,
								seconds: (performance.now() - measured) / 1000,
							}),
						)
						rows.push(
							reading.name + ' ' + state + ' component preservation: ' + JSON.stringify(summary),
						)
						failures.push(
							...rejected.map((departure) => JSON.stringify({ width, theme, state, ...departure })),
							...result.lost.map((element) => `${width} lost box: ${element}`),
							...missing.map((key) => `${width} admitted departure no longer occurs: ${key}`),
						)
						expect(failures).toEqual([])
						if (scenario !== undefined && context !== undefined) {
							await scenario.assert(context, scenario.transition.to)
							baselineSheet.textContent = originalBaseline
						}
						if (theme !== 'light' || state !== 'closed') continue
						// Withheld utilities create the departures that these reader-removal controls must detect.
						baselineSheet.textContent = tunedBootstrap
						await applyFace('bootstrap')
						const controlBefore = {
							...before,
							values: new Map(ordered.map((element) => [element, readLonghands(element)])),
						}
						await applyFace('tailwindcss')
						baselineSheet.textContent = originalBaseline
						const readerResult = collectComponentPreservation(signatures, controlBefore, after, {
							...options,
							index,
						})

						console.info(
							'Component repaired causes',
							JSON.stringify({
								width,
								theme,
								state,
								wrapping: readerResult.departures.filter(
									({ longhand, cause }) => longhand === 'text-wrap-mode' && cause === 'inherited',
								).length,
								table: readerResult.departures.filter(
									({ longhand, cause }) => longhand === 'vertical-align' && cause === 'inherited',
								).length,
								logical: readerResult.departures
									.flatMap(({ logical }) => logical)
									.filter((name) => name.startsWith('overflow-')).length,
								coupling: readerResult.departures.filter(({ through }) =>
									through?.startsWith('overflow-'),
								).length,
							}),
						)
						const inherited = new Set(
							[...INHERITED_LONGHANDS].filter((name) =>
								/^(?:color|font-.+|line-height|letter-spacing|word-spacing|text-align|text-indent|text-transform|white-space|visibility|cursor|list-style-.+|quotes|tab-size)$/u.test(
									name,
								),
							),
						)
						const wrappingControl = collectComponentPreservation(signatures, controlBefore, after, {
							...options,
							index,
							inherited,
						})
						const wrappingRefusals = wrappingControl.departures.filter(
							({ longhand, cause }) => longhand === 'text-wrap-mode' && cause === 'unattributed',
						)
						expect(wrappingRefusals.length).toBeGreaterThan(0)
						expect(() => expect(wrappingRefusals).toEqual([])).toThrow('to deeply equal []')
						const overflowControl = collectComponentPreservation(signatures, controlBefore, after, {
							...options,
							index,
							coupled: false,
						})
						const overflowRefusals = overflowControl.departures.filter(
							({ longhand, cause }) =>
								['overflow-x', 'overflow-y'].includes(longhand) && cause === 'unattributed',
						)
						expect(new Set(overflowRefusals.map(({ longhand }) => longhand))).toEqual(
							new Set(['overflow-x', 'overflow-y']),
						)
						expect(() => expect(overflowRefusals).toEqual([])).toThrow('to deeply equal []')
						console.info(
							'Component reader controls',
							JSON.stringify({
								width,
								theme,
								state,
								wrapping: wrappingRefusals.length,
								overflow: overflowRefusals.length,
							}),
						)
						const witness = requireValue(
							resolveSpecimen("Bootstrap card on Tailwind's reset").querySelector('.card-title'),
						)
						const signature = requireValue(
							signatures.find(({ elements }) => elements.includes(witness)),
						)
						const original = served.textContent
						try {
							const stripped = new CSSStyleSheet()
							stripped.replaceSync(original ?? '')
							expect(stripCuration(stripped)).toBeGreaterThan(0)
							served.textContent = [...stripped.cssRules].map((rule) => rule.cssText).join('\n')
							await waitForPaint()
							const control = collectComponentPreservation(
								[signature],
								controlBefore,
								{
									...after,
									values: new Map([
										...after.values,
										[
											requireValue(signature.elements[0]),
											readLonghands(requireValue(signature.elements[0])),
										],
									]),
								},
								{ ...options, sheets: [requireValue(served.sheet)] },
							)
							console.info(
								'Component control stripped curation',
								JSON.stringify({ width, theme, state, causes: control.causes }),
							)
							expect(control.departures.some(({ cause }) => cause === 'preflight')).toBe(true)
							expect(() =>
								expect(
									control.departures.filter(
										({ cause }) => cause === 'preflight' || cause === 'unattributed',
									),
								).toEqual([]),
							).toThrow('to deeply equal []')
						} finally {
							served.textContent = original
						}
						const header = requireValue(document.querySelector('h6.dropdown-header'))
						const headerSignature = requireValue(
							signatures.find(({ elements }) => elements.includes(header)),
						)
						try {
							served.textContent = original + '\n@layer base { h6 { font-weight: 300 } }'
							await waitForPaint()
							const control = collectComponentPreservation(
								[headerSignature],
								controlBefore,
								{
									...after,
									values: new Map([
										...after.values,
										[
											requireValue(headerSignature.elements[0]),
											readLonghands(requireValue(headerSignature.elements[0])),
										],
									]),
								},
								{ ...options, sheets: [requireValue(served.sheet)] },
							)
							console.info(
								'Component control preserved curation',
								JSON.stringify({ width, theme, state, causes: control.causes }),
							)
							expect(control.departures).toEqual([])
						} finally {
							served.textContent = original
						}
						const paragraph = requireValue(
							resolveSpecimen("Bootstrap card on Tailwind's reset").querySelector('p.card-text'),
						)
						const paragraphSignature = requireValue(
							signatures.find(({ elements }) => elements.includes(paragraph)),
						)
						const carrier = requireValue(paragraphSignature.elements[0])
						const baseline = requireValue(controlBefore.values.get(carrier))
						expect(carrier).toBeInstanceOf(HTMLElement)
						if (!(carrier instanceof HTMLElement))
							throw new Error('The carrier has no rendered text')
						expect(carrier.checkVisibility()).toBe(true)
						expect(carrier.innerText.trim()).not.toBe('')
						expect(controlBefore.text.has(carrier) && after.text.has(carrier)).toBe(true)
						expect(
							scanSheetRules(lifted).filter(
								({ rule }) =>
									rule instanceof CSSStyleRule &&
									carrier.matches(rule.selectorText) &&
									rule.style.getPropertyValue('word-spacing') !== '',
							),
						).toEqual([])
						try {
							served.textContent = original + '\n@layer base { p { word-spacing: 0.25em } }'
							await waitForPaint()
							const changed = readLonghands(carrier)
							expect(matchesLayoutDeparture('word-spacing')).toBe(false)
							expect(matchesTypographyDeparture('word-spacing', baseline, changed)).toBe(false)
							expect(matchesInvisibleDeparture('word-spacing', baseline, changed)).toBe(false)
							expect(matchesExcludedDeparture('word-spacing')).toBe(false)
							expect(
								resolveDepartureExclusion('word-spacing', baseline, changed, true),
							).toBeUndefined()
							const control = collectComponentPreservation(
								[paragraphSignature],
								controlBefore,
								{ ...after, values: new Map([...after.values, [carrier, changed]]) },
								{ ...options, sheets: [requireValue(served.sheet)] },
							)
							console.info(
								'Component control planted preflight',
								JSON.stringify({ width, theme, state, causes: control.causes }),
							)
							expect(control.departures).toContainEqual(
								expect.objectContaining({ longhand: 'word-spacing', cause: 'preflight' }),
							)
							expect(() =>
								expect(
									control.departures.filter(
										({ cause }) => cause === 'preflight' || cause === 'unattributed',
									),
								).toEqual([]),
							).toThrow('to deeply equal []')
						} finally {
							served.textContent = original
						}
					}
				}
			} finally {
				console.info(
					'Component preservation duration',
					JSON.stringify({
						width,
						host: VARIANT,
						seconds: (performance.now() - started) / 1000,
					}),
				)
				await parkShowcasePointer()
				await page.viewport(OWN.width, OWN.height)
			}
		},
		// Rule R7: slowest 101,851.9 ms (1280 px, task75-u9-journey-accept) times 1.1637, rounded
		// up to a second, plus 5,000 is 124,000 ms, below this bound.
		300_000,
	)
	// Each half reads the light theme at its own width; JOURNEY_PLACEMENTS names its host project.
	it.each(JOURNEY_PLACEMENTS.partition.filter(({ variant }) => variant === VARIANT))(
		'partitions the shared names under the three faces at $width px',
		async ({ width }) => {
			const reading = {
				...requireValue(VARIANTS.find(({ name }) => name === 'light-1280')),
				name: `light-${width}`,
				width,
			}
			const started = performance.now()
			try {
				await buildJourney(reading, true)
				const built = requireValue(document.getElementById('veneer-bootstrap')).textContent ?? ''
				const bootstrap = new CSSStyleSheet()
				bootstrap.replaceSync(built)
				const tailwind = new CSSStyleSheet()
				tailwind.replaceSync(unexcluded)
				const tuned = new CSSStyleSheet()
				tuned.replaceSync(recipe)
				const elements = [...document.body.querySelectorAll('[class]')].filter((element) =>
					[...element.classList].some((name) => shared.includes(name)),
				)
				const groups = new Map<string, Element[]>()
				for (const element of elements) {
					const key = JSON.stringify([
						element.localName,
						[...element.classList].sort(),
						element.closest('[data-bs-theme]')?.getAttribute('data-bs-theme'),
						element.matches(':open'),
					])
					const population = groups.get(key) ?? []
					population.push(element)
					groups.set(key, population)
				}
				const signatures = [...groups].map(([key, population]) => ({
					key,
					element: requireValue(population[0]),
					count: population.length,
				}))
				rows.push(
					reading.name +
						' signature coverage: ' +
						JSON.stringify(signatures.map(({ key, count }) => ({ key, count }))),
				)
				const names = [...new Set(elements.flatMap((element) => [...element.classList]))].filter(
					(name) => shared.includes(name),
				)
				const references = new Map(
					readClassLonghands(names, [width], [unexcluded]).map((row) => [row.name, row.values]),
				)
				const variables = new Set<string>()
				for (const { rule } of scanSheetRules(bootstrap)) {
					if (!(rule instanceof CSSStyleRule)) continue
					for (const property of rule.style) {
						if (!property.startsWith('border-')) continue
						const value =
							rule.style.getPropertyValue(property) ||
							rule.style.getPropertyValue(property.replace(/-(width|style|color)$/, '')) ||
							rule.style.getPropertyValue('border')
						for (const match of value.matchAll(/var\(\s*(--[\w-]+)/g))
							variables.add(requireValue(match[1]))
					}
				}
				await applyFace('tailwindcss')
				const scales = readTokenScales()
				const options: PartitionOptions = {
					scales,
					bootstrap,
					tailwind,
					references,
					utilities: SHARED_UTILITIES,
					components: SHARED_COMPONENTS,
					rules: await readPartitionRules([bootstrap, tailwind, tuned]),
					faces: { unexcluded: [tailwind, bootstrap], tailwindcss: [tuned] },
				}
				const surfaces = new Map<Face, ReadonlyArray<ReadonlyMap<string, string>>>()
				for (const { value: face } of FACES) {
					await applyFace(face)
					surfaces.set(
						face,
						signatures.map(({ element }) => {
							const values = new Map(readLonghands(element))
							const computed = getComputedStyle(element)
							for (const variable of variables)
								values.set(variable, computed.getPropertyValue(variable))
							return values
						}),
					)
					console.info(
						'Partition population',
						JSON.stringify({
							variant: reading.name,
							host: VARIANT,
							width,
							face,
							elements: elements.length,
							signatures: signatures.length,
							names: names.length,
							utilities: names.filter((name) => SHARED_UTILITIES.includes(name)).length,
							components: names.filter((name) => SHARED_COMPONENTS.includes(name)).length,
						}),
					)
				}
				const subjects: readonly PartitionSubject[] = signatures.map(({ key, element }, index) => ({
					key,
					element,
					values: {
						bootstrap: requireValue(surfaces.get('bootstrap')?.[index]),
						unexcluded: requireValue(surfaces.get('unexcluded')?.[index]),
						tailwindcss: requireValue(surfaces.get('tailwindcss')?.[index]),
					},
				}))
				const memo: PartitionMemo = {
					rules: options.rules,
					matches: new WeakMap(),
				}
				const partition = collectPartition(subjects, { ...options, memo })
				console.info(
					'Partition',
					JSON.stringify({ variant: reading.name, host: VARIANT, width, ...partition }),
				)
				rows.push(reading.name + ' partition: ' + JSON.stringify(partition))
				expect(partition.violations).toEqual([])
				const unmapped = collectPartition(subjects, { ...options, memo, scales: undefined })
				const containers = subjects.filter(({ element }) => element.classList.contains('container'))
				expect(unmapped.violations).toEqual(
					width === 1280
						? containers.map(({ key }) => ({
								key,
								clause: 2,
								face: 'tailwindcss',
								winner: 'bootstrap',
								longhand: 'max-width',
								expected: '1140px',
								read: '1280px',
							}))
						: [],
				)
				console.info(
					'Partition unmapped control',
					JSON.stringify({ width, violations: unmapped.violations }),
				)
				const primary = requireValue(
					resolveSpecimen("Bootstrap card on Tailwind's reset").querySelector('.btn-primary'),
				)
				const tunedPrimary = readStyle(primary, 'background-color')
				await applyFace('bootstrap')
				const originalPrimary = readStyle(primary, 'background-color')
				expect(mapReading(primary, 'background-color', originalPrimary, scales)).toBe(tunedPrimary)
				expect(() => expect(originalPrimary).toBe(tunedPrimary)).toThrow('to be')
				console.info(
					'Primary map demonstration',
					JSON.stringify({ width, originalPrimary, tunedPrimary }),
				)
				const modal = requireValue(page.getByRole('main').element().querySelector('.modal-xl'))
				const originalModal = readStyle(modal, 'max-width')
				expect(originalModal).toBe(width === 1280 ? '1140px' : 'none')
				expect(mapReading(modal, 'max-width', originalModal, scales)).toBe(originalModal)
				await applyFace('tailwindcss')
				expect(readStyle(modal, 'max-width')).toBe(originalModal)
				console.info('Partition role control', JSON.stringify({ width, modal: originalModal }))
				await applyFace('tailwindcss')
				for (const [name, text, value] of [
					['planted name', '@layer utilities { .mt-3 { margin-top: 2px } }', '2px'],
					['withheld rule restored', '.mt-3 { margin-top: 1rem !important }', '16px'],
				] as const) {
					const control = adoptSheet(text)
					try {
						await waitForPaint()
						const targets = subjects.filter(({ element }) => element.classList.contains('mt-3'))
						const readings = targets.map((subject) => ({
							...subject,
							values: { ...subject.values, tailwindcss: readLonghands(subject.element) },
						}))
						expect(readings.map((subject) => subject.values.tailwindcss.get('margin-top'))).toEqual(
							targets.map(() => value),
						)
						const result = collectPartition(readings, { ...options, memo })
						const failed = new Set(
							result.violations
								.filter(({ clause, longhand }) => clause === 1 && longhand === 'margin-top')
								.map(({ key }) => key),
						)
						expect(failed).toEqual(new Set(targets.map(({ key }) => key)))
						expect(failed.size).toBeGreaterThan(0)
						console.info(
							'Partition control',
							JSON.stringify({
								width,
								name,
								expected: targets.length,
								failed: failed.size,
								value,
							}),
						)
					} finally {
						control.release()
					}
				}
				const inverse = collectPartition(
					subjects.map((subject) => ({
						...subject,
						values: { ...subject.values, tailwindcss: subject.values.unexcluded },
					})),
					{ ...options, memo },
				)
				expect(
					inverse.violations.some(
						({ clause, longhand }) => clause === 1 && longhand === 'margin-top',
					),
				).toBe(true)
				console.info(
					'Partition control',
					JSON.stringify({ width, name: 'unexcluded', violations: inverse.violations.length }),
				)
				const witness = requireValue(document.querySelector('#tailwindcss .card-title'))
				const before = readStyle(witness, 'font-weight')
				expect(before).toBe('500')
				const served = requireValue(document.getElementById('veneer-tailwindcss'))
				if (!(served instanceof HTMLStyleElement))
					throw new Error('The recipe is not a style element')
				const servedSheet = requireValue(served.sheet)
				const stripped = adoptSheet(recipe)
				try {
					servedSheet.disabled = true
					const removed = stripCuration(stripped.sheet)
					expect(removed).toBeGreaterThan(0)
					await waitForPaint()
					const after = readStyle(witness, 'font-weight')
					expect(after).not.toBe(before)
					console.info(
						'Partition control',
						JSON.stringify({ width, name: 'stripped curation', removed, before, after }),
					)
				} finally {
					servedSheet.disabled = false
					stripped.release()
				}
				expect(readStyle(witness, 'font-weight')).toBe(before)
				expect(
					collectPartition(
						subjects
							.filter(({ element }) => element.classList.contains('mt-3'))
							.map((subject) => ({
								...subject,
								values: { ...subject.values, tailwindcss: readLonghands(subject.element) },
							})),
						{ ...options, memo },
					).violations,
				).toEqual([])
			} finally {
				console.info(
					'Partition duration',
					JSON.stringify({
						variant: reading.name,
						host: VARIANT,
						seconds: (performance.now() - started) / 1000,
					}),
				)
				await parkShowcasePointer()
				await page.viewport(OWN.width, OWN.height)
			}
		},
		300_000,
	)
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
			const started = performance.now()
			const timings: Array<{ readonly name: string; readonly started: number }> = []
			try {
				await buildJourney(OWN, false)
				const harness = createHarness({
					...table,
					build: (scenario) => {
						timings.push({ name: scenario.transition.name, started: performance.now() })
						return buildJourney(OWN, false)
					},
				})
				try {
					expect(harness.total).toBe(table.scenarios.length)
					expect(harness.root.getAttribute(STATECHART_ATTRIBUTES.total)).toBe(
						String(table.scenarios.length),
					)
					expect(harness.status).toBe('idle')
					const failures = await executeShowcaseHarness(harness)
					expect(collectShowcaseReferences()).toEqual([])
					assert.deepEqual(failures, [], failures.join('\n'))
					expect(harness.failures).toEqual([])
					expect(harness.status).toBe('passed')
					expect(harness.failed).toBe(0)
					expect(harness.passed).toBe(harness.total)
					expect(harness.root.getAttribute(STATECHART_ATTRIBUTES.status)).toBe('passed')
					expect(harness.root.getAttribute(STATECHART_ATTRIBUTES.passed)).toBe(
						String(table.scenarios.length),
					)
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
				console.info(
					'Header statechart',
					JSON.stringify({
						variant: VARIANT,
						family: table.family,
						total: harness.total,
						passed: harness.passed,
						rows: table.scenarios.map(({ transition }) => transition),
					}),
				)
				proven.add('Statechart')
			} finally {
				const ended = performance.now()
				console.info(
					'Statechart duration',
					JSON.stringify({
						variant: VARIANT,
						family: table.family,
						seconds: (ended - started) / 1000,
						rows: timings.map((row, index) => ({
							name: row.name,
							milliseconds: (timings[index + 1]?.started ?? ended) - row.started,
						})),
					}),
				)
				await parkShowcasePointer()
			}
		},
		// Rule R7: slowest 37,215.6 ms (face, task75-u9-journey-accept) times 1.1637, rounded up
		// to a second, plus 5,000 is 49,000 ms, below this bound.
		120_000,
	)

	it.each(
		COMPONENT_TABLES.filter((table) => table.variant === VARIANT).flatMap((table) =>
			(table.motion ? [true, false] : [true]).map((motion) => ({ ...table, motion })),
		),
	)(
		'drives the $family table through its controls with motion=$motion',
		async (table) => {
			const started = performance.now()
			const timings: Array<{ readonly name: string; readonly started: number }> = []
			try {
				await buildJourney(OWN, table.motion)
				const scenarios = guardShowcaseScenarios(table)
				const harness = createHarness({
					scenarios,
					build: (scenario) => {
						timings.push({ name: scenario.transition.name, started: performance.now() })
						return buildComponent(requireValue(scenarios.find((row) => row === scenario)), OWN)
					},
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
				const ended = performance.now()
				console.info(
					'Statechart duration',
					JSON.stringify({
						variant: VARIANT,
						family: table.family,
						motion: table.motion,
						seconds: (ended - started) / 1000,
						rows: timings.map((row, index) => ({
							name: row.name,
							milliseconds: (timings[index + 1]?.started ?? ended) - row.started,
						})),
					}),
				)
				await parkShowcasePointer()
			}
		},
		// Rule R7: 230,000 ms at 88 scenarios; slowest 73,352.0 ms (scrollspy-390 motion=true,
		// task75-u9-journey-final) times 1.1637, rounded up, plus 5,000 is 91,000 ms, below the bound.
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

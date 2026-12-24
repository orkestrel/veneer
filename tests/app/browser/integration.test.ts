import { frameFigure, readPriceFeedback, readPageHeaders } from '../../setupBrowser.js'
import type { CensusResult, JournalStep } from '@orkestrel/test/browser'
import type { CapturePlacement, GeometryReading } from '../../setupBrowser.js'
import type { TestContext } from 'vitest'
import {
	buildCaptureDestinations,
	buildCaptureRun,
	buildCaptureTags,
	buildCaptureTest,
	collectCaptureAncestors,
	collectCaptureCases,
	matchesCaptureSelector,
	renderCaptureArtifact,
	requireCaptureCases,
} from '@orkestrel/capture'
import {
	STATECHART_ATTRIBUTES,
	requireValue,
	retryUntil,
	waitForCondition,
	waitForEvent,
	waitForText,
} from '@orkestrel/test'
import {
	CANVAS_COLOR,
	MEDIA_STAGE,
	buildCensus,
	buildContrast,
	buildEscapes,
	chooseAccessible,
	clickAccessible,
	clickAccessibleWithin,
	clickDisclosure,
	collectScrollRegions,
	createHarness,
	createJournal,
	createPortfolio,
	describeFocus,
	describeTree,
	expandCaptures,
	extractStyles,
	fillAccessible,
	hoverAccessible,
	isReachable,
	isRendered,
	matchesColor,
	mount,
	parkPointer,
	parseCSSColor,
	parseColor,
	pressKeys,
	readActiveElement,
	readCensus,
	readColorContrast,
	readContrast,
	readFocus,
	readHit,
	readName,
	readPage,
	readPerception,
	readProtocolPoint,
	readRefusal,
	readRole,
	readRootToken,
	readRows,
	readStates,
	readStyle,
	readText,
	readToken,
	readControlValue,
	releaseMedia,
	releaseTouch,
	removeDatabase,
	resolveAccessible,
	resolveAccessibleWithin,
	resolveFileInput,
	resolveRendered,
	sendFileDrag,
	sendProtocol,
	sendTouch,
	stageMedia,
	tapTouch,
	traverseAccessible,
	traverseAccessibleWithin,
	typeAccessible,
	waitForAnimations,
	waitForFrame,
	waitForStability,
	waitForState,
	walkFocus,
} from '@orkestrel/test/browser'
import { UNDECLARED_CLASS_NAMES, createVeneer } from '@src/browser'
import { ATTRIBUTE_NAMES, CLASS_NAMES, TOKEN_NAMES } from '@src/core'
import { commands, page, userEvent } from 'vitest/browser'
import { afterEach, assert, beforeEach, describe, expect, inject, it } from 'vitest'
import {
	BEHAVIORS,
	ENGINE_SECTION,
	FRAGMENTS,
	FULLSCREEN_STATUS,
	GROUPS,
	VERSIONS,
	PACK_STORAGE,
	PAGE_SECTIONS,
	PAGE_FRAGMENTS,
	PREFERENCES_DATABASE,
	SECTIONS,
	THEMES,
	TITLE,
} from '../../../app/browser/constants.js'
import { collectNames } from '../../../app/browser/helpers.js'
import { ICONS } from '../../../app/browser/templates.js'
import { Preferences } from '../../../app/browser/Preferences.js'
import {
	CAPTURE_SHARED,
	CAPTURE_TESTS,
	EXAMPLE_SOURCES,
	buildCaptureRules,
	buildCaptureScope,
	collectCaptureEmissions,
	readCaptureName,
	BOARD_INPUTS,
	BODY_BACKGROUNDS,
	COMPONENT_TABLES,
	COMPONENT_WAIT,
	DISABLED_SPECIMENS,
	DISPATCH_ORDERS,
	DOCUMENT_WIDTHS,
	FROZEN_CONTROLS,
	GEOMETRY_ARRIVALS,
	JOURNEY_PLACEMENTS,
	LEAKED_VALUES,
	PACK_BACKGROUNDS,
	PACK_LABEL,
	PACK_SCENARIOS,
	PANE_TERMS,
	REFERENCE_PROPERTIES,
	REFUSED_CONTROLS,
	THEME_LABELS,
	THEME_SCENARIOS,
	WORKING_EXAMPLES,
	buildPackedScreens,
	createRecordedPortfolio,
	deriveCaptureOwners,
	resolveRegistryOwner,
	resolveCapturePart,
	applyPack,
	applyTheme,
	buildComponent,
	buildContendedWorkspace,
	buildJourney,
	buildShowcase,
	buildUnreachableRefusal,
	clickContents,
	clickDialogControl,
	clickNavigationControl,
	collectAutocompleteFields,
	collectContrastSubjects,
	collectFrozenShowcase,
	collectMissingShowcaseClasses,
	collectOverlays,
	collectPageControls,
	collectPlaceholderSubjects,
	collectShowcaseControls,
	collectShowcaseReferences,
	collectShowcaseTabStops,
	collectStateMarks,
	collectTextSubjects,
	countDialogs,
	describePage,
	describeSubject,
	destroyShowcase,
	enterPage,
	enterShowcaseRegion,
	executeShowcaseHarness,
	guardShowcaseScenarios,
	holdPreferenceFixture,
	moveNativeDrag,
	observeShowcaseStability,
	openContents,
	openGoTo,
	openPreferenceFixture,
	parseTheme,
	placeShowcaseCapture,
	placeViewportCapture,
	readCDPField,
	readDestinations,
	readActiveMarks,
	readDisabledSpecimen,
	readFollowOffset,
	readFrozenShowcase,
	readLogEntries,
	readMarkContrast,
	readModeBackgrounds,
	readOpenGroups,
	readPack,
	readPackName,
	readReferenceIsolation,
	readRowKeys,
	readScrollspySelection,
	readSettingsSlot,
	readShellSheets,
	readShowcasePointer,
	readStageOverflow,
	readTheme,
	readTokenCatalog,
	releaseNativeDrag,
	releaseTouchDrag,
	resolveRelativeTime,
	sendPen,
	settleShowcaseScroll,
	startNativeDrag,
	traverseFocus,
	visitPackScreen,
	waitForPaint,
	writePreferenceFixture,
	matchesRingShadow,
} from '../../setupBrowser.js'
import { DRAG_EDGES, readSortMark } from '../../setupStyles.js'

const VARIANT = inject('variant')
const VARIANTS = inject('variants')
const CAPTURE = inject('capture')
const TAGS = inject('tags')
const SELECTION = inject('request')
const RULES = buildCaptureRules(GROUPS, {
	fragments: Object.keys(FRAGMENTS),
	pages: Object.keys(PAGE_FRAGMENTS),
	examples: EXAMPLE_SOURCES,
	shared: CAPTURE_SHARED,
	tests: CAPTURE_TESTS,
})
const SCOPE = buildCaptureScope(GROUPS)
const OWN = requireValue(VARIANTS.find(({ name }) => name === VARIANT))
const THEME = requireValue(parseTheme(VARIANT))
const PACKED = buildPackedScreens(GROUPS)
const PRICES_STATES: readonly string[] = Object.freeze([
	'prices-screen',
	'prices-editing',
	'prices-unsaved',
	'prices-invalid',
	'prices-duplicate',
	'prices-discard',
	'prices-saved',
	'prices-empty',
])
const PRICES_TASK = 'Update the price list'
const PRICES_UNSAVED = '[data-price-unsaved]'
const STATES: readonly string[] = Object.freeze([
	'arrival',
	'overview-entry',
	'modal-entry-closed',
	'focus-management-confirmation',
	'focus-management-hint',
	'focus-management-menus',
	'focus-management-popover',
	'focus-management-trap',
	'dropdowns-options',
	'dropdowns-context',
	'offcanvas-options',
	'carousel-options',
	'modal-options',
	'tooltips-options',
	'popovers-options',
	'tooltips-disabled',
	'popovers-disabled',
	'navs-tabs-current',
	'pagination-current',
	'navbar-current',
	'list-group-current',
	'editor-entry-closed',
	'contents-panel',
	'board',
	'settings-invalid',
	'records-empty',
	'settings-pending',
	'settings-canceled',
	'settings-conflict',
	'settings-reloaded',
	'settings-error',
	'settings-retried',
	'settings-recovery',
	'settings-recovered',
	...SECTIONS.map(({ id }) => id),
	'details-open',
	'details-nested',
	'accordion-nested',
	'flush-controls-focused',
	'flush-controls-changed',
	'reference-composition',
	'board-screen',
	'board-selection',
	'board-group-moved',
	'workspace-clean',
	'workspace-dirty',
	'workspace-saved',
	'workspace-search-match',
	'workspace-expanded',
	'workspace-long-name',
	'workspace-search-empty',
	'workspace-rename-collision',
	'workspace-remove-confirmation',
	'workspace-empty',
	'workspace-recovered',
	'workspace-failed',
	'card-editor-screen',
	'settings-screen',
	'records-screen',
	'records-selected',
	'records-reviewed',
	'records-undo',
	'records-details',
	...PRICES_STATES,
	'files-empty',
	'files-over',
	'files-selected',
	'files-rejected',
	'files-collapsed',
	'files-restored',
	'files-full',
	'form-controls-screen',
	'overlay-screen',
	'mail-screen',
	'mail-reader',
	'mail-archived',
	'mail-empty',
	'mail-compose-invalid',
	'mail-compose-suggestions',
	'mail-compose-focus',
	'article-comparison',
	'dispatch-screen',
	'dispatch-shipments',
	'dispatch-menu',
	'dispatch-undo',
	'accounts-screen',
	'accounts-detail',
	'accounts-editor-invalid',
	'accounts-saved',
	'launch-screen',
	'launch-annual',
	'launch-contact-sent',
	'article-screen',
	'article-handover',
	'article-copied',
	'article-end',
	'sign-in-screen',
	'sign-in-invalid',
	'sign-in-refused',
	'sign-in-accepted',
	'sign-in-created',
	'go-to-open',
	'go-to-filtered',
	'go-to-empty',
	'go-to-recent',
	'overview-stack',
	'page-footer',
	'contents-current',
	'contents-filtered',
	'contents-empty',
	'reference-anchor',
	'autocomplete-open',
	'autocomplete-folded',
	'log-tail-reading',
	'log-tail-streamed',
	'clear-button-filled',
	'clear-button-empty',
	'remote-suggestions-loading',
	'remote-suggestions-aborted',
	'remote-suggestions-results',
	'remote-suggestions-empty',
	'combobox-open',
	'combobox-refused',
	'combobox-grouped',
	'tags-input-open',
	'tags-input-committed',
	'tags-input-duplicate',
	'tree-expanded',
	'tree-lazy-loaded',
	'tree-lazy-failed',
	'tree-reordered',
	'tags-input-maximum',
	'tags-input-listed',
	'command-palette-recent',
	'clear-button-combobox',
	'clear-button-guard',
	'form-state-invalid',
	'data-tables-selected',
	'sortable-list-roles',
	'command-palette-open',
	'toast-queue-ready',
	'toast-queue-dialog',
	'toast-queue-queued',
	'toast-queue-alert',
	'toast-queue-refused',
	'board-runs-open',
	'focus-ring-focused',
	'borders-scrolled',
	'clipboard-copy-copied',
	'clipboard-copy-unavailable',
	'wake-lock-held',
	'wake-lock-refused',
	'fullscreen-refused',
	'data-tables-ascending',
	'data-tables-descending',
	'data-tables-restored',
	'sortable-list-dragging',
	'sortable-list-emptied',
	'visually-hidden-skip-focused',
	'visually-hidden-specimen-focused',
	'form-state-dirty',
	'javascript-disclosure',
	'javascript-overlays',
	'javascript-motion',
	'suggestion-lists-rest',
	'suggestion-lists-matched',
	'suggestion-lists-tall',
	'suggestion-lists-flipped',
	'suggestion-lists-large',
	'suggestion-lists-source',
	'status-dots-rest',
	'avatars-rest',
	'scrollspy-rest',
	'scrollspy-end',
	'breakpoints-rest',
	'splitter-rest',
	'splitter-resizing',
	'splitter-collapsed',
	'splitter-vertical',
	'splitter-disabled',
	'reboot-rest',
	'reboot-invalid',
	'file-drop-rest',
	'file-drop-over',
	'file-drop-accepted',
	'file-drop-refused',
	'file-drop-attached',
	'file-drop-submitted',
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
	...PACKED.map(({ state }) => state),
])
const observed: CapturePlacement[] = []
const DIRECTORY = inject('directory')
const RECORD = inject('record')
const PORTFOLIO = createRecordedPortfolio(
	createPortfolio({
		states: STATES,
		variants: VARIANTS,
		variant: VARIANT,
		directory: DIRECTORY,
		scope: SCOPE,
		enabled: CAPTURE && (SELECTION?.state === undefined || STATES.includes(SELECTION.state)),
		...(SELECTION?.state !== undefined && STATES.includes(SELECTION.state)
			? { state: SELECTION.state }
			: {}),
	}),
	observed,
)
const DRAWER_PORTFOLIO =
	OWN.width === 390
		? createRecordedPortfolio(
				createPortfolio({
					states: ['contents-first-focused'],
					variants: VARIANTS.filter(({ width }) => width === 390),
					variant: VARIANT,
					directory: DIRECTORY,
					scope: SCOPE,
					enabled:
						CAPTURE &&
						(SELECTION?.state === undefined || SELECTION.state === 'contents-first-focused'),
					...(SELECTION?.state === 'contents-first-focused' ? { state: SELECTION.state } : {}),
				}),
				observed,
			)
		: undefined
const caseStart = { count: 0, placed: new Set<string>(), primaryPaths: 0, drawerPaths: 0 }
const ARTICLE_CONTENTS = { navigation: 'In this article' }
const FAMILIES: ReadonlySet<string> = new Set([
	'Journey',
	'Transport',
	'Refusal',
	...(VARIANTS.length > 1 ? ['Matrix'] : []),
	'Statechart',
	...(CAPTURE ? ['Capture'] : []),
])
const ICON_TOKENS: readonly string[] = Object.keys(ICONS).map((name) => `bi-${name}`)
const REGISTRY: readonly string[] = collectNames(CLASS_NAMES)

const JOURNAL = createJournal()
const proven = new Set<string>()
const placed = new Set<string>()
const rows: string[] = []
const geometryReadings = new Map<string, GeometryReading>()
const packedContributors = new Set<string>()
const workingContributions = new Map<string, readonly JournalStep[]>()
const referenceVisited = new Set<string>()
const referenceCensus = new Map<string, readonly [contents: CensusResult, section: CensusResult]>()

for (const declaredVariant of [
	...Object.values(JOURNEY_PLACEMENTS)
		.flat()
		.flatMap((placement) => (typeof placement === 'string' ? [placement] : placement.variants)),
	...COMPONENT_TABLES.map(({ variant }) => variant),
]) {
	if (!VARIANTS.some(({ name }) => name === declaredVariant))
		throw new Error(`Undeclared table variant: ${declaredVariant}`)
}

// Vitest parses an object pattern here; the lint gate requires a nonempty one.
it.beforeAll(async ({ constructor: _constructor }, file) => {
	requireCaptureCases(collectCaptureCases(file), RULES, SELECTION)
	JOURNAL.start()
	if (!CAPTURE) assert.deepEqual(await commands.readCaptureFrames(), [])
	return () => JOURNAL.stop()
})

// Below lg the page panes fold into drawers, which a press on the named button opens or closes.
const VIEWS_PRESSES: readonly string[] = OWN.width < 992 ? ['Views'] : []
const FOLDERS_PRESSES: readonly string[] = OWN.width < 992 ? ['Folders'] : []
const CONTENTS_PRESSES: readonly string[] = OWN.width < 992 ? ['Close contents'] : []
const FILTERS_PRESSES: readonly string[] = OWN.width < 768 ? ['Filters'] : []
// A pane is framed as an inline section from lg and as the viewport its drawer covers below it.
const PANE_FRAME = OWN.width < 992 ? 'view' : 'place'
// Phone-only cases register on the 390 px variants alone.
const PHONES = VARIANTS.filter(({ name, width }) => name === VARIANT && width === 390)
const CAPTURE_NOTES: readonly string[] = CAPTURE
	? [`tmp/captures/states/visually-hidden-specimen-focused--${VARIANT}.txt`]
	: []

// Bootstrap places each case's states; One Half repeats the readings and proves the theme holds.
const LOOKS = Object.freeze([
	Object.freeze({
		name: 'Bootstrap',
		packed: false,
		place: async (state: string) => {
			await placeShowcaseCapture(PORTFOLIO, state, CAPTURE)
			placed.add(state)
		},
		view: async (state: string) => {
			await placeViewportCapture(PORTFOLIO, state, CAPTURE)
			placed.add(state)
		},
		outline: (title: string) => {
			JOURNAL.record('observe', `${title} page accessibility and focus order`, describePage())
		},
	}),
	Object.freeze({
		name: 'One Half',
		packed: true,
		place: async (state: string) => {
			assert.equal(document.documentElement.getAttribute('data-vn-theme'), 'one-half', state)
		},
		view: async (state: string) => {
			assert.equal(document.documentElement.getAttribute('data-vn-theme'), 'one-half', state)
		},
		outline: (title: string) => {
			assert.equal(document.documentElement.getAttribute('data-vn-theme'), 'one-half', title)
		},
	}),
])

// Each page's session holds one change a person makes, which a remount resets.
const PAGE_SESSIONS = Object.freeze({
	dispatch: Object.freeze({
		change: async () => {
			await page.getByRole('combobox', { name: 'Period', exact: true }).selectOptions('week')
			await waitForText(
				'Dispatch changes its reporting period',
				() => readPerception('Dispatch figures'),
				"Showing this week's figures.",
				{ exact: true },
			)
		},
		retained: () => assert.equal(readControlValue('combobox', 'Period'), 'week'),
		reset: () => assert.equal(readControlValue('combobox', 'Period'), 'today'),
	}),
	mail: Object.freeze({
		change: async () => {
			await typeAccessible('Search mail', 'customs')
			assert.include(readPerception('Search results'), 'customs')
		},
		retained: () => assert.equal(readControlValue('searchbox', 'Search mail'), 'customs'),
		reset: () => {
			assert.equal(readControlValue('searchbox', 'Search mail'), '')
			assert.equal(readPerception('Search results'), '6 messages in Inbox, 4 unread.')
		},
	}),
	accounts: Object.freeze({
		change: async () => {
			await typeAccessible('Find account', 'north')
			await waitForText(
				'Accounts filters the session',
				() => readPerception('Accounts status'),
				'1 of 12 accounts match these filters.',
				{ exact: true },
			)
		},
		retained: () => assert.equal(readControlValue('searchbox', 'Find account'), 'north'),
		reset: () => {
			assert.equal(readControlValue('searchbox', 'Find account'), '')
			assert.equal(readPerception('Accounts status'), '12 accounts, no filters set.')
		},
	}),
	launch: Object.freeze({
		change: async () => {
			await clickAccessible('switch', 'Bill annually (two months free)')
			assert.include(
				readStates(resolveRendered('switch', 'Bill annually (two months free)')),
				'checked',
			)
		},
		retained: () =>
			assert.include(
				readStates(resolveRendered('switch', 'Bill annually (two months free)')),
				'checked',
			),
		reset: () =>
			assert.notInclude(
				readStates(resolveRendered('switch', 'Bill annually (two months free)')),
				'checked',
			),
	}),
	'sign-in': Object.freeze({
		change: async () => {
			await clickAccessible('button', 'Fill')
			await clickAccessible('button', 'Sign in')
			await waitForCondition(
				'Sign in accepts the sample account',
				() => readRefusal('button', 'Sign out') === undefined,
			)
		},
		retained: () => assert.isUndefined(readRefusal('button', 'Sign out')),
		reset: () =>
			assert.equal(
				page.getByRole('button', { name: 'Sign out', exact: true }).elements().length,
				0,
			),
	}),
	article: Object.freeze({
		change: async () => {
			// The copied button carries its result as its own name for a moment, so the receipt is read
			// from the output that names the button.
			await clickAccessibleWithin('Timeline', 'button', 'Copy snippet')
			await waitForCondition(
				'Article remembers its local copy receipt',
				() =>
					readText(requireValue(document.querySelector('output[for="article-copy-snippet"]'))) ===
					'Copied',
			)
		},
		retained: () =>
			assert.equal(
				readText(requireValue(document.querySelector('output[for="article-copy-snippet"]'))),
				'Copied',
			),
		reset: () =>
			assert.equal(
				readText(requireValue(document.querySelector('output[for="article-copy-snippet"]'))),
				'',
			),
	}),
})
const PAGE_SESSION_ROWS = PAGE_SECTIONS.map((section) => ({
	...section,
	session: requireValue(new Map(Object.entries(PAGE_SESSIONS)).get(section.id)),
}))

// A disabled tab leaves both pointer hit testing and keyboard order, so a script click reaches it.
const DISABLED_ROUTES = Object.freeze({
	tab: Object.freeze({
		focus: async (trigger: HTMLElement) => {
			assert.equal(getComputedStyle(trigger).pointerEvents, 'none')
			assert.equal(trigger.tabIndex, -1)
		},
		press: async (trigger: HTMLElement) => trigger.click(),
	}),
	overlay: Object.freeze({
		focus: async (trigger: HTMLElement) => {
			await walkFocus((focused) => focused === trigger)
			assert.equal(trigger.tabIndex, 0)
			assert.equal(document.activeElement, trigger)
		},
		press: async () => pressKeys('{Enter}'),
	}),
	control: Object.freeze({
		focus: async (trigger: HTMLElement) => {
			trigger.focus()
			assert.equal(trigger.tabIndex, 0)
			assert.equal(document.activeElement, trigger)
		},
		press: async () => pressKeys('{Enter}'),
	}),
})

// Each row lists the presses that menu's own close options leave a person to make.
const OPTION_MENUS = Object.freeze([
	{ name: 'Defaults menu', reopens: ['Defaults menu'], closes: [] },
	{ name: 'Configuration menu', reopens: [], closes: [] },
	{ name: 'Attribute menu', reopens: ['Attribute menu'], closes: ['Attribute menu'] },
	{ name: 'Script menu', reopens: [], closes: ['Script menu'] },
])

// A phone picks the second contact by touch, and a wider screen picks it from the keyboard.
const CONTACT_ROUTE =
	OWN.width === 390
		? {
				pick: async (option: Element) => {
					try {
						await tapTouch(option, COMPONENT_WAIT)
					} finally {
						await releaseTouch()
					}
				},
			}
		: { pick: async (_option: Element) => pressKeys('{ArrowDown}{ArrowDown}{Enter}') }

const BOARD_ROUTES = Object.freeze({
	mouse: Object.freeze({
		drag: async (grip: Element, destination: Element) => {
			const target = destination.getBoundingClientRect()
			await userEvent.dragAndDrop(grip, destination, {
				targetPosition: { x: target.width / 2, y: target.height / 2 },
			})
		},
		release: releaseNativeDrag,
	}),
	touch: Object.freeze({
		drag: async (
			grip: Element,
			_destination: Element,
			path: ReadonlyArray<{ readonly x: number; readonly y: number }>,
		) => {
			const [start, ...points] = path
			await sendProtocol('Emulation.setTouchEmulationEnabled', {
				enabled: true,
				maxTouchPoints: 1,
			})
			await sendTouch('touchStart', grip, requireValue(start))
			for (const point of points) await sendTouch('touchMove', grip, point)
			await sendTouch('touchEnd')
		},
		release: releaseTouchDrag,
	}),
	pen: Object.freeze({
		drag: async (
			grip: Element,
			destination: Element,
			path: ReadonlyArray<{ readonly x: number; readonly y: number }>,
		) => {
			const [start, ...points] = path
			const target = destination.getBoundingClientRect()
			await sendPen('mousePressed', grip, requireValue(start))
			for (const point of points) await sendPen('mouseMoved', grip, point)
			await sendPen('mouseReleased', destination, { x: target.width / 2, y: target.height / 2 })
		},
		release: releaseNativeDrag,
	}),
})

const REMOVALS = Object.freeze([
	{ name: 'release-notes.txt', destination: 'accessibility-checklist.txt', states: [] },
	{ name: 'accessibility-checklist.txt', destination: 'handoff.txt', states: [] },
	{ name: 'handoff.txt', destination: 'New', states: ['workspace-empty'] },
])
const DOCUMENT_ROWS = DOCUMENT_WIDTHS.map((width) => ({
	width,
	states: width === OWN.width ? ['workspace-long-name'] : [],
}))
// The first sortable header stands for the table's sorted frames.
const SORT_ROWS = DISPATCH_ORDERS.map((order, index) => ({
	...order,
	frames:
		index === 0
			? {
					ascending: ['data-tables-ascending'],
					descending: ['data-tables-descending'],
					restored: ['data-tables-restored'],
				}
			: { ascending: [], descending: [], restored: [] },
}))

// Each descendant arrival frames what its entry names, so no capture repeats another state's frame.
const ENTRY_ARRIVALS = Object.freeze([
	Object.freeze({
		id: 'overview-title',
		owner: 'overview',
		heading: 'Bootstrap. Put to work.',
		title: 'Overview',
		state: 'overview-entry',
		rest: () => assert.include(readPerception('Plan a release'), 'Board ready.'),
		// The Overview region holds the landed heading and is shorter than the whole page.
		place: async (heading: Element) => {
			const frame = page
				.getByRole('region', { name: 'Bootstrap. Put to work.', exact: true })
				.element()
			assert.isTrue(frame.contains(heading))
			assert.isBelow(frame.getBoundingClientRect().height, document.documentElement.scrollHeight)
			await placeShowcaseCapture(PORTFOLIO, 'overview-entry', CAPTURE, frame)
		},
	}),
	Object.freeze({
		id: 'example-modal',
		owner: 'javascript',
		heading: 'JavaScript',
		title: 'JavaScript',
		state: 'modal-entry-closed',
		rest: () => {
			assert.isFalse(isRendered(requireValue(document.getElementById('example-modal'))))
			assert.equal(
				readRefusal('button', 'Close dialog'),
				'Interactive target "Close dialog" is not visible and focus-reachable',
			)
			assert.deepEqual(collectOverlays(), [])
		},
		// The Overlays figure holds the closed modal's opener and is not the whole section.
		place: async (_heading: Element) => {
			const frame = requireValue(document.getElementById('javascript-overlays'))
			assert.isTrue(
				frame.contains(requireValue(document.querySelector('[data-bs-target="#example-modal"]'))),
			)
			assert.notEqual(
				frame,
				page.getByRole('region', { name: 'JavaScript', exact: true }).element(),
			)
			await placeShowcaseCapture(PORTFOLIO, 'modal-entry-closed', CAPTURE, frame)
		},
	}),
	Object.freeze({
		id: 'board-editor',
		owner: 'board',
		heading: 'Plan a release',
		title: 'Board',
		state: 'editor-entry-closed',
		rest: () => {
			assert.isFalse(isRendered(requireValue(document.getElementById('board-editor'))))
			assert.equal(
				readRefusal('button', 'Close card editor'),
				'Interactive target "Close card editor" is not visible and focus-reachable',
			)
			assert.deepEqual(collectOverlays(), [])
		},
		// The entry frames the viewport the reader lands in, because a whole-page frame starts at the
		// page top and would repeat the `board-screen` frame of the same page.
		place: async (_heading: Element) => {
			assert.isAbove(document.documentElement.scrollHeight, innerHeight)
			await placeViewportCapture(PORTFOLIO, 'editor-entry-closed', CAPTURE)
		},
	}),
])

// Below lg the shell reaches the section search through the Contents dialog, and from lg through
// the Reference area.
const SHELL_ROUTES = [
	{
		drawn: true,
		opener: 'Contents',
		arrive: async () => {
			await waitForCondition(
				'the Contents opener announces expansion',
				() =>
					readStates(
						page.getByRole('button', { name: 'Contents', exact: true }).element(),
					).includes('expanded'),
				COMPONENT_WAIT,
			)
			const contents = page.getByRole('dialog', { name: 'Contents', exact: true }).element()
			assert.isTrue(isRendered(contents))
			assert.equal(contents.getAttribute('aria-modal'), 'true')
		},
	},
	{
		drawn: false,
		opener: 'Reference',
		arrive: async () =>
			waitForCondition(
				'Reference is active',
				() => document.title.includes('Reference'),
				COMPONENT_WAIT,
			),
	},
].filter(({ drawn }) => drawn === OWN.width < 992)

const CASE_HOOKS = Object.freeze({
	open: () => {
		caseStart.count = observed.length
		caseStart.placed = new Set(placed)
		caseStart.primaryPaths = PORTFOLIO.paths.length
		caseStart.drawerPaths = DRAWER_PORTFOLIO?.paths.length ?? 0
	},
	close: async ({ task }: TestContext) => {
		try {
			try {
				const observations = observed.slice(caseStart.count)
				assert.deepEqual(
					observations.map(({ state }) => state).sort(),
					[...(task.meta.states ?? [])].sort(),
					`${task.name}: observed states`,
				)
				const primary = observations.filter(
					({ portfolio }) => portfolio === PORTFOLIO || portfolio === DRAWER_PORTFOLIO,
				)
				assert.deepEqual(
					new Set([...placed].filter((state) => !caseStart.placed.has(state))),
					new Set(primary.map(({ state }) => state)),
					`${task.name}: placed delta`,
				)
				for (const observation of observations) {
					if (observation.state === 'files-reading') {
						assert.notStrictEqual(
							observation.portfolio,
							PORTFOLIO,
							`${task.name}: auxiliary portfolio`,
						)
						assert.notStrictEqual(observation.portfolio, DRAWER_PORTFOLIO)
						assert.equal(observation.variant, `${THEME}-320`)
						assert.deepEqual(observation.portfolio.files, [`files-reading--${THEME}-320.png`])
						assert.lengthOf(
							observation.portfolio.paths,
							CAPTURE && (SELECTION?.state === undefined || SELECTION.state === 'files-reading')
								? 1
								: 0,
						)
						for (const path of observation.portfolio.paths)
							assert.include(
								path.replaceAll('\\', '/'),
								`/files-focused/files-reading--${THEME}-320.png`,
							)
					} else {
						assert.strictEqual(
							observation.portfolio,
							observation.state === 'contents-first-focused' ? DRAWER_PORTFOLIO : PORTFOLIO,
							`${task.name}: ${observation.state} portfolio`,
						)
						assert.equal(observation.variant, VARIANT)
					}
				}
				const written = [
					...PORTFOLIO.paths.slice(caseStart.primaryPaths),
					...(DRAWER_PORTFOLIO?.paths.slice(caseStart.drawerPaths) ?? []),
				].map((path) => readCaptureName(path, DIRECTORY))
				assert.deepEqual(
					written.sort(),
					CAPTURE
						? [
								...expandCaptures(
									primary
										.map(({ state }) => state)
										.filter((state) => SELECTION?.state === undefined || state === SELECTION.state),
									[OWN],
									SCOPE,
								),
							].sort()
						: [],
					`${task.name}: written paths`,
				)
			} finally {
				destroyShowcase()
				if (document.documentElement.hasAttribute(MEDIA_STAGE)) await releaseMedia()
				history.replaceState(null, '', `${location.pathname}${location.search}`)
			}
		} finally {
			// The pack and scroll position must not leak into the next case.
			localStorage.removeItem(PACK_STORAGE)
			scrollTo({ left: 0, top: 0, behavior: 'instant' })
			await parkPointer()
			// Restore native page focus after a chooser before the next case uses provider input.
			await sendProtocol('Page.bringToFront')
		}
	},
})

describe('showcase transport', () => {
	beforeEach(CASE_HOOKS.open)
	afterEach(CASE_HOOKS.close)

	it(
		'rejects invalid Settings preferences and restores its saved device values',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'settings'),
				states: ['settings-invalid', 'settings-screen'],
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			const start = JOURNAL.steps.length
			await buildJourney(OWN, false)
			await clickContents('Settings')
			await waitForCondition(
				'preferences are loaded',
				() => !document.querySelector('#settings fieldset')?.hasAttribute('disabled'),
			)
			await page
				.getByRole('textbox', { name: 'Contact email (required)', exact: true })
				.fill('invalid')
			await clickAccessibleWithin('Workspace preferences', 'button', 'Save')
			expect(
				page
					.getByRole('textbox', { name: 'Contact email (required)', exact: true })
					.element()
					.getAttribute('aria-invalid'),
			).toBe('true')
			JOURNAL.record(
				'refuse',
				'Save invalid workspace preferences',
				readPerception('Check your preferences'),
			)
			const invalid = page
				.getByRole('region', { name: 'Workspace preferences', exact: true })
				.element()
			await waitForCondition(
				'invalid preferences focus the contact email',
				() => document.activeElement === resolveAccessible('textbox', 'Contact email (required)'),
				COMPONENT_WAIT,
			)
			JOURNAL.record('observe', 'Settings invalid accessibility', describeTree(invalid))
			JOURNAL.record('observe', 'Settings invalid focus order', describeFocus(invalid))
			await placeShowcaseCapture(PORTFOLIO, 'settings-invalid', CAPTURE)
			placed.add('settings-invalid')
			await page
				.getByRole('textbox', { name: 'Workspace display name (required)', exact: true })
				.fill('Release workspace')
			await page
				.getByRole('textbox', { name: 'Contact email (required)', exact: true })
				.fill('release@example.test')
			await clickAccessibleWithin('Workspace preferences', 'button', 'Save')
			await waitForCondition(
				'transaction completion is visible',
				() =>
					document.querySelector('[data-settings-status]')?.textContent === 'Saved on this device',
			)
			JOURNAL.record(
				'save',
				'Workspace preferences',
				requireValue(document.querySelector('[data-settings-status]')?.textContent),
			)
			const settings = page
				.getByRole('region', { name: 'Workspace preferences', exact: true })
				.element()
			JOURNAL.record('observe', 'Settings accessibility', describeTree(settings))
			JOURNAL.record('observe', 'Settings focus order', describeFocus(settings))
			await placeShowcaseCapture(PORTFOLIO, 'settings-screen', CAPTURE)
			placed.add('settings-screen')
			await buildJourney(OWN, false)
			await clickContents('Settings')
			await waitForCondition(
				'saved preferences survive a new app lifetime',
				() =>
					readControlValue('textbox', 'Workspace display name (required)') === 'Release workspace',
			)
			JOURNAL.record(
				'restore',
				'Workspace preferences after remount',
				readControlValue('textbox', 'Workspace display name (required)'),
			)
			proven.add('Transport')
			expect(readControlValue('textbox', 'Workspace display name (required)')).toBe(
				'Release workspace',
			)
			expect(placed).toContain('settings-invalid')
			for (const filename of expandCaptures(['settings-invalid'], [OWN]))
				expect(PORTFOLIO.files).toContain(`examples/${filename}`)

			const steps = JOURNAL.steps.slice(start)
			expect(steps).not.toHaveLength(0)
			expect(steps.map(({ action, trigger }) => [action, trigger])).toEqual(
				requireValue(WORKING_EXAMPLES.find((entry) => entry.id === 'settings')).steps,
			)
			for (const step of steps) expect(step.result.trim()).not.toBe('')
			workingContributions.set('settings', steps)
		},
	)

	// Singleton rows keep the literal guide title while assigning each row its own owner.
	for (const row of PAGE_SESSION_ROWS) {
		it.each([row])(
			"retains '$title' through navigation and resets its session while remembering both theme choices",
			buildCaptureTest(
				{
					owner: resolveRegistryOwner(GROUPS, row.id),
					variant: VARIANT,
					timeout: 60_000,
				},
				RULES,
			),
			async (section) => {
				await buildJourney(OWN, false, {}, true)
				await enterPage(section.title)
				await section.session.change()
				await enterPage(section.id === 'mail' ? 'Launch' : 'Mail')
				expect(document.title).not.toBe(`${section.title} · ${TITLE}`)
				await enterPage(section.title)
				section.session.retained()
				await applyPack(true)
				await buildShowcase()
				expect(readTheme()).toBe(THEME)
				expect(readPack()).toBe('one-half')
				await enterPage(section.title)
				section.session.reset()
				proven.add('Transport')
			},
		)
	}

	it(
		'transports Settings through pending and cancellation without discarding the current draft',
		buildCaptureTest(
			{
				states: ['settings-pending', 'settings-canceled'],
				owner: resolveRegistryOwner(GROUPS, 'settings'),
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			const start = JOURNAL.steps.length
			await removeDatabase(PREFERENCES_DATABASE)
			await buildJourney(OWN, false)
			await clickContents('Settings')
			const block = await holdPreferenceFixture(PREFERENCES_DATABASE)
			try {
				await page
					.getByRole('textbox', { name: 'Contact email (required)', exact: true })
					.fill('draft@example.test')
				await clickAccessibleWithin('Workspace preferences', 'button', 'Save')
				await waitForCondition(
					'pending transaction is visible',
					() =>
						document
							.querySelector('[data-settings-status]')
							?.textContent?.includes('Saving on this device') === true,
				)
				await page
					.getByRole('textbox', { name: 'Workspace display name (required)', exact: true })
					.fill('Newer draft')
				JOURNAL.record(
					'wait',
					'Save workspace preferences pending',
					requireValue(document.querySelector('[data-settings-status]')?.textContent),
				)
				JOURNAL.record(
					'observe',
					'Settings pending accessibility',
					describeTree(
						page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
					),
				)
				JOURNAL.record(
					'observe',
					'Settings pending focus order',
					describeFocus(
						page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
					),
				)
				await placeShowcaseCapture(PORTFOLIO, 'settings-pending', CAPTURE)
				placed.add('settings-pending')
				await clickAccessibleWithin('Workspace preferences', 'button', 'Cancel')
				block.release()
				await block.done
				await waitForCondition(
					'cancellation is visible',
					() =>
						document
							.querySelector('[data-settings-status]')
							?.textContent?.includes('Saving canceled.') === true,
				)
				expect(readControlValue('textbox', 'Workspace display name (required)')).toBe('Newer draft')
				JOURNAL.record(
					'observe',
					'Settings canceled accessibility',
					describeTree(
						page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
					),
				)
				JOURNAL.record(
					'observe',
					'Settings canceled focus order',
					describeFocus(
						page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
					),
				)
				await placeShowcaseCapture(PORTFOLIO, 'settings-canceled', CAPTURE)
				placed.add('settings-canceled')
				JOURNAL.record(
					'cancel',
					'Save workspace preferences',
					requireValue(document.querySelector('[data-settings-status]')?.textContent),
				)
				expect(JOURNAL.steps.slice(start).map(({ action, trigger }) => [action, trigger])).toEqual([
					['wait', 'Save workspace preferences pending'],
					['observe', 'Settings pending accessibility'],
					['observe', 'Settings pending focus order'],
					['observe', 'Settings canceled accessibility'],
					['observe', 'Settings canceled focus order'],
					['cancel', 'Save workspace preferences'],
				])
				for (const step of JOURNAL.steps.slice(start)) expect(step.result.trim()).not.toBe('')
			} finally {
				block.release()
				await block.done
				destroyShowcase()
				await removeDatabase(PREFERENCES_DATABASE)
			}
		},
	)

	it(
		'transports Settings through a real competing revision and explicit reload',
		buildCaptureTest(
			{
				states: ['settings-conflict', 'settings-reloaded'],
				owner: resolveRegistryOwner(GROUPS, 'settings'),
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			const start = JOURNAL.steps.length
			await removeDatabase(PREFERENCES_DATABASE)
			await buildJourney(OWN, false)
			await clickContents('Settings')
			const other = new Preferences()
			try {
				await other.save({
					id: 'workspace',
					revision: undefined,
					values: {
						name: 'Another tab',
						email: 'other@example.test',
						cadence: 'daily',
						notifications: ['assignments'],
					},
				})
				await page
					.getByRole('textbox', { name: 'Contact email (required)', exact: true })
					.fill('draft@example.test')
				await clickAccessibleWithin('Workspace preferences', 'button', 'Save')
				await waitForCondition('revision conflict is visible', () =>
					readSettingsSlot().includes('Saved preferences changed while you were editing'),
				)
				expect(readControlValue('textbox', 'Contact email (required)')).toBe('draft@example.test')
				JOURNAL.record('refuse', 'Save conflicting workspace preferences', readSettingsSlot())
				expect(
					requireValue(resolveAccessible('button', 'Reload').closest('.alert')).classList.contains(
						'alert-warning',
					),
				).toBe(true)
				JOURNAL.record(
					'observe',
					'Settings conflict accessibility',
					describeTree(
						page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
					),
				)
				JOURNAL.record(
					'observe',
					'Settings conflict focus order',
					describeFocus(
						page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
					),
				)
				await placeShowcaseCapture(PORTFOLIO, 'settings-conflict', CAPTURE)
				placed.add('settings-conflict')
				// The draft differs from the saved revision, so Reload arms on its first press.
				await clickAccessibleWithin('Workspace preferences', 'button', 'Reload')
				expect(document.querySelector('[data-settings-status]')?.textContent).toBe(
					'Reload replaces your draft. Choose Confirm to reload.',
				)
				await clickAccessibleWithin('Workspace preferences', 'button', 'Confirm')
				await waitForCondition(
					'other connection revision is visible',
					() => readControlValue('textbox', 'Workspace display name (required)') === 'Another tab',
				)
				expect(readControlValue('textbox', 'Contact email (required)')).toBe('other@example.test')
				JOURNAL.record(
					'observe',
					'Settings reloaded accessibility',
					describeTree(
						page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
					),
				)
				JOURNAL.record(
					'observe',
					'Settings reloaded focus order',
					describeFocus(
						page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
					),
				)
				await placeShowcaseCapture(PORTFOLIO, 'settings-reloaded', CAPTURE)
				placed.add('settings-reloaded')
				JOURNAL.record(
					'reload',
					'Workspace preferences',
					readControlValue('textbox', 'Workspace display name (required)'),
				)
				expect(JOURNAL.steps.slice(start).map(({ action, trigger }) => [action, trigger])).toEqual([
					['refuse', 'Save conflicting workspace preferences'],
					['observe', 'Settings conflict accessibility'],
					['observe', 'Settings conflict focus order'],
					['observe', 'Settings reloaded accessibility'],
					['observe', 'Settings reloaded focus order'],
					['reload', 'Workspace preferences'],
				])
				for (const step of JOURNAL.steps.slice(start)) expect(step.result.trim()).not.toBe('')
			} finally {
				other.destroy()
				destroyShowcase()
				await removeDatabase(PREFERENCES_DATABASE)
			}
		},
	)

	it(
		'transports unavailable Settings through native editing, save refusal and Retry without losing the draft',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'settings'),
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await removeDatabase(PREFERENCES_DATABASE)
			const foreign = await openPreferenceFixture(PREFERENCES_DATABASE, 'id', 2)
			foreign.close()
			const reader = new Preferences(PREFERENCES_DATABASE)
			try {
				await buildJourney(OWN, false)
				await clickContents('Settings')
				expect(readPerception('Workspace preferences')).toContain(
					'Device storage is unavailable. You can edit, but changes cannot be saved and will be lost when this page closes.',
				)
				await traverseAccessible('Workspace display name (required)')
				await typeAccessible('Workspace display name (required)', 'Preview draft')
				await typeAccessible('Contact email (required)', 'preview@example.test')
				expect(readControlValue('textbox', 'Workspace display name (required)')).toBe(
					'Preview draft',
				)
				expect(readRefusal('button', 'Save')).toBe(
					'Interactive target "Save" is not visible and focus-reachable',
				)
				await pressKeys('{Enter}')
				expect(readPerception('Workspace preferences')).toContain('Device storage is unavailable.')
				await clickAccessible('Retry')
				await waitForText(
					'refused Retry retains unavailable editing',
					() => readPerception('Workspace preferences'),
					'Device storage is unavailable.',
				)
				expect(readControlValue('textbox', 'Workspace display name (required)')).toBe(
					'Preview draft',
				)
				await removeDatabase(PREFERENCES_DATABASE)
				await clickAccessible('Retry')
				await waitForText(
					'storage Retry preserves the unsaved draft',
					() => readPerception('Workspace preferences'),
					'Unsaved changes',
					{ absent: 'Device storage is unavailable.' },
				)
				expect(readControlValue('textbox', 'Workspace display name (required)')).toBe(
					'Preview draft',
				)
				expect(readControlValue('textbox', 'Contact email (required)')).toBe('preview@example.test')
				expect(await reader.read()).toBeUndefined()
				await clickAccessibleWithin('Workspace preferences', 'button', 'Save')
				await waitForText(
					'recovered storage acknowledges the real save',
					() => readPerception('Workspace preferences'),
					'Saved on this device',
					{ absent: 'Unsaved changes' },
				)
				expect((await reader.read())?.values.name).toBe('Preview draft')
				proven.add('Transport')
			} finally {
				reader.destroy()
				destroyShowcase()
				await removeDatabase(PREFERENCES_DATABASE)
			}
		},
	)

	it(
		'transports Settings through actual transaction failure and visible Retry',
		buildCaptureTest(
			{
				states: ['settings-error', 'settings-retried'],
				owner: resolveRegistryOwner(GROUPS, 'settings'),
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			const start = JOURNAL.steps.length
			await removeDatabase(PREFERENCES_DATABASE)
			const foreign = await openPreferenceFixture(PREFERENCES_DATABASE, 'foreign')
			foreign.close()
			try {
				await buildJourney(OWN, false)
				await clickContents('Settings')
				await page
					.getByRole('textbox', { name: 'Contact email (required)', exact: true })
					.fill('retry@example.test')
				await clickAccessibleWithin('Workspace preferences', 'button', 'Save')
				await waitForCondition('transaction failure is visible', () =>
					readSettingsSlot().includes('Changes could not be saved on this device'),
				)
				expect(readControlValue('textbox', 'Contact email (required)')).toBe('retry@example.test')
				JOURNAL.record('fail', 'Save workspace preferences', readSettingsSlot())
				expect(
					requireValue(resolveAccessible('button', 'Retry').closest('.alert')).classList.contains(
						'alert-danger',
					),
				).toBe(true)
				JOURNAL.record(
					'observe',
					'Settings error accessibility',
					describeTree(
						page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
					),
				)
				JOURNAL.record(
					'observe',
					'Settings error focus order',
					describeFocus(
						page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
					),
				)
				await placeShowcaseCapture(PORTFOLIO, 'settings-error', CAPTURE)
				placed.add('settings-error')
				await removeDatabase(PREFERENCES_DATABASE)
				await page
					.getByRole('textbox', { name: 'Workspace display name (required)', exact: true })
					.fill('Current retry')
				await clickAccessibleWithin('Workspace preferences', 'button', 'Retry')
				await waitForCondition(
					'retry commits the current draft',
					() =>
						document.querySelector('[data-settings-status]')?.textContent ===
						'Saved on this device',
				)
				expect(readControlValue('textbox', 'Workspace display name (required)')).toBe(
					'Current retry',
				)
				JOURNAL.record(
					'observe',
					'Settings retried accessibility',
					describeTree(
						page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
					),
				)
				JOURNAL.record(
					'observe',
					'Settings retried focus order',
					describeFocus(
						page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
					),
				)
				await placeShowcaseCapture(PORTFOLIO, 'settings-retried', CAPTURE)
				placed.add('settings-retried')
				JOURNAL.record(
					'retry',
					'Workspace preferences',
					requireValue(document.querySelector('[data-settings-status]')?.textContent),
				)
				expect(JOURNAL.steps.slice(start).map(({ action, trigger }) => [action, trigger])).toEqual([
					['fail', 'Save workspace preferences'],
					['observe', 'Settings error accessibility'],
					['observe', 'Settings error focus order'],
					['observe', 'Settings retried accessibility'],
					['observe', 'Settings retried focus order'],
					['retry', 'Workspace preferences'],
				])
				for (const step of JOURNAL.steps.slice(start)) expect(step.result.trim()).not.toBe('')
			} finally {
				destroyShowcase()
				await removeDatabase(PREFERENCES_DATABASE)
			}
		},
	)

	it(
		'transports Settings through malformed storage and explicit recovery',
		buildCaptureTest(
			{
				states: ['settings-recovery', 'settings-recovered'],
				owner: resolveRegistryOwner(GROUPS, 'settings'),
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			const start = JOURNAL.steps.length
			await removeDatabase(PREFERENCES_DATABASE)
			await writePreferenceFixture(PREFERENCES_DATABASE, { id: 'workspace', version: 99 })
			try {
				await buildJourney(OWN, false)
				await clickContents('Settings')
				expect(document.querySelector('[data-settings-status]')?.textContent).toContain(
					'Saved preferences are unreadable',
				)
				JOURNAL.record(
					'refuse',
					'Read saved workspace preferences',
					requireValue(document.querySelector('[data-settings-status]')?.textContent),
				)
				JOURNAL.record(
					'observe',
					'Settings recovery accessibility',
					describeTree(
						page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
					),
				)
				JOURNAL.record(
					'observe',
					'Settings recovery focus order',
					describeFocus(
						page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
					),
				)
				await placeShowcaseCapture(PORTFOLIO, 'settings-recovery', CAPTURE)
				placed.add('settings-recovery')
				// Reset removes the unreadable record, so it arms on its first press; the alert names the loss.
				await clickAccessibleWithin('Workspace preferences', 'button', 'Reset')
				await clickAccessibleWithin('Workspace preferences', 'button', 'Confirm')
				await waitForCondition(
					'recovered preferences can be edited',
					() => !document.querySelector('#settings fieldset')?.hasAttribute('disabled'),
				)
				expect(readControlValue('textbox', 'Workspace display name (required)')).toBe(
					'My workspace',
				)
				JOURNAL.record(
					'observe',
					'Settings recovered accessibility',
					describeTree(
						page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
					),
				)
				JOURNAL.record(
					'observe',
					'Settings recovered focus order',
					describeFocus(
						page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
					),
				)
				await placeShowcaseCapture(PORTFOLIO, 'settings-recovered', CAPTURE)
				placed.add('settings-recovered')
				JOURNAL.record(
					'recover',
					'Workspace preferences',
					readControlValue('textbox', 'Workspace display name (required)'),
				)
				expect(JOURNAL.steps.slice(start).map(({ action, trigger }) => [action, trigger])).toEqual([
					['refuse', 'Read saved workspace preferences'],
					['observe', 'Settings recovery accessibility'],
					['observe', 'Settings recovery focus order'],
					['observe', 'Settings recovered accessibility'],
					['observe', 'Settings recovered focus order'],
					['recover', 'Workspace preferences'],
				])
				for (const step of JOURNAL.steps.slice(start)) expect(step.result.trim()).not.toBe('')
				proven.add('Transport')
			} finally {
				destroyShowcase()
				await removeDatabase(PREFERENCES_DATABASE)
			}
		},
	)

	it(
		'keeps a Workspace draft when another writer replaces the saved text during Save, and saves it on retry',
		buildCaptureTest(
			{
				states: ['workspace-failed'],
				owner: resolveRegistryOwner(GROUPS, 'workspace'),
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			const workspace = await buildContendedWorkspace()
			try {
				await buildJourney(OWN, false, { documents: { workspace } })
				await clickNavigationControl('Examples', 'Workspace', 'link')
				await waitForText(
					'Workspace example arrival',
					() => document.title,
					`Workspace · ${TITLE}`,
					{
						exact: true,
					},
				)
				await typeAccessible('Document text', 'Retry this text')
				await clickAccessibleWithin('Write session documents', 'button', 'Save')
				await waitForText(
					'Workspace refuses the contended save',
					() => readPerception('Workspace status'),
					'Changes could not be saved. Your draft is unchanged. Try Save again.',
					{ exact: true },
				)
				expect(readControlValue('textbox', 'Document text')).toBe('Retry this text')
				await placeShowcaseCapture(PORTFOLIO, 'workspace-failed', CAPTURE)
				placed.add('workspace-failed')
				for (const name of ['New', 'Rename', 'Remove'])
					expect(readRefusal('button', name)).toBe(
						`Interactive target "${name}" is not visible and focus-reachable`,
					)
				await clickAccessibleWithin('Write session documents', 'button', 'Save')
				await waitForText(
					'Workspace saves the retried draft',
					() => readPerception('Workspace status'),
					'Changes saved for this page session.',
					{ exact: true },
				)
				expect(readRefusal('button', 'New')).toBeUndefined()
				// The store corroborates the rendered sentence: the retried text stands.
				expect(workspace.read('release-notes.txt')).toBe('Retry this text')
				proven.add('Transport')
			} finally {
				destroyShowcase()
				workspace.destroy()
			}
		},
	)
})

describe('showcase refusals', () => {
	beforeEach(CASE_HOOKS.open)
	afterEach(CASE_HOOKS.close)

	it(
		'refuses Dispatch delivery without a selection and releases it only for selected shipments',
		buildCaptureTest({ owner: resolveRegistryOwner(GROUPS, 'dispatch'), variant: VARIANT }, RULES),
		async () => {
			await buildJourney(OWN, false)
			await enterPage('Dispatch')
			for (const name of VIEWS_PRESSES) await clickAccessible('button', name)
			await page.getByRole('tab', { name: 'Shipments', exact: true }).click()
			await waitForCondition(
				'Shipments becomes reachable after the drawer closes',
				() => readRefusal('checkbox', 'Select HL-24071') === undefined,
			)
			await waitForAnimations(document.body)
			expect(readRefusal('button', 'Mark delivered')).toBe(
				'Interactive target "Mark delivered" is not visible and focus-reachable',
			)
			expect(readRefusal('checkbox', 'Select HL-24071')).toBeUndefined()
			await clickAccessible('checkbox', 'Select HL-24071')
			expect(readRefusal('button', 'Mark delivered')).toBeUndefined()
			expect(readStates(resolveRendered('checkbox', 'Select HL-24072'))).not.toContain('checked')
			await clickAccessible('checkbox', 'Select HL-24071')
			expect(readRefusal('button', 'Mark delivered')).toBe(
				'Interactive target "Mark delivered" is not visible and focus-reachable',
			)
			proven.add('Refusal')
		},
	)

	it(
		'refuses Mail reader actions before selection and withholds Send after Cancel',
		buildCaptureTest({ owner: resolveRegistryOwner(GROUPS, 'mail'), variant: VARIANT }, RULES),
		async () => {
			await buildJourney(OWN, false)
			await enterPage('Mail')
			expect(readRefusal('button', 'Reply')).toBe(
				'Interactive target "Reply" is not visible and focus-reachable',
			)
			expect(readRefusal('button', 'Compose')).toBeUndefined()
			await clickAccessible('button', 'Compose')
			await expect
				.element(page.getByRole('dialog', { name: 'Compose message', exact: true }))
				.toBeVisible()
			await waitForAnimations(document.body)
			expect(readRefusal('button', 'Send')).toBeUndefined()
			await clickDialogControl('Compose message', 'Send')
			expect(readPerception('Check your message')).toContain('Subject: Complete this field.')
			expect(readPerception('Search results')).toBe('6 messages in Inbox, 4 unread.')
			await clickDialogControl('Compose message', 'Cancel')
			await waitForCondition('Cancel withholds the compose dialog', () => countDialogs() === 0)
			expect(readRefusal('button', 'Send')).toBe(
				'Interactive target "Send" is not visible and focus-reachable',
			)
			proven.add('Refusal')
		},
	)

	it(
		'refuses Accounts bulk actions without selection and keeps an invalid editor open',
		buildCaptureTest({ owner: resolveRegistryOwner(GROUPS, 'accounts'), variant: VARIANT }, RULES),
		async () => {
			await buildJourney(OWN, false)
			await enterPage('Accounts')
			expect(readRefusal('button', 'Assign to me')).toBe(
				'Interactive target "Assign to me" is not visible and focus-reachable',
			)
			expect(readRefusal('button', 'Move')).toBe(
				'Interactive target "Move" is not visible and focus-reachable',
			)
			expect(readRefusal('button', 'New')).toBeUndefined()
			await clickAccessible('button', 'New')
			await expect
				.element(page.getByRole('dialog', { name: 'New account', exact: true }))
				.toBeVisible()
			await waitForAnimations(document.body)
			await clickDialogControl('New account', 'Save')
			expect(readPerception('Check the account')).toContain('Enter a name for the account.')
			expect(countDialogs('New account')).toBe(1)
			await clickDialogControl('New account', 'Cancel')
			await waitForCondition('Cancel withholds the account editor', () => countDialogs() === 0)
			expect(readPerception('Accounts status')).toBe('12 accounts, no filters set.')
			proven.add('Refusal')
		},
	)

	it(
		'refuses an empty Launch request and withholds its fields after Cancel',
		buildCaptureTest({ owner: resolveRegistryOwner(GROUPS, 'launch'), variant: VARIANT }, RULES),
		async () => {
			await buildJourney(OWN, false)
			await enterPage('Launch')
			await page.getByRole('button', { name: 'Contact sales', exact: true }).click()
			await expect
				.element(page.getByRole('dialog', { name: 'Contact sales', exact: true }))
				.toBeVisible()
			await waitForAnimations(document.body)
			expect(readRefusal('textbox', 'Name (required)')).toBeUndefined()
			await clickDialogControl('Contact sales', 'Send')
			expect(readPerception('Check your request')).toContain('Enter a value for this field.')
			expect(
				page
					.getByRole('dialog', { name: 'Contact sales', exact: true })
					.getByRole('status')
					.elements(),
			).toHaveLength(0)
			await clickDialogControl('Contact sales', 'Cancel')
			await waitForCondition('Cancel withholds Contact sales', () => countDialogs() === 0)
			expect(readRefusal('textbox', 'Name (required)')).toBe(
				'Interactive target "Name (required)" is not visible and focus-reachable',
			)
			proven.add('Refusal')
		},
	)

	it(
		'refuses empty Sign in and withholds inactive Create account fields',
		buildCaptureTest({ owner: resolveRegistryOwner(GROUPS, 'sign-in'), variant: VARIANT }, RULES),
		async () => {
			await buildJourney(OWN, false)
			await enterPage('Sign in')
			expect(readRefusal('textbox', 'Work email (required)')).toBe(
				'Interactive target "Work email (required)" is not visible and focus-reachable',
			)
			expect(readRefusal('button', 'Fill')).toBeUndefined()
			await clickAccessible('button', 'Sign in')
			expect(readPerception('Check your sign-in')).toContain(
				'Email: Enter a value for this field. Password: Enter a value for this field.',
			)
			expect(page.getByRole('button', { name: 'Sign out', exact: true }).elements()).toHaveLength(0)
			await page.getByRole('tab', { name: 'Create account', exact: true }).click()
			await waitForCondition(
				'Create account exposes its fields',
				() => readRefusal('textbox', 'Work email (required)') === undefined,
			)
			await waitForAnimations(document.body)
			expect(readRefusal('textbox', 'Work email (required)')).toBeUndefined()
			expect(readRefusal('textbox', 'Email (required)')).toBe(
				'Interactive target "Email (required)" is not visible and focus-reachable',
			)
			proven.add('Refusal')
		},
	)

	it(
		'refuses Article controls after departure and leaves the arriving page reachable',
		buildCaptureTest({ owner: resolveRegistryOwner(GROUPS, 'article'), variant: VARIANT }, RULES),
		async () => {
			await buildJourney(OWN, false)
			await enterPage('Article')
			expect(readRefusal('button', 'Footnote 1')).toBeUndefined()
			await clickAccessible('button', 'Footnote 1')
			await expect
				.element(
					page.getByRole('tooltip').getByRole('heading', { name: 'Footnote 1', exact: true }),
				)
				.toHaveTextContent('Footnote 1')
			await pressKeys('{Escape}')
			await waitForCondition(
				'Escape dismisses the footnote',
				() => page.getByRole('tooltip').elements().length === 0,
			)
			await enterPage('Mail')
			expect(readRefusal('button', 'Footnote 1')).toBe(
				'Interactive target "Footnote 1" is not visible and focus-reachable',
			)
			expect(readRefusal('button', 'Compose')).toBeUndefined()
			proven.add('Refusal')
		},
	)

	it(
		'withholds Save and Discard while clean, arms Discard without dropping an edit, and refuses an invalid price and a duplicate name without changing the saved prices',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'prices'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Prices')
			const stage = requireValue(document.querySelector<HTMLElement>('#prices'))
			// Nothing is pending, so Save and Discard are withheld; an edit releases both.
			expect(readRefusal('button', 'Save')).toBe(buildUnreachableRefusal('Save'))
			expect(readRefusal('button', 'Discard')).toBe(buildUnreachableRefusal('Discard'))
			expect(readRefusal('button', 'Reset')).toBeUndefined()
			await typeAccessible('Price (required) PL-102', '30.00')
			expect(readRefusal('button', 'Save')).toBeUndefined()
			expect(readRefusal('button', 'Discard')).toBeUndefined()
			// An invalid price refuses the whole Save: the valid edit beside it is not written either.
			await typeAccessible('Price (required) PL-101', '5')
			await clickAccessible('button', 'Save')
			await waitForCondition(
				'the refused price shows its refusal',
				() =>
					document.activeElement === resolveRendered('Price (required) PL-101') &&
					resolveRendered('Price (required) PL-101').classList.contains('is-invalid'),
			)
			expect(readPerception('Prices status')).toBe('Fix 1 cell before saving.')
			expect(readPriceFeedback('Price (required) PL-101')).toBe('Use cents, as in 12.50.')
			expect(readRowKeys(stage, PRICES_UNSAVED)).toEqual(['PL-101', 'PL-102'])
			// Sorting reads the saved prices, so a table that took 30.00 would put PL-102 last.
			await clickAccessibleWithin(PRICES_TASK, 'button', 'Price')
			await waitForCondition(
				'the rows sort by saved price',
				() => readRowKeys(stage).join() === 'PL-101,PL-102,PL-103,PL-106,PL-105',
			)
			expect(resolveRendered('Price (required) PL-102')).toHaveProperty('value', '30.00')
			// Control: after the fix the Save writes, and the same reading moves PL-102 to the last page.
			await typeAccessible('Price (required) PL-101', '0.90')
			await clickAccessible('button', 'Save')
			await waitForCondition(
				'the fixed Save lands',
				() => readPerception('Prices status') === 'Saved 2 changes in 2 products.',
			)
			await waitForCondition(
				'the saved prices re-sort the rows',
				() => readRowKeys(stage).join() === 'PL-101,PL-103,PL-106,PL-105,PL-108',
			)
			// The first Discard press arms the button and drops nothing; Escape disarms it.
			await typeAccessible('Price (required) PL-101', '1.00')
			await clickAccessible('button', 'Discard')
			expect(readPerception('Prices status')).toBe(
				'Discard drops 1 unsaved change. Choose Confirm to discard.',
			)
			expect(readRefusal('button', 'Confirm')).toBeUndefined()
			expect(resolveRendered('Price (required) PL-101')).toHaveProperty('value', '1.00')
			expect(readRowKeys(stage, PRICES_UNSAVED)).toEqual(['PL-101'])
			await pressKeys('{Escape}')
			await waitForCondition(
				'Escape disarms Discard',
				() => readPerception('Prices status') === '1 unsaved change in 1 product.',
			)
			expect(page.getByRole('button', { name: 'Confirm', exact: true }).elements()).toHaveLength(0)
			expect(resolveRendered('Price (required) PL-101')).toHaveProperty('value', '1.00')
			// A name another row holds, matched without case and trimmed, refuses the Save and keeps every edit.
			await typeAccessible('Product (required) PL-103', ' large KRAFT mailer ')
			await clickAccessible('button', 'Save')
			const name = resolveRendered('Product (required) PL-103')
			await waitForCondition(
				'the duplicate name takes focus and shows its refusal',
				() => document.activeElement === name && name.classList.contains('is-invalid'),
			)
			expect(readPerception('Prices status')).toBe('Fix 1 cell before saving.')
			expect(readPriceFeedback('Product (required) PL-103')).toBe('Another product has this name.')
			expect(readRowKeys(stage, PRICES_UNSAVED)).toEqual(['PL-101', 'PL-103'])
			expect(readRowKeys(stage).join()).toBe('PL-101,PL-103,PL-106,PL-105,PL-108')
			expect(resolveRendered('Price (required) PL-101')).toHaveProperty('value', '1.00')
			expect(name).toHaveProperty('value', expect.stringMatching(/^\s*large KRAFT mailer\s*$/u))
			proven.add('Refusal')
		},
	)

	for (const row of JOURNEY_PLACEMENTS.reachability
		.filter(({ variants }) => variants.includes(VARIANT))
		.flatMap(({ sections }) => sections)
		.map(
			(id) =>
				requireValue(
					GROUPS.flatMap(({ sections }) => sections).find((section) => section.id === id),
				).title,
		)) {
		it.each([row])(
			'reaches every rendered enabled control through its native Tab and pointer routes in %s',
			buildCaptureTest(
				{
					owner: resolveRegistryOwner(
						GROUPS,
						requireValue(
							GROUPS.flatMap(({ sections }) => sections).find(({ title }) => title === row),
						).id,
					),
					variant: VARIANT,
					timeout: 120_000,
				},
				RULES,
			),
			async (destination) => {
				await buildJourney(OWN, false)
				createVeneer(requireValue(document.querySelector<HTMLElement>('[data-workbench]')))
				await enterShowcaseRegion(destination)
				expect(document.title).toBe(`${destination} · ${TITLE}`)
				const stops = collectShowcaseTabStops()
				const paged = PAGE_SECTIONS.some(({ title }) => title === destination)
				const owned = paged ? collectPageControls(destination) : []
				assert.equal(owned.length > 0, paged, 'every page lists its controls')
				assert.deepEqual(
					owned.filter(({ element }) => !stops.includes(element)).map(({ name }) => name),
					[],
				)
				// Measure the pointer route on arrival, before any key is pressed. Focus may lawfully
				// present a skip link or tooltip, and the browser chooses where the Tab cycle ends.
				const controls = collectShowcaseControls()
				const withheld = controls.filter((control) =>
					control.matches(':disabled, .disabled, [aria-disabled="true"]'),
				)
				expect(withheld.filter(isReachable).map(readName)).toEqual([])
				const enabled = controls.filter((control) => !withheld.includes(control))
				const inert = enabled.filter(
					(control) => getComputedStyle(control).pointerEvents === 'none',
				)
				const checks = inert.flatMap((control) =>
					control instanceof HTMLInputElement && control.classList.contains('btn-check')
						? [control]
						: [],
				)
				for (const check of checks)
					assert.equal(await readShowcasePointer(requireValue(check.labels?.[0])), true)
				for (const control of inert.filter(
					(candidate) => !checks.some((check) => check === candidate),
				))
					assert.isNotNull(control.closest('#interactions'))
				const blocked: string[] = []
				for (const control of enabled.filter(
					(candidate) =>
						!inert.includes(candidate) && !candidate.matches('.visually-hidden-focusable'),
				))
					blocked.push(
						...((await readShowcasePointer(control))
							? []
							: [`${readRole(control)} ${readName(control)} #${control.id}`]),
					)
				expect(blocked).toEqual([])
				await traverseAccessible('Skip to content')
				const reached = await walkFocus()
				expect(stops.length).toBeGreaterThan(0)
				expect(stops.filter((control) => !reached.includes(control)).map(readName)).toEqual([])
				expect([undefined, reached[0]]).toContain(readActiveElement())
				proven.add('Refusal')
			},
		)
	}

	it.each(JOURNEY_PLACEMENTS.shared.filter((variant) => variant === VARIANT))(
		'keeps every shipped disabled engine route unchanged after activation',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'reference'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			try {
				for (const specimen of DISABLED_SPECIMENS) {
					await buildJourney(OWN, false)
					createVeneer(requireValue(document.querySelector<HTMLElement>('[data-workbench]')))
					await enterShowcaseRegion(specimen.region)
					await clickAccessible(
						'button',
						'opener' in specimen ? specimen.opener : THEME_LABELS[THEME],
					)
					await waitForAnimations(
						requireValue(document.getElementById(specimen.target)),
						COMPONENT_WAIT,
					)
					const trigger = requireValue(document.getElementById(specimen.id))
					const route =
						DISABLED_ROUTES[
							trigger.matches('[role="tab"]') ? 'tab' : 'opener' in specimen ? 'overlay' : 'control'
						]
					await route.focus(trigger)
					const before = readDisabledSpecimen(specimen)
					await observeShowcaseStability(
						[trigger, requireValue(document.getElementById(specimen.target))],
						trigger.getAttribute('data-bs-dismiss') ?? trigger.getAttribute('data-bs-toggle') ?? '',
						() => route.press(trigger),
					)
					assert.equal(readDisabledSpecimen(specimen), before, specimen.id)
					for (const target of 'opener' in specimen ? [specimen.target] : []) {
						await pressKeys('{Escape}')
						await waitForCondition(
							'the refusal fixture closes before replacement',
							() => !isRendered(requireValue(document.getElementById(target))),
							COMPONENT_WAIT,
						)
					}
				}
			} finally {
				destroyShowcase()
			}
			proven.add('Refusal')
		},
	)
	it(
		'refuses disabled and aria-disabled controls and the fieldset-disabled form',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'reference'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			for (const [role, name] of REFUSED_CONTROLS) {
				await clickContents(
					name === 'Manifest LF-0412'
						? 'Interactions'
						: ['Submit order', 'Open invoice'].includes(name)
							? 'Buttons'
							: 'Form layout',
				)
				expect(readRefusal(role, name)).toBe(
					`Interactive target "${name}" is not visible and focus-reachable`,
				)
			}
			expect(readRefusal('button', 'Light')).toBeUndefined()
			expect(readRefusal('button', 'Dark')).toBeUndefined()
			await clickContents('Form controls')
			expect(readRefusal('textbox', 'Email address')).toBeUndefined()
			proven.add('Refusal')
		},
	)

	// No color mode changes what this reads; each width keeps one reading, in opposite themes.
	it.each(JOURNEY_PLACEMENTS.shared.filter((variant) => variant === VARIANT))(
		'leaves every frozen-state specimen where it was drawn when the engine runs',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'state-classes'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			const frozen = collectFrozenShowcase()
			expect(frozen.some((element) => element.matches('.nav-link.active'))).toBe(true)
			expect(frozen.some((element) => element.matches('.alert-dismissible'))).toBe(true)
			const before = readFrozenShowcase(frozen)
			const visited: Element[] = []
			const engine = createVeneer(
				requireValue(document.querySelector<HTMLElement>('[data-workbench]')),
			)
			try {
				expect(readFrozenShowcase(frozen)).toEqual(before)
				for (const root of frozen) {
					const owner = requireValue(root.closest('[data-workbench-screen]'))
					await clickContents(requireValue(owner.getAttribute('data-workbench-title')))
					const controls = [root, ...root.querySelectorAll('button, a[href], [tabindex]')].filter(
						(element) => {
							const box = element.getBoundingClientRect()
							return (
								element.matches('button, a[href], [tabindex]') &&
								element.checkVisibility({ visibilityProperty: true, opacityProperty: true }) &&
								box.width > 0 &&
								box.height > 0
							)
						},
					)
					for (const control of controls) {
						await page.elementLocator(control).click()
						visited.push(control)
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
				const pressed = new Set(
					visited
						.filter((control) => control.closest('#state-classes') !== null)
						.map((control) => control.textContent.trim()),
				)
				expect([...pressed].sort()).toEqual([
					'Collapsed trigger',
					'Expanded trigger',
					'Grid',
					'List',
					'Month',
					'Order notes',
					'Quarter',
				])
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
					await enterShowcaseRegion(region)
					expect(readStates(resolveAccessibleWithin(region, 'button', name))).toEqual(states)
					await clickAccessibleWithin(region, 'button', name)
					await waitForPaint()
					expect(readStates(resolveAccessibleWithin(region, 'button', name))).toEqual(states)
					JOURNAL.record('click', name, states.join(' '))
				}
				await enterShowcaseRegion('State classes')
				for (const name of ['Grid', 'List', 'Expanded trigger', 'Collapsed trigger', 'Order notes'])
					expect(readRefusal('button', name)).toBe(
						`Interactive target "${name}" is not visible and focus-reachable`,
					)
				expect(collectOverlays()).toEqual([])
				expect(countDialogs()).toBe(0)
			} finally {
				await page.viewport(OWN.width, OWN.height)
				engine.destroy()
			}
			proven.add('Refusal')
		},
	)
})

describe('showcase matrix', () => {
	beforeEach(CASE_HOOKS.open)
	afterEach(CASE_HOOKS.close)

	it(
		'includes authored captions in contrast while isolating specimen interiors in both looks',
		buildCaptureTest({ owner: resolveRegistryOwner(GROUPS, 'contrast'), variant: VARIANT }, RULES),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Buttons')
			const figure = page.getByRole('figure', { name: 'Outline variants', exact: true })
			const caption = figure.getByText('Outline variants', { exact: true }).element()
			const specimen = figure.getByRole('button', { name: 'Secondary', exact: true }).element()
			expect(await readReferenceIsolation(specimen)).toEqual([])
			for (const packed of [false, true]) {
				await applyPack(packed)
				const subjects = collectContrastSubjects()
				expect(subjects.length).toBeGreaterThan(0)
				expect(subjects).toContain(caption)
				expect(subjects).not.toContain(specimen)
				expect(collectTextSubjects(document.body)).toContain(caption)
				expect(collectTextSubjects(document.body)).not.toContain(specimen)
				expect(readContrast(caption)).toBeGreaterThanOrEqual(4.5)
				const unreadable = document.createElement('style')
				unreadable.textContent = `#${caption.id} { color: rgb(127, 127, 127) !important; background-color: rgb(127, 127, 127) !important; }`
				document.head.append(unreadable)
				try {
					expect(
						collectContrastSubjects().filter((subject) => readContrast(subject) < 4.5),
					).toContain(caption)
					expect(
						collectTextSubjects(document.body).filter((subject) => readContrast(subject) < 4.5),
					).toContain(caption)
				} finally {
					unreadable.remove()
				}
				expect(readContrast(caption)).toBeGreaterThanOrEqual(4.5)
			}
			proven.add('Matrix')
		},
	)

	it(
		'compares the One Half reference with the same published theme and detects inherited leaks',
		buildCaptureTest({ owner: resolveRegistryOwner(GROUPS, 'themes'), variant: VARIANT }, RULES),
		async () => {
			await buildJourney(OWN, false, {}, true)
			await clickContents('Form controls')
			const field = resolveAccessible('textbox', 'Email address')
			expect(await readReferenceIsolation(field)).toEqual([])
			await applyPack(true)
			expect(readPack()).toBe('one-half')
			expect(await readReferenceIsolation(field)).toEqual([])
			const leak = document.createElement('style')
			leak.textContent = '[data-workbench] #form-controls input { letter-spacing: 7px !important; }'
			document.head.append(leak)
			try {
				expect(await readReferenceIsolation(field)).toContain('letter-spacing: 7px != normal')
			} finally {
				leak.remove()
			}
			expect(await readReferenceIsolation(field)).toEqual([])
			proven.add('Matrix')
		},
	)

	for (const row of PAGE_SECTIONS) {
		it.each([row])(
			"reads '$title' text, state marks, controls, and autocomplete in both looks",
			buildCaptureTest(
				{
					owner: resolveRegistryOwner(GROUPS, row.id),
					variant: VARIANT,
					timeout: 60_000,
				},
				RULES,
			),
			async (section) => {
				await buildJourney(OWN, false, {}, true)
				for (const packed of [false, true]) {
					await applyPack(packed)
					const heading = await enterPage(section.title)
					const screen = page.getByRole('region', { name: section.heading, exact: true }).element()
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(subjects).toContain(heading)
					const below = [
						...subjects.map((element) => ({
							element: `${element.localName}#${element.id}`,
							ratio: readContrast(element, CANVAS_COLOR),
						})),
						...collectPlaceholderSubjects(document.body).map((field) => ({
							element: `${field.localName}#${field.id} placeholder`,
							ratio: readColorContrast(field, readStyle(field, 'color', '::placeholder')),
						})),
					].filter(({ ratio }) => ratio < 4.5)
					expect(below).toEqual([])
					const marks = collectStateMarks(document.body)
					expect(marks.length).toBeGreaterThan(0)
					expect(
						marks
							.map((mark) => ({
								element: `${mark.localName}#${mark.id}`,
								ratio: readMarkContrast(mark),
							}))
							.filter(({ ratio }) => ratio < 3),
					).toEqual([])
					const controls = collectPageControls(section.title)
					expect(controls.length).toBeGreaterThan(0)
					expect(
						controls.every(({ element, name }) => screen.contains(element) && name !== ''),
					).toBe(true)
					expect(
						controls.some(
							({ element }) =>
								element === page.getByRole('button', { name: 'One Half', exact: true }).element(),
						),
					).toBe(false)
					expect(readStageOverflow(page.getByRole('main').element())).toBe(0)
					const fields = collectAutocompleteFields(screen)
					expect(
						fields
							.filter(({ applies, token }) =>
								applies ? token === undefined || token === '' : token !== undefined,
							)
							.map(({ element }) => element.id),
					).toEqual([])
					const contrast = buildContrast(4.5)
					mount(contrast.root)
					try {
						expect(collectTextSubjects(document.body)).toContain(contrast.refused)
						expect(readContrast(contrast.refused)).toBeLessThan(4.5)
						expect(readContrast(contrast.accepted)).toBeGreaterThanOrEqual(4.5)
					} finally {
						contrast.root.remove()
					}
					console.info(
						'Page matrix',
						JSON.stringify({
							variant: VARIANT,
							page: section.title,
							packed,
							subjects: subjects.length,
							marks: marks.length,
							controls: controls.length,
							fields: fields.length,
						}),
					)
				}
				proven.add('Matrix')
			},
		)
	}

	it(
		'reads resolved values, the census, and contrast under its declared variant',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'overview'),
				variant: VARIANT,
				timeout: 300_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, true, {}, true)
			const variant = OWN
			const theme = THEME
			expect([innerWidth, innerHeight]).toEqual([variant.width, variant.height])
			expect(readTheme()).toBe(theme)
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

			const control = buildCensus()
			mount(control.root)
			try {
				const census = readCensus(document.body)
				console.info('Census', JSON.stringify({ variant: VARIANT, undeclared: census.undeclared }))
				// State classes holds a static specimen of each class the engine writes and no sheet
				// declares, so the census expects every member of UNDECLARED_CLASS_NAMES. The hide and
				// modal-open specimens sit in the engine section, and the assertion refuses either class
				// outside it, so a toast left hidden or a dialog left open fails.
				const undeclared = collectNames(UNDECLARED_CLASS_NAMES)
				expect(
					[
						...document.querySelectorAll(
							[UNDECLARED_CLASS_NAMES.hide, UNDECLARED_CLASS_NAMES.modal.open]
								.map((name) => `.${name}`)
								.join(', '),
						),
					]
						.filter((node) => node.closest(`#${ENGINE_SECTION}`) === null)
						.map((node) => `${node.localName}.${[...node.classList].join('.')}`),
				).toEqual([])
				expect(census.elements).toBeGreaterThan(REGISTRY.length)
				expect(new Set(census.tokens)).toEqual(
					new Set([
						...REGISTRY.filter(
							(name) =>
								!collectNames(CLASS_NAMES.veneer.modifiers).includes(name) ||
								census.tokens.includes(name),
						),
						...undeclared,
						...ICON_TOKENS.filter((token) => census.tokens.includes(token)),
						'bi',
						control.mark,
						control.token,
					]),
				)
				expect(census.undeclared).toEqual(
					[
						...undeclared,
						...ICON_TOKENS.filter((token) => census.tokens.includes(token)),
						control.mark,
						control.token,
					].sort(),
				)
			} finally {
				control.root.remove()
			}

			await clickContents('Reference')
			const sticky = requireValue(document.getElementById('contents-panel'))
			expect(readShellSheets()).toEqual(['veneer-bootstrap', 'veneer-styles', 'veneer-themes'])
			expect([...sticky.style]).toEqual([])
			expect(readRootToken('--workbench-header')).toBe('')
			// From lg the rail sticks under the banner and stops at the viewport's bottom, so its height is
			// the viewport less the root's sticky size; below lg it is the full-height drawer.
			const banner = Number.parseFloat(readRootToken(TOKEN_NAMES.veneer.sticky.size))
			expect(banner).toBeGreaterThan(0)
			expect(readStyle(sticky, 'height')).toBe(
				`${OWN.width >= 992 ? innerHeight - banner : innerHeight}px`,
			)
			expect(readStyle(sticky, 'position')).toBe(OWN.width >= 992 ? 'sticky' : 'fixed')
			// Splitter projects its size on every host it runs: the Files panes, the Splitter specimens,
			// and the Environments split-pane specimen the Reference scope's plugin boots.
			const splitters = [...document.querySelectorAll<HTMLElement>('[data-vn-splitter]')]
			const panes = requireValue(document.querySelector<HTMLElement>('#files [data-vn-splitter]'))
			expect(splitters.length).toBeGreaterThan(1)
			expect(splitters.map((host) => [...host.style])).toEqual(
				splitters.map(() => ['--vn-splitter-size']),
			)
			expect(panes.style.getPropertyValue('--vn-splitter-size')).toBe('45')
			expect(splitters.map((host) => host.style.getPropertyPriority('--vn-splitter-size'))).toEqual(
				splitters.map(() => ''),
			)
			const palette = requireValue(document.getElementById('go-to'))
			expect([...palette.style]).toEqual(['display'])
			expect(palette.style.getPropertyValue('display')).toBe('none')
			expect(palette.style.getPropertyPriority('display')).toBe('')
			const styled = [...document.querySelectorAll('[data-vn-splitter], #go-to')].map(
				(element) => element.outerHTML,
			)
			expect(extractStyles(document.body)).toEqual(styled)
			const escapes = buildEscapes('veneer-bootstrap')
			mount(escapes.root)
			try {
				expect(extractStyles(document.body)).toEqual([
					...styled,
					escapes.inline.outerHTML,
					escapes.embedded.outerHTML,
					escapes.permitted.outerHTML,
				])
			} finally {
				escapes.root.remove()
			}

			await clickContents('Containers')
			await openContents()
			const subjects = collectContrastSubjects()
			const ratios = subjects.map((subject) => readContrast(subject))
			expect(subjects.length).toBeGreaterThan(0)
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
		},
	)

	for (const destination of PACKED) {
		it.each([destination])(
			"keeps the '$id' destination and contrast under One Half",
			buildCaptureTest(
				{
					owner: resolveRegistryOwner(GROUPS, destination.id),
					states: [destination.state],
					variant: VARIANT,
					timeout: 120_000,
				},
				RULES,
			),
			async (screen) => {
				await buildJourney(OWN, CAPTURE, {}, true)
				const theme = THEME
				const root = requireValue(document.querySelector<HTMLElement>('[data-workbench]'))
				await applyPack(true)
				await visitPackScreen(screen)
				// The destination is the one screen showing, its heading renders, and the pack still applies.
				const heading = requireValue(document.getElementById(`${screen.id}-title`))
				expect(isRendered(heading)).toBe(true)
				expect(document.querySelectorAll('[data-workbench-screen]:not([hidden])')).toHaveLength(1)
				expect(readPack()).toBe('one-half')
				expect(
					matchesColor(readStyle(document.body, 'background-color'), PACK_BACKGROUNDS[theme]),
				).toBe(true)
				const subjects = collectTextSubjects(root)
				// The population holds the destination's own heading, so an empty or misplaced sweep fails.
				expect(subjects).toContain(heading)
				const readings = subjects.map((element) => ({
					element,
					ratio: readContrast(element, CANVAS_COLOR),
				}))
				const lowest = requireValue(
					[...readings].sort((first, second) => first.ratio - second.ratio)[0],
				)
				rows.push(
					`${OWN.name} one-half contrast ${screen.title}: ${subjects.length} subjects, lowest ${describeSubject(lowest.element, lowest.ratio)}`,
				)
				console.info(
					'One Half sweep',
					JSON.stringify({
						variant: VARIANT,
						screen: screen.title,
						subjects: subjects.length,
						lowest: Number(lowest.ratio.toFixed(2)),
						element: describeSubject(lowest.element, lowest.ratio),
					}),
				)
				expect(
					readings
						.filter(({ ratio }) => ratio < 4.5)
						.map(({ element, ratio }) => describeSubject(element, ratio)),
				).toEqual([])
				placed.add(screen.state)
				// A reference screen is captured as its section, as every reference state is: from 992
				// the viewport-high rail grows the document with the capture pane, so no pane settles.
				await placeShowcaseCapture(
					PORTFOLIO,
					screen.state,
					CAPTURE,
					screen.area === 'Reference'
						? page.getByRole('region', { name: screen.title, exact: true }).element()
						: undefined,
				)
				packedContributors.add(screen.id)
				proven.add('Matrix')
			},
		)
	}

	it(
		'restores Bootstrap in Themes and detects insufficient contrast',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'themes'),
				states: [],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE, {}, true)
			const theme = THEME
			const other = theme === 'light' ? 'dark' : 'light'
			// Bootstrap's own look is the reading the pack is measured against.
			expect(readPack()).toBeUndefined()
			expect(document.documentElement.hasAttribute('data-vn-theme')).toBe(false)
			expect(matchesColor(readRootToken('--bs-body-bg'), BODY_BACKGROUNDS[theme])).toBe(true)

			await applyPack(true)
			expect(readPack()).toBe('one-half')
			expect(readTheme()).toBe(theme)
			expect(document.documentElement.getAttribute('data-vn-theme')).toBe('one-half')
			expect(matchesColor(readRootToken('--bs-body-bg'), PACK_BACKGROUNDS[theme])).toBe(true)
			expect(matchesColor(readRootToken('--bs-body-bg'), PACK_BACKGROUNDS[other])).toBe(false)
			expect(matchesColor(readRootToken('--bs-body-bg'), BODY_BACKGROUNDS[theme])).toBe(false)
			expect(
				matchesColor(readStyle(document.body, 'background-color'), PACK_BACKGROUNDS[theme]),
			).toBe(true)
			expect(
				matchesColor(readStyle(document.body, 'background-color'), PACK_BACKGROUNDS[other]),
			).toBe(false)

			// The control for the sweep reads the same way and refuses a pair under the bar.
			const contrast = buildContrast(4.5)
			mount(contrast.root)
			try {
				expect(readContrast(contrast.refused, CANVAS_COLOR)).toBeLessThan(4.5)
				expect(readContrast(contrast.accepted, CANVAS_COLOR)).toBeGreaterThanOrEqual(4.5)
				proven.add('Matrix')
			} finally {
				contrast.root.remove()
			}

			// Pressing One Half again removes the pack and returns the page to Bootstrap's background.
			await applyPack(false)
			expect(readPack()).toBeUndefined()
			expect(document.documentElement.hasAttribute('data-vn-theme')).toBe(false)
			expect(readTheme()).toBe(theme)
			expect(matchesColor(readRootToken('--bs-body-bg'), BODY_BACKGROUNDS[theme])).toBe(true)
			expect(matchesColor(readRootToken('--bs-body-bg'), PACK_BACKGROUNDS[theme])).toBe(false)
			expect(
				matchesColor(readStyle(document.body, 'background-color'), BODY_BACKGROUNDS[theme]),
			).toBe(true)
		},
	)
})

describe('showcase statecharts', () => {
	beforeEach(CASE_HOOKS.open)
	afterEach(CASE_HOOKS.close)

	it.each(
		[
			{
				family: 'theme',
				variants: JOURNEY_PLACEMENTS.theme,
				scenarios: THEME_SCENARIOS,
				state: readTheme,
			},
			{
				family: 'pack',
				variants: JOURNEY_PLACEMENTS.pack,
				scenarios: PACK_SCENARIOS,
				state: readPackName,
			},
		].filter((table) => table.variants.includes(VARIANT)),
	)(
		"drives the '$family' header table through the header buttons",
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'header'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async (table) => {
			const started = performance.now()
			const timings: Array<{ readonly name: string; readonly started: number }> = []
			try {
				await buildJourney(OWN, false, {}, true)
				const harness = createHarness({
					...table,
					build: (scenario) => {
						timings.push({ name: scenario.transition.name, started: performance.now() })
						return buildJourney(OWN, false, {}, true)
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
					console.info(
						'Statechart outcome',
						JSON.stringify({
							variant: VARIANT,
							family: table.family,
							status: harness.status,
							total: harness.total,
							passed: harness.passed,
							failed: harness.failed,
							rows: [...harness.root.querySelectorAll(`[${STATECHART_ATTRIBUTES.scenario}]`)].map(
								(row) => ({
									scenario: row.getAttribute(STATECHART_ATTRIBUTES.scenario) ?? undefined,
									result: row.getAttribute(STATECHART_ATTRIBUTES.result) ?? undefined,
								}),
							),
						}),
					)
					harness.destroy()
				}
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
			}
		},
	)

	for (const registration of COMPONENT_TABLES.filter((table) => table.variant === VARIANT).flatMap(
		(table) => (table.motion ? [true, false] : [true]).map((motion) => ({ ...table, motion })),
	)) {
		it.each([registration])(
			"drives the '$family' table through its controls with motion=$motion",
			buildCaptureTest(
				{
					owner: resolveRegistryOwner(GROUPS, registration.section),
					variant: VARIANT,
					timeout:
						10_000 + Math.max(...COMPONENT_TABLES.map(({ scenarios }) => scenarios.length)) * 2500,
				},
				RULES,
			),
			async (table) => {
				const started = performance.now()
				const timings: Array<{ readonly name: string; readonly started: number }> = []
				try {
					await buildJourney(OWN, table.motion)
					const scenarios = guardShowcaseScenarios(table)
					const harness = createHarness({
						scenarios,
						build: async (scenario) => {
							timings.push({ name: scenario.transition.name, started: performance.now() })
							try {
								return await buildComponent(
									requireValue(scenarios.find((row) => row === scenario)),
									OWN,
								)
							} catch (cause) {
								console.error('Statechart build failed', scenario.transition.name, cause)
								throw cause
							}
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
						console.info(
							'Statechart outcome',
							JSON.stringify({
								variant: VARIANT,
								family: table.family,
								motion: table.motion,
								status: harness.status,
								total: harness.total,
								passed: harness.passed,
								failed: harness.failed,
								rows: [...harness.root.querySelectorAll(`[${STATECHART_ATTRIBUTES.scenario}]`)].map(
									(row) => ({
										scenario: row.getAttribute(STATECHART_ATTRIBUTES.scenario) ?? undefined,
										result: row.getAttribute(STATECHART_ATTRIBUTES.result) ?? undefined,
									}),
								),
							}),
						)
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
				}
			},
		)
	}
})

describe('getting started journeys', () => {
	beforeEach(CASE_HOOKS.open)
	afterEach(CASE_HOOKS.close)

	it(
		'reads the sheets, the layer order, and a later layer winning in Stylesheets',
		buildCaptureTest(
			{
				states: ['stylesheets-rest'],
				owner: resolveRegistryOwner(GROUPS, 'stylesheets'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Stylesheets')
			const region = page.getByRole('region', { name: 'Stylesheets', exact: true }).element()
			const layers = page
				.elementLocator(region)
				.getByRole('list', { name: 'Cascade layers in order', exact: true })
				.element()
			assert.deepEqual(
				[...layers.querySelectorAll(':scope > li > code')].map((code) => code.textContent),
				[
					'reset',
					'bootstrap',
					'theme',
					'elements',
					'components',
					'surfaces',
					'composables',
					'modifiers',
					'utilities',
				],
			)
			// Reboot squares a button in the earlier layer; the element default rounds it in a later one.
			assert.equal(
				readStyle(resolveRendered('button', 'Unclassed button'), 'border-top-left-radius'),
				'6px',
			)
			JOURNAL.record('observe', 'Stylesheets accessibility', describeTree(region))
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'stylesheets-rest', CAPTURE, region)
			placed.add('stylesheets-rest')
		},
	)

	it(
		'adapts the Environments wall to reduced motion, forced colors, a touch pointer, and a short viewport',
		buildCaptureTest(
			{
				states: [
					'environments-rest',
					'environments-reduced-motion',
					'environments-forced',
					'environments-coarse',
				],
				owner: resolveRegistryOwner(GROUPS, 'environments'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Environments')
			const region = page.getByRole('region', { name: 'Environments', exact: true }).element()
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'environments-rest', CAPTURE, region)
			placed.add('environments-rest')

			await stageMedia({ motion: false })
			assert.equal(
				readStyle(
					requireValue(region.querySelector('#environments-motion .placeholder-glow .placeholder')),
					'animation-name',
				),
				'none',
			)
			assert.equal(
				readStyle(
					requireValue(document.getElementById('environments-motion-border')),
					'animation-duration',
				),
				'1.5s',
			)
			await clickAccessible('button', 'Route notes')
			const notes = requireValue(document.getElementById('environments-motion-collapse'))
			await waitForCondition(
				'the route notes open without a transition',
				() => notes.classList.contains('show') && !notes.classList.contains('collapsing'),
				COMPONENT_WAIT,
			)
			await clickAccessible('button', 'Next stop')
			const stops = [...region.querySelectorAll('#environments-motion-carousel .carousel-item')]
			await waitForCondition(
				'the second stop shows',
				() => requireValue(stops[1]).classList.contains('active'),
				COMPONENT_WAIT,
			)
			assert.equal(readStyle(requireValue(stops[1]), 'transition-duration'), '0s')
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'environments-reduced-motion', CAPTURE, region)
			placed.add('environments-reduced-motion')

			const forced = requireValue(document.getElementById('environments-forced'))
			const summary = requireValue(forced.querySelector('summary'))
			const rest = readStyle(
				requireValue(forced.querySelector('[data-vn-insert]')),
				'border-bottom-color',
				'::after',
			)
			// The summary's chevron is two `currentcolor` border strokes, the right and the bottom edge of
			// its box, turned toward the reading direction.
			const chevron = readStyle(summary, 'border-right-color', '::before')
			await stageMedia({ forced: true })
			const text = requireValue(parseCSSColor('CanvasText'))
			// Under forced colors the summary's color resolves to LinkText, and the chevron's currentcolor
			// strokes follow it.
			const link = requireValue(parseCSSColor('LinkText'))
			const highlight = requireValue(parseCSSColor('Highlight'))
			// Control: at rest the drop line takes the list's own color, so the forced reading is a change.
			assert.isFalse(matchesColor(requireValue(parseColor(rest)), highlight))
			// Control: at rest the chevron strokes the summary's theme color, so the forced reading is a
			// change.
			assert.isFalse(matchesColor(requireValue(parseColor(chevron)), link))
			// The chevron keeps both strokes under forced colors, so the mark still draws.
			for (const edge of ['right', 'bottom']) {
				assert.equal(readStyle(summary, `border-${edge}-style`, '::before'), 'solid')
				assert.isAbove(Number.parseFloat(readStyle(summary, `border-${edge}-width`, '::before')), 0)
			}
			const systems = new Map([
				['dot', text],
				['marker', link],
				['stroke', link],
				['edge', text],
				['placeholder', text],
				['grow', text],
			])
			const readings = {
				dot: readStyle(requireValue(forced.querySelector('.status-dot')), 'background-color'),
				marker: readStyle(summary, 'border-right-color', '::before'),
				stroke: readStyle(summary, 'border-bottom-color', '::before'),
				edge: readStyle(
					requireValue(forced.querySelector('[data-vn-separator]')),
					'border-left-color',
					'::before',
				),
				line: readStyle(
					requireValue(forced.querySelector('[data-vn-insert]')),
					'border-bottom-color',
					'::after',
				),
				outline: readStyle(requireValue(forced.querySelector('[data-vn-over]')), 'outline-color'),
				progress: readStyle(requireValue(forced.querySelector('progress')), 'color'),
				placeholder: readStyle(
					requireValue(region.querySelector('#environments-motion .placeholder')),
					'background-color',
				),
				grow: readStyle(
					requireValue(document.getElementById('environments-motion-grow')),
					'background-color',
				),
			}
			const summaryColor = requireValue(parseColor(readStyle(summary, 'color')))
			assert.isTrue(matchesColor(summaryColor, link), JSON.stringify({ summaryColor, link }))
			for (const key of ['marker', 'stroke'] as const) {
				assert.isTrue(
					matchesColor(requireValue(parseColor(readings[key])), summaryColor),
					JSON.stringify({ key, reading: readings[key], summaryColor }),
				)
			}
			JOURNAL.record('observe', 'Environments forced colors', JSON.stringify(readings))
			assert.deepEqual(
				Object.entries(readings).map(([key, value]) => [
					key,
					matchesColor(requireValue(parseColor(value)), systems.get(key) ?? highlight),
				]),
				Object.keys(readings).map((key) => [key, true]),
				JSON.stringify({ readings, text, link, highlight }),
			)
			const port = requireValue(document.getElementById('environments-port'))
			const listbox = requireValue(
				region.querySelector('[role="listbox"][aria-label="Ports of call"]'),
			)
			await typeAccessible('Port of call', 'g')
			await pressKeys('{ArrowDown}')
			const active = requireValue(listbox.querySelector('[role="option"][aria-selected="true"]'))
			assert.isTrue(
				matchesColor(requireValue(parseColor(readStyle(active, 'background-color'))), highlight),
			)
			assert.equal(document.activeElement, port)
			// Forced colors drop the field's shadow ring, so it returns as a highlight outline.
			const ring = {
				style: readStyle(port, 'outline-style'),
				width: readStyle(port, 'outline-width'),
				highlight: matchesColor(
					requireValue(parseColor(readStyle(port, 'outline-color'))),
					highlight,
				),
			}
			JOURNAL.record('observe', 'Environments forced ring', JSON.stringify(ring))
			assert.deepEqual(ring, { style: 'solid', width: '2px', highlight: true })
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'environments-forced', CAPTURE, region)
			placed.add('environments-forced')
			await pressKeys('{Escape}')
			await stageMedia({ forced: false })

			const kiel = requireValue(
				[...listbox.querySelectorAll<HTMLElement>('[role="option"]')].find(
					(entry) => entry.textContent === 'Kiel',
				),
			)
			// Below the medium breakpoint the touch padding applies to every pointer, so only a wide
			// variant reads the fine pointer's smaller padding as the control.
			await typeAccessible('Port of call', 'k')
			assert.equal(
				readStyle(kiel, 'padding-top') === '10px',
				OWN.width < 768,
				`fine pointer padding ${readStyle(kiel, 'padding-top')}`,
			)
			await pressKeys('{Escape}')
			await stageMedia({ pointer: 'coarse' })
			try {
				await typeAccessible('Port of call', 'k')
				assert.equal(readStyle(kiel, 'padding-top'), '10px')
				await parkPointer()
				await placeShowcaseCapture(PORTFOLIO, 'environments-coarse', CAPTURE, region)
				placed.add('environments-coarse')
				await pressKeys('{Escape}')
			} finally {
				await releaseMedia()
			}

			await page.viewport(OWN.width, 480)
			try {
				await typeAccessible('Port of call', 'a')
				const frame = requireValue(port.parentElement?.querySelector<HTMLElement>('.dropdown-menu'))
				await waitForCondition(
					'the suggestions open',
					() => frame.matches(':popover-open'),
					COMPONENT_WAIT,
				)
				const box = frame.getBoundingClientRect()
				JOURNAL.record('observe', 'Environments short viewport', JSON.stringify(box.toJSON()))
				assert.isAtLeast(box.top, 0)
				assert.isAtMost(box.bottom, innerHeight)
				await pressKeys('{Escape}')
			} finally {
				await page.viewport(OWN.width, OWN.height)
			}
		},
	)

	it(
		'walks the option merge order through the four Options menus',
		buildCaptureTest(
			{
				states: ['options-rest'],
				owner: resolveRegistryOwner(GROUPS, 'options'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Options')
			const region = page.getByRole('region', { name: 'Options', exact: true }).element()
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'options-rest', CAPTURE, region)
			placed.add('options-rest')
			const heading = requireValue(document.getElementById('options-title'))
			const readings: Array<readonly [string, boolean, boolean]> = []
			for (const { name, reopens, closes } of OPTION_MENUS) {
				const menu = requireValue(resolveRendered('button', name).nextElementSibling)
				await clickAccessible('button', name)
				await waitForCondition(
					`${name} opens`,
					() => menu.classList.contains('show'),
					COMPONENT_WAIT,
				)
				await clickAccessible('button', 'Hold shipment')
				await waitForFrame()
				const item = !menu.classList.contains('show')
				for (const opener of reopens) await clickAccessible('button', opener)
				await waitForCondition(
					`${name} is open`,
					() => menu.classList.contains('show'),
					COMPONENT_WAIT,
				)
				await page.elementLocator(heading).click()
				await waitForFrame()
				const outside = !menu.classList.contains('show')
				for (const opener of closes) await clickAccessible('button', opener)
				await waitForCondition(
					`${name} closes`,
					() => !menu.classList.contains('show'),
					COMPONENT_WAIT,
				)
				readings.push([name, item, outside])
			}
			JOURNAL.record('observe', 'Options merge order', JSON.stringify(readings))
			assert.deepEqual(readings, [
				['Defaults menu', true, true],
				['Configuration menu', false, true],
				['Attribute menu', true, false],
				['Script menu', false, false],
			])
		},
	)

	it(
		'logs the dialog, menu, and tab events in dispatch order and marks a canceled show',
		buildCaptureTest(
			{
				states: ['events-rest', 'events-logged'],
				owner: resolveRegistryOwner(GROUPS, 'events'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Events')
			const region = page.getByRole('region', { name: 'Events', exact: true }).element()
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'events-rest', CAPTURE, region)
			placed.add('events-rest')
			const log = requireValue(document.getElementById('events-entries'))
			await traverseAccessible('Open dialog')
			await pressKeys('{Enter}')
			await waitForCondition(
				'the dialog opens',
				() => readLogEntries(log).at(-1) === 'shown.bs.modal',
				COMPONENT_WAIT,
			)
			await pressKeys('{Escape}')
			await waitForCondition(
				'the dialog closes',
				() => readLogEntries(log).at(-1) === 'hidden.bs.modal',
				COMPONENT_WAIT,
			)
			await traverseAccessible('Shipment menu')
			await pressKeys('{Enter}')
			await waitForCondition(
				'the menu opens',
				() => readLogEntries(log).at(-1) === 'shown.bs.dropdown',
				COMPONENT_WAIT,
			)
			await pressKeys('{Escape}')
			await waitForCondition(
				'the menu closes',
				() => readLogEntries(log).at(-1) === 'hidden.bs.dropdown',
				COMPONENT_WAIT,
			)
			// The tab list follows the menu in the tab order, and its selected tab takes the stop.
			await pressKeys('{Tab}')
			assert.equal(document.activeElement, document.getElementById('events-summary-tab'))
			await pressKeys('{ArrowRight}')
			await waitForCondition(
				'the History tab shows',
				() => readLogEntries(log).at(-1) === 'shown.bs.tab',
				COMPONENT_WAIT,
			)
			await clickAccessible('switch', 'Cancel show events')
			// The inactive tab takes no tab stop, so a pointer reaches it.
			await page.getByRole('tab', { name: 'Summary', exact: true }).click()
			await waitForCondition(
				'the canceled show is logged',
				() => readLogEntries(log).at(-1) === 'show.bs.tab canceled',
				COMPONENT_WAIT,
			)
			assert.include(readStates(resolveRendered('tab', 'History')), 'selected=true')
			assert.deepEqual(readLogEntries(log), [
				'show.bs.modal',
				'shown.bs.modal',
				'hide.bs.modal',
				'hidden.bs.modal',
				'show.bs.dropdown',
				'shown.bs.dropdown',
				'hide.bs.dropdown',
				'hidden.bs.dropdown',
				'hide.bs.tab',
				'show.bs.tab',
				'hidden.bs.tab',
				'shown.bs.tab',
				'hide.bs.tab',
				'show.bs.tab canceled',
			])
			JOURNAL.record('observe', 'Events log', readLogEntries(log).join(', '))
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'events-logged', CAPTURE, region)
			placed.add('events-logged')
		},
	)

	it(
		'copies through a command with its target and runs nothing for one whose target is missing',
		buildCaptureTest(
			{
				states: ['commands-rest', 'commands-copied'],
				owner: resolveRegistryOwner(GROUPS, 'commands'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Commands')
			const region = page.getByRole('region', { name: 'Commands', exact: true }).element()
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'commands-rest', CAPTURE, region)
			placed.add('commands-rest')
			const [working, refused] = ['Reference copy status', 'Archived reference copy status'].map(
				(label) =>
					requireValue(region.querySelector<HTMLOutputElement>(`output[aria-label="${label}"]`)),
			)
			await traverseAccessible('Copy reference')
			await pressKeys('{Enter}')
			await waitForText('the copy result', () => requireValue(working).value, 'Copied', {
				exact: true,
			})
			assert.equal(readPerception('Reference copy status'), 'Copied')
			await traverseAccessible('Copy archived reference')
			await pressKeys('{Enter}')
			await waitForFrame()
			assert.equal(requireValue(refused).value, '')
			assert.equal(document.activeElement, resolveRendered('button', 'Copy archived reference'))
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'commands-copied', CAPTURE, region)
			placed.add('commands-copied')
		},
	)
})

describe('showcase journeys', () => {
	beforeEach(CASE_HOOKS.open)
	afterEach(CASE_HOOKS.close)

	it(
		'keeps the mobile settings actions reachable',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'settings'),
				states: [],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Settings')
			await waitForAnimations(document.body)
			expect(location.hash).toBe('#settings')
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
			JOURNAL.record('observe', 'Settings mobile actions', describePage())
			proven.add('Journey')
		},
	)

	it(
		'keeps the mobile dispatch actions reachable',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'dispatch'),
				states: [],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Dispatch')
			await waitForAnimations(document.body)
			expect(location.hash).toBe('#dispatch')
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
			JOURNAL.record('observe', 'Dispatch mobile actions', describePage())
			proven.add('Journey')
		},
	)

	it(
		'keeps the mobile mail actions reachable',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'mail'),
				states: [],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Mail')
			await waitForAnimations(document.body)
			expect(location.hash).toBe('#mail')
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
			JOURNAL.record('observe', 'Mail mobile actions', describePage())
			proven.add('Journey')
		},
	)

	it(
		'keeps the mobile files actions reachable',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'files'),
				states: [],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Files')
			await waitForAnimations(document.body)
			expect(location.hash).toBe('#files')
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
			JOURNAL.record('observe', 'Files mobile actions', describePage())
			proven.add('Journey')
		},
	)

	it(
		'keeps the mobile workspace actions reachable',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'workspace'),
				states: [],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Workspace')
			await waitForAnimations(document.body)
			expect(location.hash).toBe('#workspace')
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
			JOURNAL.record('observe', 'Workspace mobile actions', describePage())
			proven.add('Journey')
		},
	)

	it(
		'keeps the mobile accounts actions reachable',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'accounts'),
				states: [],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Accounts')
			await waitForAnimations(document.body)
			expect(location.hash).toBe('#accounts')
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
			JOURNAL.record('observe', 'Accounts mobile actions', describePage())
			proven.add('Journey')
		},
	)

	it(
		'keeps the mobile article actions reachable',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'article'),
				states: [],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Article')
			await waitForAnimations(document.body)
			expect(location.hash).toBe('#article')
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
			JOURNAL.record('observe', 'Article mobile actions', describePage())
			proven.add('Journey')
		},
	)

	it(
		'reaches the Article comparison',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'article'),
				states: ['article-comparison'],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Article')
			await page
				.getByRole('navigation', { name: 'In this article', exact: true })
				.getByRole('link', { name: 'Timeline', exact: true })
				.click()
			expect(location.hash).toBe('#article-timeline')
			await placeShowcaseCapture(
				PORTFOLIO,
				'article-comparison',
				CAPTURE,
				requireValue(document.getElementById('article-figure')),
			)
			placed.add('article-comparison')
			proven.add('Journey')
		},
	)

	it(
		'expands and reduces the Workspace editor',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'workspace'),
				states: [],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Workspace')
			await clickAccessible('button', 'Expand')
			await waitForState('button', 'Reduce', 'expanded')
			const editor = resolveRendered('textbox', 'Document text')
			expect(editor.getAttribute('rows')).toBe(OWN.width >= 992 ? '28' : '16')
			await clickAccessible('button', 'Reduce')
			await waitForState('button', 'Expand', 'collapsed')
			expect(readStates(resolveRendered('button', 'Expand'))).toContain('collapsed')
			proven.add('Journey')
		},
	)

	it(
		'reaches Shipments in Dispatch',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'dispatch'),
				states: [],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Dispatch')
			for (const name of VIEWS_PRESSES) await clickAccessible('button', name)
			await expect.element(page.getByRole('tab', { name: 'Shipments', exact: true })).toBeVisible()
			await waitForAnimations(document.body)
			await page.getByRole('tab', { name: 'Shipments', exact: true }).click()
			await waitForAnimations(document.body)
			await expect
				.element(page.getByRole('rowheader', { name: 'HL-24071', exact: true }))
				.toBeVisible()
			proven.add('Journey')
		},
	)

	it(
		'composes Mail with one focus ring and cancels',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'mail'),
				states: ['mail-compose-focus'],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Mail')
			await clickAccessible('button', 'Compose')
			await waitForAnimations(document.body)
			await page.getByRole('combobox', { name: 'To (required)', exact: true }).click()
			await pressKeys('{ArrowLeft}')
			await expect
				.element(page.getByRole('combobox', { name: 'To (required)', exact: true }))
				.toHaveFocus()
			// One ring: the recipient field draws Bootstrap's ring around the input, which draws none.
			const recipient = resolveAccessible('combobox', 'To (required)')
			const field = requireValue(recipient.parentElement)
			await waitForAnimations(document.body)
			expect(readStyle(recipient, 'outline-style')).toBe('none')
			expect(matchesRingShadow(readStyle(field, 'box-shadow'), field)).toBe(true)
			await placeShowcaseCapture(
				PORTFOLIO,
				'mail-compose-focus',
				CAPTURE,
				page.getByRole('dialog', { name: 'Compose message', exact: true }).element(),
				false,
			)
			placed.add('mail-compose-focus')
			await clickAccessible('button', 'Cancel')
			await waitForAnimations(document.body)
			expect(readRefusal('button', 'Send')).toBe(
				'Interactive target "Send" is not visible and focus-reachable',
			)
			proven.add('Journey')
		},
	)

	it(
		'empties destination suggestions through the Clear button',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'clear-button'),
				states: ['clear-button-filled', 'clear-button-empty'],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Clear button')
			const region = page.getByRole('region', { name: 'Clear button', exact: true }).element()
			await page.getByRole('combobox', { name: 'Find a destination', exact: true }).fill('Rot')
			await expect
				.element(page.getByRole('option', { name: 'Rotterdam', exact: true }))
				.toBeVisible()
			await placeShowcaseCapture(PORTFOLIO, 'clear-button-filled', CAPTURE, region)
			placed.add('clear-button-filled')
			await clickAccessible('button', 'Clear destination')
			expect(readControlValue('combobox', 'Find a destination')).toBe('')
			expect(document.activeElement).toBe(
				page.getByRole('combobox', { name: 'Find a destination', exact: true }).element(),
			)
			expect(
				page.getByRole('listbox', { name: 'Destination suggestions', exact: true }).elements(),
			).toHaveLength(0)
			await placeShowcaseCapture(PORTFOLIO, 'clear-button-empty', CAPTURE, region)
			placed.add('clear-button-empty')
			proven.add('Journey')
		},
	)

	it(
		'follows the Log tail, holds earlier content, and jumps to newest',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'log-tail'),
				states: ['log-tail-reading', 'log-tail-streamed'],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Log tail')
			const log = page.getByRole('log', { name: 'Dispatch activity', exact: true })
			await expect.element(log).toBeVisible()
			await traverseAccessible('Stream dispatch update')
			await pressKeys('{Enter}')
			// The log announces the stream's end by dropping aria-busy. One perception read walks the whole
			// region, and the stream appends one word per 80 ms tick, so polling that read would hold the
			// main thread between ticks and slow the stream it waits on.
			await waitForCondition(
				'the first update finishes',
				() => !log.element().hasAttribute('aria-busy'),
				{ budget: 5000 },
			)
			expect(readPerception('Log tail')).toContain(
				'The vessel is ready to depart from the north terminal.',
			)
			await waitForCondition(
				'streamed content stays followed',
				() =>
					log.element().scrollHeight - log.element().clientHeight - log.element().scrollTop <= 1,
			)
			expect(readRefusal('button', 'Jump to newest')).toBe(
				'Interactive target "Jump to newest" is not visible and focus-reachable',
			)
			await clickAccessible('log', 'Dispatch activity')
			await pressKeys('{Control>}{Home}{/Control}')
			await waitForCondition('scrolling up reveals Jump', () =>
				page
					.getByRole('button', { name: 'Jump to newest', exact: true })
					.elements()
					.some(isReachable),
			)
			const earlier = log.element().scrollTop
			await clickAccessible('button', 'Stream dispatch update')
			await waitForCondition(
				'the second update finishes',
				() => !log.element().hasAttribute('aria-busy'),
				{ budget: 5000 },
			)
			expect(
				page.getByRole('heading', { name: 'Dispatch update', exact: true }).elements(),
			).toHaveLength(2)
			expect(log.element().scrollTop).toBe(earlier)
			await placeShowcaseCapture(
				PORTFOLIO,
				'log-tail-reading',
				CAPTURE,
				page.getByRole('region', { name: 'Log tail', exact: true }).element(),
			)
			placed.add('log-tail-reading')
			await traverseAccessible('Jump to newest')
			await pressKeys('{Enter}')
			await waitForCondition(
				'Jump returns to the newest entry',
				() =>
					log.element().scrollHeight - log.element().clientHeight - log.element().scrollTop <= 1,
			)
			expect(document.activeElement).toBe(log.element())
			await waitForCondition(
				'Jump hides after returning to the newest entry',
				() => readRefusal('button', 'Jump to newest') !== undefined,
			)
			expect(readRefusal('button', 'Jump to newest')).toBe(
				'Interactive target "Jump to newest" is not visible and focus-reachable',
			)
			await placeShowcaseCapture(
				PORTFOLIO,
				'log-tail-streamed',
				CAPTURE,
				page.getByRole('region', { name: 'Log tail', exact: true }).element(),
			)
			placed.add('log-tail-streamed')
			proven.add('Journey')
			proven.add('Refusal')
		},
	)

	it(
		'styles2 flush-controls reaches its specimen',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'flush-controls'),
				states: ['flush-controls-focused', 'flush-controls-changed'],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Flush controls')
			requireValue(SECTIONS.find((entry) => entry.title === 'Flush controls'))
			const region = page.getByRole('region', { name: 'Flush controls', exact: true }).element()
			expect(isRendered(region)).toBe(true)
			await parkPointer()
			await traverseAccessible('Route name')
			assert.equal(
				document.activeElement,
				page.getByRole('textbox', { name: 'Route name', exact: true }).element(),
			)
			await placeShowcaseCapture(PORTFOLIO, 'flush-controls-focused', CAPTURE, region)
			placed.add('flush-controls-focused')
			// The changed mark is a dashed underline with no text, so the edge's style is what a person
			// sees, and the attribute corroborates it.
			const berth = await traverseAccessible('Berth reference')
			const loading = page.getByRole('combobox', { name: 'Loading window', exact: true }).element()
			await typeAccessible('Berth reference', 'NP-16')
			await pressKeys('{Tab}')
			// Typing clicked the field, so the pointer leaves it before the edge is read and framed.
			await parkPointer()
			assert.equal(document.activeElement, loading)
			assert.isTrue(berth.hasAttribute(ATTRIBUTE_NAMES.veneer.form.changed))
			assert.equal(readStyle(berth, 'border-bottom-style'), 'dashed')
			assert.isFalse(loading.hasAttribute(ATTRIBUTE_NAMES.veneer.form.changed))
			await placeShowcaseCapture(PORTFOLIO, 'flush-controls-changed', CAPTURE, region)
			placed.add('flush-controls-changed')
			await typeAccessible('Berth reference', 'NP-14')
			await pressKeys('{Tab}')
			assert.equal(document.activeElement, loading)
			assert.isFalse(berth.hasAttribute(ATTRIBUTE_NAMES.veneer.form.changed))
			assert.equal(readStyle(berth, 'border-bottom-style'), 'solid')
			proven.add('Journey')
		},
	)

	it(
		'styles2 details reaches its specimen',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'details'),
				states: ['details-open'],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Details')
			requireValue(SECTIONS.find((entry) => entry.title === 'Details'))
			const region = page.getByRole('region', { name: 'Details', exact: true }).element()
			expect(isRendered(region)).toBe(true)
			await parkPointer()
			await clickDisclosure('Collection instructions')
			await waitForCondition(
				'collection instructions render',
				() => readPage().includes('Use gate 4.'),
				{ budget: 5000 },
			)
			assert.include(readPage(), 'Use gate 4.')
			await pressKeys('{Tab}{Enter}')
			await waitForCondition(
				'delivery instructions replace collection instructions',
				() => readPage().includes('Check the seal') && !readPage().includes('Use gate 4.'),
				{ budget: 5000 },
			)
			assert.include(readPage(), 'Check the seal')
			assert.notInclude(readPage(), 'Use gate 4.')
			await placeShowcaseCapture(PORTFOLIO, 'details-open', CAPTURE, region)
			placed.add('details-open')
			proven.add('Journey')
		},
	)

	it(
		'opens the outer nested details, then the closed inner one by Tab and Enter',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'details'),
				states: ['details-nested'],
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Details')
			const figure = page.getByRole('figure', { name: 'Nested details', exact: true }).element()
			expect(readPerception('Details')).not.toContain('Carry the commercial invoice')
			await parkPointer()
			await clickDisclosure('Customs documents')
			await waitForText(
				'the outer details shows its content',
				() => readPerception('Details'),
				'Carry the commercial invoice',
			)
			await waitForAnimations(figure, COMPONENT_WAIT)
			// The inner disclosure keeps its own closed state inside the open one.
			expect(readPerception('Details')).not.toContain('File the declaration')
			await placeShowcaseCapture(PORTFOLIO, 'details-nested', CAPTURE, figure)
			placed.add('details-nested')
			// The next Tab reaches the inner summary, which announces itself collapsed until Enter opens it.
			await pressKeys('{Tab}')
			expect(readFocus()).toBe('Export declaration')
			expect(readStates(requireValue(document.activeElement))).toContain('collapsed')
			await pressKeys('{Enter}')
			await waitForText(
				'the inner details shows its content',
				() => readPerception('Details'),
				'File the declaration',
			)
			expect(readStates(requireValue(document.activeElement))).toContain('expanded')
			proven.add('Journey')
		},
	)

	it(
		'opens an inner item of the nested accordion by keyboard and keeps its outer item open',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'accordion'),
				states: ['accordion-nested'],
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Accordion')
			const figure = page.getByRole('figure', { name: 'Nested accordion', exact: true }).element()
			await waitForState('button', 'Freight services', 'expanded')
			await traverseAccessible('Pallet shipping')
			await pressKeys('{Enter}')
			await waitForState('button', 'Pallet shipping', 'expanded')
			await waitForText(
				'the first inner item shows its content',
				() => readPerception('Accordion'),
				'Pallets up to 1,000 kg',
			)
			// The inner accordion names its own container, so the outer item stays open around it.
			expect(readStates(resolveRendered('button', 'Freight services'))).toContain('expanded')
			await traverseAccessible('Container shipping')
			await pressKeys('{Enter}')
			await waitForState('button', 'Container shipping', 'expanded')
			await waitForState('button', 'Pallet shipping', 'collapsed')
			await waitForText(
				'the other inner item replaces the first',
				() => readPerception('Accordion'),
				'Full containers sail from the east quay every Tuesday.',
				{ absent: 'Pallets up to 1,000 kg' },
			)
			await waitForAnimations(figure, COMPONENT_WAIT)
			expect(readStates(resolveRendered('button', 'Freight services'))).toContain('expanded')
			await placeShowcaseCapture(PORTFOLIO, 'accordion-nested', CAPTURE, figure)
			placed.add('accordion-nested')
			proven.add('Journey')
		},
	)

	it(
		'styles2 meters reaches its specimen',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'meters'),
				states: [],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Meters')
			requireValue(SECTIONS.find((entry) => entry.title === 'Meters'))
			const region = page.getByRole('region', { name: 'Meters', exact: true }).element()
			expect(isRendered(region)).toBe(true)
			proven.add('Journey')
		},
	)

	it(
		'styles2 steps-timeline reaches its specimen',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'steps-timeline'),
				states: [],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Steps and timeline')
			requireValue(SECTIONS.find((entry) => entry.title === 'Steps and timeline'))
			const region = page.getByRole('region', { name: 'Steps and timeline', exact: true }).element()
			expect(isRendered(region)).toBe(true)
			proven.add('Journey')
		},
	)

	it(
		'styles2 keycaps reaches its specimen',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'keycaps'),
				states: [],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Keycaps')
			requireValue(SECTIONS.find((entry) => entry.title === 'Keycaps'))
			const region = page.getByRole('region', { name: 'Keycaps', exact: true }).element()
			expect(isRendered(region)).toBe(true)
			proven.add('Journey')
		},
	)

	it(
		'styles2 button-states reaches its specimen',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'button-states'),
				states: [],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Button states')
			requireValue(SECTIONS.find((entry) => entry.title === 'Button states'))
			const region = page.getByRole('region', { name: 'Button states', exact: true }).element()
			expect(isRendered(region)).toBe(true)
			proven.add('Journey')
		},
	)

	it(
		'reads the active breakpoint from the stock display strip as the viewport crosses each minimum width',
		buildCaptureTest(
			{
				states: ['breakpoints-rest'],
				owner: resolveRegistryOwner(GROUPS, 'breakpoints'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Breakpoints')
			const region = page.getByRole('region', { name: 'Breakpoints', exact: true }).element()
			const strip = requireValue(document.getElementById('breakpoints-active'))
			expect(readActiveMarks(strip, isRendered)).toStrictEqual([
				OWN.width >= 1200 ? 'xl, 1200 px and up' : 'Base, under 576 px',
			])
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'breakpoints-rest', CAPTURE, region)
			placed.add('breakpoints-rest')
			const readings: string[] = []
			try {
				for (const [width, mark] of [
					[575, 'Base, under 576 px'],
					[576, 'sm, 576 px and up'],
					[768, 'md, 768 px and up'],
					[992, 'lg, 992 px and up'],
					[1200, 'xl, 1200 px and up'],
					[1400, 'xxl, 1400 px and up'],
				] as const) {
					await page.viewport(width, OWN.height)
					expect(readActiveMarks(strip, isRendered), `at ${width} px`).toStrictEqual([mark])
					readings.push(`${width}: ${mark}`)
				}
			} finally {
				await page.viewport(OWN.width, OWN.height)
			}
			JOURNAL.record('observe', 'Breakpoints strip', readings.join('\n'))
			proven.add('Journey')
		},
	)

	it(
		'resizes Splitter panes by pointer and keyboard, collapses the list, stacks the route panes, and refuses the disabled separator',
		buildCaptureTest(
			{
				states: [
					'splitter-rest',
					'splitter-resizing',
					'splitter-collapsed',
					'splitter-vertical',
					'splitter-disabled',
				],
				owner: resolveRegistryOwner(GROUPS, 'splitter'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Splitter')
			const region = page.getByRole('region', { name: 'Splitter', exact: true }).element()
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'splitter-rest', CAPTURE, region)
			placed.add('splitter-rest')
			const separator = resolveRendered('separator', 'Shipment list size')
			const host = requireValue(separator.parentElement)
			const primary = requireValue(document.getElementById('splitter-horizontal-primary'))
			const output = requireValue(host.parentElement?.querySelector(':scope > output'))
			// The default-motion journey scrolls smoothly, so the grip lands in place before its point is read.
			separator.scrollIntoView({ block: 'center', behavior: 'instant' })
			await waitForFrame()
			const box = separator.getBoundingClientRect()
			const grip = readProtocolPoint(separator, { x: box.width / 2, y: box.height / 2 })
			try {
				await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', ...grip })
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mousePressed',
					...grip,
					button: 'left',
					buttons: 1,
					clickCount: 1,
				})
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseMoved',
					x: grip.x + 40,
					y: grip.y,
					button: 'left',
					buttons: 1,
				})
				await waitForCondition(
					'the drag moves the panes',
					() => separator.getAttribute('aria-valuenow') !== '50',
				)
				expect(host.hasAttribute('data-vn-resizing')).toBe(true)
				expect(
					matchesColor(
						readStyle(separator, 'border-left-color', '::after'),
						readToken(separator, '--bs-primary-text-emphasis'),
					),
				).toBe(true)
				await placeShowcaseCapture(
					PORTFOLIO,
					'splitter-resizing',
					CAPTURE,
					requireValue(document.getElementById('splitter-horizontal')),
					false,
				)
				placed.add('splitter-resizing')
				// The drag holds through the placement, so the frame pictures the tinted grip.
				expect(host.hasAttribute('data-vn-resizing')).toBe(true)
			} finally {
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseReleased',
					x: grip.x + 40,
					y: grip.y,
					button: 'left',
					buttons: 0,
					clickCount: 1,
				})
				await parkPointer()
			}
			expect(host.hasAttribute('data-vn-resizing')).toBe(false)
			expect(output.textContent.startsWith('end.vn.splitter {"from":50,')).toBe(true)
			const dragged = requireValue(separator.getAttribute('aria-valuenow'))
			await traverseAccessibleWithin('Splitter', 'separator', 'Shipment list size')
			await pressKeys('{Enter}')
			expect(separator.getAttribute('aria-valuetext')).toBe('Collapsed')
			expect(readPerception('Splitter')).not.toContain('LF-2041 to Gdańsk')
			expect(isRendered(primary)).toBe(false)
			await placeShowcaseCapture(
				PORTFOLIO,
				'splitter-collapsed',
				CAPTURE,
				requireValue(document.getElementById('splitter-horizontal')),
			)
			placed.add('splitter-collapsed')
			await pressKeys('{Enter}')
			expect(separator.getAttribute('aria-valuenow')).toBe(dragged)
			expect(isRendered(primary)).toBe(true)
			const route = resolveRendered('separator', 'Route map size')
			expect(readStyle(requireValue(route.parentElement), 'flex-direction')).toBe('column')
			await traverseAccessibleWithin('Splitter', 'separator', 'Route map size')
			await pressKeys('{ArrowDown}')
			expect(route.getAttribute('aria-valuenow')).toBe('50')
			await placeShowcaseCapture(
				PORTFOLIO,
				'splitter-vertical',
				CAPTURE,
				requireValue(document.getElementById('splitter-vertical')),
			)
			placed.add('splitter-vertical')
			// The disabled separator keeps its tab stop and refuses every key.
			await pressKeys('{Tab}')
			const disabled = requireValue(document.activeElement)
			expect([readName(disabled), disabled.getAttribute('aria-disabled')]).toStrictEqual([
				'Archive list size',
				'true',
			])
			await pressKeys('{ArrowRight}{End}{Enter}')
			expect(disabled.getAttribute('aria-valuenow')).toBe('50')
			await placeShowcaseCapture(
				PORTFOLIO,
				'splitter-disabled',
				CAPTURE,
				requireValue(document.getElementById('splitter-disabled')),
			)
			placed.add('splitter-disabled')
			// Forced colors draw the divider and the grip in the canvas text color.
			const probe = mount(document.createElement('span'))
			probe.style.setProperty('color', 'CanvasText')
			await stageMedia({ forced: true })
			try {
				expect(
					[
						readStyle(separator, 'border-left-color', '::before'),
						readStyle(separator, 'border-left-color', '::after'),
					].map((color) => matchesColor(color, readStyle(probe, 'color'))),
				).toStrictEqual([true, true])
			} finally {
				await releaseMedia()
				probe.remove()
			}
			JOURNAL.record('observe', 'Splitter accessibility', describeTree(region))
			proven.add('Journey')
			proven.add('Refusal')
		},
	)

	it(
		'shows Reboot element defaults and every bare control neutral at rest, invalid after a check, and focused by keyboard',
		buildCaptureTest(
			{
				states: ['reboot-rest', 'reboot-invalid'],
				owner: resolveRegistryOwner(GROUPS, 'reboot'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Reboot')
			const region = page.getByRole('region', { name: 'Reboot', exact: true }).element()
			const figure = requireValue(document.getElementById('reboot-controls'))
			const fields = [...figure.querySelectorAll<HTMLElement>('input, select, textarea')]
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'reboot-rest', CAPTURE, region)
			placed.add('reboot-rest')
			// Tab reaches the first field and marks none: a pristine field stays neutral.
			const first = await traverseAccessible('Port name (required)')
			expect(first).toBe(fields[0])
			expect(fields.filter((field) => field.matches(':user-invalid'))).toStrictEqual([])
			// Enter in a text field submits its form, so the browser validates every field at once.
			await pressKeys('{Enter}')
			expect(fields.filter((field) => !field.matches(':user-invalid'))).toStrictEqual([])
			expect(document.activeElement).toBe(first)
			expect(first.matches(':focus-visible')).toBe(true)
			await placeShowcaseCapture(PORTFOLIO, 'reboot-invalid', CAPTURE, figure)
			placed.add('reboot-invalid')
			await typeAccessible('Port name (required)', 'Gdańsk')
			expect(first.matches(':user-invalid')).toBe(false)
			JOURNAL.record('observe', 'Reboot focus order', describeFocus(figure))
			proven.add('Journey')
			proven.add('Refusal')
		},
	)

	it(
		'admits files into the File drop by keyboard, paints it under a dragged file, and lists each refusal with its reason',
		buildCaptureTest(
			{
				states: ['file-drop-rest', 'file-drop-over', 'file-drop-accepted', 'file-drop-refused'],
				owner: resolveRegistryOwner(GROUPS, 'file-drop'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('File drop')
			const region = page.getByRole('region', { name: 'File drop', exact: true }).element()
			const figure = requireValue(document.getElementById('file-drop-area'))
			const drop = requireValue(figure.querySelector<HTMLElement>('[data-vn-intake]'))
			expect(readPerception('Intake status')).toBe('No files accepted.')
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'file-drop-rest', CAPTURE, region)
			placed.add('file-drop-rest')
			const rest = readStyle(drop, 'background-color')
			// The area wears the drop-zone skin, whose dashed outline reads 3:1 against the card it crosses.
			expect(drop.classList.contains('drop-zone')).toBe(true)
			expect(readStyle(drop, 'outline-style')).toBe('dashed')
			const restOutline = readStyle(drop, 'outline-color')
			expect(readColorContrast(drop, restOutline)).toBeGreaterThanOrEqual(3)
			await sendFileDrag('dragEnter', 'status', 'Intake status', ['over.txt'])
			try {
				await sendFileDrag('dragOver', 'status', 'Intake status', ['over.txt'])
				await waitForCondition('File drop marks its area under a dragged file', () =>
					drop.hasAttribute('data-vn-over'),
				)
				expect(readStyle(drop, 'background-color')).not.toBe(rest)
				// The over state changes the outline's color and keeps its geometry.
				expect(readStyle(drop, 'outline-color')).not.toBe(restOutline)
				await placeShowcaseCapture(PORTFOLIO, 'file-drop-over', CAPTURE, figure)
				placed.add('file-drop-over')
				// The drag holds through the placement, so the frame pictures the marked area.
				expect(readStyle(drop, 'outline-style')).toBe('dashed')
			} finally {
				await sendFileDrag('dragCancel', 'status', 'Intake status', ['over.txt'])
			}
			await waitForCondition(
				'File drop clears the mark when the drag leaves without a drop',
				() => !drop.hasAttribute('data-vn-over'),
			)
			expect(readPerception('Intake status')).toBe('No files accepted.')
			await chooseAccessible(
				'Add files here',
				[
					{ name: 'manifest.txt', mime: 'text/plain', bytes: [77, 97, 110] },
					{ name: 'label.pdf', mime: 'application/pdf', bytes: [37, 80, 68, 70] },
				],
				{ keyboard: true },
			)
			await waitForText(
				'File drop admits a keyboard choice',
				() => readPerception('Intake status'),
				'2 files accepted from the file picker.',
				{ exact: true },
			)
			const accepted = requireValue(document.getElementById('file-drop-accepted'))
			expect([...accepted.children].map((item) => item.textContent.trim())).toStrictEqual([
				'manifest.txt Text · 3 bytes',
				'label.pdf PDF · 4 bytes',
			])
			await placeShowcaseCapture(PORTFOLIO, 'file-drop-accepted', CAPTURE, figure)
			placed.add('file-drop-accepted')
			await chooseAccessible('Add files here', [
				{ name: 'manifest.txt', mime: 'text/plain', bytes: [77] },
				{ name: 'unaccepted.exe', mime: 'application/octet-stream', bytes: [0] },
			])
			await waitForText(
				'File drop refuses a mixed choice',
				() => readPerception('Intake status'),
				'No files accepted from the file picker.',
				{ exact: true },
			)
			const refused = requireValue(document.getElementById('file-drop-refused'))
			expect([...refused.children].map((item) => item.textContent.trim())).toStrictEqual([
				'unaccepted.exe must be PDF, PNG, JPEG, or plain text.',
			])
			expect([...accepted.children].map((item) => item.textContent.trim())).toStrictEqual([
				'None yet',
			])
			await placeShowcaseCapture(PORTFOLIO, 'file-drop-refused', CAPTURE, figure)
			placed.add('file-drop-refused')
			JOURNAL.record('observe', 'File drop accessibility', describeTree(region))
			proven.add('Journey')
			proven.add('Refusal')
		},
	)

	it(
		'keeps attached files across two keyboard choices, removes one by keyboard, and submits and resets what the list shows',
		buildCaptureTest(
			{
				states: ['file-drop-attached', 'file-drop-submitted'],
				owner: resolveRegistryOwner(GROUPS, 'file-drop'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			const long = 'harbor-master-clearance-certificate-for-the-northern-terminal-berth-seven.txt'
			await buildJourney(OWN, CAPTURE)
			await clickContents('File drop')
			const figure = requireValue(document.getElementById('file-drop-attach'))
			const list = requireValue(figure.querySelector('ul[data-vn-files]'))
			expect(readPerception('Attachment status')).toBe('No files attached.')
			await chooseAccessible(
				'Attach files',
				[
					{ name: 'manifest.txt', mime: 'text/plain', bytes: [77, 97, 110] },
					{ name: 'label.pdf', mime: 'application/pdf', bytes: [37, 80, 68, 70] },
				],
				{ keyboard: true },
			)
			await waitForText(
				'Attachments form keeps a keyboard choice',
				() => readPerception('Attachment status'),
				'2 files attached.',
				{ exact: true },
			)
			// The second visit starts on the input the first one left focused and reaches it again by Tab.
			await chooseAccessible('Attach files', [{ name: long, mime: 'text/plain', bytes: [66] }], {
				keyboard: true,
			})
			await waitForText(
				'Attachments form keeps both keyboard choices',
				() => readPerception('Attachment status'),
				'3 files attached.',
				{ exact: true },
			)
			expect(
				[...list.querySelectorAll<HTMLElement>(':scope > li')].map((row) => row.innerText.trim()),
			).toStrictEqual(['manifest.txt', 'label.pdf', long])
			// The long name wraps inside its row, so the page never scrolls sideways and no Remove button
			// passes the figure's right edge.
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
			const removers = [...list.querySelectorAll('button')]
			expect(removers.map((button) => readName(button))).toStrictEqual([
				'Remove manifest.txt',
				'Remove label.pdf',
				`Remove ${long}`,
			])
			const edge = figure.getBoundingClientRect().right
			expect(
				removers.filter((button) => button.getBoundingClientRect().right > edge),
			).toStrictEqual([])
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'file-drop-attached', CAPTURE, figure)
			placed.add('file-drop-attached')
			// Enter on a row's button removes that file and hands focus to the next row's button.
			await traverseAccessible('Remove manifest.txt')
			await pressKeys('{Enter}')
			await waitForText(
				'Attachments form removes a file by keyboard',
				() => readPerception('Attachment status'),
				'2 files attached.',
				{ exact: true },
			)
			expect(
				[...list.querySelectorAll<HTMLElement>(':scope > li')].map((row) => row.innerText.trim()),
			).toStrictEqual(['label.pdf', long])
			expect(readName(requireValue(readActiveElement()))).toBe('Remove label.pdf')
			expect(readRefusal('button', 'Remove manifest.txt')).toBe(
				'No interactive element has the accessible name "Remove manifest.txt"',
			)
			const submit = await traverseAccessible('Submit')
			await pressKeys('{Enter}')
			await waitForText(
				'Attachments form submits what its list shows',
				() => readPerception('Attachment status'),
				`Submitted 2 files: label.pdf, ${long}.`,
				{ exact: true },
			)
			expect(readActiveElement()).toBe(submit)
			await placeShowcaseCapture(PORTFOLIO, 'file-drop-submitted', CAPTURE, figure)
			placed.add('file-drop-submitted')
			// Reset drops every attached file, so its first press arms it and names the loss.
			const reset = await traverseAccessible('Reset')
			await pressKeys('{Enter}')
			await waitForText(
				'Attachments form arms Reset on its first press',
				() => readPerception('Attachment status'),
				'Reset removes every attached file. Choose Confirm to reset.',
				{ exact: true },
			)
			expect(reset.innerText.trim()).toBe('Confirm')
			expect(readName(reset)).toBe('Confirm')
			expect(list.children).toHaveLength(2)
			await pressKeys('{Enter}')
			await waitForText(
				'Attachments form clears on Confirm',
				() => readPerception('Attachment status'),
				'No files attached.',
				{ exact: true },
			)
			expect(list.children).toHaveLength(0)
			// Focus stays on the disarmed Reset button, which reads Reset again.
			expect(readActiveElement()).toBe(reset)
			expect(readName(reset)).toBe('Reset')
			await pressKeys('{Shift>}{Tab}{/Shift}')
			expect(readActiveElement()).toBe(submit)
			await pressKeys('{Enter}')
			await waitForText(
				'Attachments form submits no files after Reset',
				() => readPerception('Attachment status'),
				'Submitted no files.',
				{ exact: true },
			)
			JOURNAL.record('observe', 'File drop attachments accessibility', describeTree(figure))
			proven.add('Journey')
			proven.add('Refusal')
		},
	)

	it(
		'replaces a pending directory search and chooses a remote suggestion',
		buildCaptureTest(
			{
				states: [
					'remote-suggestions-loading',
					'remote-suggestions-aborted',
					'remote-suggestions-results',
					'remote-suggestions-empty',
				],
				owner: resolveRegistryOwner(GROUPS, 'remote-suggestions'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Remote suggestions')
			const region = page.getByRole('region', { name: 'Remote suggestions', exact: true }).element()
			await traverseAccessible('Search the port directory')
			await typeAccessible('Search the port directory', 'g')
			await waitForText(
				'directory query started',
				() => readPerception('Directory status'),
				'Searching for “g”…',
				{ exact: true },
			)
			await expect.element(page.getByText('Loading ports…', { exact: true })).toBeVisible()
			await placeShowcaseCapture(PORTFOLIO, 'remote-suggestions-loading', CAPTURE, region)
			placed.add('remote-suggestions-loading')
			await pressKeys('d')
			await waitForText(
				'outgoing query aborted',
				() => readPerception('Canceled search'),
				'Canceled search for “g”.',
				{ exact: true },
			)
			await placeShowcaseCapture(PORTFOLIO, 'remote-suggestions-aborted', CAPTURE, region)
			placed.add('remote-suggestions-aborted')
			await waitForText(
				'directory results arrive',
				() => readPerception('Directory status'),
				'2 ports found.',
				{ exact: true, budget: 5000 },
			)
			expect(page.getByRole('option').elements().map(readName)).toEqual(['Gdańsk', 'Gdynia'])
			await placeShowcaseCapture(PORTFOLIO, 'remote-suggestions-results', CAPTURE, region)
			placed.add('remote-suggestions-results')
			await pressKeys('{ArrowDown}{Enter}')
			expect(readControlValue('combobox', 'Search the port directory')).toBe('Gdańsk')
			await fillAccessible('Search the port directory', 'zz')
			await waitForText(
				'empty directory response',
				() => readPerception('Directory status'),
				'No matching ports. Try another name.',
				{ exact: true, budget: 5000 },
			)
			await expect
				.element(
					page
						.getByRole('region', { name: 'Remote suggestions', exact: true })
						.getByText('No matching ports', { exact: true }),
				)
				.toBeVisible()
			expect(page.getByRole('option').elements()).toHaveLength(0)
			await placeShowcaseCapture(PORTFOLIO, 'remote-suggestions-empty', CAPTURE, region)
			placed.add('remote-suggestions-empty')
			await pressKeys('{Escape}')
		},
	)

	it(
		'filters, highlights, bounds, flips, and completes the shared suggestion list',
		buildCaptureTest(
			{
				states: [
					'suggestion-lists-rest',
					'suggestion-lists-matched',
					'suggestion-lists-tall',
					'suggestion-lists-flipped',
					'suggestion-lists-large',
					'suggestion-lists-source',
				],
				owner: resolveRegistryOwner(GROUPS, 'suggestion-lists'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Suggestion lists')
			const region = page.getByRole('region', { name: 'Suggestion lists', exact: true }).element()
			const local = page.getByRole('figure', { name: 'Local filter', exact: true }).element()
			expect(page.getByRole('listbox').elements()).toHaveLength(0)
			await placeShowcaseCapture(PORTFOLIO, 'suggestion-lists-rest', CAPTURE, local)
			placed.add('suggestion-lists-rest')
			await traverseAccessible('Port of call')
			await typeAccessible('Port of call', 'hav')
			const ports = page.getByRole('listbox', { name: 'Ports of call', exact: true })
			await expect.element(ports).toBeVisible()
			expect(ports.getByRole('option').elements().map(readName)).toEqual([
				'Bremerhaven',
				'Cuxhaven',
				'Le Havre',
			])
			// The count sentence is the engine's visually hidden output, written after the input settles.
			const count = requireValue(local.querySelector('[data-vn-autocomplete] > output'))
			await waitForText('the count sentence settles', () => count.textContent, '3 results', {
				exact: true,
			})
			await placeShowcaseCapture(PORTFOLIO, 'suggestion-lists-matched', CAPTURE, region)
			placed.add('suggestion-lists-matched')
			await pressKeys('{Escape}')
			await fillAccessible('Port of call', '')
			await pressKeys('{ArrowDown}')
			await expect.element(ports).toBeVisible()
			expect(ports.getByRole('option').elements()).toHaveLength(24)
			const frame = requireValue(ports.element().parentElement)
			expect(frame.getBoundingClientRect().height).toBeLessThanOrEqual(256)
			expect(frame.scrollHeight).toBeGreaterThan(frame.clientHeight)
			await placeShowcaseCapture(PORTFOLIO, 'suggestion-lists-tall', CAPTURE, region)
			placed.add('suggestion-lists-tall')
			await pressKeys('{Escape}')
			// The person brings the Vessel field to the foot of the window, where only the room above it
			// holds the list.
			const vessel = resolveRendered('combobox', 'Vessel')
			vessel.scrollIntoView({ block: 'end', behavior: 'instant' })
			await settleShowcaseScroll()
			await clickAccessible('combobox', 'Vessel')
			await pressKeys('{ArrowDown}')
			const vessels = page.getByRole('listbox', { name: 'Vessels', exact: true })
			await expect.element(vessels).toBeVisible()
			const above = requireValue(vessels.element().parentElement).getBoundingClientRect()
			const field = vessel.getBoundingClientRect()
			assert.isBelow(innerHeight - field.bottom, above.height)
			assert.isAtMost(above.bottom, field.top)
			JOURNAL.record(
				'observe',
				'Vessel list flipped above its field',
				`field=${field.top}..${field.bottom} list=${above.top}..${above.bottom} viewport=${innerHeight}`,
			)
			await placeViewportCapture(PORTFOLIO, 'suggestion-lists-flipped', CAPTURE)
			placed.add('suggestion-lists-flipped')
			await pressKeys('{Escape}')
			// The Anchorage host wears listbox-lg, so its open list reaches past the rows the tall list
			// shows and stops on a part-shown row. The person brings the field to mid-window, where the
			// room under it holds the whole list.
			resolveRendered('combobox', 'Anchorage').scrollIntoView({
				block: 'center',
				behavior: 'instant',
			})
			await settleShowcaseScroll()
			await clickAccessible('combobox', 'Anchorage')
			await pressKeys('{ArrowDown}')
			const anchorages = page.getByRole('listbox', { name: 'Anchorages', exact: true })
			await expect.element(anchorages).toBeVisible()
			expect(anchorages.getByRole('option').elements()).toHaveLength(20)
			const anchorage = requireValue(anchorages.element().parentElement)
			expect(anchorage.getBoundingClientRect().height).toBeGreaterThan(256)
			expect(anchorage.scrollHeight).toBeGreaterThan(anchorage.clientHeight)
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
			await placeShowcaseCapture(PORTFOLIO, 'suggestion-lists-large', CAPTURE, region)
			placed.add('suggestion-lists-large')
			await pressKeys('{Escape}')
			const directory = requireValue(
				region.querySelector<HTMLElement>('[data-vn-autocomplete][data-vn-filter="none"]'),
			)
			await typeAccessible('Port directory', 'ro')
			await waitForCondition(
				'the source search is busy',
				() => directory.getAttribute('aria-busy') === 'true',
				COMPONENT_WAIT,
			)
			await expect
				.element(page.getByText('Searching the directory…', { exact: true }))
				.toBeVisible()
			await waitForText(
				'the directory answers',
				() => readPerception('Port directory status'),
				'3 ports found.',
				{ exact: true, budget: 5000 },
			)
			assert.equal(directory.getAttribute('aria-busy'), 'false')
			expect(
				page
					.getByRole('listbox', { name: 'Directory results', exact: true })
					.getByRole('option')
					.elements()
					.map(readName),
			).toEqual(['Rotterdam', 'Rostock', 'Rosyth'])
			await placeShowcaseCapture(PORTFOLIO, 'suggestion-lists-source', CAPTURE, region)
			placed.add('suggestion-lists-source')
			await pressKeys('{Escape}')
			proven.add('Journey')
		},
	)

	it(
		'reads every status dot by its word and each mark that stands alone by its name',
		buildCaptureTest(
			{
				states: ['status-dots-rest'],
				owner: resolveRegistryOwner(GROUPS, 'status-dots'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Status dots')
			const figure = page.getByRole('figure', { name: 'Shapes and colors', exact: true }).element()
			expect([...figure.querySelectorAll(':scope > .card-body > span')].map(readText)).toEqual([
				'Scheduled',
				'Queued',
				'Complete',
				'Update',
				'At risk',
				'Failed',
				'Draft',
				'Paused',
			])
			expect(
				page
					.getByRole('figure', { name: 'Marks without words', exact: true })
					.getByRole('img')
					.elements()
					.map(readName),
			).toEqual(['Delivered', 'Delayed', 'Held at customs'])
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'status-dots-rest', CAPTURE, figure)
			placed.add('status-dots-rest')
			proven.add('Journey')
		},
	)

	it(
		'reads every avatar by its name, one square per form at each size, and the size an avatar sets on itself',
		buildCaptureTest(
			{
				states: ['avatars-rest'],
				owner: resolveRegistryOwner(GROUPS, 'avatars'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Avatars')
			expect(document.title).toBe(`Avatars · ${TITLE}`)
			const forms = page.getByRole('figure', { name: 'Identity forms', exact: true })
			const own = page.getByRole('figure', { name: 'Size on the avatar', exact: true })
			const bands = [...forms.getByRole('group').elements(), ...own.getByRole('group').elements()]
			expect(bands.map(readName)).toEqual([
				'35 px in small text',
				'40 px in body text',
				'50 px in fs-5 text',
				'60 px in fs-4 text from 1200 px wide',
				'35 px from small text alone',
				'50 px from fs-5 on each avatar in small text',
			])
			const people = [
				'Ines Duarte',
				'Tomas Berg',
				'Lena Moss',
				'Kai Ito',
				'Maya Wren',
				'Unknown sender',
			]
			const sides = bands.map((band, index) => {
				const marks = page.elementLocator(band).getByRole('img').elements()
				expect(marks.map(readName)).toEqual(
					index < 4 ? people : ['Ines Duarte', 'Maya Wren', 'Unknown sender'],
				)
				const boxes = marks.map((mark) => mark.getBoundingClientRect())
				for (const box of boxes) {
					assert.equal(box.width, box.height)
					assert.equal(box.width, requireValue(boxes[0]).width)
				}
				return requireValue(boxes[0]).width
			})
			const [small, body, larger, largest, alone, sized] = sides
			expect([small, body, larger, alone, sized]).toEqual([35, 40, 50, 35, 50])
			// Bootstrap's responsive fs-4 reaches 1.5rem from 1200 px and stays above fs-5 below it.
			const [low, high] = OWN.width >= 1200 ? [60, 60] : [50.5, 59.5]
			assert.isAtLeast(requireValue(largest), low)
			assert.isAtMost(requireValue(largest), high)
			// The rows wrap inside the page, so nothing scrolls sideways at this variant.
			assert.isAtMost(document.documentElement.scrollWidth, innerWidth)
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'avatars-rest', CAPTURE, forms.element())
			placed.add('avatars-rest')
			proven.add('Journey')
		},
	)

	it(
		'follows the voyage log by keyboard, holds the last stage at its end, and follows a stage link',
		buildCaptureTest(
			{
				states: ['scrollspy-rest', 'scrollspy-end'],
				owner: resolveRegistryOwner(GROUPS, 'scrollspy'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Scrollspy')
			const figure = page.getByRole('figure', { name: 'List group', exact: true }).element()
			const log = page.getByRole('region', { name: 'Voyage log', exact: true }).element()
			const stages = { navigation: 'Voyage stages' }
			// From lg the log is a bounded scroller; below it the log takes its natural height and the page scrolls.
			const bounded = log.scrollHeight > log.clientHeight
			assert.equal(getComputedStyle(log).overflowY, bounded ? 'auto' : 'visible')
			await waitForCondition(
				'the first stage is marked',
				() => readScrollspySelection(stages) === 'Booked',
				COMPONENT_WAIT,
			)
			assert.equal(readPerception('Marked stage'), 'Booked')
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'scrollspy-rest', CAPTURE, figure)
			placed.add('scrollspy-rest')
			assert.equal(await traverseFocus('region', 'Voyage log'), log)
			await pressKeys('{End}')
			// Below lg several stages sit in the observer band at once, so the mark follows the page and only its agreement with the line under the log is exact.
			await waitForCondition(
				'the log end marks the last stage',
				() =>
					bounded
						? readScrollspySelection(stages) === 'Berthed' &&
							log.scrollTop + log.clientHeight >= log.scrollHeight - 1
						: scrollY > 0,
				COMPONENT_WAIT,
			)
			assert.isTrue(
				!bounded || readPerception('Marked stage') === 'Berthed',
				readPerception('Marked stage'),
			)
			await placeShowcaseCapture(PORTFOLIO, 'scrollspy-end', CAPTURE, figure)
			placed.add('scrollspy-end')
			await pressKeys('{Home}')
			await waitForCondition(
				'the log start marks the first stage',
				() =>
					(!bounded || readScrollspySelection(stages) === 'Booked') &&
					readFollowOffset(log, bounded) === 0,
				COMPONENT_WAIT,
			)
			await clickAccessible('link', 'At sea')
			await waitForCondition(
				'the stage link scrolls its section into the band',
				() =>
					(bounded
						? readScrollspySelection(stages) === 'At sea'
						: readScrollspySelection(stages) !== 'none') && readFollowOffset(log, bounded) > 0,
				COMPONENT_WAIT,
			)
			assert.equal(readPerception('Marked stage'), readScrollspySelection(stages))
			assert.isTrue(
				!bounded || readScrollspySelection(stages) === 'At sea',
				readScrollspySelection(stages),
			)
			// Below lg the page scrolls the spied sections through the viewport, so the pills mark their hold once the plan is in view.
			page.getByRole('region', { name: 'Cargo plan', exact: true }).element().scrollIntoView({
				block: 'center',
				behavior: 'instant',
			})
			await waitForCondition(
				'the pills mark a hold',
				() => readScrollspySelection({ navigation: 'Cargo holds' }) !== 'none',
				COMPONENT_WAIT,
			)
			assert.include(
				['Forward hold', 'Middle hold', 'Aft hold'],
				readScrollspySelection({ navigation: 'Cargo holds' }),
			)
			proven.add('Journey')
		},
	)

	it(
		'opens the toast stack reference and its receipt dialog',
		buildCaptureTest(
			{
				states: [
					'toast-queue-ready',
					'toast-queue-queued',
					'toast-queue-alert',
					'toast-queue-dialog',
				],
				owner: resolveRegistryOwner(GROUPS, 'toast-queue'),
				variant: VARIANT,
				timeout: 30_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Toast queue')
			const region = page.getByRole('region', { name: 'Toast queue', exact: true }).element()
			await expect
				.element(page.getByRole('button', { name: 'Push receipt', exact: true }))
				.toBeVisible()
			await expect
				.element(page.getByRole('button', { name: 'Close silent receipt', exact: true }))
				.toBeVisible()
			await expect
				.element(page.getByRole('button', { name: 'Close alert receipt', exact: true }))
				.toBeVisible()
			await placeShowcaseCapture(PORTFOLIO, 'toast-queue-ready', CAPTURE, region)
			placed.add('toast-queue-ready')
			const stack = page.getByRole('group', { name: 'Receipts', exact: true })
			await traverseAccessible('Push receipt')
			await pressKeys('{Enter}')
			await clickAccessible('button', 'Silent receipt')
			await waitForText(
				'receipts wait beyond the limit',
				() => readPerception('Toast queue'),
				'2 more',
			)
			expect(stack.getByRole('button').elements()).toHaveLength(2)
			await placeShowcaseCapture(PORTFOLIO, 'toast-queue-queued', CAPTURE, region)
			placed.add('toast-queue-queued')
			await clickAccessible('button', 'Close silent receipt')
			await waitForText(
				'ordinary receipt admitted',
				() => readPerception('Toast queue'),
				'Receipt saved.',
			)
			await waitForCondition(
				'ordinary receipt announced',
				() => stack.getByRole('status').element().textContent === 'Receipt saved.',
			)
			await waitForCondition('ordinary receipt can be dismissed', () =>
				page
					.getByRole('button', { name: 'Close receipt', exact: true })
					.elements()
					.some(isReachable),
			)
			await clickAccessible('button', 'Close receipt')
			await waitForText(
				'silent receipt admitted',
				() => readPerception('Toast queue'),
				'Background receipt saved.',
			)
			await waitForCondition('silent receipt can be dismissed', () =>
				page
					.getByRole('button', { name: 'Close receipt', exact: true })
					.elements()
					.some(isReachable),
			)
			expect(stack.getByRole('status').element().textContent).not.toContain(
				'Background receipt saved.',
			)
			expect(stack.getByRole('alert').element().textContent).not.toContain(
				'Background receipt saved.',
			)
			await clickAccessible('button', 'Close receipt')
			await clickAccessible('button', 'Alert receipt')
			await waitForCondition(
				'pushed alert appears',
				() =>
					page.getByRole('button', { name: 'Close receipt', exact: true }).elements().length === 1,
			)
			await clickAccessible('button', 'Close alert receipt')
			await clickAccessible('button', 'Push receipt')
			await waitForText(
				'ordinary receipt appears beside the alert',
				() => readPerception('Toast queue'),
				'Receipt saved.',
			)
			await waitForCondition(
				'both pushed receipts occupy the stack',
				() => stack.getByRole('button').elements().length === 2,
			)
			await parkPointer()
			await waitForCondition(
				'ordinary receipt expires while the alert persists',
				() =>
					stack.getByRole('button').elements().length === 1 &&
					readPerception('Toast queue').includes('Dock 4 closes in ten minutes.'),
				{ budget: 8000 },
			)
			expect(
				requireValue(resolveAccessible('button', 'Close receipt').parentElement).innerText,
			).toBe('Dock 4 closes in ten minutes.')
			await placeShowcaseCapture(PORTFOLIO, 'toast-queue-alert', CAPTURE, region)
			placed.add('toast-queue-alert')
			await clickAccessible('button', 'Close receipt')
			await clickAccessible('button', 'Open dialog')
			await expect
				.element(page.getByRole('dialog', { name: 'Hold receipts', exact: true }))
				.toBeVisible()
			await expect
				.element(page.getByRole('button', { name: 'Queue receipt', exact: true }))
				.toBeVisible()
			await waitForCondition('the receipt dialog accepts queued receipts', () =>
				page
					.getByRole('button', { name: 'Queue receipt', exact: true })
					.elements()
					.some(isReachable),
			)
			await clickAccessible('button', 'Queue receipt')
			await waitForCondition(
				'dialog holds a receipt despite spare capacity',
				() => stack.element().getAttribute('data-vn-hidden-count') === '1',
			)
			expect(stack.getByRole('button').elements()).toHaveLength(0)
			expect(stack.getByRole('status').element().textContent).not.toBe(
				'Receipt queued from the dialog.',
			)
			await placeViewportCapture(PORTFOLIO, 'toast-queue-dialog', CAPTURE)
			placed.add('toast-queue-dialog')
			await clickAccessible('button', 'Close dialog')
			await waitForCondition(
				'the receipt dialog closes',
				() =>
					page.getByRole('dialog', { name: 'Hold receipts', exact: true }).elements().length === 0,
			)
			await waitForText(
				'closing the dialog admits the queued receipt',
				() => readPerception('Toast queue'),
				'Receipt queued from the dialog.',
			)
			// The expiry wait, the dialog, and the queued admission outlast the 15,000 ms browser default.
		},
	)

	it(
		'refuses a receipt while Refuse new receipts is on and admits the next once it is off',
		buildCaptureTest(
			{
				states: ['toast-queue-refused'],
				owner: resolveRegistryOwner(GROUPS, 'toast-queue'),
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Toast queue')
			const region = page.getByRole('region', { name: 'Toast queue', exact: true }).element()
			const stack = page.getByRole('group', { name: 'Receipts', exact: true })
			await traverseAccessible('Refuse new receipts')
			await pressKeys(' ')
			await waitForState('switch', 'Refuse new receipts', 'checked')
			// Closing the silent receipt frees a place, so the next push reaches admission at once.
			await clickAccessible('button', 'Close silent receipt')
			await waitForCondition(
				'a place frees in the stack',
				() => stack.getByRole('button').elements().length === 1,
				COMPONENT_WAIT,
			)
			expect(readPerception('Toast queue')).not.toContain('Receipt refused.')
			const waiting = stack.element().getAttribute('data-vn-hidden-count')
			await clickAccessible('button', 'Push receipt')
			await waitForText(
				'the refusal line reads',
				() => readPerception('Toast queue'),
				'Receipt refused.',
			)
			expect(stack.getByRole('button').elements()).toHaveLength(1)
			expect(stack.element().getAttribute('data-vn-hidden-count')).toBe(waiting)
			expect(readPerception('Toast queue')).not.toContain('Receipt saved.')
			expect(readPerception('Toast queue')).not.toMatch(/\d+ more/u)
			await placeShowcaseCapture(PORTFOLIO, 'toast-queue-refused', CAPTURE, region)
			placed.add('toast-queue-refused')
			await clickAccessible('switch', 'Refuse new receipts')
			await waitForState('switch', 'Refuse new receipts', 'checked', { absent: true })
			await clickAccessible('button', 'Push receipt')
			await waitForText(
				'the next receipt is admitted',
				() => readPerception('Toast queue'),
				'Receipt saved.',
			)
			expect(readPerception('Toast queue')).not.toContain('Receipt refused.')
			proven.add('Journey')
		},
	)

	it(
		'adds and removes recipients in Tags input and restores them with Reset',
		buildCaptureTest(
			{
				states: ['tags-input-open', 'tags-input-committed', 'tags-input-duplicate'],
				owner: resolveRegistryOwner(GROUPS, 'tags-input'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Tags input')
			const region = page.getByRole('region', { name: 'Tags input', exact: true }).element()
			const field = page.getByRole('combobox', { name: 'Recipients (required)', exact: true })
			await field.fill('Oper')
			await expect
				.element(page.getByRole('listbox', { name: 'Contacts', exact: true }))
				.toBeVisible()
			await placeShowcaseCapture(PORTFOLIO, 'tags-input-open', CAPTURE, region)
			placed.add('tags-input-open')
			await pressKeys('{ArrowDown}{Enter}')
			await expect
				.element(page.getByRole('button', { name: 'Remove Operations', exact: true }))
				.toBeVisible()
			await expect
				.element(page.getByRole('listbox', { name: 'Contacts', exact: true }))
				.toBeVisible()
			await placeShowcaseCapture(PORTFOLIO, 'tags-input-committed', CAPTURE, region)
			placed.add('tags-input-committed')
			await field.fill('operations@harborexpress.test')
			await pressKeys('{Enter}')
			await expect
				.element(page.getByText('operations@harborexpress.test is already added.', { exact: true }))
				.toBeVisible()
			await placeShowcaseCapture(PORTFOLIO, 'tags-input-duplicate', CAPTURE, region)
			placed.add('tags-input-duplicate')
			await field.fill('')
			await pressKeys('{Escape}{ArrowLeft}{Delete}')
			expect(
				page.getByRole('button', { name: 'Remove Operations', exact: true }).elements(),
			).toHaveLength(0)
			await clickAccessible('button', 'Reset recipients')
			await expect
				.element(page.getByRole('button', { name: 'Remove Harbor desk', exact: true }))
				.toBeVisible()
		},
	)

	it(
		'navigates the Tree folder outline with disclosure keys and typeahead',
		buildCaptureTest(
			{
				states: ['tree-expanded'],
				owner: resolveRegistryOwner(GROUPS, 'tree'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Tree')
			const region = page.getByRole('region', { name: 'Tree', exact: true }).element()
			await clickAccessible('treeitem', 'Projects')
			await expect
				.element(
					page.getByRole('treeitem', {
						name: 'Baltic service timetables, crossings, and port calls',
						exact: true,
					}),
				)
				.toBeVisible()
			await pressKeys('{ArrowRight}{ArrowRight}{ArrowRight}')
			expect(document.activeElement).toBe(
				page.getByRole('treeitem', { name: 'Sailing brief', exact: true }).element(),
			)
			await pressKeys('{ArrowLeft}{ArrowLeft}')
			expect(
				page.getByRole('treeitem', { name: 'Sailing brief', exact: true }).elements(),
			).toHaveLength(0)
			await pressKeys('{Home}*')
			await expect
				.element(page.getByRole('treeitem', { name: 'October sailings', exact: true }))
				.toBeVisible()
			await pressKeys('oc')
			expect(document.activeElement).toBe(
				page.getByRole('treeitem', { name: 'October sailings', exact: true }).element(),
			)
			await placeShowcaseCapture(PORTFOLIO, 'tree-expanded', CAPTURE, region)
			placed.add('tree-expanded')
			await pressKeys('{Home}{ArrowLeft}')
			expect(
				page
					.getByRole('treeitem', {
						name: 'Baltic service timetables, crossings, and port calls',
						exact: true,
					})
					.elements(),
			).toHaveLength(0)
		},
	)

	it(
		'opens a lazy folder, reports an offline archive, and reads the outline right to left',
		buildCaptureTest(
			{
				states: ['tree-lazy-loaded', 'tree-lazy-failed'],
				owner: resolveRegistryOwner(GROUPS, 'tree'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Tree')
			const region = page.getByRole('region', { name: 'Tree', exact: true }).element()
			const mirrored = page
				.getByRole('tree', { name: 'Right-to-left folders', exact: true })
				.element()
			expect(getComputedStyle(mirrored).direction).toBe('rtl')
			expect(readPerception('Archive status')).toBe('No folder opened')
			await clickAccessible('treeitem', 'Sailing archive')
			await expect
				.element(page.getByRole('treeitem', { name: 'Baltic sailings', exact: true }))
				.toBeVisible()
			await expect
				.element(page.getByRole('treeitem', { name: 'North Sea sailings', exact: true }))
				.toBeVisible()
			expect(readPerception('Archive status')).toBe('2 folders opened')
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'tree-lazy-loaded', CAPTURE, region)
			placed.add('tree-lazy-loaded')
			await pressKeys('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowRight}')
			await waitForText(
				'the failed archive is reported',
				() => readPerception('Archive status'),
				'The archive is offline. Open it again to retry.',
				{ exact: true },
			)
			expect(
				page
					.getByRole('treeitem', { name: 'Offline archive', exact: true })
					.element()
					.getAttribute('aria-expanded'),
			).toBe('false')
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'tree-lazy-failed', CAPTURE, region)
			placed.add('tree-lazy-failed')
		},
	)

	it(
		'moves a Tree voyage plan section above its neighbor with Alt and Up, and refuses a second Up at the top',
		buildCaptureTest(
			{
				states: ['tree-reordered'],
				owner: resolveRegistryOwner(GROUPS, 'tree'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Tree')
			const region = page.getByRole('region', { name: 'Tree', exact: true }).element()
			const outline = page.getByRole('tree', { name: 'Voyage plan', exact: true }).element()
			const figure = requireValue(outline.closest('figure'))
			const order =
				'At sea(1), Watch rota(2), Departure(1), Crew briefing(2), Cargo checks(2), Arrival(1)'
			const sentence = 'Moved At sea to the top level, position 1 of 3, with 1 nested item'
			// The outline's one tab stop is Departure, and a click on a parent row toggles it, so Right
			// opens it again and Down walks its two sections to At sea.
			await clickAccessible('treeitem', 'Departure')
			await pressKeys('{ArrowRight}{ArrowDown}{ArrowDown}{ArrowDown}')
			const moved = page.getByRole('treeitem', { name: 'At sea', exact: true }).element()
			expect(document.activeElement).toBe(moved)
			await pressKeys('{Alt>}{ArrowUp}{/Alt}')
			expect(
				Array.from(
					outline.children,
					(row) => `${row.textContent.trim()}(${row.getAttribute('aria-level')})`,
				).join(', '),
			).toBe(order)
			const status = requireValue(outline.nextElementSibling)
			await waitForCondition(
				'the voyage plan reports the move',
				() => status.textContent === sentence,
			)
			expect(readPerception('Move status')).toBe(sentence)
			// At sea is first now, so a second Up has nowhere to go: the rows, levels, sentence, and focus stay.
			await pressKeys('{Alt>}{ArrowUp}{/Alt}')
			expect(
				Array.from(
					outline.children,
					(row) => `${row.textContent.trim()}(${row.getAttribute('aria-level')})`,
				).join(', '),
			).toBe(order)
			expect(readPerception('Move status')).toBe(sentence)
			expect(document.activeElement).toBe(moved)
			expect(moved.matches(':focus-visible')).toBe(true)
			// The host's Drag makes no sentence of its own, so the figure reads one sentence.
			expect(
				Array.from(figure.querySelectorAll('output'), (output) => output.textContent).filter(
					Boolean,
				),
			).toStrictEqual([sentence])
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'tree-reordered', CAPTURE, region)
			placed.add('tree-reordered')
		},
	)

	it(
		'refuses a third reviewer in Tags input and words the refusal',
		buildCaptureTest(
			{
				states: ['tags-input-maximum'],
				owner: resolveRegistryOwner(GROUPS, 'tags-input'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Tags input')
			const region = page.getByRole('region', { name: 'Tags input', exact: true }).element()
			const field = page.getByRole('combobox', { name: 'Reviewers (up to 2)', exact: true })
			for (const address of ['lead@harborexpress.test', 'audit@harborexpress.test']) {
				await field.fill(address)
				await pressKeys('{Enter}')
				await expect
					.element(page.getByRole('button', { name: `Remove ${address}`, exact: true }))
					.toBeVisible()
			}
			await field.fill('third@harborexpress.test')
			await pressKeys('{Enter}')
			await expect
				.element(page.getByText('Only 2 reviewers fit here.', { exact: true }))
				.toBeVisible()
			expect(readControlValue('combobox', 'Reviewers (up to 2)')).toBe('third@harborexpress.test')
			expect(
				page.getByRole('button', { name: /^Remove (lead|audit|third)@/u }).elements(),
			).toHaveLength(2)
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'tags-input-maximum', CAPTURE, region)
			placed.add('tags-input-maximum')
			await field.fill('')
			await pressKeys('{Escape}')
		},
	)

	it(
		'chooses listed statuses in Tags input by keyboard and refuses text that names no status',
		buildCaptureTest(
			{
				states: ['tags-input-listed'],
				owner: resolveRegistryOwner(GROUPS, 'tags-input'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Tags input')
			const region = page.getByRole('region', { name: 'Tags input', exact: true }).element()
			const field = await traverseAccessible('Shipment statuses')
			const form = requireValue(field.closest('form'))
			const statuses = page.getByRole('listbox', { name: 'Statuses', exact: true })
			const combobox = page.getByRole('combobox', { name: 'Shipment statuses', exact: true })
			await pressKeys('{ArrowDown}{Enter}')
			await expect
				.element(page.getByRole('button', { name: 'Remove Booked', exact: true }))
				.toBeVisible()
			// The chosen status leaves the open list; the rest stay in authored order.
			await expect.element(statuses).toBeVisible()
			expect(page.getByRole('option', { name: 'Booked', exact: true }).elements()).toHaveLength(0)
			expect(
				page
					.getByRole('option')
					.elements()
					.filter((option) => statuses.element().contains(option))
					.map((option) => option.textContent.trim()),
			).toStrictEqual(['In transit', 'Customs hold', 'Delayed', 'Delivered'])
			await pressKeys('booked{Enter}')
			await expect
				.element(page.getByText('Booked is already added.', { exact: true }))
				.toBeVisible()
			// The refusal closes the list, so nothing covers its sentence.
			await expect.element(combobox).toHaveAttribute('aria-expanded', 'false')
			await typeAccessible('Shipment statuses', 'in')
			await expect.element(statuses).toBeVisible()
			await pressKeys('{Escape}')
			await expect.element(combobox).toHaveAttribute('aria-expanded', 'false')
			await typeAccessible('Shipment statuses', 'docked')
			await pressKeys('{Enter}')
			await expect
				.element(page.getByText('docked is not in the list.', { exact: true }))
				.toBeVisible()
			await expect.element(combobox).toHaveAttribute('aria-expanded', 'false')
			expect(readControlValue('combobox', 'Shipment statuses')).toBe('docked')
			expect(
				page.getByRole('button', { name: /^Remove (Booked|docked)$/u }).elements(),
			).toHaveLength(1)
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'tags-input-listed', CAPTURE, region)
			placed.add('tags-input-listed')
			// The exact label submits the status's value, not the typed text.
			await typeAccessible('Shipment statuses', 'customs hold')
			await pressKeys('{Enter}')
			await expect
				.element(page.getByRole('button', { name: 'Remove Customs hold', exact: true }))
				.toBeVisible()
			expect(new FormData(form).getAll('status')).toStrictEqual(['booked', 'customs'])
			expect(readControlValue('combobox', 'Shipment statuses')).toBe('')
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
			await pressKeys('{Escape}{ArrowLeft}')
			expect(document.activeElement?.getAttribute('aria-label')).toBe('Remove Customs hold')
			await pressKeys('{ArrowLeft}')
			expect(document.activeElement?.getAttribute('aria-label')).toBe('Remove Booked')
			await pressKeys('{ArrowRight}{Delete}')
			expect(document.activeElement).toBe(field)
			await pressKeys('{Backspace}')
			expect(
				page.getByRole('button', { name: /^Remove (Booked|Customs hold)$/u }).elements(),
			).toHaveLength(0)
			expect(new FormData(form).getAll('status')).toStrictEqual([])
			await pressKeys('{ArrowDown}')
			await expect.element(page.getByRole('option', { name: 'Booked', exact: true })).toBeVisible()
			await pressKeys('{Escape}')
		},
	)

	it(
		'lists a chosen route as Recent when the palette opens again',
		buildCaptureTest(
			{
				states: ['command-palette-recent'],
				owner: resolveRegistryOwner(GROUPS, 'command-palette'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Command palette')
			const dialog = page.getByRole('dialog', { name: 'Routes', exact: true })
			for (const [query, label] of [
				['hamburg', 'Plan Hamburg'],
				['antwerp', 'Plan Antwerp'],
			] as const) {
				await clickAccessible('button', 'Recent routes')
				await expect.element(dialog).toBeVisible()
				await waitForAnimations(dialog.element())
				await page.getByRole('combobox', { name: 'Find a route', exact: true }).fill(query)
				expect(dialog.getByRole('option').elements().map(readName)).toEqual([label])
				await pressKeys('{Enter}')
				await waitForText(
					'the choice is reported',
					() => readPerception('Route status'),
					`Chose ${label}`,
					{ exact: true },
				)
				expect(countDialogs('Routes')).toBe(0)
			}
			await clickAccessible('button', 'Recent routes')
			await expect.element(dialog).toBeVisible()
			await waitForAnimations(dialog.element())
			expect(dialog.getByRole('option').elements().map(readName)).toEqual([
				'Plan Antwerp',
				'Plan Hamburg',
				'Plan Rotterdam',
				'Plan Hamburg',
				'Plan Antwerp',
			])
			await placeViewportCapture(PORTFOLIO, 'command-palette-recent', CAPTURE)
			placed.add('command-palette-recent')
			// A query that matches a Recent copy leaves the one route option, and the Recent label hides
			// with its copies; a blank field brings all five back.
			const recent = page.getByRole('group', { name: 'Recent', exact: true })
			expect(recent.elements()).toHaveLength(1)
			const route = page.getByRole('combobox', { name: 'Find a route', exact: true })
			await route.fill('hamburg')
			expect(dialog.getByRole('option').elements().map(readName)).toEqual(['Plan Hamburg'])
			expect(recent.elements()).toHaveLength(0)
			await route.fill('')
			expect(dialog.getByRole('option').elements().map(readName)).toEqual([
				'Plan Antwerp',
				'Plan Hamburg',
				'Plan Rotterdam',
				'Plan Hamburg',
				'Plan Antwerp',
			])
			expect(recent.elements()).toHaveLength(1)
			await pressKeys('{Escape}')
			expect(countDialogs('Routes')).toBe(0)
		},
	)

	it(
		'clears a combobox and a plain input and leaves a read-only input alone',
		buildCaptureTest(
			{
				states: ['clear-button-combobox', 'clear-button-guard'],
				owner: resolveRegistryOwner(GROUPS, 'clear-button'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Clear button')
			const region = page.getByRole('region', { name: 'Clear button', exact: true }).element()
			const harbor = page.getByRole('combobox', { name: 'Choose a harbor', exact: true })
			await harbor.fill('Ham')
			await expect.element(page.getByRole('option', { name: 'Hamburg', exact: true })).toBeVisible()
			await pressKeys('{ArrowDown}{Enter}')
			expect(readControlValue('combobox', 'Choose a harbor')).toBe('Hamburg')
			expect(requireValue(document.querySelector<HTMLSelectElement>('#clear-harbor')).value).toBe(
				'hamburg',
			)
			await clickAccessible('button', 'Clear harbor')
			expect(readControlValue('combobox', 'Choose a harbor')).toBe('')
			expect(requireValue(document.querySelector<HTMLSelectElement>('#clear-harbor')).value).toBe(
				'',
			)
			expect(document.activeElement).toBe(harbor.element())
			// The frame holds the cleared combobox field with its focus ring, and the plain inputs still
			// hold their values.
			expect(readControlValue('textbox', 'Delivery note')).toBe('Leave at the gatehouse')
			expect(readControlValue('searchbox', 'Consignment lookup')).toBe('NWF-55120')
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'clear-button-combobox', CAPTURE, region)
			placed.add('clear-button-combobox')
			await clickAccessible('button', 'Clear note')
			expect(readControlValue('textbox', 'Delivery note')).toBe('')
			expect(document.activeElement).toBe(
				page.getByRole('textbox', { name: 'Delivery note' }).element(),
			)
			await clickAccessible('button', 'Clear lookup')
			expect(readControlValue('searchbox', 'Consignment lookup')).toBe('')
			await clickAccessible('button', 'Clear locked reference')
			expect(readControlValue('textbox', 'Locked reference')).toBe('LF-2041')
			await clickAccessible('button', 'Clear closed reference')
			expect(requireValue(document.querySelector<HTMLInputElement>('#clear-closed')).value).toBe(
				'LF-2042',
			)
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'clear-button-guard', CAPTURE, region)
			placed.add('clear-button-guard')
		},
	)

	it(
		'accepts an accented Autocomplete port and preserves unmatched input',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'autocomplete'),
				states: ['autocomplete-open', 'autocomplete-folded'],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Autocomplete')
			const region = page.getByRole('region', { name: 'Autocomplete', exact: true }).element()
			await page.getByRole('combobox', { name: 'Destination port', exact: true }).fill('gd')
			await expect.element(page.getByRole('listbox', { name: 'Ports', exact: true })).toBeVisible()
			expect(page.getByRole('option').elements().map(readName)).toEqual(['Gdańsk', 'Gdynia'])
			await placeShowcaseCapture(PORTFOLIO, 'autocomplete-open', CAPTURE, region)
			placed.add('autocomplete-open')
			await page.getByRole('combobox', { name: 'Destination port', exact: true }).fill('gdansk')
			expect(page.getByRole('option').elements().map(readName)).toEqual(['Gdańsk'])
			await placeShowcaseCapture(PORTFOLIO, 'autocomplete-folded', CAPTURE, region)
			placed.add('autocomplete-folded')
			await pressKeys('{ArrowDown}{Enter}')
			expect(readControlValue('combobox', 'Destination port')).toBe('Gdańsk')
			expect(page.getByRole('listbox', { name: 'Ports', exact: true }).elements()).toHaveLength(0)
			await page
				.getByRole('combobox', { name: 'Destination port', exact: true })
				.fill('unmatched port')
			expect(page.getByRole('option').elements()).toHaveLength(0)
			await pressKeys('{Escape}')
			expect(readControlValue('combobox', 'Destination port')).toBe('unmatched port')
			proven.add('Journey')
			proven.add('Refusal')
		},
	)

	it(
		'opens borrowed Combobox options and dismisses them',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'combobox'),
				states: ['combobox-open'],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Combobox')
			await page
				.getByRole('combobox', { name: 'Destination port (required)', exact: true })
				.fill('gd')
			await expect.element(page.getByRole('listbox', { name: 'Ports', exact: true })).toBeVisible()
			expect(page.getByRole('option').elements().map(readName)).toEqual(['Gdańsk', 'Gdynia'])
			await placeShowcaseCapture(
				PORTFOLIO,
				'combobox-open',
				CAPTURE,
				page.getByRole('region', { name: 'Combobox', exact: true }).element(),
			)
			placed.add('combobox-open')
			await pressKeys('{Escape}')
			expect(page.getByRole('listbox', { name: 'Ports', exact: true }).elements()).toHaveLength(0)
			proven.add('Journey')
		},
	)

	it(
		'refuses Combobox text that names no port and reports a listed one',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'combobox'),
				states: ['combobox-refused'],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Combobox')
			const region = page.getByRole('region', { name: 'Combobox', exact: true }).element()
			await typeAccessible('Destination port (required)', 'Paris')
			await pressKeys('{Tab}')
			expect(readFocus()).toBe('Check')
			await pressKeys('{Enter}')
			await waitForText(
				'the refusal is reported',
				() => readPerception('Port check'),
				'Choose an option from the list.',
				{ exact: true },
			)
			const field = resolveRendered('combobox', 'Destination port (required)')
			expect(readControlValue('combobox', 'Destination port (required)')).toBe('Paris')
			expect(field.getAttribute('aria-invalid')).toBe('true')
			expect(page.getByRole('listbox', { name: 'Ports', exact: true }).elements()).toHaveLength(0)
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'combobox-refused', CAPTURE, region)
			placed.add('combobox-refused')
			// A name from the list ends the refusal, and Check reports its port.
			await typeAccessible('Destination port (required)', 'Gdynia')
			await pressKeys('{Tab}')
			expect(readFocus()).toBe('Check')
			await pressKeys('{Enter}')
			await waitForText(
				'the port is reported',
				() => readPerception('Port check'),
				'Port: Gdynia',
				{
					exact: true,
				},
			)
			expect(readControlValue('combobox', 'Destination port (required)')).toBe('Gdynia')
			expect(field.hasAttribute('aria-invalid')).toBe(false)
			proven.add('Refusal')
		},
	)

	it(
		'sets each grouped Combobox option further in than its group label',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'combobox'),
				states: ['combobox-grouped'],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Combobox')
			// The person brings the field to mid-window, where the whole list shows.
			resolveRendered('combobox', 'Cargo class').scrollIntoView({
				block: 'center',
				behavior: 'instant',
			})
			await settleShowcaseScroll()
			await page.getByRole('combobox', { name: 'Cargo class', exact: true }).fill('grain')
			const cargo = page.getByRole('listbox', { name: 'Cargo classes', exact: true })
			await expect.element(cargo).toBeVisible()
			expect(cargo.getByRole('option').elements().map(readName)).toEqual(['Bulk grain'])
			await pressKeys('{Enter}')
			expect(readControlValue('combobox', 'Cargo class')).toBe('Bulk grain')
			await pressKeys('{ArrowDown}')
			await expect.element(cargo).toBeVisible()
			const options = cargo.getByRole('option').elements()
			expect(options.map(readName)).toEqual([
				'Choose a class',
				'Containers',
				'Bulk grain',
				'Breakbulk',
				'Chilled goods',
				'Hazardous goods',
				'Oversize loads',
			])
			expect(
				options.filter((option) => option.hasAttribute('data-vn-active')).map(readName),
			).toEqual(['Bulk grain'])
			const labels = [...cargo.element().querySelectorAll('[role="group"]')].map((group) =>
				requireValue(group.firstElementChild),
			)
			expect(labels.map((label) => label.textContent)).toEqual(['Dry cargo', 'Special cargo'])
			// The text of each reading starts where its first character is drawn.
			const starts = [...options, ...labels].map((element) => {
				const range = document.createRange()
				range.selectNodeContents(element)
				return range.getBoundingClientRect().left
			})
			const [plain, ...rest] = starts
			const grouped = rest.slice(0, 6)
			const heads = rest.slice(6)
			// Control: the option outside any group starts at its group labels' text.
			expect(plain).toBeCloseTo(requireValue(heads[0]), 0)
			expect(plain).toBeCloseTo(requireValue(heads[1]), 0)
			// Each of the three options in a group starts further in than its label's text.
			for (const [index, start] of grouped.entries())
				expect(start).toBeGreaterThan(requireValue(heads[Math.floor(index / 3)]) + 4)
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
			await placeViewportCapture(PORTFOLIO, 'combobox-grouped', CAPTURE)
			placed.add('combobox-grouped')
			await pressKeys('{Escape}')
			proven.add('Journey')
		},
	)

	it(
		'filters the Command palette and completes a local action',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'command-palette'),
				states: ['command-palette-open'],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Command palette')
			await clickAccessible('button', 'Actions')
			const dialog = page.getByRole('dialog', { name: 'Actions', exact: true })
			await expect.element(dialog).toBeVisible()
			await waitForAnimations(dialog.element())
			expect(dialog.getByRole('option').elements()).toHaveLength(3)
			await placeViewportCapture(PORTFOLIO, 'command-palette-open', CAPTURE)
			placed.add('command-palette-open')
			await page.getByRole('combobox', { name: 'Find an action', exact: true }).fill('copy')
			expect(dialog.getByRole('option').elements().map(readName)).toEqual([
				'Copy the dispatch note',
			])
			await pressKeys('{Enter}')
			await expect
				.element(page.getByRole('status', { name: 'Action status', exact: true }))
				.toBeVisible()
			await waitForText(
				'copy action reports locally',
				() => readPerception('Action status'),
				'Copied',
				{ exact: true },
			)
			expect(countDialogs('Actions')).toBe(0)
			expect(readFocus()).toBe('Actions')
			proven.add('Journey')
		},
	)

	for (const row of GEOMETRY_ARRIVALS) {
		it.each([row])(
			"keeps the intro and window geometry on arrival at '$name'",
			buildCaptureTest(
				{
					owner: resolveRegistryOwner(GROUPS, row.id),
					states: [row.state],
					variant: VARIANT,
					timeout: 60_000,
				},
				RULES,
			),
			async (arrival) => {
				await buildJourney(OWN, CAPTURE)
				await clickContents(arrival.name)
				await waitForAnimations(document.body)
				const stage = requireValue(document.getElementById(arrival.id))
				expect(location.hash).toBe(`#${arrival.id}`)
				expect(document.title).toBe(`${arrival.name} · ${TITLE}`)
				expect(isRendered(stage)).toBe(true)
				const intro = requireValue(stage.firstElementChild)
				const window = requireValue(intro.nextElementSibling)
				expect(isRendered(intro)).toBe(true)
				expect(isRendered(window)).toBe(true)
				const reading = {
					name: arrival.name,
					variant: VARIANT,
					top: window.getBoundingClientRect().top,
					height: intro.getBoundingClientRect().height,
				}
				// A narrow intro wraps, so only the 1280 px variants bound its height and the window's top.
				const bound =
					OWN.width === 1280 ? { top: 250, height: 120 } : { top: Infinity, height: Infinity }
				assert.isBelow(reading.top, bound.top, `${arrival.name} window top`)
				assert.isBelow(reading.height, bound.height, `${arrival.name} intro height`)
				await placeShowcaseCapture(PORTFOLIO, arrival.state, CAPTURE)
				placed.add(arrival.state)
				geometryReadings.set(arrival.id, reading)
				proven.add('Journey')
			},
		)
	}

	it(
		'opens the Board disclosure through its summary while preserving the board',
		buildCaptureTest(
			{
				states: ['board-runs-open'],
				owner: resolveRegistryOwner(GROUPS, 'board'),
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Board')
			await clickAccessible('button', 'What runs here')
			const summary = requireValue(document.activeElement)
			await waitForState('button', 'What runs here', 'expanded')
			expect(isRendered(requireValue(document.getElementById('board-runs')))).toBe(true)
			expect(readPerception('Board status')).toBe('Board ready.')
			await placeShowcaseCapture(PORTFOLIO, 'board-runs-open', CAPTURE)
			placed.add('board-runs-open')
			await clickAccessible('button', 'What runs here')
			await waitForState('button', 'What runs here', 'collapsed')
			await waitForCondition(
				'Board details finish closing',
				() => !isRendered(requireValue(document.getElementById('board-runs'))),
			)
			expect(isRendered(requireValue(document.getElementById('board-runs')))).toBe(false)
			expect(document.activeElement).toBe(summary)
			expect(readPerception('Board status')).toBe('Board ready.')
			proven.add('Journey')
		},
	)

	it.each(LOOKS.filter(() => PHONES.length > 0))(
		'refuses Go to while the Contents drawer is open and answers it after the drawer closes under $name',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'go-to'),
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async (look) => {
			await buildJourney(OWN, CAPTURE)
			await applyPack(look.packed)
			await openContents()
			await pressKeys('{Control>}k{/Control}')
			assert.equal(countDialogs('Go to'), 0)
			assert.isTrue(
				isRendered(page.getByRole('button', { name: 'Close contents', exact: true }).element()),
			)
			await clickAccessible('button', 'Close contents')
			await waitForCondition('Contents releases the shortcut', () => collectOverlays().length === 0)
			await waitForAnimations(document.body)
			await openGoTo()
			assert.equal(countDialogs('Go to'), 1)
			proven.add('Refusal')
		},
	)

	for (const row of LOOKS) {
		it.each([row])(
			'chooses Sortable list through Go to by keyboard under $name',
			buildCaptureTest(
				{
					states: row.packed ? [] : ['go-to-open', 'go-to-empty', 'go-to-filtered', 'go-to-recent'],
					owner: resolveRegistryOwner(GROUPS, 'go-to'),
					variant: VARIANT,
					timeout: 120_000,
				},
				RULES,
			),
			async (look) => {
				await buildJourney(OWN, CAPTURE)
				await applyPack(look.packed)
				await openGoTo()
				expect(countDialogs('Go to')).toBe(1)
				expect(readDestinations().palette.length).toBeGreaterThan(90)
				// Viewport framing keeps the palette at the height and scroll position a person sees.
				const palette = page.getByRole('dialog', { name: 'Go to', exact: true })
				{
					// Every group label and option reads at 4.5:1 or more in the look under test.
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(palette.element())
					expect(subjects.length).toBeGreaterThan(readDestinations().palette.length)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
				}
				await look.view('go-to-open')
				await pressKeys('unmatched-destination')
				expect(readDestinations().palette).toEqual([])
				await expect
					.element(palette.getByRole('heading', { name: 'No matching sections', exact: true }))
					.toHaveTextContent('No matching sections')
				await look.view('go-to-empty')
				await page.getByRole('combobox', { name: 'Find a section', exact: true }).fill('sortable')
				expect(readDestinations().palette).toEqual(['#sortable-list'])
				await look.view('go-to-filtered')
				await pressKeys('{ArrowDown}{Enter}')
				await waitForCondition(
					'Sortable list receives keyboard arrival',
					() => document.activeElement?.id === 'sortable-list-title',
				)
				expect(location.hash).toBe('#sortable-list')
				expect(countDialogs('Go to')).toBe(0)
				await openGoTo()
				await expect
					.element(
						page
							.getByRole('group', { name: 'Recent', exact: true })
							.getByRole('option', { name: 'Sortable list', exact: true }),
					)
					.toHaveTextContent('Sortable listVeneer')
				{
					// The Recent label with its glyph and the copied option read at 4.5:1 or more as well.
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(palette.element())
					expect(subjects.length).toBeGreaterThan(readDestinations().palette.length)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
				}
				await look.view('go-to-recent')
				await pressKeys('{Escape}')
				await waitForCondition('Escape leaves the selected page', () => countDialogs('Go to') === 0)
				expect(location.hash).toBe('#sortable-list')
				// Control: a planted refused pair reads under 4.5:1, so the Go to readings can fail.
				const contrast = buildContrast(4.5)
				mount(contrast.root)
				try {
					expect(collectTextSubjects(document.body)).toContain(contrast.refused)
					expect(readContrast(contrast.refused, CANVAS_COLOR)).toBeLessThan(4.5)
					expect(readContrast(contrast.accepted, CANVAS_COLOR)).toBeGreaterThanOrEqual(4.5)
				} finally {
					contrast.root.remove()
				}
				proven.add('Journey')
				proven.add('Refusal')
			},
		)
	}

	for (const row of LOOKS) {
		it.each([row])(
			'reads Launch pricing, refuses an empty request, and sends through Contact sales under $name',
			buildCaptureTest(
				{
					states: row.packed ? [] : ['launch-annual', 'launch-contact-sent'],
					owner: resolveRegistryOwner(GROUPS, 'launch'),
					variant: VARIANT,
					timeout: 120_000,
				},
				RULES,
			),
			async (look) => {
				await buildJourney(OWN, CAPTURE, {}, true)
				await applyPack(look.packed)
				await enterPage('Launch')
				const pricing = page.getByRole('region', { name: 'Pricing', exact: true })
				const enterprise = requireValue(
					pricing.getByRole('heading', { name: 'Enterprise', exact: true }).element().parentElement,
				)
				const control = readText(enterprise)
				expect(readText(pricing.element())).toContain('Prices shown per month, billed monthly.')
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => element.id),
					).toEqual([])
					look.outline('Launch')
				}
				await page
					.getByRole('switch', { name: 'Bill annually (two months free)', exact: true })
					.click()
				expect(readText(pricing.element())).toContain(
					'Prices rounded to the nearest dollar per month, billed annually: Starter $290 a year and Team $790 a year.',
				)
				expect(readText(enterprise)).toBe(control)
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => element.id),
					).toEqual([])
					await look.place('launch-annual')
				}
				await page.getByRole('button', { name: 'Contact sales', exact: true }).click()
				const dialog = page.getByRole('dialog', { name: 'Contact sales', exact: true })
				await expect.element(dialog).toBeVisible()
				await waitForAnimations(dialog.element())
				await clickDialogControl('Contact sales', 'Send')
				expect(readPerception('Check your request')).toContain('Enter a value for this field.')
				expect(dialog.getByRole('status').elements()).toHaveLength(0)
				await typeAccessible('Name (required)', 'Dana Ortiz')
				await typeAccessible('Work email (required)', 'dana@harborline.test')
				await clickDialogControl('Contact sales', 'Send')
				await expect
					.element(dialog.getByRole('status'))
					.toHaveTextContent(
						'Thanks, Dana Ortiz. This sample keeps your request on this page; nobody will contact you.',
					)
				expect(dialog.getByRole('button', { name: 'Send', exact: true }).elements()).toHaveLength(0)
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => element.id),
					).toEqual([])
					await look.view('launch-contact-sent')
				}
				await clickDialogControl('Contact sales', 'Close')
				await waitForCondition('contact closes', () => countDialogs() === 0)
				await enterPage('Mail')
				await enterPage('Launch')
				expect(
					page
						.getByRole('switch', { name: 'Bill annually (two months free)', exact: true })
						.element(),
				).toHaveProperty('checked', true)
				await page
					.getByRole('button', { name: 'Contact sales for Enterprise', exact: true })
					.click()
				await expect
					.element(page.getByRole('textbox', { name: 'Name (required)', exact: true }))
					.toHaveValue('')
				await expect
					.element(page.getByRole('textbox', { name: 'Work email (required)', exact: true }))
					.toHaveValue('')
				await waitForAnimations(dialog.element())
				await clickDialogControl('Contact sales', 'Cancel')
				await waitForCondition('fresh request closes', () => countDialogs() === 0)
				await applyPack(true)
				await buildShowcase()
				expect(readPack()).toBe('one-half')
				expect(readTheme()).toBe(THEME)
				await enterPage('Launch')
				expect(
					page
						.getByRole('switch', { name: 'Bill annually (two months free)', exact: true })
						.element(),
				).toHaveProperty('checked', false)
				proven.add('Journey')
				proven.add('Refusal')
				proven.add('Transport')
				const contrast = buildContrast(4.5)
				mount(contrast.root)
				try {
					expect(collectTextSubjects(document.body)).toContain(contrast.refused)
					expect(readContrast(contrast.refused, CANVAS_COLOR)).toBeLessThan(4.5)
					expect(readContrast(contrast.accepted, CANVAS_COLOR)).toBeGreaterThanOrEqual(4.5)
				} finally {
					contrast.root.remove()
				}
			},
		)
	}

	for (const row of LOOKS) {
		it.each([row])(
			'reads Article sections, dismisses footnotes, and copies only the requested snippet under $name',
			buildCaptureTest(
				{
					states: row.packed ? [] : ['article-handover', 'article-copied', 'article-end'],
					owner: resolveRegistryOwner(GROUPS, 'article'),
					variant: VARIANT,
					timeout: 120_000,
				},
				RULES,
			),
			async (look) => {
				await buildJourney(OWN, CAPTURE, {}, true)
				await applyPack(look.packed)
				await enterPage('Article')
				const toc = page.getByRole('navigation', { name: 'In this article', exact: true })
				expect(toc.getByRole('link', { name: 'Handover', exact: true }).elements()).toHaveLength(1)
				expect(
					toc.getByRole('link', { name: 'Missing section', exact: true }).elements(),
				).toHaveLength(0)
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => describeSubject(element, readMarkContrast(element))),
					).toEqual([])
					// At rest the contents mark the first section, which lies in view.
					await waitForCondition(
						'the contents mark Intake at rest',
						() => OWN.width < 992 || readScrollspySelection(ARTICLE_CONTENTS) === 'Intake',
						COMPONENT_WAIT,
					)
					look.outline('Article')
				}
				await toc.getByRole('link', { name: 'Handover', exact: true }).click()
				await settleShowcaseScroll()
				expect(location.hash).toBe('#article-handover')
				{
					const handover = page.getByRole('heading', { name: 'Handover', exact: true }).element()
					const top = handover.getBoundingClientRect().top
					assert.isAtLeast(top, page.getByRole('banner').element().getBoundingClientRect().bottom)
					assert.isBelow(top, innerHeight / 2)
				}
				// From lg the contents stay under the banner and mark the section the link led to. Below lg the
				// list leads the article and scrolls away with it, so it marks nothing.
				assert.isAtLeast(
					OWN.width < 992 ? Infinity : toc.element().getBoundingClientRect().top,
					page.getByRole('banner').element().getBoundingClientRect().bottom,
				)
				await waitForCondition(
					'the contents mark Handover',
					() => OWN.width < 992 || readScrollspySelection(ARTICLE_CONTENTS) === 'Handover',
					COMPONENT_WAIT,
				)
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => describeSubject(element, readMarkContrast(element))),
					).toEqual([])
					await look.view('article-handover')
					// The shot leaves the mark on the section the person followed to.
					assert.isTrue(
						OWN.width < 992 || readScrollspySelection(ARTICLE_CONTENTS) === 'Handover',
						readScrollspySelection(ARTICLE_CONTENTS),
					)
				}
				const snippet = page
					.getByRole('region', { name: 'Timeline', exact: true })
					.getByRole('button', { name: 'Copy snippet', exact: true })
				const share = page
					.getByRole('region', { name: 'Share', exact: true })
					.getByRole('button', { name: 'Copy link', exact: true })
				// The copied button carries its result as its own name for a moment, so the journey holds the
				// element rather than finding it again by the name it rests under.
				const copied = snippet.element()
				const untouched = share.element()
				const resting = copied.getBoundingClientRect().width
				await snippet.click()
				await waitForCondition(
					'snippet copied',
					() => readText(requireValue(copied.nextElementSibling)) === 'Copied',
				)
				expect(readText(requireValue(untouched.nextElementSibling))).toBe('')
				// The sentence stays the polite announcement, visually hidden, so the button alone shows the
				// result.
				expect(
					requireValue(copied.nextElementSibling).getBoundingClientRect().width,
				).toBeLessThanOrEqual(1)
				// The button reports the copy in the success paint of its own outline style.
				expect(readName(copied)).toBe('Copied')
				expect(copied.classList.contains('btn-outline-success')).toBe(true)
				expect(copied.classList.contains('btn-outline-secondary')).toBe(false)
				expect(copied.getBoundingClientRect().width).toBeGreaterThanOrEqual(resting - 0.5)
				expect(readName(untouched)).toBe('Copy link')
				// The copy leads up to the Timeline section, which the contents mark from lg.
				await waitForCondition(
					'the contents mark Timeline',
					() => OWN.width < 992 || readScrollspySelection(ARTICLE_CONTENTS) === 'Timeline',
					COMPONENT_WAIT,
				)
				// The success label lasts two seconds, so the shot follows the copy before the sweeps.
				JOURNAL.record(
					'measure',
					`Article copy buttons under ${look.name}`,
					JSON.stringify({
						clicked: copied.getBoundingClientRect().toJSON(),
						untouched: untouched.getBoundingClientRect().toJSON(),
					}),
				)
				await look.view('article-copied')
				await waitForAnimations(copied, COMPONENT_WAIT)
				// The success label may already have ended on a loaded host, so only a reading taken while it
				// lasts is held to the bar.
				const success = copied.hasAttribute('data-vn-copied') ? readContrast(copied) : undefined
				expect(success ?? 4.5, 'the success label reads on its paint').toBeGreaterThanOrEqual(4.5)
				// The sweep reads the page at rest, so no paint is caught between the success and resting fills.
				await waitForCondition(
					'the snippet copy rests again',
					() => readName(copied) === 'Copy snippet' && !copied.hasAttribute('data-vn-copied'),
					COMPONENT_WAIT,
				)
				expect(copied.classList.contains('btn-outline-secondary')).toBe(true)
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => describeSubject(element, readMarkContrast(element))),
					).toEqual([])
				}
				await clickAccessible('button', 'Footnote 1')
				await expect
					.element(
						page.getByRole('tooltip').getByRole('heading', { name: 'Footnote 1', exact: true }),
					)
					.toHaveTextContent('Footnote 1')
				expect(
					page
						.getByRole('button', { name: 'Footnote 2', exact: true })
						.element()
						.getAttribute('aria-describedby'),
				).toBeNull()
				await pressKeys('{Escape}')
				await waitForCondition(
					'footnote dismissed',
					() => page.getByRole('tooltip').elements().length === 0,
				)
				// End takes the person to the last screenful, where the article's extent and the footer land.
				await pressKeys('{End}')
				await settleShowcaseScroll()
				JOURNAL.record(
					'measure',
					`Article end under ${look.name}`,
					JSON.stringify({
						scrollY,
						scrollHeight: document.documentElement.scrollHeight,
						viewport: [innerWidth, innerHeight],
					}),
				)
				// The last section holds the end of the page, and the contents mark it from lg.
				await waitForCondition(
					'the contents mark Lessons at the page end',
					() => OWN.width < 992 || readScrollspySelection(ARTICLE_CONTENTS) === 'Lessons',
					COMPONENT_WAIT,
				)
				await look.view('article-end')
				await pressKeys('{Home}')
				await settleShowcaseScroll()
				await waitForCondition(
					'the contents mark Intake again at the top',
					() => OWN.width < 992 || readScrollspySelection(ARTICLE_CONTENTS) === 'Intake',
					COMPONENT_WAIT,
				)
				await enterPage('Mail')
				await enterPage('Article')
				expect(readText(requireValue(copied.nextElementSibling))).toBe('Copied')
				await applyPack(true)
				await buildShowcase()
				expect(readPack()).toBe('one-half')
				expect(readTheme()).toBe(THEME)
				await enterPage('Article')
				expect(readText(requireValue(snippet.element().nextElementSibling))).toBe('')
				proven.add('Journey')
				proven.add('Refusal')
				proven.add('Transport')
				const contrast = buildContrast(4.5)
				mount(contrast.root)
				try {
					expect(collectTextSubjects(document.body)).toContain(contrast.refused)
					expect(readContrast(contrast.refused, CANVAS_COLOR)).toBeLessThan(4.5)
					expect(readContrast(contrast.accepted, CANVAS_COLOR)).toBeGreaterThanOrEqual(4.5)
				} finally {
					contrast.root.remove()
				}
			},
		)
	}

	for (const row of LOOKS) {
		it.each([row])(
			'refuses incomplete and unknown Sign in, accepts Fill, and creates a session account under $name',
			buildCaptureTest(
				{
					states: row.packed
						? []
						: ['sign-in-invalid', 'sign-in-refused', 'sign-in-accepted', 'sign-in-created'],
					owner: resolveRegistryOwner(GROUPS, 'sign-in'),
					variant: VARIANT,
					timeout: 120_000,
				},
				RULES,
			),
			async (look) => {
				await buildJourney(OWN, CAPTURE, {}, true)
				await applyPack(look.packed)
				await enterPage('Sign in')
				expect(page.getByRole('button', { name: 'Sign out', exact: true }).elements()).toHaveLength(
					0,
				)
				expect(
					page
						.getByRole('form', { name: 'Sign in', exact: true })
						.getByLabelText('Password (required)', { exact: true })
						.element(),
				).toHaveProperty('type', 'password')
				// Desktop outcomes keep the frame; phone outcomes take their natural height.
				const frame = requireValue(
					document
						.querySelector<HTMLElement>('[data-sign-in-bar]')
						?.closest<HTMLElement>('[data-workbench-frame]'),
				)
				const arrival = frame.getBoundingClientRect().height
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => element.id),
					).toEqual([])
					assert.equal(frame.getBoundingClientRect().height, arrival)
					look.outline('Sign in')
				}
				await clickAccessible('button', 'Sign in')
				expect(readPerception('Check your sign-in')).toContain(
					'Email: Enter a value for this field. Password: Enter a value for this field.',
				)
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => element.id),
					).toEqual([])
					assert.isTrue(OWN.width < 992 || frame.getBoundingClientRect().height === arrival)
					await look.place('sign-in-invalid')
				}
				await clickAccessible('button', 'Fill')
				expect(readFocus()).toBe('Sign in')
				await typeAccessible('Email (required)', 'unknown@harborline.test')
				await clickAccessible('button', 'Sign in')
				await expect
					.element(
						page.getByText("That email and password don't match an account on this page.", {
							exact: true,
						}),
					)
					.toBeVisible()
				expect(page.getByRole('button', { name: 'Sign out', exact: true }).elements()).toHaveLength(
					0,
				)
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => element.id),
					).toEqual([])
					assert.isTrue(OWN.width < 992 || frame.getBoundingClientRect().height === arrival)
					await look.place('sign-in-refused')
				}
				await clickAccessible('button', 'Fill')
				await clickAccessible('button', 'Sign in')
				await expect
					.element(page.getByRole('button', { name: 'Sign out', exact: true }))
					.toBeVisible()
				expect(page.getByRole('form', { name: 'Sign in', exact: true }).elements()).toHaveLength(0)
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => element.id),
					).toEqual([])
					assert.isTrue(OWN.width < 992 || frame.getBoundingClientRect().height === arrival)
					await look.place('sign-in-accepted')
				}
				await enterPage('Mail')
				await enterPage('Sign in')
				await expect
					.element(page.getByRole('button', { name: 'Sign out', exact: true }))
					.toBeVisible()
				await clickAccessible('button', 'Sign out')
				await page.getByRole('tab', { name: 'Create account', exact: true }).click()
				await waitForCondition('Create account fields settle', () =>
					page
						.getByRole('textbox', { name: 'Name (required)', exact: true })
						.elements()
						.some(isReachable),
				)
				await typeAccessible('Name (required)', 'Journey reader')
				await typeAccessible('Work email (required)', 'journey-reader@harborline.test')
				const credential = crypto.randomUUID()
				await page
					.getByRole('form', { name: 'Create account', exact: true })
					.getByLabelText('Password (required)', { exact: true })
					.fill(credential)
				await page
					.getByRole('form', { name: 'Create account', exact: true })
					.getByLabelText('Confirm password (required)', { exact: true })
					.fill(credential)
				await clickAccessible('button', 'Create')
				await expect
					.element(
						page.getByText('Account created for this page session. Sign in to continue.', {
							exact: true,
						}),
					)
					.toBeVisible()
				await waitForCondition('Created account returns to reachable Sign in fields', () =>
					page
						.getByRole('textbox', { name: 'Email (required)', exact: true })
						.elements()
						.some(isReachable),
				)
				expect(readControlValue('textbox', 'Email (required)')).toBe(
					'journey-reader@harborline.test',
				)
				expect(
					page
						.getByRole('form', { name: 'Sign in', exact: true })
						.getByLabelText('Password (required)', { exact: true })
						.element(),
				).toHaveProperty('type', 'password')
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => element.id),
					).toEqual([])
					assert.isTrue(OWN.width < 992 || frame.getBoundingClientRect().height === arrival)
					await look.place('sign-in-created')
				}
				await applyPack(true)
				await buildShowcase()
				expect(readPack()).toBe('one-half')
				expect(readTheme()).toBe(THEME)
				await enterPage('Sign in')
				expect(readControlValue('textbox', 'Email (required)')).toBe('')
				expect(page.getByRole('button', { name: 'Sign out', exact: true }).elements()).toHaveLength(
					0,
				)
				proven.add('Journey')
				proven.add('Refusal')
				proven.add('Transport')
				const contrast = buildContrast(4.5)
				mount(contrast.root)
				try {
					expect(collectTextSubjects(document.body)).toContain(contrast.refused)
					expect(readContrast(contrast.refused, CANVAS_COLOR)).toBeLessThan(4.5)
					expect(readContrast(contrast.accepted, CANVAS_COLOR)).toBeGreaterThanOrEqual(4.5)
				} finally {
					contrast.root.remove()
				}
			},
		)
	}

	for (const row of LOOKS) {
		it.each([row])(
			'filters Accounts, edits through refusal and recovery, and moves only the selected proposal under $name',
			buildCaptureTest(
				{
					states: row.packed
						? []
						: ['accounts-detail', 'accounts-editor-invalid', 'accounts-saved'],
					owner: resolveRegistryOwner(GROUPS, 'accounts'),
					variant: VARIANT,
					timeout: 120_000,
				},
				RULES,
			),
			async (look) => {
				await buildJourney(OWN, CAPTURE, {}, true)
				await applyPack(look.packed)
				await enterPage('Accounts')
				expect(readPageHeaders()).toEqual([
					{
						heading: 'Customer accounts',
						border: '1px',
						background: 'rgba(0, 0, 0, 0)',
						shadow: 'none',
					},
				])
				expect(readPerception('Accounts status')).toBe('12 accounts, no filters set.')
				expect(readRefusal('button', 'Assign to me')).toContain('not visible and focus-reachable')
				// The frame keeps its arrival height through a stage, a move, and Clear, whatever the count.
				const frame = requireValue(
					document
						.querySelector<HTMLElement>('[data-accounts-bar]')
						?.closest<HTMLElement>('[data-workbench-frame]'),
				)
				const arrival = frame.getBoundingClientRect().height
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => element.id),
					).toEqual([])
					look.outline('Accounts')
				}
				await page.getByRole('button', { name: 'Open Northwind Freight', exact: true }).click()
				const drawer = page.getByRole('dialog', { name: 'Northwind Freight', exact: true })
				await expect.element(drawer).toBeVisible()
				await drawer.getByRole('tab', { name: 'Contacts', exact: true }).click()
				await expect
					.element(
						page
							.getByRole('tabpanel', { name: 'Contacts', exact: true })
							.getByText('Sample contacts. Nothing is sent from this page.', { exact: true }),
					)
					.toHaveTextContent('Sample contacts. Nothing is sent from this page.')
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => element.id),
					).toEqual([])
					await look.view('accounts-detail')
				}
				await drawer.getByRole('button', { name: 'Edit Northwind Freight', exact: true }).click()
				const dialog = page.getByRole('dialog', { name: 'Edit account', exact: true })
				await expect.element(dialog).toBeVisible()
				await waitForAnimations(document.body)
				await typeAccessible('Name (required)', '')
				await clickDialogControl('Edit account', 'Save')
				expect(readPerception('Check the account')).toContain('Enter a name for the account.')
				expect(readControlValue('textbox', 'Name (required)')).toBe('')
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => element.id),
					).toEqual([])
					await look.view('accounts-editor-invalid')
				}
				await typeAccessible('Name (required)', 'Northwind Freight Group')
				await clickDialogControl('Edit account', 'Save')
				await waitForCondition(
					'the Accounts editor closes after saving',
					() => dialog.elements().length === 0,
					COMPONENT_WAIT,
				)
				await expect
					.element(page.getByRole('button', { name: 'Open Northwind Freight Group', exact: true }))
					.toBeVisible()
				await expect
					.element(page.getByRole('status').filter({ hasText: 'Northwind Freight Group saved.' }))
					.toBeVisible()
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => element.id),
					).toEqual([])
					await look.place('accounts-saved')
				}
				await page.getByRole('button', { name: 'Proposal 3 accounts', exact: true }).click()
				expect(readPerception('Accounts status')).toBe('3 of 12 accounts match these filters.')
				expect(OWN.width < 768 || frame.getBoundingClientRect().height === arrival).toBe(true)
				await page
					.getByRole('checkbox', { name: 'Select Baltic Reefer Lines', exact: true })
					.click()
				expect(readStates(resolveRendered('checkbox', 'Select Vistula Foods'))).not.toContain(
					'checked',
				)
				await page.getByRole('button', { name: 'Move', exact: true }).click()
				await page.getByRole('button', { name: 'Contract', exact: true }).click()
				expect(readPerception('Accounts status')).toBe(
					'1 account moved to Contract. It no longer matches these filters.',
				)
				expect(OWN.width < 768 || frame.getBoundingClientRect().height === arrival).toBe(true)
				expect(
					page.getByRole('button', { name: 'Open Baltic Reefer Lines', exact: true }).elements(),
				).toHaveLength(0)
				await expect
					.element(page.getByRole('button', { name: 'Open Vistula Foods', exact: true }))
					.toBeVisible()
				await enterPage('Mail')
				await enterPage('Accounts')
				await expect
					.element(page.getByRole('button', { name: 'Proposal 2 accounts', exact: true }))
					.toHaveAttribute('aria-pressed', 'true')
				for (const name of FILTERS_PRESSES)
					await page.getByRole('button', { name, exact: true }).click()
				await page.getByRole('button', { name: 'Clear', exact: true }).click()
				await waitForCondition('clearing Accounts filters releases the header', () =>
					page.getByRole('button', { name: 'One Half', exact: true }).elements().some(isReachable),
				)
				await expect
					.element(page.getByRole('button', { name: 'Open Northwind Freight Group', exact: true }))
					.toBeVisible()
				expect(OWN.width < 768 || frame.getBoundingClientRect().height === arrival).toBe(true)
				await applyPack(true)
				await buildShowcase()
				expect(readPack()).toBe('one-half')
				expect(readTheme()).toBe(THEME)
				await enterPage('Accounts')
				expect(readPerception('Accounts status')).toBe('12 accounts, no filters set.')
				expect(
					page
						.getByRole('button', { name: 'Open Northwind Freight Group', exact: true })
						.elements(),
				).toHaveLength(0)
				proven.add('Journey')
				proven.add('Refusal')
				proven.add('Transport')
				const contrast = buildContrast(4.5)
				mount(contrast.root)
				try {
					expect(collectTextSubjects(document.body)).toContain(contrast.refused)
					expect(readContrast(contrast.refused, CANVAS_COLOR)).toBeLessThan(4.5)
					expect(readContrast(contrast.accepted, CANVAS_COLOR)).toBeGreaterThanOrEqual(4.5)
				} finally {
					contrast.root.remove()
				}
			},
		)
	}

	for (const row of LOOKS) {
		it.each([row])(
			'delivers and undoes a Dispatch shipment, resolves an exception, and resets the session under $name',
			buildCaptureTest(
				{
					states: row.packed ? [] : ['dispatch-menu', 'dispatch-shipments', 'dispatch-undo'],
					owner: resolveRegistryOwner(GROUPS, 'dispatch'),
					variant: VARIANT,
					timeout: 120_000,
				},
				RULES,
			),
			async (look) => {
				await buildJourney(OWN, CAPTURE, {}, true)
				await applyPack(look.packed)
				await enterPage('Dispatch')
				expect(readPageHeaders()).toEqual([
					{
						heading: 'Dispatch overview',
						border: '1px',
						background: 'rgba(0, 0, 0, 0)',
						shadow: 'none',
					},
				])
				expect(readControlValue('combobox', 'Period')).toBe('today')
				// The frame keeps its arrival height at every later placement point, and after the page
				// scrolls to it the whole frame fits under the fixed banner.
				const frame = requireValue(
					document
						.querySelector<HTMLElement>('[data-dispatch-bar]')
						?.closest<HTMLElement>('[data-workbench-frame]'),
				)
				const arrival = frame.getBoundingClientRect().height
				expect(
					OWN.width < 992 ||
						arrival + page.getByRole('banner').element().getBoundingClientRect().height <=
							innerHeight,
				).toBe(true)
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => element.id),
					).toEqual([])
					expect(OWN.width < 992 || frame.getBoundingClientRect().height === arrival).toBe(true)
					look.outline('Dispatch')
				}
				await page.getByRole('combobox', { name: 'Period', exact: true }).selectOptions('week')
				expect(readPerception('Dispatch figures')).toBe("Showing this week's figures.")
				for (const name of VIEWS_PRESSES) await clickAccessible('button', name)
				await expect
					.element(page.getByRole('tab', { name: 'Shipments', exact: true }))
					.toBeVisible()
				await waitForAnimations(document.body)
				{
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => element.id),
					).toEqual([])
					expect(OWN.width < 992 || frame.getBoundingClientRect().height === arrival).toBe(true)
					// Views is an inline sidebar from lg and an open drawer below it.
					await look[PANE_FRAME]('dispatch-menu')
				}
				await page.getByRole('button', { name: 'Delayed', exact: true }).click()
				await waitForCondition(
					'Dispatch selection leaves the drawer',
					() => page.getByRole('dialog', { name: 'Views', exact: true }).elements().length === 0,
					COMPONENT_WAIT,
				)
				expect(readPerception('Dispatch status')).toBe('Delayed view: 3 shipments.')
				expect(readRefusal('button', 'Mark delivered')).toContain('not visible and focus-reachable')
				expect(
					page.getByRole('checkbox', { name: 'Select HL-24071', exact: true }).elements(),
				).toHaveLength(0)
				await page.getByRole('checkbox', { name: 'Select HL-24072', exact: true }).click()
				expect(readStates(resolveRendered('checkbox', 'Select HL-24072'))).toContain('checked')
				await waitForAnimations(document.body)
				const contrast = buildContrast(3)
				mount(contrast.root)
				try {
					expect(readContrast(contrast.refused, CANVAS_COLOR)).toBeLessThan(3)
					expect(readContrast(contrast.accepted, CANVAS_COLOR)).toBeGreaterThanOrEqual(3)
				} finally {
					contrast.root.remove()
				}
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => ({
								id: element.id,
								ratio: readMarkContrast(element),
								paint: readStyle(element, 'background-color'),
							})),
					).toEqual([])
					expect(OWN.width < 992 || frame.getBoundingClientRect().height === arrival).toBe(true)
					await look.place('dispatch-shipments')
				}
				await page.getByRole('button', { name: 'Mark delivered', exact: true }).click()
				expect(readPerception('Dispatch status')).toBe(
					'1 shipment marked delivered. Undo is in the notification.',
				)
				expect(
					page.getByRole('checkbox', { name: 'Select HL-24072', exact: true }).elements(),
				).toHaveLength(0)
				await page.getByRole('button', { name: 'Undo', exact: true }).click()
				expect(readPerception('Dispatch status')).toBe(
					'Delivery undone. 1 shipment returns to the previous status.',
				)
				expect(readStates(resolveRendered('checkbox', 'Select HL-24072'))).toContain('checked')
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => element.id),
					).toEqual([])
					expect(OWN.width < 992 || frame.getBoundingClientRect().height === arrival).toBe(true)
					await look.place('dispatch-undo')
				}
				await enterPage('Mail')
				await enterPage('Dispatch')
				expect(readStates(resolveRendered('checkbox', 'Select HL-24072'))).toContain('checked')
				expect(readControlValue('combobox', 'Status')).toBe('Delayed')
				for (const name of VIEWS_PRESSES) await clickAccessible('button', name)
				await page.getByRole('tab', { name: 'Overview', exact: true }).click()
				await waitForAnimations(document.body)
				await waitForCondition(
					'choosing Overview releases the Dispatch drawer',
					() => page.getByRole('dialog', { name: 'Views', exact: true }).elements().length === 0,
					COMPONENT_WAIT,
				)
				await expect
					.element(page.getByRole('combobox', { name: 'Period', exact: true }))
					.toHaveValue('week')
				for (const name of VIEWS_PRESSES)
					await page.getByRole('button', { name, exact: true }).click()
				await page.getByRole('tab', { name: 'Exceptions', exact: true }).click()
				// Nothing reopens an exception, so the first press arms Resolve and names it in the status.
				await page
					.getByRole('button', { name: 'Resolve Customs document check', exact: true })
					.click()
				expect(readPerception('Dispatch status')).toBe(
					'Resolve Customs document check? It cannot be reopened. Choose Confirm to resolve it.',
				)
				await page.getByRole('button', { name: 'Confirm', exact: true }).click()
				expect(readPerception('Dispatch status')).toBe(
					'Customs document check resolved. 2 open exceptions left; Activity lists the change.',
				)
				await waitForCondition(
					'Exceptions releases the drawer',
					() => page.getByRole('dialog', { name: 'Views', exact: true }).elements().length === 0,
				)
				await applyPack(true)
				await buildShowcase()
				expect(readPack()).toBe('one-half')
				expect(readTheme()).toBe(THEME)
				await enterPage('Dispatch')
				expect(readControlValue('combobox', 'Period')).toBe('today')
				proven.add('Journey')
				proven.add('Refusal')
				proven.add('Transport')
				const control = buildContrast(4.5)
				mount(control.root)
				try {
					expect(collectTextSubjects(document.body)).toContain(control.refused)
					expect(readContrast(control.refused, CANVAS_COLOR)).toBeLessThan(4.5)
					expect(readContrast(control.accepted, CANVAS_COLOR)).toBeGreaterThanOrEqual(4.5)
				} finally {
					control.root.remove()
				}
			},
		)
	}

	for (const row of LOOKS) {
		it.each([row])(
			'reads, archives, undoes, filters, and composes Mail through its visible controls under $name',
			buildCaptureTest(
				{
					states: row.packed
						? []
						: [
								'mail-reader',
								'mail-archived',
								'mail-empty',
								'mail-compose-invalid',
								'mail-compose-suggestions',
							],
					owner: resolveRegistryOwner(GROUPS, 'mail'),
					variant: VARIANT,
					timeout: 120_000,
				},
				RULES,
			),
			async (look) => {
				await buildJourney(OWN, CAPTURE, {}, true)
				await applyPack(look.packed)
				await enterPage('Mail')
				expect(readPerception('Search results')).toBe('6 messages in Inbox, 4 unread.')
				expect(page.getByRole('button', { name: 'Reply', exact: true }).elements()).toHaveLength(0)
				// From lg the frame keeps its height; below lg the list follows its message count.
				const frame = requireValue(
					document
						.querySelector<HTMLElement>('[data-mail-bar]')
						?.closest<HTMLElement>('[data-workbench-frame]'),
				)
				const arrival = frame.getBoundingClientRect().height
				assert.isAtMost(
					arrival + page.getByRole('banner').element().getBoundingClientRect().height,
					OWN.width < 992 ? Infinity : innerHeight,
				)
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => describeSubject(element, readMarkContrast(element))),
					).toEqual([])
					assert.isTrue(OWN.width < 992 || frame.getBoundingClientRect().height === arrival)
					look.outline('Mail')
				}
				await page
					.getByRole('region', { name: 'Inbox', exact: true })
					.getByRole('button', { name: /Customs documents for Hamburg/u })
					.click()
				await expect
					.element(
						page.getByRole('heading', { name: 'Customs documents for Hamburg', exact: true }),
					)
					.toBeVisible()
				await waitForAnimations(document.body)
				expect(readPerception('Search results')).toBe('6 messages in Inbox, 3 unread.')
				{
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => describeSubject(element, readMarkContrast(element))),
					).toEqual([])
					assert.isTrue(OWN.width < 992 || frame.getBoundingClientRect().height === arrival)
					await look[PANE_FRAME]('mail-reader')
				}
				const archive = page.getByRole('button', { name: 'Archive', exact: true })
				// At desktop the folder and reader both say Archive. The reader action is outside navigation.
				const action = archive.elements().find((element) => element.closest('nav') === null)
				await userEvent.click(requireValue(action))
				await expect
					.element(
						page
							.getByRole('group', { name: 'Mail notification' })
							.filter({ hasText: 'Message archived.' }),
					)
					.toBeVisible()
				await waitForAnimations(document.body)
				await waitForCondition(
					'archiving releases the reader so Undo is reachable',
					() => {
						const undo = page.getByRole('button', { name: 'Undo', exact: true }).elements()[0]
						return undo !== undefined && isReachable(undo)
					},
					COMPONENT_WAIT,
				)
				// The neighbour Archive selects reads as read only where the reader shows it, so a drawer keeps it unread.
				expect(readPerception('Search results')).toBe(
					`5 messages in Inbox, ${OWN.width < 992 ? 3 : 2} unread.`,
				)
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => describeSubject(element, readMarkContrast(element))),
					).toEqual([])
					assert.isTrue(OWN.width < 992 || frame.getBoundingClientRect().height === arrival)
					await look.place('mail-archived')
				}
				await clickAccessible('button', 'Undo')
				await expect
					.element(
						page
							.getByRole('group', { name: 'Mail notification' })
							.filter({ hasText: 'Message returned to Inbox.' }),
					)
					.toBeVisible()
				expect(readPerception('Search results')).toBe(
					`6 messages in Inbox, ${OWN.width < 992 ? 3 : 2} unread.`,
				)
				assert.isTrue(OWN.width < 992 || frame.getBoundingClientRect().height === arrival)
				expect(page.getByRole('button', { name: 'Undo', exact: true }).elements()).toHaveLength(0)
				await page.getByRole('button', { name: 'Close notification', exact: true }).click()
				await typeAccessible('Search mail', 'absent-mail')
				expect(readPerception('Search results')).toBe('No messages in Inbox match “absent-mail”.')
				expect(
					[
						...page
							.getByRole('region', { name: 'Inbox', exact: true })
							.getByRole('button')
							.elements(),
					].map((button) => button.textContent.trim()),
				).toStrictEqual(['Clear search'])
				await expect
					.element(
						page
							.getByRole('search', { name: 'Search mail', exact: true })
							.getByRole('button', { name: 'Clear', exact: true }),
					)
					.toBeVisible()
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => describeSubject(element, readMarkContrast(element))),
					).toEqual([])
					assert.isTrue(OWN.width < 992 || frame.getBoundingClientRect().height === arrival)
					await look.place('mail-empty')
				}
				await clickAccessible('button', 'Clear')
				expect(readControlValue('searchbox', 'Search mail')).toBe('')
				expect(readPerception('Search results')).toBe(
					`6 messages in Inbox, ${OWN.width < 992 ? 3 : 2} unread.`,
				)
				assert.isTrue(OWN.width < 992 || frame.getBoundingClientRect().height === arrival)
				await clickAccessible('button', 'Compose')
				const dialog = page.getByRole('dialog', { name: 'Compose message', exact: true })
				await expect.element(dialog).toBeVisible()
				await waitForAnimations(dialog.element())
				await clickDialogControl('Compose message', 'Send')
				expect(readPerception('Check your message')).toContain('To: Complete this field.')
				expect(readPerception('Check your message')).toContain('Subject: Complete this field.')
				expect(readPerception('Check your message')).toContain('Message: Complete this field.')
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => describeSubject(element, readMarkContrast(element))),
					).toEqual([])
					assert.isTrue(OWN.width < 992 || frame.getBoundingClientRect().height === arrival)
					await look.view('mail-compose-invalid')
				}
				await typeAccessible('To (required)', 'desk')
				const options = page
					.getByRole('listbox', { name: 'Contacts', exact: true })
					.getByRole('option')
				expect(options.elements().map(readName)).toEqual([
					'Elias Berg desk@northsea.test',
					'Harbor Express desk desk@harborexpress.test',
				])
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) => describeSubject(element, readContrast(element, CANVAS_COLOR))),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => describeSubject(element, readMarkContrast(element))),
					).toEqual([])
					assert.isTrue(OWN.width < 992 || frame.getBoundingClientRect().height === arrival)
					const menu = page.getByRole('listbox', { name: 'Contacts', exact: true }).element()
					const field = page.getByRole('combobox', { name: 'To (required)', exact: true }).element()
					// The open-time viewport and the rectangles say whether the list had room below the field.
					JOURNAL.record(
						'measure',
						`Mail suggestions placement under ${look.name}`,
						JSON.stringify({
							viewport: [innerWidth, innerHeight],
							field: field.getBoundingClientRect().toJSON(),
							menu: menu.getBoundingClientRect().toJSON(),
							dialog: dialog.element().getBoundingClientRect().toJSON(),
							side:
								menu.getBoundingClientRect().top >= field.getBoundingClientRect().bottom
									? 'below'
									: 'above',
						}),
					)
					await look.view('mail-compose-suggestions')
				}
				await CONTACT_ROUTE.pick(options.nth(1).element())
				expect(readControlValue('combobox', 'To (required)')).toBe('')
				await expect
					.element(page.getByRole('button', { name: 'Remove Harbor Express desk', exact: true }))
					.toBeVisible()
				expect(readName(requireValue(document.activeElement))).toBe('To (required)')
				expect(
					page.getByRole('listbox', { name: 'Contacts', exact: true }).elements(),
				).toHaveLength(1)
				await pressKeys('{Tab}')
				await typeAccessible('Subject (required)', 'Journey dispatch confirmation')
				await typeAccessible('Message (required)', 'The shipment leaves this afternoon.')
				await clickDialogControl('Compose message', 'Send')
				await waitForCondition(
					'the sent compose closes',
					() => dialog.elements().length === 0,
					COMPONENT_WAIT,
				)
				await expect
					.element(
						page
							.getByRole('group', { name: 'Mail notification' })
							.filter({ hasText: 'Saved to Sent. Nothing left this page.' }),
					)
					.toBeVisible()
				await page.getByRole('button', { name: 'Close notification', exact: true }).click()
				for (const name of FOLDERS_PRESSES) await clickAccessible('button', name)
				await page
					.getByRole('navigation', { name: 'Folders', exact: true })
					.getByRole('button', { name: 'Sent', exact: true })
					.click()
				await waitForAnimations(document.body)
				expect(readPerception('Search results')).toBe('2 messages in Sent, 0 unread.')
				await enterPage('Launch')
				await enterPage('Mail')
				expect(readPerception('Search results')).toBe('2 messages in Sent, 0 unread.')
				expect(
					page
						.getByRole('region', { name: 'Sent', exact: true })
						.getByRole('button', { name: /Journey dispatch confirmation/u })
						.elements(),
				).toHaveLength(1)
				await applyPack(true)
				await buildShowcase()
				expect(readPack()).toBe('one-half')
				expect(readTheme()).toBe(THEME)
				await enterPage('Mail')
				expect(readPerception('Search results')).toBe('6 messages in Inbox, 4 unread.')
				proven.add('Journey')
				proven.add('Refusal')
				proven.add('Transport')
				const contrast = buildContrast(4.5)
				mount(contrast.root)
				try {
					expect(collectTextSubjects(document.body)).toContain(contrast.refused)
					expect(readContrast(contrast.refused, CANVAS_COLOR)).toBeLessThan(4.5)
					expect(readContrast(contrast.accepted, CANVAS_COLOR)).toBeGreaterThanOrEqual(4.5)
				} finally {
					contrast.root.remove()
				}
			},
		)
	}

	it(
		'moves a noncontiguous Board selection in stable order through commands and Alt keys',
		buildCaptureTest(
			{
				states: ['board-selection', 'board-group-moved'],
				owner: resolveRegistryOwner(GROUPS, 'board'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Board')
			expect(readPerception('Plan a release')).toContain('No cards selected.')
			expect(readRefusal('button', 'Clear')).toBe(
				'Interactive target "Clear" is not visible and focus-reachable',
			)
			await traverseAccessible('Select Review navigation labels')
			await pressKeys(' ')
			await waitForState('checkbox', 'Select Review navigation labels', 'checked')
			expect(
				readStates(resolveRendered('checkbox', 'Select Walk the keyboard flow')),
			).not.toContain('checked')
			expect(readPerception('Plan a release')).toContain('1 card selected in Planned.')
			await clickAccessible('checkbox', 'Select Test preference recovery')
			await waitForState('checkbox', 'Select Review navigation labels', 'checked', { absent: true })
			expect(readPerception('Plan a release')).toContain('1 card selected in In progress.')
			await clickAccessible('button', 'Clear')
			await waitForState('checkbox', 'Select Test preference recovery', 'checked', { absent: true })
			expect(readPerception('Plan a release')).toContain('No cards selected.')
			await clickAccessible('button', 'Add card')
			await waitForCondition(
				'add card editor opens',
				() =>
					countDialogs('Add card') === 1 &&
					document.activeElement !== null &&
					readName(document.activeElement) === 'Card title (required)' &&
					isReachable(document.activeElement),
				COMPONENT_WAIT,
			)
			await typeAccessible('Card title (required)', 'Verify grouped movement')
			await clickDialogControl('Add card', 'Save')
			await waitForText(
				'added group fixture',
				() => readPerception('Board status'),
				'Verify grouped movement added.',
				{ exact: true },
			)
			await waitForCondition(
				'card editor closes',
				() =>
					countDialogs() === 0 &&
					document.activeElement !== null &&
					readName(document.activeElement) === 'Edit Verify grouped movement' &&
					isReachable(document.activeElement),
				COMPONENT_WAIT,
			)
			await clickAccessible('checkbox', 'Select Verify grouped movement')
			await clickAccessible('checkbox', 'Select Review navigation labels')
			expect(readPerception('Plan a release')).toContain('2 cards selected in Planned.')
			await placeShowcaseCapture(PORTFOLIO, 'board-selection', CAPTURE)
			placed.add('board-selection')
			await clickAccessibleWithin('Plan a release', 'button', 'Move Verify grouped movement')
			await clickAccessible('button', 'Next stage Verify grouped movement')
			await waitForText(
				'ordered command group arrives',
				() => readPerception('Board status'),
				'2 cards moved to In progress, positions 1–2.',
				{ exact: true },
			)
			expect(
				Array.from(
					page.getByRole('list', { name: 'In progress', exact: true }).element().children,
					readName,
				),
			).toEqual(['Review navigation labels', 'Verify grouped movement', 'Test preference recovery'])
			expect(
				Array.from(
					page.getByRole('list', { name: 'Planned', exact: true }).element().children,
					readName,
				),
			).toEqual(['Walk the keyboard flow'])
			for (const name of ['Select Review navigation labels', 'Select Verify grouped movement'])
				await waitForState('checkbox', name, 'checked')
			expect(document.activeElement).toBe(resolveRendered('button', 'Drag Verify grouped movement'))
			await traverseAccessible('Drag Verify grouped movement')
			await pressKeys('{Alt>}{ArrowRight}{/Alt}')
			await waitForText(
				'ordered keyboard group arrives',
				() => readPerception('Board status'),
				'2 cards moved to Complete, positions 1–2.',
				{ exact: true },
			)
			expect(
				Array.from(
					page.getByRole('list', { name: 'Complete', exact: true }).element().children,
					readName,
				),
			).toEqual(['Review navigation labels', 'Verify grouped movement'])
			expect(document.activeElement).toBe(resolveRendered('button', 'Drag Verify grouped movement'))
			expect(readPerception('Plan a release')).toContain('2 cards selected in Complete.')
			await placeShowcaseCapture(PORTFOLIO, 'board-group-moved', CAPTURE)
			placed.add('board-group-moved')
			await clickAccessibleWithin('Plan a release', 'button', 'Move Walk the keyboard flow')
			await clickAccessible('button', 'Next stage Walk the keyboard flow')
			await waitForText(
				'unselected anchor moves alone',
				() => readPerception('Board status'),
				'Walk the keyboard flow moved to In progress.',
				{ exact: true },
			)
			expect(
				Array.from(
					page.getByRole('list', { name: 'In progress', exact: true }).element().children,
					readName,
				),
			).toEqual(['Walk the keyboard flow', 'Test preference recovery'])
			expect(readPerception('Plan a release')).toContain('2 cards selected in Complete.')
			for (const name of ['Select Review navigation labels', 'Select Verify grouped movement'])
				await waitForState('checkbox', name, 'checked')
			JOURNAL.record(
				'observe',
				'Board grouped accessibility',
				describeTree(page.getByRole('region', { name: 'Plan a release', exact: true }).element()),
			)
			JOURNAL.record(
				'observe',
				'Board grouped focus',
				describeFocus(page.getByRole('region', { name: 'Plan a release', exact: true }).element()),
			)
			JOURNAL.record('move', 'Board noncontiguous group', readPerception('Board status'))
		},
	)

	it.each(BOARD_INPUTS)(
		'moves a selected Board group to an empty stage through trusted %s input',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'board'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async (input) => {
			await buildJourney(OWN, false)
			await clickContents('Board')
			await clickAccessible('checkbox', 'Select Review navigation labels')
			await clickAccessible('checkbox', 'Select Walk the keyboard flow')
			try {
				await page.viewport(1280, 800)
				await waitForPaint()
				await traverseAccessible('Drag Walk the keyboard flow')
				const grip = resolveAccessible('button', 'Drag Walk the keyboard flow')
				const destination = page.getByRole('list', { name: 'Complete', exact: true }).element()
				const handle = grip.getBoundingClientRect()
				const target = destination.getBoundingClientRect()
				await BOARD_ROUTES[input].drag(
					grip,
					destination,
					[0, 0.25, 0.5, 0.75, 1].map((fraction) => ({
						x:
							handle.width / 2 +
							(target.left + target.width / 2 - handle.left - handle.width / 2) * fraction,
						y:
							handle.height / 2 +
							(target.top + target.height / 2 - handle.top - handle.height / 2) * fraction,
					})),
				)
				await waitForText(
					'native group arrives',
					() => readPerception('Board status'),
					'2 cards moved to Complete, positions 1–2.',
					{ exact: true },
				)
				expect(Array.from(destination.children, readName)).toEqual([
					'Review navigation labels',
					'Walk the keyboard flow',
				])
				expect(
					page.getByRole('list', { name: 'Planned', exact: true }).element().children,
				).toHaveLength(0)
				for (const name of ['Select Review navigation labels', 'Select Walk the keyboard flow'])
					await waitForState('checkbox', name, 'checked')
				expect(document.activeElement).toBe(
					resolveRendered('button', 'Drag Walk the keyboard flow'),
				)
				JOURNAL.record(
					'move',
					`Board trusted ${input}`,
					`${innerWidth}x${innerHeight}: ${readPerception('Board status')}`,
				)
			} finally {
				await BOARD_ROUTES[input].release()
				await page.viewport(OWN.width, OWN.height)
			}
		},
	)

	it(
		'edits Workspace saved text repeatedly and recovers dirty drafts through Save and Discard',
		buildCaptureTest(
			{
				states: ['workspace-expanded', 'workspace-dirty', 'workspace-saved'],
				owner: resolveRegistryOwner(GROUPS, 'workspace'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickNavigationControl('Examples', 'Workspace', 'link')
			await waitForText('Workspace example arrival', () => document.title, `Workspace · ${TITLE}`, {
				exact: true,
			})
			expect(location.hash).toBe('#workspace')
			await clickAccessible('button', 'What runs here')
			await waitForState('button', 'What runs here', 'expanded')
			expect(readPerception('Write session documents')).toContain(
				'Documents live in this page session. Closing the page clears them.',
			)
			await clickAccessible('button', 'What runs here')
			await waitForCondition(
				'Workspace details finish closing',
				() => !isRendered(requireValue(document.getElementById('workspace-runs'))),
			)
			expect(readPerception('Workspace status')).toBe('No unsaved changes.')
			await traverseAccessible('Find in saved text')
			await traverseAccessible('Document text')
			expect(readControlValue('textbox', 'Document text')).toBe(
				'Release notes\nReview navigation labels and keyboard focus before the release.\nSave the release notes after the review.',
			)
			const window = requireValue(
				page
					.getByRole('region', { name: 'Write session documents', exact: true })
					.element()
					.querySelector<HTMLElement>('.svh-lg-75'),
			)
			expect(window.getBoundingClientRect().height).toBeCloseTo(
				innerWidth >= 992 ? innerHeight * 0.75 : window.scrollHeight,
				0,
			)
			await clickAccessibleWithin('Write session documents', 'button', 'Expand')
			await waitForState('button', 'Reduce', 'expanded')
			expect(resolveRendered('textbox', 'Document text').getAttribute('rows')).toBe(
				OWN.width >= 992 ? '28' : '16',
			)
			await placeShowcaseCapture(PORTFOLIO, 'workspace-expanded', CAPTURE)
			placed.add('workspace-expanded')
			await clickAccessible('button', 'Reduce')
			await waitForState('button', 'Expand', 'collapsed')
			await typeAccessible(
				'Document text',
				'Acknowledged release\nRepeated text and repeated text.\nLiteral [release].',
			)
			await waitForText(
				'dirty document recovery',
				() => readPerception('Workspace status'),
				'Unsaved changes. Save or Discard before choosing, creating, renaming, or removing another document.',
				{ exact: true },
			)
			for (const name of ['accessibility-checklist.txt', 'handoff.txt', 'New', 'Rename', 'Remove'])
				expect(readRefusal('button', name)).toBe(
					`Interactive target "${name}" is not visible and focus-reachable`,
				)
			expect(readRefusal('button', 'Save')).toBeUndefined()
			expect(readRefusal('button', 'Discard')).toBeUndefined()
			await placeShowcaseCapture(PORTFOLIO, 'workspace-dirty', CAPTURE)
			placed.add('workspace-dirty')
			JOURNAL.record(
				'observe',
				'Workspace dirty tree and focus',
				`${describeTree(page.getByRole('region', { name: 'Write session documents', exact: true }).element())}\n${describeFocus(page.getByRole('region', { name: 'Write session documents', exact: true }).element())}`,
			)
			await clickContents('Board')
			await clickContents('Workspace')
			expect(readControlValue('textbox', 'Document text')).toBe(
				'Acknowledged release\nRepeated text and repeated text.\nLiteral [release].',
			)
			await traverseAccessibleWithin('Write session documents', 'button', 'Save')
			await pressKeys('{Enter}')
			await waitForText(
				'session text saved',
				() => readPerception('Workspace status'),
				'Changes saved for this page session.',
				{ exact: true },
			)
			await placeShowcaseCapture(PORTFOLIO, 'workspace-saved', CAPTURE)
			placed.add('workspace-saved')
			expect(readRefusal('button', 'Discard')).toBe(
				'Interactive target "Discard" is not visible and focus-reachable',
			)
			await typeAccessible('Document text', 'Second acknowledged baseline')
			await clickAccessibleWithin('Write session documents', 'button', 'Save')
			await waitForText(
				'repeated save acknowledged',
				() => readPerception('Workspace status'),
				'Changes saved for this page session.',
				{ exact: true },
			)
			await typeAccessible('Document text', 'Discard this later draft')
			// Discard drops the draft, so its first press arms it and names the document in the status.
			await clickAccessibleWithin('Write session documents', 'button', 'Discard')
			expect(readControlValue('textbox', 'Document text')).toBe('Discard this later draft')
			expect(readPerception('Workspace status')).toBe(
				'Discard your changes to release-notes.txt? Its saved text stays. Choose Confirm to discard them.',
			)
			await clickAccessibleWithin('Write session documents', 'button', 'Confirm')
			expect(readControlValue('textbox', 'Document text')).toBe('Second acknowledged baseline')
			expect(readPerception('Workspace status')).toBe('Changes discarded.')
			await typeAccessible('Document text', '')
			await clickAccessibleWithin('Write session documents', 'button', 'Save')
			await waitForText(
				'empty save acknowledged',
				() => readPerception('Workspace status'),
				'Changes saved for this page session.',
				{ exact: true },
			)
			await typeAccessible('Document text', 'Discard to empty')
			await clickAccessibleWithin('Write session documents', 'button', 'Discard')
			await clickAccessibleWithin('Write session documents', 'button', 'Confirm')
			expect(readControlValue('textbox', 'Document text')).toBe('')
			await clickAccessible('button', 'handoff.txt')
			await clickAccessible('button', 'release-notes.txt')
			expect(readControlValue('textbox', 'Document text')).toBe('')
			const workspace = page
				.getByRole('region', { name: 'Write session documents', exact: true })
				.element()
			JOURNAL.record('observe', 'Workspace accessibility', describeTree(workspace))
			JOURNAL.record('observe', 'Workspace focus order', describeFocus(workspace))
			JOURNAL.record(
				'save',
				'Workspace repeated and empty saved text',
				readPerception('Workspace status'),
			)
		},
	)

	it(
		'finds literal saved Workspace text once per document while retaining a filtered editor',
		buildCaptureTest(
			{
				states: ['workspace-search-match', 'workspace-search-empty'],
				owner: resolveRegistryOwner(GROUPS, 'workspace'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Workspace')
			await typeAccessible('Find in saved text', 'KEYBOARD FOCUS')
			expect(readPerception('Document search results')).toBe('2 documents match saved text')
			expect(
				page
					.getByRole('group', { name: 'Documents', exact: true })
					.getByRole('button')
					.elements()
					.map(readName),
			).toEqual(['release-notes.txt', 'accessibility-checklist.txt'])
			await placeShowcaseCapture(PORTFOLIO, 'workspace-search-match', CAPTURE)
			placed.add('workspace-search-match')
			await typeAccessible('Document text', 'Draft-only token')
			await typeAccessible('Find in saved text', 'Draft-only token')
			expect(readPerception('Document search results')).toBe(
				'No saved text matches. Clear your search to see all documents.',
			)
			expect(readControlValue('textbox', 'Document text')).toBe('Draft-only token')
			await placeShowcaseCapture(PORTFOLIO, 'workspace-search-empty', CAPTURE)
			placed.add('workspace-search-empty')
			JOURNAL.record(
				'observe',
				'Workspace saved-text no-results',
				`${describeTree(page.getByRole('region', { name: 'Write session documents', exact: true }).element())}\n${describeFocus(page.getByRole('region', { name: 'Write session documents', exact: true }).element())}`,
			)
			await clickAccessible('button', 'Clear')
			expect(readControlValue('searchbox', 'Find in saved text')).toBe('')
			expect(readPerception('Document search results')).toBe('3 saved documents')
			await typeAccessible(
				'Document text',
				'Literal [release]\nLiteral [release]\nOther saved line',
			)
			await clickAccessibleWithin('Write session documents', 'button', 'Save')
			await waitForText(
				'search baseline saved',
				() => readPerception('Workspace status'),
				'Changes saved for this page session.',
				{ exact: true },
			)
			await typeAccessible('Find in saved text', '[RELEASE]')
			expect(readPerception('Document search results')).toBe('1 document matches saved text')
			expect(
				page
					.getByRole('group', { name: 'Documents', exact: true })
					.getByRole('button')
					.elements()
					.map(readName),
			).toEqual(['release-notes.txt'])
			await typeAccessible('Find in saved text', 'release-notes.txt')
			expect(readPerception('Document search results')).toBe(
				'No saved text matches. Clear your search to see all documents.',
			)
			await typeAccessible('Find in saved text', 'Handoff')
			expect(
				page
					.getByRole('group', { name: 'Documents', exact: true })
					.getByRole('button')
					.elements()
					.map(readName),
			).toEqual(['handoff.txt'])
			expect(readControlValue('textbox', 'Document text')).toBe(
				'Literal [release]\nLiteral [release]\nOther saved line',
			)
			await clickAccessible('button', 'Clear')
			expect(readStates(resolveRendered('button', 'release-notes.txt'))).toContain('pressed=true')
			JOURNAL.record(
				'search',
				'Workspace saved literal text',
				readPerception('Document search results'),
			)
		},
	)

	it(
		'creates and renames Workspace documents without clobbering a collision',
		buildCaptureTest(
			{
				states: ['workspace-rename-collision'],
				owner: resolveRegistryOwner(GROUPS, 'workspace'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Workspace')
			await clickAccessible('button', 'New')
			await waitForCondition(
				'new document naming dialog opens',
				() =>
					countDialogs('New document') === 1 &&
					document.activeElement !== null &&
					readName(document.activeElement) === 'Document name (required)' &&
					isReachable(document.activeElement),
				COMPONENT_WAIT,
			)
			expect(readControlValue('textbox', 'Document name (required)')).toBe('untitled-1.txt')
			await typeAccessible('Document name (required)', '  accepted-name.txt  ')
			await clickDialogControl('New document', 'Create')
			await waitForCondition(
				'create dialog closes',
				() =>
					countDialogs() === 0 &&
					document.activeElement !== null &&
					readName(document.activeElement) === 'Document text' &&
					isReachable(document.activeElement),
				COMPONENT_WAIT,
			)
			expect(readPerception('Workspace status')).toBe('accepted-name.txt created.')
			expect(readControlValue('textbox', 'Document text')).toBe('')
			expect(document.activeElement).toBe(resolveRendered('textbox', 'Document text'))
			await typeAccessible('Document text', 'Created text survives a name collision')
			await clickAccessibleWithin('Write session documents', 'button', 'Save')
			await waitForText(
				'created saved text acknowledged',
				() => readPerception('Workspace status'),
				'Changes saved for this page session.',
				{ exact: true },
			)
			await clickAccessible('button', 'Rename')
			await waitForCondition(
				'rename naming dialog opens',
				() =>
					countDialogs('Rename document') === 1 &&
					document.activeElement !== null &&
					readName(document.activeElement) === 'Document name (required)' &&
					isReachable(document.activeElement),
				COMPONENT_WAIT,
			)
			await typeAccessible('Document name (required)', 'handoff.txt')
			await clickDialogControl('Rename document', 'Rename')
			expect(
				page
					.getByRole('group', { name: 'Documents', exact: true })
					.getByRole('button', { name: 'accepted-name.txt', exact: true })
					.elements(),
			).toHaveLength(1)
			expect(
				page
					.getByRole('group', { name: 'Documents', exact: true })
					.getByRole('button', { name: 'handoff.txt', exact: true })
					.elements(),
			).toHaveLength(1)
			await waitForText(
				'rename collision is refused',
				() => readPerception('Rename document'),
				'A document with this name already exists. Choose another name.',
			)
			expect(readControlValue('textbox', 'Document name (required)')).toBe('handoff.txt')
			expect(document.activeElement).toBe(resolveRendered('textbox', 'Document name (required)'))
			await placeViewportCapture(PORTFOLIO, 'workspace-rename-collision', CAPTURE)
			placed.add('workspace-rename-collision')
			JOURNAL.record(
				'observe',
				'Workspace rename collision tree and focus',
				`${describeTree(page.getByRole('dialog', { name: 'Rename document', exact: true }).element())}\n${describeFocus(page.getByRole('dialog', { name: 'Rename document', exact: true }).element())}`,
			)
			await clickDialogControl('Rename document', 'Cancel')
			await waitForCondition(
				'collision dialog canceled',
				() =>
					countDialogs() === 0 &&
					document.activeElement !== null &&
					readName(document.activeElement) === 'Rename' &&
					isReachable(document.activeElement),
				COMPONENT_WAIT,
			)
			expect(readControlValue('textbox', 'Document text')).toBe(
				'Created text survives a name collision',
			)
			await clickAccessible('button', 'handoff.txt')
			expect(readControlValue('textbox', 'Document text')).toBe(
				'Handoff\nShare the release notes with the next reviewer.\nConfirm that saved documents are ready for the handoff.',
			)
			await clickAccessible('button', 'accepted-name.txt')
			expect(readControlValue('textbox', 'Document text')).toBe(
				'Created text survives a name collision',
			)
			await clickAccessible('button', 'Rename')
			await waitForCondition(
				'successful rename dialog opens',
				() =>
					countDialogs('Rename document') === 1 &&
					document.activeElement !== null &&
					readName(document.activeElement) === 'Document name (required)' &&
					isReachable(document.activeElement),
				COMPONENT_WAIT,
			)
			await typeAccessible('Document name (required)', '  renamed-name.txt  ')
			await clickDialogControl('Rename document', 'Rename')
			await waitForCondition(
				'rename dialog closes',
				() =>
					countDialogs() === 0 &&
					document.activeElement !== null &&
					readName(document.activeElement) === 'Rename' &&
					isReachable(document.activeElement),
				COMPONENT_WAIT,
			)
			expect(readPerception('Workspace status')).toBe('Document renamed to renamed-name.txt.')
			expect(readRefusal('button', 'accepted-name.txt')).toBe(
				'No interactive element has the accessible name "accepted-name.txt"',
			)
			expect(readStates(resolveRendered('button', 'renamed-name.txt'))).toContain('pressed=true')
			expect(readControlValue('textbox', 'Document text')).toBe(
				'Created text survives a name collision',
			)
			JOURNAL.record(
				'rename',
				'Workspace collision and success',
				readPerception('Workspace status'),
			)
		},
	)

	it(
		'confirms Workspace saved-text removal with a second press and recovers an empty session through New document',
		buildCaptureTest(
			{
				states: ['workspace-remove-confirmation', 'workspace-empty', 'workspace-recovered'],
				owner: resolveRegistryOwner(GROUPS, 'workspace'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Workspace')
			const region = page.getByRole('region', { name: 'Write session documents', exact: true })
			// Desktop keeps the arrival height; narrow panes follow their content through removal.
			const frame = requireValue(region.element().querySelector<HTMLElement>('.svh-lg-75'))
			const arrival = frame.getBoundingClientRect().height
			const remove = resolveRendered('button', 'Remove')
			const resting = {
				width: remove.getBoundingClientRect().width,
				color: readStyle(remove, 'color'),
				border: readStyle(remove, 'border-top-color'),
			}
			await clickAccessible('button', 'Remove')
			await waitForCondition(
				'Remove arms in place',
				() =>
					readName(remove) === 'Confirm' &&
					document.activeElement === remove &&
					isReachable(remove),
				COMPONENT_WAIT,
			)
			expect(countDialogs()).toBe(0)
			expect(readPerception('Workspace status')).toBe(
				'Remove release-notes.txt? Its saved text will be removed from this page session. This cannot be undone. Choose Confirm to remove it.',
			)
			expect(remove.getBoundingClientRect().width).toBeGreaterThanOrEqual(resting.width - 0.5)
			expect(remove.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
			expect(readStates(resolveRendered('button', 'release-notes.txt'))).toContain('pressed=true')
			await parkPointer()
			await waitForAnimations(remove, COMPONENT_WAIT)
			// The armed button keeps the danger outline it rests in; only its label and glyph change.
			expect(readStyle(remove, 'color')).toBe(resting.color)
			expect(readStyle(remove, 'border-top-color')).toBe(resting.border)
			expect(readContrast(remove)).toBeGreaterThanOrEqual(4.5)
			await placeViewportCapture(PORTFOLIO, 'workspace-remove-confirmation', CAPTURE)
			placed.add('workspace-remove-confirmation')
			JOURNAL.record(
				'observe',
				'Workspace removal confirmation tree and focus',
				`${describeTree(region.element())}\n${describeFocus(region.element())}`,
			)
			await pressKeys('{Escape}')
			await waitForCondition(
				'Escape disarms Remove',
				() =>
					readName(remove) === 'Remove' && document.activeElement === remove && isReachable(remove),
				COMPONENT_WAIT,
			)
			expect(readPerception('Workspace status')).toBe('No unsaved changes.')
			expect(readStates(resolveRendered('button', 'release-notes.txt'))).toContain('pressed=true')
			for (const { name, destination, states } of REMOVALS) {
				await clickAccessible('button', 'Remove')
				await waitForCondition('Remove arms', () => readName(remove) === 'Confirm', COMPONENT_WAIT)
				expect(readPerception('Workspace status')).toContain(`Remove ${name}?`)
				await clickAccessible('button', 'Confirm')
				try {
					await waitForCondition(
						'confirmed removal moves focus on',
						() =>
							countDialogs() === 0 &&
							document.activeElement !== null &&
							readName(document.activeElement) === destination,
						COMPONENT_WAIT,
					)
				} catch (cause) {
					console.error('Workspace removal focus', {
						name,
						expected: destination,
						active: document.activeElement?.outerHTML,
						remove: remove.outerHTML,
					})
					throw cause
				}
				expect(readRefusal('button', name)).toBe(
					`No interactive element has the accessible name "${name}"`,
				)
				expect(readPerception('Workspace status')).toBe(`${name} removed.`)
				expect(readName(requireValue(document.activeElement))).toBe(destination)
				for (const state of states) {
					// Focus rests on New, where removal returns it, before the following Tab moves it on.
					assert.include(
						readPerception('Write session documents'),
						'No documents yet Choose New to start writing.',
					)
					const [held, expected] =
						innerWidth >= 992
							? [frame.getBoundingClientRect().height, arrival]
							: [frame.scrollHeight, frame.clientHeight]
					assert.equal(held, expected)
					await placeShowcaseCapture(PORTFOLIO, state, CAPTURE)
					placed.add(state)
				}
				await pressKeys('{Tab}')
				expect(document.activeElement).not.toBe(document.body)
			}
			expect(readPerception('Write session documents')).toContain(
				'No documents yet Choose New to start writing.',
			)
			expect(readPerception('Document search results')).toBe('0 saved documents')
			expect(readRefusal('textbox', 'Document text')).toBe(
				'Interactive target "Document text" is not visible and focus-reachable',
			)
			expect(frame.getBoundingClientRect().height).toBeCloseTo(
				innerWidth >= 992 ? arrival : frame.scrollHeight,
				0,
			)
			JOURNAL.record(
				'observe',
				'Workspace empty tree and focus',
				`${describeTree(page.getByRole('region', { name: 'Write session documents', exact: true }).element())}\n${describeFocus(page.getByRole('region', { name: 'Write session documents', exact: true }).element())}`,
			)
			await traverseAccessible('New')
			await pressKeys('{Enter}')
			await waitForCondition(
				'empty recovery dialog opens',
				() =>
					countDialogs('New document') === 1 &&
					document.activeElement !== null &&
					readName(document.activeElement) === 'Document name (required)' &&
					isReachable(document.activeElement),
				COMPONENT_WAIT,
			)
			await clickDialogControl('New document', 'Create')
			await waitForCondition(
				'empty recovery dialog closes',
				() =>
					countDialogs() === 0 &&
					document.activeElement !== null &&
					readName(document.activeElement) === 'Document text' &&
					isReachable(document.activeElement),
				COMPONENT_WAIT,
			)
			expect(readControlValue('textbox', 'Document text')).toBe('')
			await typeAccessible('Document text', 'Recovered workspace text')
			await clickAccessibleWithin('Write session documents', 'button', 'Save')
			await waitForText(
				'empty recovery saved',
				() => readPerception('Workspace status'),
				'Changes saved for this page session.',
				{ exact: true },
			)
			expect(frame.getBoundingClientRect().height).toBeCloseTo(
				innerWidth >= 992 ? arrival : frame.scrollHeight,
				0,
			)
			await placeShowcaseCapture(PORTFOLIO, 'workspace-recovered', CAPTURE)
			placed.add('workspace-recovered')
			expect(readPerception('Document search results')).toBe('1 saved document')
			JOURNAL.record(
				'observe',
				'Workspace recovered tree and focus',
				`${describeTree(page.getByRole('region', { name: 'Write session documents', exact: true }).element())}\n${describeFocus(page.getByRole('region', { name: 'Write session documents', exact: true }).element())}`,
			)
			JOURNAL.record(
				'remove',
				'Workspace confirmed empty recovery',
				readPerception('Workspace status'),
			)
		},
	)

	it(
		'keeps Workspace long names, text, actions, and Board selection usable at wide and narrow widths',
		buildCaptureTest(
			{
				states: ['workspace-long-name'],
				owner: resolveRegistryOwner(GROUPS, 'workspace'),
				variant: VARIANT,
				timeout: 180_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Workspace')
			const name = `${'release-review-'.repeat(10)}notes.txt`
			await clickAccessible('button', 'New')
			await waitForCondition(
				'long-name dialog opens',
				() =>
					countDialogs('New document') === 1 &&
					document.activeElement !== null &&
					readName(document.activeElement) === 'Document name (required)' &&
					isReachable(document.activeElement),
				COMPONENT_WAIT,
			)
			await fillAccessible('Document name (required)', name)
			await clickDialogControl('New document', 'Create')
			await waitForCondition(
				'long-name dialog closes',
				() =>
					countDialogs() === 0 &&
					document.activeElement !== null &&
					readName(document.activeElement) === 'Document text' &&
					isReachable(document.activeElement),
				COMPONENT_WAIT,
			)
			await fillAccessible(
				'Document text',
				`${'Saved multiline review text.\n'.repeat(100)}Final saved line.`,
			)
			await clickAccessibleWithin('Write session documents', 'button', 'Save')
			await waitForText(
				'long text saved',
				() => readPerception('Workspace status'),
				'Changes saved for this page session.',
				{ exact: true },
			)
			try {
				for (const { width, states } of DOCUMENT_ROWS) {
					await page.viewport(width, OWN.height)
					await waitForPaint()
					const workspace = page
						.getByRole('region', { name: 'Write session documents', exact: true })
						.element()
					const navigation = page.getByRole('group', { name: 'Documents', exact: true }).element()
					const text = resolveRendered('textbox', 'Document text')
					const heading = page.getByRole('heading', { name, exact: true }).element()
					expect(readStageOverflow(page.getByRole('main').element())).toBeLessThanOrEqual(1)
					expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth + 1)
					expect(navigation.scrollWidth).toBeLessThanOrEqual(navigation.clientWidth + 1)
					expect(readStyle(heading, 'text-overflow')).toBe('ellipsis')
					expect(heading.getAttribute('title')).toBe(name)
					expect(heading.getBoundingClientRect().height).toBeLessThanOrEqual(
						parseFloat(readStyle(heading, 'line-height')) + 1,
					)
					expect(Number.parseFloat(readStyle(text, 'font-size'))).toBeGreaterThanOrEqual(16)
					expect(
						width < 992
							? navigation.getBoundingClientRect().bottom <= heading.getBoundingClientRect().top
							: navigation.getBoundingClientRect().right < heading.getBoundingClientRect().left,
					).toBe(true)
					for (const state of states) {
						await placeShowcaseCapture(PORTFOLIO, state, CAPTURE)
						placed.add(state)
					}
					await traverseAccessibleWithin('Write session documents', 'button', 'Expand')
					await pressKeys('{Enter}')
					await waitForState('button', 'Reduce', 'expanded')
					expect(resolveRendered('textbox', 'Document text').getAttribute('rows')).toBe(
						width >= 992 ? '28' : '16',
					)
					await clickAccessible('button', 'Reduce')
					await waitForState('button', 'Expand', 'collapsed')
					for (const action of ['New', 'Rename', 'Remove']) {
						await traverseAccessibleWithin('Write session documents', 'button', action)
						const button = resolveRendered('button', action)
						expect(isReachable(button)).toBe(true)
						expect(button.getBoundingClientRect().left).toBeGreaterThanOrEqual(-1)
						expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(innerWidth + 1)
					}
					// Save and Discard have nothing to do while the draft matches the saved text.
					for (const action of ['Save', 'Discard'])
						expect(readRefusal('button', action)).toBe(
							`Interactive target "${action}" is not visible and focus-reachable`,
						)
					const contrast = buildContrast(4.5)
					workspace.append(contrast.root)
					try {
						const subjects = [
							heading,
							text,
							...page
								.getByRole('group', { name: 'Documents', exact: true })
								.getByRole('button')
								.elements(),
							resolveRendered('button', 'New'),
							resolveRendered('button', 'Rename'),
							resolveRendered('button', 'Remove'),
						]
						for (const subject of subjects) {
							const ratio = readContrast(subject)
							expect(ratio, `${THEME}-${width} ${readName(subject)}`).toBeGreaterThanOrEqual(4.5)
							rows.push(
								`${THEME}-${width} Workspace ${readName(subject)} font=${readStyle(subject, 'font-size')} color=${readStyle(subject, 'color')} contrast=${ratio.toFixed(2)}`,
							)
						}
						expect(readContrast(contrast.refused)).toBeLessThan(4.5)
						expect(readContrast(contrast.accepted)).toBeGreaterThanOrEqual(4.5)
					} finally {
						contrast.root.remove()
					}
					// An unsaved line gives Save and Discard something to do, and the same reads apply.
					const saved = readControlValue('textbox', 'Document text')
					await fillAccessible('Document text', `${saved}\nUnsaved line.`)
					for (const action of ['Save', 'Discard']) {
						await traverseAccessibleWithin('Write session documents', 'button', action)
						const button = resolveRendered('button', action)
						expect(isReachable(button)).toBe(true)
						expect(button.getBoundingClientRect().left).toBeGreaterThanOrEqual(-1)
						expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(innerWidth + 1)
						const ratio = readContrast(button)
						expect(ratio, `${THEME}-${width} ${action}`).toBeGreaterThanOrEqual(4.5)
						rows.push(
							`${THEME}-${width} Workspace ${action} font=${readStyle(button, 'font-size')} color=${readStyle(button, 'color')} contrast=${ratio.toFixed(2)}`,
						)
					}
					await clickAccessibleWithin('Write session documents', 'button', 'Discard')
					await clickAccessibleWithin('Write session documents', 'button', 'Confirm')
					expect(readControlValue('textbox', 'Document text')).toBe(saved)
					JOURNAL.record(
						'observe',
						`Workspace ${THEME}-${width} layout`,
						`document=${document.documentElement.scrollWidth}/${innerWidth} navigation=${navigation.clientWidth}/${navigation.scrollWidth} ${describeFocus(workspace)}`,
					)
					await clickContents('Board')
					await clickAccessible('checkbox', 'Select Review navigation labels')
					expect(readStageOverflow(page.getByRole('main').element())).toBeLessThanOrEqual(1)
					expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth + 1)
					await traverseAccessible('Clear')
					const clear = resolveRendered('button', 'Clear')
					expect(readContrast(clear)).toBeGreaterThanOrEqual(4.5)
					const checkbox = resolveRendered('checkbox', 'Select Review navigation labels')
					if (!(checkbox instanceof HTMLInputElement))
						throw new Error('Board selection is not a native input')
					const label = requireValue(checkbox.labels?.[0])
					expect(readContrast(label)).toBeGreaterThanOrEqual(4.5)
					rows.push(
						`${THEME}-${width} Board selection label contrast=${readContrast(label).toFixed(2)} clear contrast=${readContrast(clear).toFixed(2)}`,
					)
					await pressKeys('{Enter}')
					await waitForState('checkbox', 'Select Review navigation labels', 'checked', {
						absent: true,
					})
					await clickContents('Workspace')
					expect(readControlValue('textbox', 'Document text')).toContain('Final saved line.')
				}
			} finally {
				await page.viewport(OWN.width, OWN.height)
			}
		},
	)

	it(
		'filters Contents to Form controls and names the result count',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'contents'),
				states: ['contents-filtered'],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await openContents()
			await typeAccessible('Find a section', 'Form controls')
			expect(
				page
					.getByRole('region', { name: 'Contents', exact: true })
					.getByRole('link')
					.elements()
					.filter(isRendered)
					.map(readName),
			).toEqual(['Form controls'])
			assert.equal(
				requireValue(document.getElementById('contents-results')).textContent,
				'1 matching section',
			)
			await placeViewportCapture(PORTFOLIO, 'contents-filtered', CAPTURE)
			placed.add('contents-filtered')
			JOURNAL.record(
				'observe',
				'Files Contents pane result tree and focus',
				`${describeTree(page.getByRole('region', { name: 'Contents', exact: true }).element())}\n${describeFocus(page.getByRole('region', { name: 'Contents', exact: true }).element())}`,
			)
			proven.add('Journey')
		},
	)

	it.each(PHONES)(
		'focuses the first Contents result under Enter without following it',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'contents'),
				states: ['contents-first-focused'],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await openContents()
			await typeAccessible('Find a section', 'Form controls')
			await pressKeys('{Enter}')
			assert.equal(
				document.activeElement,
				page
					.getByRole('region', { name: 'Contents', exact: true })
					.getByRole('link', { name: 'Form controls', exact: true })
					.element(),
			)
			assert.notEqual(location.hash, '#form-controls')
			await placeViewportCapture(requireValue(DRAWER_PORTFOLIO), 'contents-first-focused', CAPTURE)
			placed.add('contents-first-focused')
			JOURNAL.record(
				'observe',
				'Contents first result tree and focus',
				`${describeTree(page.getByRole('region', { name: 'Contents', exact: true }).element())}\n${describeFocus(page.getByRole('region', { name: 'Contents', exact: true }).element())}`,
			)
			proven.add('Journey')
		},
	)

	it(
		'discovers and operates the adjustable Files panes through Contents',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'files'),
				states: [],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			// Each hint repeats the existing Form controls search; synonym matching is not asserted.
			for (const term of PANE_TERMS) {
				await openContents()
				await typeAccessible('Find a section', 'Form controls')
				expect(
					page
						.getByRole('region', { name: 'Contents', exact: true })
						.getByRole('link')
						.elements()
						.filter(isRendered)
						.map(readName),
				).toEqual(['Form controls'])
				await clickContents('Form controls')
				await clickContents('Files')
				expect(document.title, `Files discovery for ${term}`).toBe(`Files · ${TITLE}`)
				expect(location.hash).toBe('#files')
				expect(
					page
						.getByRole('navigation', { name: 'Examples', exact: true })
						.getByRole('link', { name: 'Files', exact: true })
						.element()
						.getAttribute('href'),
				).toBe('#files')
				await clickAccessible('button', 'Larger list')
				expect(resolveRendered('separator', 'File list size').getAttribute('aria-valuenow')).toBe(
					'50',
				)
				await clickAccessible('button', 'Hide list')
				await waitForState('button', 'Show list', 'collapsed')
				await clickAccessible('button', 'Show list')
				await waitForState('button', 'Hide list', 'expanded')
				await clickAccessible('button', 'Reset')
				await openContents()
				await clickAccessibleWithin('Contents', 'button', 'Clear')
			}
			JOURNAL.record('discover', 'Files visible pane hint', readPerception('Contents'))
			proven.add('Journey')
		},
	)

	it(
		'marks the Files window under a dragged file, chooses local attachments through the native pointer picker, and resizes the workspace',
		buildCaptureTest(
			{
				states: [
					'files-over',
					'files-selected',
					'files-rejected',
					'files-collapsed',
					'files-restored',
					'files-full',
				],
				owner: resolveRegistryOwner(GROUPS, 'files'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Files')
			expect(document.title).toBe(`Files · ${TITLE}`)
			expect(readPerception('Files')).toContain(
				'A file list with type, size, and count limits and resizable, collapsible panes.',
			)
			expect(readPerception('Files status')).toBe('No files added.')
			const input = resolveFileInput('Add files')
			expect(input.type).toBe('file')
			expect(input.disabled).toBe(false)
			// A person drags a file from the desktop over the empty window. The browser protocol's external
			// drag carries it in, so the page receives trusted drag events whose types list Files.
			const drop = requireValue(
				page.getByRole('group', { name: 'Panes', exact: true }).element().parentElement,
			)
			const rest = readStyle(drop, 'background-color')
			expect(readStyle(drop, 'outline-style')).not.toBe('dashed')
			await sendFileDrag('dragEnter', 'status', 'Files status', ['over.txt'])
			try {
				await sendFileDrag('dragOver', 'status', 'Files status', ['over.txt'])
				await waitForCondition(
					'Files marks its window under a dragged file',
					() => readStyle(drop, 'outline-style') === 'dashed',
				)
				expect(readStyle(drop, 'outline-width')).toBe('2px')
				expect(readStyle(drop, 'background-color')).not.toBe(rest)
				expect(readPerception('Files status')).toBe('No files added.')
				// The attribute corroborates the resolved outline and tint; it replaces neither.
				expect(drop.hasAttribute('data-vn-over')).toBe(true)
				await placeShowcaseCapture(PORTFOLIO, 'files-over', CAPTURE)
				placed.add('files-over')
				// The drag holds through the placement, so the frame pictures the marked window.
				expect(readStyle(drop, 'outline-style')).toBe('dashed')
			} finally {
				await sendFileDrag('dragCancel', 'status', 'Files status', ['over.txt'])
			}
			await waitForCondition(
				'Files clears the mark when the drag leaves without a drop',
				() => readStyle(drop, 'outline-style') !== 'dashed',
			)
			expect(readStyle(drop, 'background-color')).toBe(rest)
			expect(drop.hasAttribute('data-vn-over')).toBe(false)
			expect(readPerception('Files status')).toBe('No files added.')
			await chooseAccessible('Add files', [
				{ name: 'planning.txt', mime: 'text/plain', bytes: [80, 108, 97, 110] },
			])
			await waitForText(
				'Files native pointer choice',
				() => readPerception('Files status'),
				'1 file added. 1 held on this page.',
				{ exact: true },
			)
			expect(input.value).toBe('')
			expect(input.files?.length).toBe(0)
			expect(readPerception('File details')).toContain(
				'planning.txt Text · 4 bytes Declared type text/plain Size 4 bytes Last modified',
			)
			await waitForState('button', 'Select planning.txt, file-1', 'pressed=true')
			await placeShowcaseCapture(PORTFOLIO, 'files-selected', CAPTURE)
			placed.add('files-selected')
			await chooseAccessible('Add files', [
				{ name: 'unaccepted.exe', mime: 'application/octet-stream', bytes: [0] },
			])
			await waitForText(
				'Files native refusal',
				() => readPerception('Files status'),
				'No files added. unaccepted.exe must be PDF, PNG, JPEG, or plain text.',
				{ exact: true },
			)
			expect(readPerception('File list')).toContain('1 file')
			expect(readPerception('File details')).toContain('planning.txt')
			await placeShowcaseCapture(PORTFOLIO, 'files-rejected', CAPTURE)
			placed.add('files-rejected')
			await chooseAccessible('Add files', [
				{ name: 'first.exe', mime: 'application/octet-stream', bytes: [0] },
				{ name: 'second.exe', mime: 'application/octet-stream', bytes: [0] },
			])
			await waitForCondition(
				'Files lists two refused files on their own rows',
				() =>
					document.querySelectorAll('output[data-files-refused] ul.list-unstyled > li').length ===
					2,
			)
			expect(
				[...document.querySelectorAll('output[data-files-refused] li')].map((row) =>
					row.textContent.trim(),
				),
			).toStrictEqual([
				'first.exe: must be PDF, PNG, JPEG, or plain text.',
				'second.exe: must be PDF, PNG, JPEG, or plain text.',
			])
			await traverseAccessibleWithin('Files', 'separator', 'File list size')
			const separator = resolveRendered('separator', 'File list size')
			expect(separator.getAttribute('aria-valuenow')).toBe('45')
			await pressKeys(OWN.width < 768 ? '{ArrowDown}' : '{ArrowRight}')
			expect(separator.getAttribute('aria-valuenow')).toBe('50')
			await pressKeys('{Home}')
			expect(separator.getAttribute('aria-valuenow')).toBe('25')
			expect(readRefusal('button', 'Smaller list')).toBe(
				'Interactive target "Smaller list" is not visible and focus-reachable',
			)
			await clickAccessible('button', 'Larger list')
			await clickAccessible('button', 'Smaller list')
			expect(separator.getAttribute('aria-valuenow')).toBe('25')
			expect(readName(requireValue(document.activeElement))).toBe('Smaller list')
			await pressKeys('{Enter}')
			expect(separator.getAttribute('aria-valuenow')).toBe('25')
			await traverseAccessibleWithin('Files', 'separator', 'File list size')
			await pressKeys('{End}')
			expect(separator.getAttribute('aria-valuenow')).toBe('55')
			expect(readRefusal('button', 'Larger list')).toBe(
				'Interactive target "Larger list" is not visible and focus-reachable',
			)
			await clickAccessible('button', 'Smaller list')
			expect(separator.getAttribute('aria-valuenow')).toBe('50')
			expect(readName(requireValue(document.activeElement))).toBe('Smaller list')
			await clickAccessible('button', 'Larger list')
			expect(separator.getAttribute('aria-valuenow')).toBe('55')
			expect(readName(requireValue(document.activeElement))).toBe('Larger list')
			await pressKeys('{Enter}')
			expect(separator.getAttribute('aria-valuenow')).toBe('55')
			await clickAccessible('button', 'Hide list')
			await waitForState('button', 'Show list', 'collapsed')
			expect(separator.getAttribute('aria-valuetext')).toBe('Collapsed')
			expect(readRefusal('button', 'Select planning.txt, file-1')).toBe(
				'Interactive target "Select planning.txt, file-1" is not visible and focus-reachable',
			)
			expect(readRefusal('button', 'Smaller list')).toBe(
				'Interactive target "Smaller list" is not visible and focus-reachable',
			)
			expect(readRefusal('button', 'Larger list')).toBe(
				'Interactive target "Larger list" is not visible and focus-reachable',
			)
			await pressKeys('{Shift>}{Tab}{/Shift}')
			expect(document.activeElement).toBe(input)
			expect(separator.getAttribute('aria-valuenow')).toBe('0')
			await placeShowcaseCapture(PORTFOLIO, 'files-collapsed', CAPTURE)
			placed.add('files-collapsed')
			await clickAccessible('button', 'Show list')
			await waitForState('button', 'Hide list', 'expanded')
			expect(separator.getAttribute('aria-valuenow')).toBe('55')
			await traverseAccessibleWithin('Files', 'separator', 'File list size')
			await pressKeys('{Enter}')
			expect(separator.getAttribute('aria-valuenow')).toBe('0')
			await pressKeys('{Enter}')
			expect(separator.getAttribute('aria-valuenow')).toBe('55')
			const frame = requireValue(separator.closest<HTMLElement>('[data-vn-intake]'))
			expect(frame.clientHeight).toBeCloseTo(
				innerWidth >= 992 ? innerHeight * 0.75 - 2 : frame.scrollHeight,
				0,
			)
			await placeShowcaseCapture(PORTFOLIO, 'files-restored', CAPTURE)
			placed.add('files-restored')
			const screen = page.getByRole('region', { name: 'Files', exact: true }).element()
			const panes = requireValue(separator.parentElement)
			const content = page.getByRole('region', { name: 'File details', exact: true }).element()
			expect(readStyle(panes, 'flex-direction')).toBe(OWN.width < 768 ? 'column' : 'row')
			expect(readStyle(content, 'overflow')).toBe('auto')
			expect(readStyle(content, 'padding-top')).toBe('16px')
			expect(readStageOverflow(page.getByRole('main').element())).toBe(0)
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
			const subjects = [
				input,
				page.getByRole('button', { name: 'Select planning.txt, file-1', exact: true }).element(),
				content,
			]
			const contrast = buildContrast(4.5)
			mount(contrast.root)
			try {
				expect(
					subjects.map((subject) => readContrast(subject)).filter((ratio) => ratio < 4.5),
				).toEqual([])
				expect(readContrast(contrast.refused)).toBeLessThan(4.5)
				expect(readContrast(contrast.accepted)).toBeGreaterThanOrEqual(4.5)
			} finally {
				contrast.root.remove()
			}
			for (const batch of [4, 5])
				await chooseAccessible(
					'Add files',
					Array.from({ length: batch }, (_, index) => ({
						name: `capacity-${batch}-${index}.txt`,
						mime: 'text/plain',
						bytes: [78],
					})),
				)
			await waitForText(
				'Files reaches capacity',
				() => readPerception('Files status'),
				'5 files added. 10 held on this page.',
				{ exact: true },
			)
			await chooseAccessible('Add files', [
				{ name: 'over-capacity.txt', mime: 'text/plain', bytes: [78] },
			])
			await waitForText(
				'Files refuses an eleventh file',
				() => readPerception('Files status'),
				'No files added. Hold up to 10 files on this page. Remove files or Reset to make room.',
				{ exact: true },
			)
			expect(readPerception('File list')).toContain('10 files')
			await placeShowcaseCapture(PORTFOLIO, 'files-full', CAPTURE)
			placed.add('files-full')
			const files = expandCaptures(
				[
					'files-empty',
					'files-over',
					'files-selected',
					'files-rejected',
					'files-collapsed',
					'files-restored',
					'files-full',
				],
				[OWN],
				SCOPE,
			)
			expect(
				PORTFOLIO.files.filter(
					(name) => name.startsWith('examples/files-') && name.endsWith(`--${VARIANT}.png`),
				),
			).toEqual(files)
			const disk = (await commands.readCaptureFrames()).filter(
				(name) => name.startsWith('examples/files-') && name.endsWith(`--${VARIANT}.png`),
			)
			const emitted = CAPTURE
				? files.filter(
						(name) =>
							SELECTION?.state === undefined ||
							name === `examples/${SELECTION.state}--${VARIANT}.png`,
					)
				: []
			// The disk holds every emitted frame, no unlisted frame, and each frame once in sorted order.
			assert.deepEqual(
				disk,
				files.filter((name) => emitted.includes(name) || disk.includes(name)).sort(),
			)
			await commands.writeFile(
				`tmp/journey/${VARIANT}-files.txt`,
				[
					VARIANT,
					describeTree(screen),
					describeFocus(screen),
					`panes direction=${readStyle(panes, 'flex-direction')} height=${readStyle(panes, 'height')}`,
					...subjects.map(
						(subject) =>
							`${readName(subject)} color=${readStyle(subject, 'color')} background=${readStyle(subject, 'background-color')} contrast=${readContrast(subject).toFixed(2)}`,
					),
					`paths=${PORTFOLIO.paths.filter((path) => path.includes('files-')).join(',')}`,
				].join('\n'),
			)
			proven.add('Journey')
			proven.add('Refusal')
		},
	)

	it.each(JOURNEY_PLACEMENTS.shared.filter((variant) => variant === VARIANT))(
		'keeps long Files names and native controls readable at 320',
		buildCaptureTest(
			{
				states: ['files-reading'],
				owner: resolveRegistryOwner(GROUPS, 'files'),
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			try {
				await page.viewport(320, 844)
				await clickContents('Files')
				const name =
					'Planning notes for the October workspace review and the follow-up file intake and pane sizing checks.txt'
				await chooseAccessible(
					'Add files',
					[{ name, mime: 'text/plain', bytes: [78, 111, 116, 101] }],
					{ keyboard: true },
				)
				await waitForText(
					'Files 320 native choice',
					() => readPerception('Files status'),
					'1 file added. 1 held on this page.',
					{ exact: true },
				)
				const screen = page.getByRole('region', { name: 'Files', exact: true }).element()
				const separator = resolveRendered('separator', 'File list size')
				expect(separator.getAttribute('aria-orientation')).toBe('horizontal')
				const input = resolveFileInput('Add files')
				expect(readStyle(input, 'font-size')).toBe('16px')
				expect(readStageOverflow(page.getByRole('main').element())).toBe(0)
				expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320)
				for (const region of ['File list', 'File details']) {
					const content = page.getByRole('region', { name: region, exact: true }).element()
					expect(content.scrollWidth).toBeLessThanOrEqual(content.clientWidth)
					expect(readPerception(region)).toContain(name)
				}
				const portfolio = createRecordedPortfolio(
					createPortfolio({
						states: ['files-reading'],
						variants: [{ name: `${THEME}-320`, width: 320, height: 844 }],
						variant: `${THEME}-320`,
						directory: '../../../tmp/captures/files-focused',
						enabled:
							CAPTURE && (SELECTION?.state === undefined || SELECTION.state === 'files-reading'),
					}),
					observed,
				)
				const focused = new Set<string>()
				await placeShowcaseCapture(portfolio, 'files-reading', CAPTURE, screen)
				focused.add('files-reading')
				expect(focused).toEqual(new Set(['files-reading']))
				expect(portfolio.files).toEqual([`files-reading--${THEME}-320.png`])
				expect(portfolio.paths).toHaveLength(
					CAPTURE && (SELECTION?.state === undefined || SELECTION.state === 'files-reading')
						? 1
						: 0,
				)
				await commands.writeFile(
					`tmp/journey/${VARIANT}-files-320.txt`,
					[
						`theme=${THEME} viewport=${innerWidth}x${innerHeight}`,
						describeTree(screen),
						describeFocus(screen),
						`screen=${screen.clientWidth}/${screen.scrollWidth}`,
						`input font=${readStyle(input, 'font-size')}`,
						...portfolio.paths,
					].join('\n'),
				)
				const list = page.getByRole('region', { name: 'File list', exact: true }).element()
				expect(list.scrollHeight).toBeLessThanOrEqual(list.clientHeight)
				expect(list.scrollTop).toBe(0)
				await traverseAccessibleWithin('Files', 'button', `Remove ${name}, file-1`)
				const remove = resolveRendered('button', `Remove ${name}, file-1`)
				await waitForCondition(
					'Files 320 Remove reaches the viewport inside the unscrolled list',
					() => {
						const bounds = remove.getBoundingClientRect()
						const frame = list.getBoundingClientRect()
						return (
							bounds.top >= Math.max(0, frame.top) &&
							bounds.bottom <= Math.min(innerHeight, frame.bottom)
						)
					},
				)
				expect(document.activeElement).toBe(remove)
				expect(list.scrollTop).toBe(0)
				await pressKeys('{Tab}')
				expect(readName(requireValue(document.activeElement))).toBe('File list size')
				await pressKeys('{Tab}')
				const details = page.getByRole('region', { name: 'File details', exact: true }).element()
				expect(document.activeElement).not.toBe(details)
				expect(details.scrollHeight).toBeLessThanOrEqual(details.clientHeight)
				const modified = page
					.getByRole('definition')
					.elements()
					.find((node) => node.previousElementSibling?.textContent === 'Last modified')
				const value = requireValue(modified)
				expect(value.getBoundingClientRect().top).toBeGreaterThanOrEqual(
					details.getBoundingClientRect().top,
				)
				expect(value.getBoundingClientRect().bottom).toBeLessThanOrEqual(
					details.getBoundingClientRect().bottom,
				)
				expect(details.scrollTop).toBe(0)
			} finally {
				await page.viewport(OWN.width, OWN.height)
			}
		},
	)

	it(
		'uses the native Files keyboard chooser, retains its session across navigation, and releases it on destruction',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'files'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Files')
			await chooseAccessible('Add files', [{ name: 'same.txt', mime: 'text/plain', bytes: [65] }], {
				keyboard: true,
			})
			await waitForText(
				'Files native keyboard choice',
				() => readPerception('Files status'),
				'1 file added. 1 held on this page.',
				{ exact: true },
			)
			await clickAccessible('button', 'Remove same.txt, file-1')
			expect(readName(requireValue(document.activeElement))).toBe('Add files')
			await chooseAccessible('Add files', [{ name: 'same.txt', mime: 'text/plain', bytes: [65] }], {
				keyboard: true,
			})
			await waitForText(
				'Files repeated native choice',
				() => readPerception('Files status'),
				'1 file added. 1 held on this page.',
				{ exact: true },
			)
			await clickContents('Board')
			expect(() => resolveFileInput('Add files')).toThrow(
				'Native file target "Add files" is not visible and focus-reachable',
			)
			expect(readRefusal('button', 'Reset')).toBe(
				'Interactive target "Reset" is not visible and focus-reachable',
			)
			await clickContents('Files')
			expect(readPerception('File details')).toContain('same.txt')
			await waitForState('button', 'Select same.txt, file-2', 'pressed=true')
			await chooseAccessible(
				'Add files',
				Array.from({ length: 5 }, (_, index) => ({
					name: `batch-${index}.txt`,
					mime: 'text/plain',
					bytes: [66],
				})),
			)
			await waitForText(
				'Files accepts a batch',
				() => readPerception('Files status'),
				'5 files added. 6 held on this page.',
				{ exact: true },
			)
			await chooseAccessible(
				'Add files',
				Array.from({ length: 4 }, (_, index) => ({
					name: `final-${index}.txt`,
					mime: 'text/plain',
					bytes: [67],
				})),
			)
			await waitForText(
				'Files reaches its held limit',
				() => readPerception('Files status'),
				'4 files added. 10 held on this page.',
				{ exact: true },
			)
			await chooseAccessible('Add files', [
				{ name: 'overflow.txt', mime: 'text/plain', bytes: [68] },
			])
			await waitForText(
				'Files held-list veto',
				() => readPerception('Files status'),
				'No files added. Hold up to 10 files on this page. Remove files or Reset to make room.',
				{ exact: true },
			)
			expect(readPerception('File list')).toContain('10 files')
			await clickAccessible('button', 'Hide list')
			// Held files make Reset arm on its first press and name the loss in the status.
			await clickAccessible('button', 'Reset')
			expect(readPerception('Files status')).toBe(
				'Reset removes every held file and restores the list size. Choose Confirm to reset.',
			)
			await clickAccessible('button', 'Confirm')
			await waitForText(
				'Files clears its local session',
				() => readPerception('Files status'),
				'Files reset. No files added.',
				{ exact: true },
			)
			expect(readName(requireValue(document.activeElement))).toBe('Add files')
			expect(resolveRendered('separator', 'File list size').getAttribute('aria-valuenow')).toBe(
				'45',
			)
			await waitForState('button', 'Hide list', 'expanded')
			expect(readPerception('File list')).toContain('0 files')
			destroyShowcase()
			expect(() => resolveFileInput('Add files')).toThrow(
				'No native file input has the accessible name "Add files"',
			)
			await buildShowcase()
			await clickContents('Files')
			expect(readPerception('Files status')).toBe('No files added.')
			expect(readPerception('File list')).toContain('0 files')
			proven.add('Journey')
			proven.add('Refusal')
		},
	)
	for (const row of ENTRY_ARRIVALS) {
		it.each([row])(
			"keeps native body focus and closed ownership on descendant arrival at '$id'",
			buildCaptureTest(
				{
					owner: resolveRegistryOwner(GROUPS, row.owner),
					states: [row.state],
					variant: VARIANT,
				},
				RULES,
			),
			async ({ id, owner, heading: name, title, state, rest, place }) => {
				await buildJourney(OWN, CAPTURE, {}, true)
				destroyShowcase()
				// The initial fragment is the entry fixture, before the real application mounts.
				history.replaceState(null, '', `#${id}`)
				await buildShowcase()
				const heading = page.getByRole('heading', { name, exact: true }).element()
				expect(document.activeElement).toBe(document.body)
				expect(heading.hasAttribute('tabindex')).toBe(false)
				expect(readRole(heading)).toBe('heading')
				expect(isRendered(heading)).toBe(true)
				expect(location.hash).toBe(`#${id}`)
				expect(document.title).toBe(`${title} · ${TITLE}`)
				expect(
					document.querySelector(`a[href="#${owner}"][aria-current="location"]`),
				).not.toBeNull()
				expect(readPerception('Showcase state')).toBe(`${THEME_LABELS[THEME]} color mode`)
				rest()
				await settleShowcaseScroll()
				expect(heading.getBoundingClientRect().top).toBeGreaterThanOrEqual(
					page.getByRole('banner').element().getBoundingClientRect().bottom,
				)
				JOURNAL.record('arrive', `#${id}`, `${document.title}; focus=body`)
				JOURNAL.record(
					'observe',
					`${state} accessibility`,
					describeTree(page.getByRole('main').element()),
				)
				JOURNAL.record(
					'observe',
					`${state} focus order`,
					describeFocus(page.getByRole('main').element()),
				)
				placed.add(state)
				await place(heading)
				proven.add('Journey')
			},
		)
	}

	it(
		'retains a keyed Board card through editing and repeated destinations',
		buildCaptureTest(
			{
				states: ['card-editor-screen'],
				owner: resolveRegistryOwner(GROUPS, 'board'),
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Board')
			await clickAccessibleWithin('Plan a release', 'button', 'Add card')
			await waitForCondition(
				'card title receives focus',
				() => readName(requireValue(document.activeElement)) === 'Card title (required)',
			)
			await typeAccessible('Card title (required)', 'Check route continuity')
			expect(readControlValue('textbox', 'Card title (required)')).toBe('Check route continuity')
			await placeViewportCapture(PORTFOLIO, 'card-editor-screen', CAPTURE)
			placed.add('card-editor-screen')
			await clickAccessible('button', 'Save')
			await waitForText(
				'card is added',
				() => readPerception('Board status'),
				'Check route continuity added.',
				{ exact: true },
			)
			await waitForCondition(
				'new card restores focus after the editor closes',
				() => readName(requireValue(document.activeElement)) === 'Edit Check route continuity',
			)
			const card = page
				.getByRole('listitem', { name: 'Check route continuity', exact: true })
				.element()
			await clickAccessible('button', 'Edit Check route continuity')
			await waitForCondition(
				'editor receives focus',
				() => readName(requireValue(document.activeElement)) === 'Card title (required)',
			)
			await page
				.getByRole('textbox', { name: 'Card title (required)', exact: true })
				.fill('Verify route continuity')
			await clickAccessible('button', 'Save')
			await waitForCondition(
				'edited card restores focus',
				() => readName(requireValue(document.activeElement)) === 'Edit Verify route continuity',
			)
			await clickAccessibleWithin('Plan a release', 'button', 'Move Verify route continuity')
			await clickAccessible('button', 'Next stage Verify route continuity')
			await clickAccessibleWithin('Plan a release', 'button', 'Move Verify route continuity')
			await clickAccessible('button', 'Next stage Verify route continuity')
			expect(card.parentElement?.getAttribute('aria-label')).toBe('Complete')
			for (const destination of [
				'Settings',
				'Records',
				'Reference',
				'Overview',
				'Board',
				'Board',
			]) {
				await clickContents(destination)
				expect(document.title).toContain(destination)
				JOURNAL.record('navigate', destination, document.title)
			}
			expect(
				page.getByRole('listitem', { name: 'Verify route continuity', exact: true }).element(),
			).toBe(card)
			expect(card.parentElement?.getAttribute('aria-label')).toBe('Complete')
			expect(readRefusal('button', 'Save')).toBe(
				'Interactive target "Save" is not visible and focus-reachable',
			)
			expect(readRefusal('searchbox', 'Find by title')).toBe(
				'Interactive target "Find by title" is not visible and focus-reachable',
			)
			await clickContents('Settings')
			expect(readRefusal('button', 'Add card')).toBe(
				'Interactive target "Add card" is not visible and focus-reachable',
			)
			JOURNAL.record(
				'navigate',
				'Board continuity and inactive controls',
				describeTree(page.getByRole('main').element()),
			)
			proven.add('Journey')
			proven.add('Refusal')
		},
	)

	it(
		'keeps navigation search reversible without changing the Settings draft',
		buildCaptureTest(
			{
				states: ['contents-empty'],
				owner: resolveRegistryOwner(GROUPS, 'contents'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Settings')
			await page
				.getByRole('textbox', { name: 'Workspace display name (required)', exact: true })
				.fill('Draft through search')
			await openContents()
			await typeAccessible('Find a section', 'no matching destination')
			expect(requireValue(document.getElementById('contents-results')).textContent).toContain(
				'No matching sections',
			)
			await placeViewportCapture(PORTFOLIO, 'contents-empty', CAPTURE)
			placed.add('contents-empty')
			await clickAccessible('button', 'Clear')
			expect(readControlValue('searchbox', 'Find a section')).toBe('')
			// Go to answers its shortcut only while no other dialog is open, so a person closes the open
			// Contents drawer before reaching for Control+K, as the Go to journey proves the shell refuses.
			for (const name of CONTENTS_PRESSES) await clickAccessible('button', name)
			const panel = requireValue(document.getElementById('contents-panel'))
			await waitForCondition(
				'the Contents drawer settles folded',
				() => !['show', 'showing', 'hiding'].some((token) => panel.classList.contains(token)),
				COMPONENT_WAIT,
			)
			await clickContents('Settings')
			expect(readControlValue('textbox', 'Workspace display name (required)')).toBe(
				'Draft through search',
			)
			proven.add('Journey')
		},
	)

	it(
		'retains Records details, filter, sort, page size, and selection across destinations',
		buildCaptureTest(
			{
				states: ['records-details'],
				owner: resolveRegistryOwner(GROUPS, 'records'),
				variant: VARIANT,
				timeout: 25_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Records')
			await clickAccessible('checkbox', 'Select Navigation labels')
			await clickAccessible('button', 'Details Navigation labels')
			await waitForState('button', 'Details Navigation labels', 'expanded')
			const row = page.getByRole('row', { name: /Navigation labels/u }).element()
			await placeShowcaseCapture(PORTFOLIO, 'records-details', CAPTURE)
			placed.add('records-details')
			await clickContents('Settings')
			await clickContents('Records')
			expect(page.getByRole('row', { name: /Navigation labels/u }).element()).toBe(row)
			expect(readStates(resolveAccessible('button', 'Details Navigation labels'))).toContain(
				'expanded',
			)
			expect(resolveAccessible('checkbox', 'Select Navigation labels')).toHaveProperty(
				'checked',
				true,
			)
			await typeAccessible('Find by title', 'Navigation')
			await traverseAccessible('Rows per page')
			await pressKeys('{ArrowDown}')
			expect(readControlValue('combobox', 'Rows per page')).toBe('10')
			await clickAccessibleWithin('Review the work', 'button', 'Title')
			// The separator is the Tab stop after the Title sort button. Where the table fits its region the
			// Title column holds width above its content and narrows against Owner; a table at its content
			// width keeps its columns. Enter restores the authored columns either way.
			await pressKeys('{Tab}')
			const separator = requireValue(document.activeElement)
			expect([separator.getAttribute('role'), separator.getAttribute('aria-label')]).toEqual([
				'separator',
				'Title column width',
			])
			const authored = Number(separator.getAttribute('aria-valuenow'))
			const slack = Number(separator.getAttribute('aria-valuemin')) < authored
			expect(slack || innerWidth < 1200).toBe(true)
			await pressKeys('{ArrowLeft}')
			expect(Number(separator.getAttribute('aria-valuenow')) < authored).toBe(slack)
			await pressKeys('{Enter}')
			expect(Number(separator.getAttribute('aria-valuenow'))).toBe(authored)
			await clickContents('Board')
			await clickContents('Records')
			expect(readControlValue('searchbox', 'Find by title')).toBe('Navigation')
			expect(readControlValue('combobox', 'Rows per page')).toBe('10')
			expect(
				page
					.getByRole('columnheader', { name: 'Title', exact: true })
					.element()
					.getAttribute('aria-sort'),
			).toBe('ascending')
			expect(resolveAccessible('checkbox', 'Select Navigation labels')).toHaveProperty(
				'checked',
				true,
			)
			JOURNAL.record(
				'navigate',
				'Records retained projection',
				describeTree(page.getByRole('main').element()),
			)
			proven.add('Journey')
			// Sized from the contended two-variant run, where the 15 s default expired; alone it takes
			// about 12 s (scaffold tests.md: budgets come from a full contended run).
		},
	)

	it(
		'completes a pending Settings receipt offscreen without acknowledging newer edits or taking focus',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'settings'),
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await removeDatabase(PREFERENCES_DATABASE)
			await buildJourney(OWN, false)
			await clickContents('Settings')
			const block = await holdPreferenceFixture(PREFERENCES_DATABASE)
			try {
				await page
					.getByRole('textbox', { name: 'Workspace display name (required)', exact: true })
					.fill('Captured receipt')
				await page
					.getByRole('textbox', { name: 'Contact email (required)', exact: true })
					.fill('captured@example.test')
				await clickAccessible('button', 'Save')
				await waitForText(
					'save is pending',
					() => readPerception('Workspace preferences'),
					'Saving on this device',
				)
				await page
					.getByRole('textbox', { name: 'Workspace display name (required)', exact: true })
					.fill('Unacknowledged draft')
				await clickContents('Records')
				await clickAccessible('searchbox', 'Find by title')
				const focus = document.activeElement
				block.release()
				await block.done
				await waitForCondition(
					'captured receipt completes offscreen',
					() =>
						document
							.querySelector('[data-settings-status]')
							?.textContent?.includes('Saving on this device') === false,
				)
				expect(document.activeElement).toBe(focus)
				expect(document.title).toContain('Records')
				await clickContents('Settings')
				expect(readControlValue('textbox', 'Workspace display name (required)')).toBe(
					'Unacknowledged draft',
				)
				expect(readPerception('Workspace preferences')).toContain(
					'Saved on this device. Newer changes are not saved.',
				)
				await buildJourney(OWN, false)
				await clickContents('Settings')
				expect(readControlValue('textbox', 'Workspace display name (required)')).toBe(
					'Captured receipt',
				)
				JOURNAL.record(
					'transport',
					'offscreen save receipt',
					readPerception('Workspace preferences'),
				)
				proven.add('Transport')
			} finally {
				block.release()
				await block.done
				destroyShowcase()
				await removeDatabase(PREFERENCES_DATABASE)
			}
		},
	)

	it(
		'returns confirmation focus to a fallback and holds an escapable hint',
		buildCaptureTest(
			{
				states: ['focus-management-confirmation', 'focus-management-hint'],
				owner: resolveRegistryOwner(GROUPS, 'focus-management'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Focus management')
			await clickAccessible('button', 'Sharing options')
			await clickAccessible('button', 'Send for review')
			await waitForCondition(
				'confirmation focuses safe action',
				() => readFocus() === 'Keep editing',
				COMPONENT_WAIT,
			)
			const confirmation = page
				.getByRole('alertdialog', { name: 'Send the sample draft for review?', exact: true })
				.element()
			expect(readRole(confirmation)).toBe('alertdialog')
			expect(readText(confirmation)).not.toMatch(/\b(?:remov|delet|discard|eras)/i)
			await placeViewportCapture(PORTFOLIO, 'focus-management-confirmation', CAPTURE)
			placed.add('focus-management-confirmation')
			await pressKeys('{Escape}')
			await waitForCondition(
				'fallback receives focus',
				() => readFocus() === 'Sharing options',
				COMPONENT_WAIT,
			)
			await hoverAccessible('button', 'Draft storage help')
			await waitForState('button', 'Draft storage help', 'described')
			// The control-only hover verb refuses a non-focusable tooltip; the provider still drives its visible named panel.
			await page
				.getByRole('tooltip', {
					name: 'Drafts stay on this device until you remove them.',
					exact: true,
				})
				.hover()
			await waitForAnimations(document.body, COMPONENT_WAIT)
			expect(
				isRendered(
					page
						.getByRole('tooltip', {
							name: 'Drafts stay on this device until you remove them.',
							exact: true,
						})
						.element(),
				),
			).toBe(true)
			await traverseAccessible('Draft storage help')
			await placeShowcaseCapture(
				PORTFOLIO,
				'focus-management-hint',
				CAPTURE,
				page.getByRole('region', { name: 'Focus management', exact: true }).element(),
			)
			placed.add('focus-management-hint')
			await pressKeys('{Escape}')
			await waitForCondition(
				'Escape dismisses the persistent hint',
				() => page.getByRole('tooltip').elements().length === 0,
				COMPONENT_WAIT,
			)
			expect(readFocus()).toBe('Draft storage help')
			proven.add('Journey')
		},
	)

	// RF1
	it(
		'reaches the dropdowns option figures',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'dropdowns'),
				states: ['dropdowns-options'],
				variant: VARIANT,
				timeout: 180_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Dropdowns')
			await clickAccessible('button', 'Close outside')
			await waitForState('button', 'Close outside', 'expanded')
			await clickAccessible('button', 'Pin column')
			expect(readStates(resolveAccessible('button', 'Close outside'))).toContain('expanded')
			await waitForAnimations(document.body, COMPONENT_WAIT)
			await placeShowcaseCapture(
				PORTFOLIO,
				'dropdowns-options',
				CAPTURE,
				requireValue(document.getElementById('dropdowns-options')),
			)
			placed.add('dropdowns-options')
			await pressKeys('{Escape}')
			await waitForCondition(
				'Escape closes the menu',
				() => !readStates(resolveAccessible('button', 'Close outside')).includes('expanded'),
				COMPONENT_WAIT,
			)
			proven.add('Journey')
		},
	)

	// RF1
	it(
		'opens the dropdowns context menu on the manifest card',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'dropdowns'),
				states: ['dropdowns-context'],
				variant: VARIANT,
				timeout: 180_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Dropdowns')
			const card = resolveRendered('group', 'manifest.pdf')
			const toggle = resolveRendered('button', 'Actions for manifest.pdf')
			// F10 alone opens nothing: the card keeps focus and the menu stays closed.
			await userEvent.click(card)
			await waitForCondition(
				'the click focuses the manifest card',
				() => readFocus() === 'manifest.pdf',
				COMPONENT_WAIT,
			)
			await pressKeys('{F10}')
			expect(readStates(toggle)).not.toContain('expanded')
			expect(readFocus()).toBe('manifest.pdf')
			proven.add('Refusal')
			// A secondary click opens the menu with focus on its toggle, and Escape returns focus to the
			// card; a keyboard open (Shift+F10, below) puts focus on the first item instead.
			await userEvent.click(card, { button: 'right' })
			await waitForState('button', 'Actions for manifest.pdf', 'expanded')
			expect(readFocus()).toBe('Actions for manifest.pdf')
			await pressKeys('{Escape}')
			await waitForCondition(
				'Escape closes the menu and returns focus to the card',
				() => !readStates(toggle).includes('expanded') && readFocus() === 'manifest.pdf',
				COMPONENT_WAIT,
			)
			// Shift+F10 opens the menu with focus on its first item.
			await userEvent.click(card)
			await pressKeys('{Shift>}{F10}{/Shift}')
			await waitForState('button', 'Actions for manifest.pdf', 'expanded')
			await waitForCondition(
				'focus lands on the first item',
				() => readFocus() === 'Open manifest',
				COMPONENT_WAIT,
			)
			expect(readFocus()).toBe('Open manifest')
			await waitForAnimations(document.body, COMPONENT_WAIT)
			await parkPointer()
			await placeShowcaseCapture(
				PORTFOLIO,
				'dropdowns-context',
				CAPTURE,
				requireValue(document.getElementById('dropdowns-context')),
			)
			placed.add('dropdowns-context')
			await pressKeys('{Escape}')
			await waitForCondition(
				'Escape closes the menu and returns focus to the card',
				() => !readStates(toggle).includes('expanded') && readFocus() === 'manifest.pdf',
				COMPONENT_WAIT,
			)
			proven.add('Journey')
		},
	)

	// RF1
	it(
		'reaches the offcanvas option figures',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'offcanvas'),
				states: ['offcanvas-options'],
				variant: VARIANT,
				timeout: 180_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Offcanvas')
			await clickAccessible('button', 'Static backdrop')
			await waitForCondition(
				'the static panel takes focus',
				() =>
					document.getElementById('offcanvas-options-static')?.contains(document.activeElement) ===
					true,
				COMPONENT_WAIT,
			)
			expect(
				document.getElementById('offcanvas-options-static')?.contains(document.activeElement),
			).toBe(true)
			await waitForAnimations(document.body, COMPONENT_WAIT)
			await placeViewportCapture(PORTFOLIO, 'offcanvas-options', CAPTURE)
			placed.add('offcanvas-options')
			await pressKeys('{Escape}')
			await waitForCondition(
				'Escape closes the static panel',
				() => document.querySelector('#offcanvas-options-static.show') === null,
				COMPONENT_WAIT,
			)
			proven.add('Journey')
		},
	)

	// RF1
	it(
		'reaches the carousel option figures',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'carousel'),
				states: ['carousel-options'],
				variant: VARIANT,
				timeout: 180_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Carousel')
			await clickAccessible('button', 'Next stage')
			await waitForCondition(
				'the carousel rides to its last stage and stops',
				() =>
					document
						.querySelector('#carousel-options-ride .carousel-item.active')
						?.textContent.trim() === 'Stage 3 of 3',
				{ budget: 8000 },
			)
			expect(
				document.querySelector('#carousel-options-ride .carousel-item.active')?.textContent.trim(),
			).toBe('Stage 3 of 3')
			await waitForAnimations(document.body, COMPONENT_WAIT)
			await parkPointer()
			await placeShowcaseCapture(
				PORTFOLIO,
				'carousel-options',
				CAPTURE,
				requireValue(document.getElementById('carousel-options')),
			)
			placed.add('carousel-options')
			proven.add('Journey')
		},
	)

	// RF1
	it(
		'reaches the modal option figures',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'modal'),
				states: ['modal-options'],
				variant: VARIANT,
				timeout: 180_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Modal')
			await clickAccessible('button', 'Open without moving focus')
			await waitForCondition(
				'the dialog opens',
				() => document.querySelector('#modal-options-focus.show') !== null,
				COMPONENT_WAIT,
			)
			await waitForAnimations(document.body, COMPONENT_WAIT)
			expect(readFocus()).toBe('Open without moving focus')
			await placeViewportCapture(PORTFOLIO, 'modal-options', CAPTURE)
			placed.add('modal-options')
			await clickAccessible('button', 'Done')
			await waitForCondition(
				'the dialog closes',
				() => document.querySelector('#modal-options-focus.show') === null,
				COMPONENT_WAIT,
			)
			proven.add('Journey')
		},
	)

	// RF1
	it(
		'reaches the tooltips option figures',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'tooltips'),
				states: ['tooltips-options'],
				variant: VARIANT,
				timeout: 180_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Tooltips')
			await hoverAccessible('button', 'HTML content')
			await waitForState('button', 'HTML content', 'described')
			await waitForAnimations(document.body, COMPONENT_WAIT)
			expect(
				page.getByRole('tooltip', { name: 'Ships first, arrives early', exact: true }).elements(),
			).toHaveLength(1)
			await placeShowcaseCapture(
				PORTFOLIO,
				'tooltips-options',
				CAPTURE,
				page.getByRole('region', { name: 'Tooltips', exact: true }).element(),
			)
			placed.add('tooltips-options')
			proven.add('Journey')
		},
	)

	// RF1
	it(
		'reaches the popovers option figures',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'popovers'),
				states: ['popovers-options'],
				variant: VARIANT,
				timeout: 180_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Popovers')
			await clickAccessible('button', 'HTML content')
			await waitForState('button', 'HTML content', 'described')
			expect(
				readStates(page.getByRole('button', { name: 'HTML content', exact: true }).element()),
			).toContain('described')
			await waitForAnimations(document.body, COMPONENT_WAIT)
			await placeShowcaseCapture(
				PORTFOLIO,
				'popovers-options',
				CAPTURE,
				page.getByRole('region', { name: 'Popovers', exact: true }).element(),
			)
			placed.add('popovers-options')
			await clickAccessible('button', 'HTML content')
			await waitForCondition(
				'the popover closes after its trigger is toggled',
				() =>
					!readStates(
						page.getByRole('button', { name: 'HTML content', exact: true }).element(),
					).includes('described'),
				COMPONENT_WAIT,
			)
			expect(
				readStates(page.getByRole('button', { name: 'HTML content', exact: true }).element()),
			).not.toContain('described')
			proven.add('Journey')
		},
	)

	for (const disabled of [
		{
			section: 'tooltips',
			title: 'Tooltips',
			previous: 'Hint to the left',
			control: 'Book a berth',
			tip: 'Berth booking opens at 06:00',
		},
		{
			section: 'popovers',
			title: 'Popovers',
			previous: 'Billing status',
			control: 'Release parcel',
			tip: 'The parcel stays at customs until its commercial invoice is uploaded.',
		},
	]) {
		it.each([disabled])(
			'explains the disabled $control in $title through the tip its wrapper opens on a Tab',
			buildCaptureTest(
				{
					owner: resolveRegistryOwner(GROUPS, disabled.section),
					states: [`${disabled.section}-disabled`],
					variant: VARIANT,
					timeout: 60_000,
				},
				RULES,
			),
			async ({ section, title, previous, control, tip }) => {
				await buildJourney(OWN, false)
				await clickContents(title)
				const button = page.getByRole('button', { name: control, exact: true }).element()
				const wrapper = requireValue(button.parentElement)
				expect(readStates(button)).toContain('disabled')
				// The wrapper carries no role or name, so the walk Tabs once from the live trigger before it.
				await traverseAccessible(previous)
				await pressKeys('{Tab}')
				expect(document.activeElement).toBe(wrapper)
				await waitForCondition(
					`the ${control} explanation shows`,
					() =>
						page
							.getByRole('tooltip', { name: tip, exact: true })
							.elements()
							.some((element) => isRendered(element)),
					COMPONENT_WAIT,
				)
				expect(readStates(wrapper)).toContain('described')
				await waitForAnimations(document.body, COMPONENT_WAIT)
				await placeShowcaseCapture(
					PORTFOLIO,
					`${section}-disabled`,
					CAPTURE,
					page.getByRole('region', { name: title, exact: true }).element(),
				)
				placed.add(`${section}-disabled`)
				// The next Tab passes the disabled button by and takes the explanation away.
				await pressKeys('{Tab}')
				expect(readFocus()).toBe('HTML content')
				await waitForCondition(
					`the ${control} explanation leaves with focus`,
					() => page.getByRole('tooltip', { name: tip, exact: true }).elements().length === 0,
					COMPONENT_WAIT,
				)
				proven.add('Journey')
			},
		)
	}

	// RF1
	it(
		'restores, holds, and traps focus in focus-management',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'focus-management'),
				states: ['focus-management-menus', 'focus-management-popover', 'focus-management-trap'],
				variant: VARIANT,
				timeout: 180_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Focus management')
			await clickAccessible('button', 'Returning menu')
			await clickAccessible('button', 'Choose Hamburg')
			await waitForCondition(
				'focus returns to the toggle',
				() => readFocus() === 'Returning menu',
				COMPONENT_WAIT,
			)
			await waitForAnimations(document.body, COMPONENT_WAIT)
			await placeShowcaseCapture(
				PORTFOLIO,
				'focus-management-menus',
				CAPTURE,
				requireValue(document.getElementById('focus-management-menus')),
			)
			placed.add('focus-management-menus')
			await hoverAccessible('button', 'Draft storage details')
			await waitForState('button', 'Draft storage details', 'described')
			await page.getByRole('tooltip', { name: /Removing a draft deletes its saved copy/u }).hover()
			// The capture parks the pointer, which would let the hovered popover close, so the trigger
			// also takes keyboard focus, whose focus trigger holds the popover open for the frame.
			await traverseFocus('button', 'Draft storage details')
			await parkPointer()
			await waitForAnimations(document.body, COMPONENT_WAIT)
			expect(
				page.getByRole('tooltip', { name: /Removing a draft deletes its saved copy/u }).elements(),
			).toHaveLength(1)
			await placeShowcaseCapture(
				PORTFOLIO,
				'focus-management-popover',
				CAPTURE,
				page.getByRole('region', { name: 'Focus management', exact: true }).element(),
			)
			placed.add('focus-management-popover')
			await pressKeys('{Escape}')
			await waitForCondition(
				'Escape dismisses the persistent popover',
				() => page.getByRole('tooltip').elements().length === 0,
				COMPONENT_WAIT,
			)
			await clickAccessible('button', 'Open a trapping dialog')
			await waitForCondition(
				'the trapping dialog takes focus',
				() =>
					document
						.getElementById('focus-management-trap-dialog')
						?.contains(document.activeElement) === true,
				COMPONENT_WAIT,
			)
			await pressKeys('{Tab}{Tab}{Tab}{Tab}{Tab}')
			expect(
				document.getElementById('focus-management-trap-dialog')?.contains(document.activeElement),
			).toBe(true)
			await waitForAnimations(document.body, COMPONENT_WAIT)
			await placeViewportCapture(PORTFOLIO, 'focus-management-trap', CAPTURE)
			placed.add('focus-management-trap')
			await pressKeys('{Escape}')
			await waitForCondition(
				'Escape closes the trapping dialog',
				() => document.querySelector('#focus-management-trap-dialog.show') === null,
				COMPONENT_WAIT,
			)
			proven.add('Journey')
		},
	)

	// RF1
	it(
		'reads the navs-tabs current mark',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'navs-tabs'),
				states: ['navs-tabs-current'],
				variant: VARIANT,
				timeout: 180_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Navs and tabs')
			const figure = requireValue(document.getElementById('navs-tabs-current'))
			expect(isRendered(figure)).toBe(true)
			const marks = [...figure.querySelectorAll('[aria-current]')]
			expect(marks.map(readName)).toEqual(['Overview', 'Overview', 'Overview'])
			for (const mark of marks) {
				expect(isRendered(mark)).toBe(true)
				expect(mark.getAttribute('aria-current')).toBe('page')
			}
			placed.add(
				await frameFigure(
					PORTFOLIO,
					CAPTURE,
					'Navs and tabs',
					'navs-tabs-current',
					'navs-tabs-current',
				),
			)
			proven.add('Journey')
		},
	)

	// RF1
	it(
		'reads the pagination current mark',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'pagination'),
				states: ['pagination-current'],
				variant: VARIANT,
				timeout: 180_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Pagination')
			const figure = requireValue(document.getElementById('pagination-current'))
			expect(isRendered(figure)).toBe(true)
			const marks = [...figure.querySelectorAll('[aria-current]')]
			expect(marks.map(readName)).toEqual(['Page 2'])
			for (const mark of marks) {
				expect(isRendered(mark)).toBe(true)
				expect(mark.getAttribute('aria-current')).toBe('page')
			}
			placed.add(
				await frameFigure(
					PORTFOLIO,
					CAPTURE,
					'Pagination',
					'pagination-current',
					'pagination-current',
				),
			)
			proven.add('Journey')
		},
	)

	// RF1
	it(
		'reads the navbar current mark',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'navbar'),
				states: ['navbar-current'],
				variant: VARIANT,
				timeout: 180_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Navbar')
			const figure = requireValue(document.getElementById('navbar-current'))
			expect(isRendered(figure)).toBe(true)
			const marks = [...figure.querySelectorAll('[aria-current]')]
			expect(marks.map(readName)).toEqual(['Orders'])
			for (const mark of marks) {
				expect(isRendered(mark)).toBe(true)
				expect(mark.getAttribute('aria-current')).toBe('page')
			}
			placed.add(
				await frameFigure(PORTFOLIO, CAPTURE, 'Navbar', 'navbar-current', 'navbar-current'),
			)
			proven.add('Journey')
		},
	)

	// RF1
	it(
		'reads the list-group current mark',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'list-group'),
				states: ['list-group-current'],
				variant: VARIANT,
				timeout: 180_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('List group')
			const figure = requireValue(document.getElementById('list-group-current'))
			expect(isRendered(figure)).toBe(true)
			const marks = [...figure.querySelectorAll('[aria-current]')]
			expect(marks.map(readText)).toEqual(['Booked', 'Shipments'])
			for (const mark of marks) {
				expect(isRendered(mark)).toBe(true)
				expect(mark.getAttribute('aria-current')).toBe('true')
			}
			placed.add(
				await frameFigure(
					PORTFOLIO,
					CAPTURE,
					'List group',
					'list-group-current',
					'list-group-current',
				),
			)
			proven.add('Journey')
		},
	)

	it(
		'isolates the Reference form-controls field from app styling',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'form-controls'),
				states: [],
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Form controls')
			const field = resolveAccessible('textbox', 'Email address')
			expect(await readReferenceIsolation(field)).toEqual([])
			rows.push(
				...REFERENCE_PROPERTIES.map(
					(property) =>
						`${VARIANT} reference Email address ${property}: ${readStyle(field, property)}`,
				),
			)
			await clickContents('Form controls')
			const leak = document.createElement('style')
			leak.textContent = '[data-workbench] #form-controls input { letter-spacing: 7px !important; }'
			document.head.append(leak)
			try {
				expect(
					await readReferenceIsolation(resolveAccessible('textbox', 'Email address')),
				).toContain('letter-spacing: 7px != normal')
			} finally {
				leak.remove()
			}
			expect(await readReferenceIsolation(resolveAccessible('textbox', 'Email address'))).toEqual(
				[],
			)
			proven.add('Matrix')
		},
	)

	it(
		'isolates the Reference buttons outline button from app styling',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'buttons'),
				states: [],
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Buttons')
			const outline = page
				.getByRole('figure', { name: 'Outline variants', exact: true })
				.getByRole('button', { name: 'Secondary', exact: true })
				.element()
			expect(await readReferenceIsolation(outline)).toEqual([])
			proven.add('Matrix')
		},
	)

	it(
		'isolates the Reference tables cell from app styling',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'tables'),
				states: [],
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Tables')
			const cell = requireValue(page.getByRole('cell').elements().find(isRendered))
			expect(await readReferenceIsolation(cell)).toEqual([])
			rows.push(
				...REFERENCE_PROPERTIES.map(
					(property) => `${VARIANT} reference table cell ${property}: ${readStyle(cell, property)}`,
				),
			)
			proven.add('Matrix')
		},
	)

	it(
		'isolates and preserves the live Reference tooltips overlay',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'tooltips'),
				states: ['overlay-screen'],
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Tooltips')
			await hoverAccessible('button', 'Hint above')
			await waitForState('button', 'Hint above', 'described')
			await waitForAnimations(document.body, COMPONENT_WAIT)
			const tip = page.getByRole('tooltip', { name: 'Tooltip on top', exact: true }).element()
			expect(await readReferenceIsolation(tip)).toEqual([])
			rows.push(
				...REFERENCE_PROPERTIES.map(
					(property) => `${VARIANT} live tooltip ${property}: ${readStyle(tip, property)}`,
				),
			)
			await traverseAccessible('Hint above')
			await waitForState('button', 'Hint above', 'described')
			await waitForAnimations(document.body, COMPONENT_WAIT)
			expect(
				isRendered(page.getByRole('tooltip', { name: 'Tooltip on top', exact: true }).element()),
				'the live tooltip renders before capture',
			).toBe(true)
			await placeShowcaseCapture(
				PORTFOLIO,
				'overlay-screen',
				CAPTURE,
				page.getByRole('region', { name: 'Tooltips', exact: true }).element(),
			)
			expect(
				isRendered(page.getByRole('tooltip', { name: 'Tooltip on top', exact: true }).element()),
				'the live tooltip survives capture',
			).toBe(true)
			expect(readStates(resolveAccessible('button', 'Hint above'))).toContain('described')
			placed.add('overlay-screen')
			JOURNAL.record('observe', 'Live overlay accessibility', describeTree(document.body))
			proven.add('Matrix')
		},
	)

	it(
		'keeps the restored page interactive until a later departure',
		buildCaptureTest({ owner: resolveRegistryOwner(GROUPS, 'overview'), variant: VARIANT }, RULES),
		async () => {
			await page.viewport(OWN.width, OWN.height)
			await requireValue(
				import.meta.glob('../../../app/browser/main.ts', { query: '?pagehide-restoration' })[
					'../../../app/browser/main.ts'
				],
			)()
			try {
				await applyTheme(VARIANT, false)
				const main = page.getByRole('main').element()
				window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
				window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
				expect(page.getByRole('main').element()).toBe(main)
				await clickContents('Accordion')
				expect(readStates(resolveAccessible('button', 'Shipping and delivery'))).toContain(
					'expanded',
				)
				await clickAccessible('button', 'Returns and exchanges')
				await waitForState('button', 'Returns and exchanges', 'expanded')
				await waitForState('button', 'Shipping and delivery', 'collapsed')
				await clickContents('Sortable list')
				await clickAccessible('button', 'Move Review orders down')
				await waitForText(
					'the restored page announces the move',
					() => readPerception('Sort status'),
					'Moved to position 2 of 5',
					{ exact: true },
				)
				expect(
					Array.from(
						page.getByRole('list', { name: 'Dispatch priorities', exact: true }).element().children,
						(child) => readName(child),
					),
				).toEqual([
					'Prepare labels',
					'Review orders',
					'Pack parcels',
					'Book collection',
					'Confirm dispatch',
				])
				window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false }))
				expect(main.isConnected).toBe(false)
				expect(readRefusal('button', 'Returns and exchanges')).toBe(
					'No interactive element has the accessible name "Returns and exchanges"',
				)
				expect(readRefusal('button', 'Move Review orders down')).toBe(
					'No interactive element has the accessible name "Move Review orders down"',
				)
			} finally {
				window.dispatchEvent(new PageTransitionEvent('pagehide'))
			}
		},
	)

	it(
		'requests the screen wake lock through the switch',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'wake-lock'),
				states: ['wake-lock-held'],
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await page.viewport(OWN.width, OWN.height)
			await requireValue(
				import.meta.glob('../../../app/browser/main.ts', { query: '?keep-screen-on' })[
					'../../../app/browser/main.ts'
				],
			)()
			try {
				await applyTheme(VARIANT, false)
				await clickContents('Wake lock')
				expect(readPerception('Screen lock status')).toBe('Screen can sleep')
				await clickAccessible('switch', 'Keep screen on')
				await waitForText(
					'screen lock acquisition is announced',
					() => readPerception('Screen lock status'),
					'Screen stays on',
					{ exact: true, absent: 'Screen can sleep' },
				)
				const button = resolveAccessible('switch', 'Keep screen on')
				expect(readStates(button)).toContain('checked')
				const detail = requireValue(
					document.getElementById(requireValue(button.getAttribute('aria-describedby'))),
				)
				expect(detail.childElementCount).toBe(0)
				expect(detail.textContent).toBe('')
				await waitForAnimations(document.body, COMPONENT_WAIT)
				await parkPointer()
				await placeShowcaseCapture(
					PORTFOLIO,
					'wake-lock-held',
					CAPTURE,
					requireValue(document.getElementById('dispatch-checklist')),
				)
				placed.add('wake-lock-held')
				await clickContents('Records')
				const focus = document.activeElement
				await waitForCondition(
					'departing releases the acquired screen lock',
					() => !readStates(button).includes('checked'),
				)
				expect(document.activeElement).toBe(focus)
				await clickContents('Wake lock')
				expect(readPerception('Screen lock status')).toBe('Screen can sleep')
				await clickAccessible('switch', 'Keep screen on')
				await waitForState('switch', 'Keep screen on', 'checked')
				await clickAccessible('switch', 'Keep screen on')
				await waitForState('switch', 'Keep screen on', 'checked', { absent: true })
			} finally {
				window.dispatchEvent(new PageTransitionEvent('pagehide'))
			}
		},
	)

	it(
		'names a missing screen lock and prints the deciding facts when the browser has no wake lock API',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'wake-lock'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await page.viewport(OWN.width, OWN.height)
			const descriptor = requireValue(
				Object.getOwnPropertyDescriptor(Navigator.prototype, 'wakeLock'),
			)
			await requireValue(
				import.meta.glob('../../../app/browser/main.ts', { query: '?keep-screen-unsupported' })[
					'../../../app/browser/main.ts'
				],
			)()
			try {
				await applyTheme(VARIANT, false)
				await clickContents('Wake lock')
				Reflect.deleteProperty(Navigator.prototype, 'wakeLock')
				expect(navigator.wakeLock).toBeUndefined()
				// Vitest runs the page in a same-origin frame of its own runner page.
				expect(self === top).toBe(false)
				await clickAccessible('switch', 'Keep screen on')
				await waitForText(
					'the missing screen lock is announced',
					() => readPerception('Screen lock status'),
					'Screen lock unavailable: this browser has no screen lock',
					{ exact: true, absent: 'Screen can sleep' },
				)
				const button = resolveAccessible('switch', 'Keep screen on')
				expect(readStates(button)).not.toContain('checked')
				const detail = requireValue(
					document.getElementById(requireValue(button.getAttribute('aria-describedby'))),
				)
				expect(detail.closest('[aria-live]')).toBeNull()
				expect(detail.checkVisibility()).toBe(true)
				await waitForCondition('the permission answer joins the detail', () =>
					detail.innerText.includes('permission screen-wake-lock:'),
				)
				const lines = detail.innerText.split('\n')
				expect(lines.slice(0, 7)).toEqual([
					'NotSupportedError: This browser does not support the screen wake lock',
					'location.protocol: http:',
					'isSecureContext: true',
					'navigator.wakeLock === undefined: true',
					'self === top: false',
					'featurePolicy screen-wake-lock: true',
					'visibilityState at request: visible',
				])
				expect(lines[7]).toMatch(/^navigator\.userAgent: Mozilla\/5\.0 .*Chrome\//u)
				expect(lines.slice(8)).toEqual(['permission screen-wake-lock: granted'])
			} finally {
				Object.defineProperty(Navigator.prototype, 'wakeLock', descriptor)
				window.dispatchEvent(new PageTransitionEvent('pagehide'))
			}
		},
	)

	it(
		'reports a plain refusal and the denied permission when the browser denies the screen lock',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'wake-lock'),
				states: ['wake-lock-refused'],
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await page.viewport(OWN.width, OWN.height)
			const browserContextId = readCDPField(await sendProtocol('Target.getTargetInfo'), [
				'targetInfo',
				'browserContextId',
			])
			await requireValue(
				import.meta.glob('../../../app/browser/main.ts', { query: '?keep-screen-denied' })[
					'../../../app/browser/main.ts'
				],
			)()
			try {
				await sendProtocol('Browser.setPermission', {
					permission: { name: 'screen-wake-lock' },
					setting: 'denied',
					origin: location.origin,
					browserContextId,
				})
				await applyTheme(VARIANT, false)
				await clickContents('Wake lock')
				await clickAccessible('switch', 'Keep screen on')
				await waitForText(
					'the denied screen lock is announced',
					() => readPerception('Screen lock status'),
					'Screen lock refused',
					{ exact: true, absent: 'Screen can sleep' },
				)
				const button = resolveAccessible('switch', 'Keep screen on')
				expect(readStates(button)).not.toContain('checked')
				const detail = requireValue(
					document.getElementById(requireValue(button.getAttribute('aria-describedby'))),
				)
				await waitForCondition('the permission answer joins the detail', () =>
					detail.innerText.includes('permission screen-wake-lock:'),
				)
				const lines = detail.innerText.split('\n')
				expect(lines.slice(0, 7)).toEqual([
					'NotAllowedError: Wake Lock permission request denied',
					'location.protocol: http:',
					'isSecureContext: true',
					'navigator.wakeLock === undefined: false',
					'self === top: false',
					'featurePolicy screen-wake-lock: true',
					'visibilityState at request: visible',
				])
				expect(lines.slice(8)).toEqual(['permission screen-wake-lock: denied'])
				// The refusal sentence and the deciding facts wrap inside the card at every width.
				const card = requireValue(document.getElementById('dispatch-checklist'))
				const status = requireValue(card.querySelector('output'))
				expect(status.getBoundingClientRect().right).toBeLessThanOrEqual(
					card.getBoundingClientRect().right + 0.5,
				)
				expect(detail.scrollWidth).toBeLessThanOrEqual(detail.clientWidth)
				expect(card.scrollWidth).toBeLessThanOrEqual(card.clientWidth)
				expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
				await waitForAnimations(document.body, COMPONENT_WAIT)
				await parkPointer()
				await placeShowcaseCapture(PORTFOLIO, 'wake-lock-refused', CAPTURE, card)
				placed.add('wake-lock-refused')
			} finally {
				await sendProtocol('Browser.resetPermissions', { browserContextId })
				window.dispatchEvent(new PageTransitionEvent('pagehide'))
			}
		},
	)

	it(
		'reorders the dispatch table on the first tap of each sortable header, marks the sorted header, and restores its order',
		buildCaptureTest(
			{
				states: ['data-tables-ascending', 'data-tables-descending', 'data-tables-restored'],
				owner: resolveRegistryOwner(GROUPS, 'data-tables'),
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await page.viewport(OWN.width, OWN.height)
			await requireValue(
				import.meta.glob('../../../app/browser/main.ts', { query: '?data-tables' })[
					'../../../app/browser/main.ts'
				],
			)()
			try {
				await applyTheme(VARIANT, false)
				await clickContents('Data tables')
				const table = page.getByRole('table', { name: 'Dispatch table', exact: true }).element()
				// The header row reads in one type: each sort button resolves the plain header's weight
				// and size, so a sortable column is not set apart by its type.
				const plain = requireValue(table.querySelector('thead th:not(:has(button))'))
				const sorts = [...table.querySelectorAll('thead button[data-table-sort]')]
				expect(sorts.length).toBeGreaterThan(0)
				expect(
					sorts.map((button) => [readStyle(button, 'font-weight'), readStyle(button, 'font-size')]),
				).toEqual(sorts.map(() => [readStyle(plain, 'font-weight'), readStyle(plain, 'font-size')]))
				const original = readRows(table, 'tbody > tr')
				expect(original).toHaveLength(3)
				const section = page.getByRole('region', { name: 'Data tables', exact: true }).element()
				for (const { name, ascending, descending, frames } of SORT_ROWS) {
					await clickAccessibleWithin('Data tables', 'button', name)
					await waitForText(
						`ascending sort by ${name} is announced`,
						() => readPerception('Dispatch sort status'),
						`Sorted by ${name}, ascending`,
						{ exact: true, absent: 'Unsorted' },
					)
					await waitForCondition(
						`the first tap on ${name} reorders the rows`,
						() => readRows(table, 'tbody > tr').join('|') !== original.join('|'),
					)
					expect(readRows(table, 'tbody > tr')).toEqual(
						ascending.map((index) => requireValue(original[index])),
					)
					// The Relative time section carries another Updated header, so the lookup stays in this table.
					const sorted = page
						.elementLocator(table)
						.getByRole('columnheader', { name, exact: true })
						.element()
					expect(
						Array.from(table.querySelectorAll('th[aria-sort]'), (cell) => [
							cell.textContent.trim(),
							cell.getAttribute('aria-sort'),
						]),
					).toEqual([[name, 'ascending']])
					const button = requireValue(sorted.querySelector('button'))
					const mark = readSortMark(button)
					expect(mark.vertex).toBe('up')
					expect(mark.widths.filter((width) => width !== '0px')).toHaveLength(2)
					for (const state of frames.ascending) {
						await placeShowcaseCapture(PORTFOLIO, state, CAPTURE, section)
						placed.add(state)
					}
					await clickAccessibleWithin('Data tables', 'button', name)
					await waitForText(
						`descending sort by ${name} is announced`,
						() => readPerception('Dispatch sort status'),
						`Sorted by ${name}, descending`,
						{ exact: true, absent: 'ascending' },
					)
					await waitForCondition(
						`the second tap on ${name} reverses the rows`,
						() =>
							readRows(table, 'tbody > tr').join('|') ===
							descending.map((index) => requireValue(original[index])).join('|'),
					)
					expect(sorted.getAttribute('aria-sort')).toBe('descending')
					expect(readSortMark(button).vertex).toBe('down')
					for (const state of frames.descending) {
						await placeShowcaseCapture(PORTFOLIO, state, CAPTURE, section)
						placed.add(state)
					}
					await clickAccessibleWithin('Data tables', 'button', name)
					await waitForText(
						`cleared sort by ${name} is announced`,
						() => readPerception('Dispatch sort status'),
						'Unsorted',
						{ exact: true, absent: 'Sorted by' },
					)
					await waitForCondition(
						`the third tap on ${name} restores the authored rows`,
						() => readRows(table, 'tbody > tr').join('|') === original.join('|'),
					)
					expect(table.querySelectorAll('th[aria-sort]')).toHaveLength(0)
					expect(readSortMark(button).content).toBe('""')
					expect(readSortMark(button).vertex).toBeUndefined()
					for (const state of frames.restored) {
						await placeShowcaseCapture(PORTFOLIO, state, CAPTURE, section)
						placed.add(state)
					}
				}
			} finally {
				window.dispatchEvent(new PageTransitionEvent('pagehide'))
			}
			// Twelve taps outlast the browser default; dark-390 in M2-journey-sort ran out at the tenth.
		},
	)

	it(
		'writes relative time on every time host in the page language',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'relative-time'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await page.viewport(OWN.width, OWN.height)
			// A distinct module URL evaluates the shipped entry independently of the fullscreen journey.
			await requireValue(
				import.meta.glob('../../../app/browser/main.ts', { query: '?relative-time' })[
					'../../../app/browser/main.ts'
				],
			)()
			try {
				await applyTheme(VARIANT, false)
				await clickContents('Relative time')
				const section = page.getByRole('region', { name: 'Relative time', exact: true })
				const hosts = section.getByRole('time').elements()
				expect(hosts.length).toBeGreaterThan(0)
				for (const host of hosts) {
					const instant = new Date(requireValue(host.getAttribute('datetime')))
					const { unit, value } = resolveRelativeTime(instant, new Date())
					const language = host.closest('[lang]')?.getAttribute('lang') || navigator.language
					expect(host.textContent).toBe(
						new Intl.RelativeTimeFormat(language, { numeric: 'auto', style: 'long' }).format(
							value,
							unit,
						),
					)
				}
				expect(readPerception('Relative time changes')).toBe(`${hosts.length} changes`)
			} finally {
				window.dispatchEvent(new PageTransitionEvent('pagehide'))
			}
		},
	)

	it(
		'marks the watched form dirty on an edit and clean after a reset and a submit',
		buildCaptureTest(
			{
				states: ['form-state-dirty'],
				owner: resolveRegistryOwner(GROUPS, 'form-state'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await page.viewport(OWN.width, OWN.height)
			const entry = document.createElement('script')
			entry.type = 'module'
			entry.src = new URL('../../../app/browser/main.ts?sentinel-journey', import.meta.url).href
			try {
				const [loaded] = await waitForEvent<readonly [Event]>(
					(listener) => {
						entry.addEventListener('load', listener)
						entry.addEventListener('error', listener)
						document.head.append(entry)
						return () => {
							entry.removeEventListener('load', listener)
							entry.removeEventListener('error', listener)
						}
					},
					'sentinel entry loads',
					{ budget: 5000 },
				)
				expect(loaded.type).toBe('load')
				await applyTheme(VARIANT, false)
				await clickContents('Form state')
				const save = page
					.getByRole('button', { name: 'Save dispatch preferences', exact: true })
					.element()
				const reset = page
					.getByRole('button', { name: 'Reset dispatch preferences', exact: true })
					.element()
				expect(readStates(save)).toContain('disabled')
				expect(readStates(reset)).toContain('disabled')
				const status = page.getByRole('status', { name: 'Save status', exact: true }).element()
				expect(save.nextElementSibling).toBe(reset)
				expect(reset.nextElementSibling).toBe(status)
				// The status reads after both buttons, on the same line or a later one.
				expect(
					status.getBoundingClientRect().left >= reset.getBoundingClientRect().right ||
						status.getBoundingClientRect().top >= reset.getBoundingClientRect().bottom,
				).toBe(true)
				expect(readPerception('Save status')).toBe('All changes saved')
				await typeAccessible('Dispatch reference', 'Revised dispatch')
				await waitForText(
					'edit reports unsaved changes',
					() => readPerception('Save status'),
					'Unsaved changes',
					{ exact: true, absent: 'All changes saved' },
				)
				await placeShowcaseCapture(
					PORTFOLIO,
					'form-state-dirty',
					CAPTURE,
					page.getByRole('region', { name: 'Form state', exact: true }).element(),
				)
				placed.add('form-state-dirty')
				// Reset drops the edit, so its first press arms it and the save status names the loss.
				await clickAccessible('button', 'Reset dispatch preferences')
				expect(readPerception('Save status')).toBe(
					'Reset returns the dispatch preferences to their last saved values. Choose Confirm to reset.',
				)
				await clickAccessible('button', 'Confirm')
				await waitForText(
					'reset clears unsaved changes',
					() => readPerception('Save status'),
					'All changes saved',
					{ exact: true, absent: 'Unsaved changes' },
				)
				await typeAccessible('Dispatch reference', 'Saved dispatch')
				await waitForText(
					'second edit reports unsaved changes',
					() => readPerception('Save status'),
					'Unsaved changes',
					{ exact: true, absent: 'All changes saved' },
				)
				await clickAccessible('button', 'Save dispatch preferences')
				await waitForText(
					'submit clears unsaved changes',
					() => readPerception('Save status'),
					'All changes saved',
					{ exact: true, absent: 'Unsaved changes' },
				)
			} finally {
				window.dispatchEvent(new PageTransitionEvent('pagehide'))
				entry.remove()
			}
		},
	)

	it(
		'shows validation feedback on a touched field and clears it when the address is valid',
		buildCaptureTest(
			{
				states: ['form-state-invalid'],
				owner: resolveRegistryOwner(GROUPS, 'form-state'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Form state')
			const region = page.getByRole('region', { name: 'Form state', exact: true }).element()
			const field = requireValue(document.querySelector<HTMLInputElement>('#form-state-email'))
			expect(field.classList.contains('is-invalid')).toBe(false)
			// The feedback line is reserved, so the render count under the field keeps its place.
			const output = requireValue(
				document.querySelector<HTMLElement>('#form-state form[data-form-validation] output'),
			)
			const rest = output.getBoundingClientRect().top - field.getBoundingClientRect().top
			await typeAccessible('Contact email (required)', 'not-an-address')
			await pressKeys('{Tab}')
			await expect
				.element(
					page.getByText('Enter an address such as desk@harborexpress.test.', { exact: true }),
				)
				.toBeVisible()
			expect(field.classList.contains('is-invalid')).toBe(true)
			expect(output.getBoundingClientRect().top - field.getBoundingClientRect().top).toBeCloseTo(
				rest,
				1,
			)
			expect(readPerception('Form renders')).toMatch(/^Rendered \d+ times?$/u)
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'form-state-invalid', CAPTURE, region)
			placed.add('form-state-invalid')
			await fillAccessible('Contact email (required)', 'desk@harborexpress.test')
			await pressKeys('{Tab}')
			await waitForCondition(
				'a valid address clears the mark',
				() => !field.classList.contains('is-invalid'),
			)
			expect(
				page
					.getByText('Enter an address such as desk@harborexpress.test.', { exact: true })
					.elements()
					.some(isRendered),
			).toBe(false)
		},
	)

	it(
		'selects consignments across a filter and pages, and disables the pager at its bounds',
		buildCaptureTest(
			{
				states: ['data-tables-selected'],
				owner: resolveRegistryOwner(GROUPS, 'data-tables'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Data tables')
			const region = page.getByRole('region', { name: 'Data tables', exact: true }).element()
			expect(document.querySelector('[data-table-scope] [data-table-range]')?.textContent).toBe(
				'1–3 of 5 · Page 1',
			)
			await clickAccessibleWithin('Data tables', 'checkbox', 'Select Harbour')
			await waitForText(
				'the selection is counted',
				() => readPerception('Consignment selection'),
				'1 consignment selected',
				{ exact: true },
			)
			expect(
				requireValue(
					document.querySelector('[data-table-scope] tr[data-table-key="Harbour"]'),
				).classList.contains('table-active'),
			).toBe(true)
			await clickAccessibleWithin('Data tables', 'button', 'Next')
			await waitForText(
				'the second page reads its range',
				() => document.querySelector('[data-table-scope] [data-table-range]')?.textContent ?? '',
				'4–5 of 5 · Page 2',
				{ exact: true },
			)
			expect(
				requireValue(
					document.querySelector<HTMLButtonElement>('[data-table-scope] [data-table-move="next"]'),
				).disabled,
			).toBe(true)
			expect(
				requireValue(
					document.querySelector<HTMLButtonElement>(
						'[data-table-scope] [data-table-move="previous"]',
					),
				).disabled,
			).toBe(false)
			await fillAccessible('Find a consignment', 'North')
			await waitForText(
				'the filter narrows the range',
				() => document.querySelector('[data-table-scope] [data-table-range]')?.textContent ?? '',
				'1–1 of 1 · Page 1',
				{ exact: true },
			)
			expect(readPerception('Consignment selection')).toBe('1 consignment selected')
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'data-tables-selected', CAPTURE, region)
			placed.add('data-tables-selected')
			await fillAccessible('Find a consignment', '')
		},
	)

	it(
		'moves a parcel inside a colored lane with Alt and an arrow key',
		buildCaptureTest(
			{
				states: ['sortable-list-roles'],
				owner: resolveRegistryOwner(GROUPS, 'sortable-list'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Sortable list')
			const region = page.getByRole('region', { name: 'Sortable list', exact: true }).element()
			const lane = requireValue(document.querySelector('ul[aria-label="Danger lane"]'))
			await page.getByText('Danger parcel A', { exact: true }).click()
			await pressKeys('{Alt>}{ArrowDown}{/Alt}')
			await waitForCondition(
				'the parcel moves below its neighbor',
				() => lane.children[1]?.textContent === 'Danger parcel A',
			)
			expect(lane.nextElementSibling?.textContent).toBe('Moved to position 2 of 2')
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'sortable-list-roles', CAPTURE, region)
			placed.add('sortable-list-roles')
			await pressKeys('{Alt>}{ArrowUp}{/Alt}')
		},
	)

	it(
		'moves both open orders into Shipped with Alt and Right, and the emptied Open orders shows its hint',
		buildCaptureTest(
			{
				states: ['sortable-list-emptied'],
				owner: resolveRegistryOwner(GROUPS, 'sortable-list'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Sortable list')
			const region = page.getByRole('region', { name: 'Sortable list', exact: true }).element()
			const open = page.getByRole('list', { name: 'Open orders', exact: true }).element()
			const shipped = page.getByRole('list', { name: 'Shipped', exact: true }).element()
			const hint = '"Drop an order here"'
			expect([shipped.children.length, readStyle(shipped, 'content', '::before')]).toStrictEqual([
				0,
				hint,
			])
			// Control: Open orders holds its orders, so it shows no hint.
			expect(readStyle(open, 'content', '::before')).toBe('none')
			await page.getByText('Order 1043', { exact: true }).click()
			await pressKeys('{Alt>}{ArrowRight}{/Alt}')
			expect(
				[open, shipped].map((list) => Array.from(list.children, (item) => item.textContent)),
			).toStrictEqual([['Order 1042'], ['Order 1043']])
			expect(shipped.nextElementSibling?.textContent).toBe('Moved to Shipped, position 1 of 1')
			await page.getByText('Order 1042', { exact: true }).click()
			await pressKeys('{Alt>}{ArrowRight}{/Alt}')
			expect(
				[open, shipped].map((list) => Array.from(list.children, (item) => item.textContent)),
			).toStrictEqual([[], ['Order 1042', 'Order 1043']])
			expect(document.activeElement?.textContent).toBe('Order 1042')
			const status = requireValue(shipped.nextElementSibling)
			expect(readPerception('Sort status')).toBe('Moved to Shipped, position 1 of 2')
			// The source's sentence clears once its orders leave, so the figure reads one sentence.
			expect(open.nextElementSibling?.textContent).toBe('')
			// The emptied list shows the hint and keeps about one row's height, a row adding its border.
			expect([
				readStyle(open, 'content', '::before'),
				readStyle(shipped, 'content', '::before'),
			]).toStrictEqual([hint, 'none'])
			const row = requireValue(shipped.lastElementChild).getBoundingClientRect().height
			expect(Math.abs(open.getBoundingClientRect().height - row)).toBeLessThan(3)
			// The sentence wraps inside its column at every width.
			expect(status.scrollWidth).toBeLessThanOrEqual(status.clientWidth)
			expect(status.getBoundingClientRect().right).toBeLessThanOrEqual(
				requireValue(shipped.parentElement).getBoundingClientRect().right + 0.5,
			)
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'sortable-list-emptied', CAPTURE, region)
			placed.add('sortable-list-emptied')
		},
	)

	it(
		'moves a Tile grid document into the row below and back with Alt and the arrow keys',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'sortable-list'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Sortable list')
			const grid = page.getByRole('list', { name: 'Shipping documents', exact: true }).element()
			const names = [
				'Invoice',
				'Manifest',
				'Packing slip',
				'Customs form',
				'Delivery note',
				'Label sheet',
				'Receipt',
			]
			// The tiles run two to a row at 390 and four at 1280, by the grid's row-cols classes.
			const tops = Array.from(grid.children, (tile) => Math.round(tile.getBoundingClientRect().top))
			const columns = tops.filter((top) => top === tops[0]).length
			expect(columns).toBe(OWN.width < 576 ? 2 : OWN.width < 992 ? 3 : 4)
			const below: Readonly<Record<number, readonly string[]>> = {
				2: [
					'Manifest',
					'Packing slip',
					'Invoice',
					'Customs form',
					'Delivery note',
					'Label sheet',
					'Receipt',
				],
				4: [
					'Manifest',
					'Packing slip',
					'Customs form',
					'Delivery note',
					'Invoice',
					'Label sheet',
					'Receipt',
				],
			}
			expect(Array.from(grid.children, (tile) => tile.textContent.trim())).toStrictEqual(names)
			await clickAccessible('button', 'Move Invoice')
			await pressKeys('{Alt>}{ArrowDown}{/Alt}')
			expect(Array.from(grid.children, (tile) => tile.textContent.trim())).toStrictEqual(
				requireValue(below[columns]),
			)
			expect(readPerception('Sort status')).toBe(`Moved to position ${columns + 1} of 7`)
			expect(document.activeElement).toBe(resolveAccessible('button', 'Move Invoice'))
			await pressKeys('{Alt>}{ArrowUp}{/Alt}')
			expect(Array.from(grid.children, (tile) => tile.textContent.trim())).toStrictEqual(names)
			expect(readPerception('Sort status')).toBe('Moved to position 1 of 7')
			expect(document.activeElement).toBe(resolveAccessible('button', 'Move Invoice'))
		},
	)

	it(
		'enters and leaves fullscreen through the toggle button',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'fullscreen'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await page.viewport(OWN.width, OWN.height)
			await import('../../../app/browser/main.js')
			try {
				await applyTheme(VARIANT, false)
				await clickContents('Fullscreen')
				expect(readPerception('Fullscreen status')).toBe('Windowed')
				await clickAccessible('button', 'Fullscreen')
				await waitForState('button', 'Fullscreen', 'pressed=true')
				await waitForText(
					'fullscreen status enters',
					() => readPerception('Fullscreen status'),
					'Fullscreen',
					{ exact: true, absent: 'Windowed' },
				)
				expect(document.fullscreenElement).toBe(
					page.getByRole('region', { name: 'Dispatch preview', exact: true }).element(),
				)
				await clickAccessible('button', 'Fullscreen')
				await waitForState('button', 'Fullscreen', 'pressed=false')
				await waitForText(
					'fullscreen status leaves',
					() => readPerception('Fullscreen status'),
					'Windowed',
					{ exact: true, absent: 'Fullscreen' },
				)
				expect(document.fullscreenElement).toBeNull()
			} finally {
				await document.fullscreenElement?.ownerDocument.exitFullscreen()
				window.dispatchEvent(new PageTransitionEvent('pagehide'))
			}
		},
	)

	it(
		'names a refused fullscreen request in the preview status and keeps the preview windowed',
		buildCaptureTest(
			{
				states: ['fullscreen-refused'],
				owner: resolveRegistryOwner(GROUPS, 'fullscreen'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Fullscreen')
			expect(readPerception('Fullscreen status')).toBe('Windowed')
			const descriptor = requireValue(
				Object.getOwnPropertyDescriptor(Element.prototype, 'requestFullscreen'),
			)
			try {
				// A browser without the request refuses it: the engine reports the rejection.
				Reflect.deleteProperty(Element.prototype, 'requestFullscreen')
				expect(document.createElement('div').requestFullscreen).toBeUndefined()
				await clickAccessible('button', 'Fullscreen')
				await waitForText(
					'the refused request is named',
					() => readPerception('Fullscreen status'),
					FULLSCREEN_STATUS.refused,
					{ exact: true },
				)
				expect(document.fullscreenElement).toBeNull()
				expect(resolveAccessible('button', 'Fullscreen').getAttribute('aria-pressed')).toBe('false')
				// The sentence wraps inside the preview at every width.
				const preview = requireValue(document.getElementById('fullscreen-preview'))
				const status = requireValue(preview.querySelector('output'))
				expect(status.getBoundingClientRect().right).toBeLessThanOrEqual(
					preview.getBoundingClientRect().right + 0.5,
				)
				expect(preview.scrollWidth).toBeLessThanOrEqual(preview.clientWidth)
				expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
				await parkPointer()
				await placeShowcaseCapture(
					PORTFOLIO,
					'fullscreen-refused',
					CAPTURE,
					page.getByRole('region', { name: 'Fullscreen', exact: true }).element(),
				)
				placed.add('fullscreen-refused')
			} finally {
				Object.defineProperty(Element.prototype, 'requestFullscreen', descriptor)
			}
		},
	)

	it(
		'reorders dispatch priorities by clicking the move buttons only',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'sortable-list'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Sortable list')
			const scope = createVeneer(
				requireValue(document.querySelector<HTMLElement>('[data-workbench]')),
			)
			try {
				await clickAccessible('button', 'Move Review orders down')
				expect(
					Array.from(
						page.getByRole('list', { name: 'Dispatch priorities', exact: true }).element().children,
						(child) => readName(child),
					),
				).toEqual([
					'Prepare labels',
					'Review orders',
					'Pack parcels',
					'Book collection',
					'Confirm dispatch',
				])
				expect(document.activeElement).toBe(resolveAccessible('button', 'Move Review orders down'))
				expect(readPerception('Sort status')).toBe('Moved to position 2 of 5')
				await clickAccessible('button', 'Move Review orders up')
				expect(
					Array.from(
						page.getByRole('list', { name: 'Dispatch priorities', exact: true }).element().children,
						(child) => readName(child),
					),
				).toEqual([
					'Review orders',
					'Prepare labels',
					'Pack parcels',
					'Book collection',
					'Confirm dispatch',
				])
				// The row is first again, so its Up has nowhere to go, and focus stays on the row at its grip.
				expect(
					requireValue(
						document.querySelector('button[aria-label="Move Review orders up"]'),
					).hasAttribute('disabled'),
				).toBe(true)
				expect(document.activeElement).toBe(
					page.getByRole('button', { name: 'Move Review orders', exact: true }).element(),
				)
				expect(readPerception('Sort status')).toBe('Moved to position 1 of 5')
			} finally {
				scope.destroy()
			}
		},
	)

	it.each(JOURNEY_PLACEMENTS.shared.filter((variant) => variant === VARIANT))(
		"paints the returns queue's insertion line in its drag-success class",
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'sortable-list'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Sortable list')
			const scope = createVeneer(
				requireValue(document.querySelector<HTMLElement>('[data-workbench]')),
			)
			const queue = page.getByRole('list', { name: 'Returns queue', exact: true }).element()
			const color = readToken(queue, '--bs-success-text-emphasis')
			const painted: Array<{
				readonly name: string
				readonly edge: string
				readonly line: boolean
				readonly tint: boolean
			}> = []
			const classes: string[] = []
			const observer = new MutationObserver((records) => {
				for (const record of records) {
					if (record.attributeName === 'class') classes.push(record.oldValue ?? '')
					const item = record.target
					if (!(item instanceof Element)) continue
					const edge = item.getAttribute('data-vn-insert')
					if (record.attributeName !== 'data-vn-insert' || edge === null) continue
					painted.push({
						name: readName(item),
						edge,
						line: matchesColor(readStyle(item, 'border-' + edge + '-color', '::after'), color),
						tint: matchesColor(
							readStyle(queue, 'background-color'),
							'color-mix(in oklab, ' + color + ' 15%, transparent)',
						),
					})
				}
			})
			observer.observe(queue, {
				attributes: true,
				subtree: true,
				attributeFilter: ['class', 'data-vn-insert'],
				attributeOldValue: true,
			})
			try {
				await clickAccessible('button', 'Move Inspect kettle down')
				expect(Array.from(queue.children, (item) => readName(item))).toEqual([
					'Refund order',
					'Inspect kettle',
					'Restock shelf',
				])
				await userEvent.dragAndDrop(
					resolveRendered('button', 'Move Inspect kettle'),
					resolveRendered('button', 'Move Refund order'),
					{
						targetPosition: {
							x: 10,
							y:
								resolveRendered('button', 'Move Refund order').getBoundingClientRect().height *
								0.25,
						},
					},
				)
				expect(painted.length).toBeGreaterThan(0)
				expect(painted.some(({ name }) => name === 'Refund order')).toBe(true)
				expect(painted.every(({ line, tint }) => line && tint)).toBe(true)
				expect(classes).toEqual([])
				expect(Array.from(queue.children, (item) => readName(item))).toEqual([
					'Inspect kettle',
					'Refund order',
					'Restock shelf',
				])
			} finally {
				observer.disconnect()
				scope.destroy()
			}
		},
	)

	it(
		'reorders the native sortable list by pointer and keyboard',
		buildCaptureTest(
			{
				states: ['sortable-list-dragging'],
				owner: resolveRegistryOwner(GROUPS, 'sortable-list'),
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Sortable list')
			const scope = createVeneer(
				requireValue(document.querySelector<HTMLElement>('[data-workbench]')),
			)
			const list = page.getByRole('list', { name: 'Dispatch priorities', exact: true }).element()
			expect(list.tagName).toBe('UL')
			expect(list.nextElementSibling?.getAttribute('aria-label')).toBe('Sort status')
			// Bootstrap underlines a link button, so the handles opt out; a bare link button is the control.
			const handles = Array.from(list.querySelectorAll('[draggable="true"]'))
			expect(handles.map((handle) => readName(handle))).toEqual(
				Array.from(list.children, (item) => `Move ${readName(item)}`),
			)
			expect(handles.map((handle) => readStyle(handle, 'text-decoration-line'))).toEqual(
				handles.map(() => 'none'),
			)
			const bare = requireValue(list.parentElement).appendChild(document.createElement('button'))
			bare.className = 'btn btn-link'
			expect(readStyle(bare, 'text-decoration-line')).toBe('underline')
			bare.remove()
			const painted: Array<{
				readonly name: string
				readonly edge: string
				readonly widths: readonly string[]
				readonly opacity: string | undefined
			}> = []
			const classes: string[] = []
			const observer = new MutationObserver((records) => {
				for (const record of records) {
					if (record.attributeName === 'class') classes.push(record.oldValue ?? '')
					const item = record.target
					if (!(item instanceof Element)) continue
					const edge = item.getAttribute('data-vn-insert')
					if (record.attributeName !== 'data-vn-insert' || edge === null) continue
					const source = list.querySelector(':scope > [data-vn-dragging]')
					// A running opacity transition reports an interpolated value, so the reading settles it.
					for (const animation of source?.getAnimations() ?? []) animation.finish()
					painted.push({
						name: readName(item),
						edge,
						widths: DRAG_EDGES.map((side) => readStyle(item, `border-${side}-width`, '::after')),
						opacity: source === null ? undefined : readStyle(source, 'opacity'),
					})
				}
			})
			{
				// A native drag held over a row paints the dragged row and the insertion edge, the state a
				// person sees mid-drag.
				try {
					await startNativeDrag(resolveRendered('button', 'Move Review orders'))
					// The slot follows the row, which wraps taller than its handle on a phone, so the drag holds
					// over the lower part of the Prepare labels row and not of its handle.
					const prepare = page
						.getByRole('listitem', { name: 'Prepare labels', exact: true })
						.element()
					await moveNativeDrag(prepare, {
						x: 10,
						y: prepare.getBoundingClientRect().height * 0.75,
					})
					await waitForCondition(
						'the list marks the insertion edge under the held drag',
						() => list.querySelector('[data-vn-insert]') !== null,
					)
					await placeShowcaseCapture(
						PORTFOLIO,
						'sortable-list-dragging',
						CAPTURE,
						page.getByRole('region', { name: 'Sortable list', exact: true }).element(),
						false,
					)
					placed.add('sortable-list-dragging')
					// The held drag returns over its own row, where no insertion edge stands, so the release drops nothing.
					await moveNativeDrag(resolveRendered('button', 'Move Review orders'), {
						x: 10,
						y: 10,
					})
					await waitForCondition(
						'the insertion edge clears over the dragged row',
						() => list.querySelector('[data-vn-insert]') === null,
					)
				} finally {
					await releaseNativeDrag()
				}
				await waitForCondition(
					'the drag ends without a drop',
					() => list.querySelector('[data-vn-dragging], [data-vn-insert]') === null,
				)
				expect(
					Array.from(list.children)
						.filter((child) => readRole(child) === 'listitem')
						.map((child) => readName(child)),
				).toEqual([
					'Review orders',
					'Prepare labels',
					'Pack parcels',
					'Book collection',
					'Confirm dispatch',
				])
			}
			observer.observe(list, {
				attributes: true,
				subtree: true,
				attributeFilter: ['class', 'data-vn-insert'],
				attributeOldValue: true,
			})
			try {
				const prepare = page
					.getByRole('listitem', { name: 'Prepare labels', exact: true })
					.element()
				await userEvent.dragAndDrop(resolveRendered('button', 'Move Review orders'), prepare, {
					targetPosition: { x: 10, y: prepare.getBoundingClientRect().height * 0.75 },
				})
				const size = `${2 * Number.parseFloat(readRootToken('--bs-border-width'))}px`
				expect(painted.at(-1)).toStrictEqual({
					name: 'Pack parcels',
					edge: 'top',
					widths: DRAG_EDGES.map((side) => (side === 'top' ? size : '0px')),
					opacity: readToken(list, '--vn-drag-opacity'),
				})
				expect(classes).toEqual([])
				expect(Array.from(list.children, (item) => readStyle(item, 'content', '::after'))).toEqual(
					Array.from(list.children, () => 'none'),
				)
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
			} finally {
				observer.disconnect()
				scope.destroy()
			}
		},
	)

	it.each(JOURNEY_PLACEMENTS.touch.filter((variant) => variant === VARIANT))(
		'moves a parcel across the board by touch at phone width',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'sortable-list'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Sortable list')
			const scope = createVeneer(
				requireValue(document.querySelector<HTMLElement>('[data-workbench]')),
			)
			try {
				await page.viewport(384, 854)
				const queue = page.getByRole('list', { name: 'Packing queue', exact: true }).element()
				const dock = page.getByRole('list', { name: 'Loading dock', exact: true }).element()
				await waitForStability(
					'the board settles in the phone viewport',
					() => {
						queue.scrollIntoView({ block: 'center', behavior: 'instant' })
						const box = queue.getBoundingClientRect()
						return `${scrollY}:${box.top}:${box.left}:${box.width}:${box.height}`
					},
					{ frames: 1 },
				)
				const grip = resolveRendered('button', 'Move Desk lamp')
				const hose = page.getByRole('listitem', { name: 'Garden hose', exact: true }).element()
				const handle = grip.getBoundingClientRect()
				const destination = hose.getBoundingClientRect()
				await sendProtocol('Emulation.setTouchEmulationEnabled', {
					enabled: true,
					maxTouchPoints: 1,
				})
				await sendTouch('touchStart', grip, { x: handle.width / 2, y: handle.height / 2 })
				for (const fraction of [0.25, 0.5, 0.75, 1])
					await sendTouch('touchMove', grip, {
						x:
							handle.width / 2 +
							(destination.left + destination.width / 2 - handle.left - handle.width / 2) *
								fraction,
						y:
							handle.height / 2 +
							(destination.top + destination.height * 0.75 - handle.top - handle.height / 2) *
								fraction,
					})
				await sendTouch('touchEnd')
				expect(
					[queue, dock].map((list) => Array.from(list.children, (item) => readName(item))),
				).toEqual([
					['Trail boots', 'Gift wrap'],
					['Garden hose', 'Desk lamp', 'Book bundle'],
				])
				expect(
					await retryUntil(
						'the dock announces the completed touch move',
						() => readPerception('Sort status'),
						(text) => text === 'Moved to Loading dock, position 2 of 3',
					),
				).toBe('Moved to Loading dock, position 2 of 3')
			} finally {
				await releaseTouchDrag()
				await page.viewport(OWN.width, OWN.height)
				scope.destroy()
			}
		},
	)

	it(
		'moves a parcel across the board by pointer, keyboard, and command',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'sortable-list'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Sortable list')
			const scope = createVeneer(
				requireValue(document.querySelector<HTMLElement>('[data-workbench]')),
			)
			const queue = page.getByRole('list', { name: 'Packing queue', exact: true }).element()
			const dock = page.getByRole('list', { name: 'Loading dock', exact: true }).element()
			expect(queue.getAttribute('data-vn-drag')).toBe(dock.getAttribute('data-vn-drag'))
			try {
				// The board items wrap at 390 px, so a point in the grip's lower quarter sits above the
				// item's midpoint; the item's own height places the drop past it at every journey width.
				const hose = page.getByRole('listitem', { name: 'Garden hose', exact: true }).element()
				// Keep both ends visible so the provider does not scroll the target during the native drag.
				resolveRendered('button', 'Move Desk lamp').scrollIntoView({
					block: 'center',
					behavior: 'instant',
				})
				await settleShowcaseScroll()
				await userEvent.dragAndDrop(resolveRendered('button', 'Move Desk lamp'), hose, {
					targetPosition: { x: 10, y: hose.getBoundingClientRect().height * 0.75 },
				})
				await waitForCondition('the pointer transfer settles', () =>
					Array.from(dock.children, readName).includes('Desk lamp'),
				)
				expect(
					[queue, dock].map((list) => Array.from(list.children, (item) => readName(item))),
				).toEqual([
					['Trail boots', 'Gift wrap'],
					['Garden hose', 'Desk lamp', 'Book bundle'],
				])
				expect(readPerception('Sort status')).toBe('Moved to Loading dock, position 2 of 3')
				await clickAccessible('button', 'Move Desk lamp')
				await pressKeys('{Alt>}{ArrowLeft}{/Alt}')
				expect(
					[queue, dock].map((list) => Array.from(list.children, (item) => readName(item))),
				).toEqual([
					['Trail boots', 'Desk lamp', 'Gift wrap'],
					['Garden hose', 'Book bundle'],
				])
				expect(document.activeElement).toBe(resolveAccessible('button', 'Move Desk lamp'))
				expect(queue.nextElementSibling?.textContent).toBe(
					'Moved to Packing queue, position 2 of 3',
				)
				await clickAccessible('button', 'Move Gift wrap to the next list')
				expect(
					[queue, dock].map((list) => Array.from(list.children, (item) => readName(item))),
				).toEqual([
					['Trail boots', 'Desk lamp'],
					['Garden hose', 'Book bundle', 'Gift wrap'],
				])
				expect(document.activeElement).toBe(resolveAccessible('button', 'Move Gift wrap'))
				expect(
					page
						.getByRole('button', { name: 'Move Gift wrap to the next list', exact: true })
						.element(),
				).toHaveProperty('disabled', true)
				expect(dock.nextElementSibling?.textContent).toBe('Moved to Loading dock, position 3 of 3')
				await clickAccessible('button', 'Move Gift wrap up')
				expect(Array.from(dock.children, (item) => readName(item))).toEqual([
					'Garden hose',
					'Gift wrap',
					'Book bundle',
				])
				expect(dock.nextElementSibling?.textContent).toBe('Moved to position 2 of 3')
			} finally {
				scope.destroy()
			}
		},
	)

	it(
		'copies a text block, an edited field value, and a note through the copy buttons',
		buildCaptureTest(
			{
				states: ['clipboard-copy-copied'],
				owner: resolveRegistryOwner(GROUPS, 'clipboard-copy'),
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Clipboard copy')
			const scope = createVeneer(
				requireValue(document.querySelector<HTMLElement>('[data-workbench]')),
			)
			const paste = document.createElement('textarea')
			paste.setAttribute('aria-label', 'Paste copy')
			document.body.append(paste)
			try {
				await typeAccessible('Consignment number', 'NWF-55120-RX')
				for (const [button, status, expected, states] of [
					[
						'Copy reference',
						'Reference copy status',
						'DSP-2048\nNorthwind Freight\nCollect 2026-10-08 09:30',
						['clipboard-copy-copied'],
					],
					['Copy consignment number', 'Consignment number copy status', 'NWF-55120-RX', []],
					[
						'Copy note',
						'Note copy status',
						'Leave parcels at the gatehouse after 18:00.\nRing the bell twice.',
						[],
					],
				] as const) {
					await typeAccessible('Paste copy', `Uncopied ${button}`)
					await pressKeys('{Control>}a{/Control}')
					await pressKeys('{Control>}c{/Control}')
					const control = resolveRendered('button', button)
					await clickAccessible('button', button)
					await expect
						.element(page.getByRole('status', { name: status, exact: true }))
						.toBeVisible()
					await waitForText('copy succeeds', () => readPerception(status), 'Copied', {
						exact: true,
					})
					// The button names the result itself, in the success paint of its own outline style.
					expect(readName(control)).toBe('Copied')
					expect(control.classList.contains('btn-outline-success')).toBe(true)
					expect(control.querySelector('svg')).not.toBeNull()
					// The sentence stays the polite announcement, visually hidden, so the button alone shows
					// the result.
					const sentence = page.getByRole('status', { name: status, exact: true }).element()
					expect(sentence.classList.contains('visually-hidden')).toBe(true)
					expect(sentence.getBoundingClientRect().width).toBeLessThanOrEqual(1)
					for (const state of states) {
						await placeShowcaseCapture(
							PORTFOLIO,
							state,
							CAPTURE,
							page.getByRole('region', { name: 'Clipboard copy', exact: true }).element(),
						)
						placed.add(state)
					}
					await clickAccessible('textbox', 'Paste copy')
					await pressKeys('{Control>}a{/Control}')
					await pressKeys('{Control>}v{/Control}')
					expect(readControlValue('textbox', 'Paste copy')).toBe(expected)
					JOURNAL.record('copy', button, readPerception(status))
				}
				expect(
					page
						.getByRole('region', { name: 'Dispatch reference', exact: true })
						.element()
						.textContent.trim(),
				).toBe('DSP-2048\nNorthwind Freight\nCollect 2026-10-08 09:30')
			} finally {
				paste.remove()
				scope.destroy()
			}
		},
	)

	it(
		'names a missing clipboard API in the copy status when the page also cancels the selection copy',
		buildCaptureTest(
			{
				states: ['clipboard-copy-unavailable'],
				owner: resolveRegistryOwner(GROUPS, 'clipboard-copy'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Clipboard copy')
			const descriptor = requireValue(
				Object.getOwnPropertyDescriptor(Navigator.prototype, 'clipboard'),
			)
			const scope = createVeneer(
				requireValue(document.querySelector<HTMLElement>('[data-workbench]')),
			)
			const listeners = new AbortController()
			try {
				Reflect.deleteProperty(Navigator.prototype, 'clipboard')
				expect(navigator.clipboard).toBeUndefined()
				// A real click grants the activation that lets selection copying succeed without the
				// clipboard API, so the page cancels that copy to leave the failure standing.
				document.addEventListener('copy', (event) => event.preventDefault(), {
					signal: listeners.signal,
				})
				await clickAccessible('button', 'Copy reference')
				await waitForText(
					'the missing clipboard API is announced',
					() => readPerception('Reference copy status'),
					'Clipboard copying is unavailable. Select and copy the text instead.',
					{ exact: true },
				)
				// The button names the failure itself, in the danger paint of its own outline style; the
				// visually hidden status announces the reason.
				const control = resolveRendered('button', 'Failed')
				expect(readName(control)).toBe('Failed')
				// The failure word replaces the action's name while it shows.
				expect(control.textContent).not.toContain('Copy reference')
				expect(control.hasAttribute('data-vn-failed')).toBe(true)
				expect(control.hasAttribute('data-vn-copied')).toBe(false)
				expect(control.classList.contains('btn-outline-danger')).toBe(true)
				expect(control.querySelector('svg')).not.toBeNull()
				expect(readContrast(control)).toBeGreaterThanOrEqual(4.5)
				await placeShowcaseCapture(
					PORTFOLIO,
					'clipboard-copy-unavailable',
					CAPTURE,
					page.getByRole('region', { name: 'Clipboard copy', exact: true }).element(),
				)
				placed.add('clipboard-copy-unavailable')
				JOURNAL.record('copy', 'Copy reference', readPerception('Reference copy status'))
			} finally {
				listeners.abort()
				Object.defineProperty(Navigator.prototype, 'clipboard', descriptor)
				scope.destroy()
			}
		},
	)

	it(
		'opens each JavaScript card in turn: the details, the popover, and the next slide',
		buildCaptureTest(
			{
				states: ['javascript-disclosure', 'javascript-overlays', 'javascript-motion'],
				owner: resolveRegistryOwner(GROUPS, 'javascript'),
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('JavaScript')
			const examples = page.getByRole('region', { name: 'JavaScript', exact: true })
			await clickAccessibleWithin('JavaScript', 'button', 'Expand details')
			await waitForState('button', 'Expand details', 'expanded')
			await waitForAnimations(examples.element())
			expect(readPerception('JavaScript')).toContain(
				'This panel opens and closes without replacing its content.',
			)
			await placeShowcaseCapture(
				PORTFOLIO,
				'javascript-disclosure',
				CAPTURE,
				page.getByRole('figure', { name: 'Disclosure', exact: true }).element(),
			)
			placed.add('javascript-disclosure')
			await clickAccessibleWithin('JavaScript', 'button', 'Expand details')
			await waitForState('button', 'Expand details', 'collapsed')
			await clickAccessibleWithin('JavaScript', 'button', 'More context')
			await waitForState('button', 'More context', 'described')
			await waitForAnimations(examples.element())
			expect(
				isRendered(page.getByRole('tooltip').element()),
				'the popover renders before capture',
			).toBe(true)
			await placeShowcaseCapture(
				PORTFOLIO,
				'javascript-overlays',
				CAPTURE,
				page.getByRole('region', { name: 'JavaScript', exact: true }).element(),
			)
			placed.add('javascript-overlays')
			await clickAccessibleWithin('JavaScript', 'button', 'More context')
			await waitForState('button', 'More context', 'described', { absent: true })
			await clickAccessibleWithin('JavaScript', 'button', 'Next slide')
			await expect
				.element(page.getByRole('heading', { name: 'Second slide', exact: true }))
				.toBeVisible()
			await waitForCondition(
				'the carousel leaves the first slide',
				() =>
					page.getByRole('heading', { name: 'First slide', exact: true }).elements().length === 0,
				COMPONENT_WAIT,
			)
			await waitForAnimations(examples.element())
			await placeShowcaseCapture(
				PORTFOLIO,
				'javascript-motion',
				CAPTURE,
				page.getByRole('figure', { name: 'Motion', exact: true }).element(),
			)
			placed.add('javascript-motion')
			await clickAccessibleWithin('JavaScript', 'button', 'Previous slide')
			proven.add('Journey')
		},
	)

	// J1
	it(
		'reads the Overview arrival and construction facts',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'overview'),
				states: ['overview-stack', 'arrival'],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await buildShowcase()
			createVeneer(requireValue(document.querySelector<HTMLElement>('[data-workbench]')))
			expect(document.getElementById('navs-tabs-disabled-tab')?.tabIndex).toBe(-1)
			const heading = requireValue(document.getElementById('overview-title'))
			expect(document.activeElement).toBe(document.body)
			const plates = page
				.getByRole('list', { name: 'How this page is built', exact: true })
				.element()
			expect(plates.children).toHaveLength(3)
			expect(readText(plates)).toContain(
				`${collectNames(CLASS_NAMES.bootstrap).length.toLocaleString('en')} classes`,
			)
			expect(readText(plates)).toContain(`${BEHAVIORS.length} Bootstrap behaviors`)
			expect(readText(plates)).toContain(
				`${SECTIONS.filter((section) => section.kind === 'veneer-class' || section.kind === 'native').length} Veneer additions`,
			)
			for (const plate of plates.children) expect(readStyle(plate, 'animation-name')).toBe('none')
			await placeShowcaseCapture(PORTFOLIO, 'overview-stack', CAPTURE, plates)
			placed.add('overview-stack')
			expect(isRendered(heading)).toBe(true)
			expect(document.title).toContain('Overview')
			placed.add('arrival')
			await placeShowcaseCapture(PORTFOLIO, 'arrival', CAPTURE)
			proven.add('Journey')
		},
	)

	// J1
	it.each(PHONES)(
		'fits the Header controls on one row after the Contents drawer closes',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'header'),
				states: [],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE, {}, true)
			await openContents()
			const panel = requireValue(document.getElementById('contents-panel'))
			await clickAccessible('button', 'Close contents')
			await waitForCondition(
				'header becomes reachable',
				() => !panel.classList.contains('hiding') && !panel.classList.contains('show'),
			)
			const banner = page.getByRole('banner').element()
			const header = banner.getBoundingClientRect()
			const group = page.getByRole('group', { name: 'Color mode', exact: true }).element()
			const box = group.getBoundingClientRect()
			const choice = page.getByRole('group', { name: 'Theme', exact: true }).element()
			const choices = choice.getBoundingClientRect()
			const buttons = [...THEMES.map(({ label }) => label), PACK_LABEL].map((label) => ({
				label,
				box: resolveRendered('button', label).getBoundingClientRect().toJSON(),
			}))
			assert.equal(new Set(buttons.map(({ box: button }) => button.top)).size, 1)
			assert.isAtMost(box.right, innerWidth)
			assert.isAtMost(choices.right, innerWidth)
			assert.isAtMost(header.height, innerHeight * 0.3)
			// The One Half choice sits on the Light button's row, beside the Color mode group.
			const light = requireValue(buttons.find(({ label }) => label === THEME_LABELS.light))
			const pack = requireValue(buttons.find(({ label }) => label === PACK_LABEL))
			assert.equal(pack.box.top, light.box.top)
			assert.isAtLeast(pack.box.left, box.right)
			// Every banner control shares the first row, and the banner is that one row tall: a
			// wrapped control would add a second row of button height to the banner.
			const controls = [...banner.querySelectorAll<HTMLElement>('.btn')].filter(isRendered)
			assert.sameMembers(
				controls,
				[...THEMES.map(({ label }) => label), PACK_LABEL, 'Contents'].map((name) =>
					page.getByRole('button', { name, exact: true }).element(),
				),
			)
			assert.equal(new Set(controls.map((control) => control.getBoundingClientRect().top)).size, 1)
			for (const control of controls)
				assert.isAtMost(control.getBoundingClientRect().right, innerWidth)
			assert.isBelow(header.height, light.box.height * 2)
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
				JSON.stringify({
					header: header.toJSON(),
					group: box.toJSON(),
					choices: choices.toJSON(),
					buttons,
				}),
			)
			console.info(
				'390 header',
				JSON.stringify({
					variant: VARIANT,
					header: header.toJSON(),
					group: box.toJSON(),
					choices: choices.toJSON(),
					buttons,
				}),
			)
			proven.add('Journey')
		},
	)

	// J1
	it(
		'reads the Header choices and reaches its uncovered controls',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'header'),
				states: [],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE, {}, true)
			expect(readPerception('Showcase state')).toBe(`${THEME_LABELS[THEME]} color mode`)
			expect(readStates(resolveRendered('button', THEME_LABELS[THEME]))).toContain('pressed=true')
			expect(
				readStates(resolveRendered('button', THEME_LABELS[THEME === 'light' ? 'dark' : 'light'])),
			).toContain('pressed=false')
			expect(readStates(resolveRendered('button', PACK_LABEL))).toContain('pressed=false')
			await openContents()
			await enterShowcaseRegion('Placeholders')
			const banner = page.getByRole('banner').element()
			const height = banner.getBoundingClientRect().height
			const breadcrumbs = page
				.getByRole('navigation', { name: 'Breadcrumb', exact: true })
				.getByRole('link')
				.elements()
			expect(breadcrumbs.map(readName)).toEqual(['Reference', 'Components'])
			const skip = await traverseAccessible('Skip to content')
			await pressKeys('{Control>}{Home}{/Control}')
			await waitForCondition('the breadcrumbs return to the top viewport', () => scrollY === 0)
			expect({
				height: banner.getBoundingClientRect().height,
				hits: breadcrumbs.map((link) => {
					const rect = link.getBoundingClientRect()
					return (
						document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2) ===
						link
					)
				}),
			}).toEqual({ height, hits: [true, true] })
			const stops = collectShowcaseTabStops().filter(
				(control) => banner.contains(control) && control !== skip,
			)
			expect(stops.length).toBeGreaterThan(0)
			expect(await readShowcasePointer(skip)).toBe(true)
			const covered = stops
				.filter((control) => {
					const hit = readHit(control)
					return hit !== skip && hit !== control && (hit === undefined || !control.contains(hit))
				})
				.map(readName)
			expect(covered).toEqual([])
			await traverseAccessible('Veneer')
			const blocked: string[] = []
			for (const control of stops)
				blocked.push(...((await readShowcasePointer(control)) ? [] : [readName(control)]))
			expect(blocked).toEqual([])
			JOURNAL.record('arrive', TITLE, readPerception('Showcase state'))
			proven.add('Journey')
		},
	)

	// J1
	it(
		'names the Bootstrap version in the Footer',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'footer'),
				states: ['page-footer'],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			const footer = page.getByRole('contentinfo').element()
			expect(readText(footer)).toContain(`Bootstrap ${VERSIONS.bootstrap}`)
			await placeShowcaseCapture(PORTFOLIO, 'page-footer', CAPTURE, footer)
			placed.add('page-footer')
			proven.add('Journey')
		},
	)

	// J1
	it.each(PHONES)(
		'announces the collapsed Contents opener and hides the section links',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'contents'),
				states: [],
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			const summary = requireValue(document.querySelector('button[aria-controls="contents-panel"]'))
			assert.equal(readRole(summary), 'button')
			assert.equal(summary, page.getByRole('button', { name: 'Contents', exact: true }).element())
			assert.include(readStates(summary), 'collapsed')
			assert.throws(
				() => resolveRendered('link', 'Containers'),
				'Interactive target "Containers" is not visible and focus-reachable',
			)
			proven.add('Journey')
		},
	)

	// J1
	it(
		'opens the collapsed Contents group index',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'contents'),
				states: ['contents-panel'],
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			const summary = requireValue(document.querySelector('button[aria-controls="contents-panel"]'))
			expect(isRendered(summary)).toBe(OWN.width === 390)
			await openContents()
			JOURNAL.record('open', 'Contents', OWN.width < 992 ? 'expanded' : 'Reference rail visible')
			// The fixed drawer paints outside its zero-height region wrapper at narrow widths.
			const panel = requireValue(document.getElementById('contents-panel'))
			expect(isRendered(panel)).toBe(true)
			const contents = panel.innerText.replaceAll(/\s+/g, ' ').trim()
			// The Overview holds no reference section, so every Contents group arrives collapsed and
			// the panel reads the group names alone.
			expect(readOpenGroups()).toEqual([])
			expect(contents).toContain(
				'GETTING STARTED CUSTOMIZE LAYOUT CONTENT FORMS SEARCH AND SELECTION COMPONENTS HELPERS UTILITIES PLATFORM',
			)
			expect(contents).not.toContain('Containers')
			await openContents()
			placed.add('contents-panel')
			await placeViewportCapture(PORTFOLIO, 'contents-panel', CAPTURE)
			const index = [
				...page
					.getByRole('region', { name: 'Contents', exact: true })
					.element()
					.querySelectorAll('nav'),
			].filter((navigation) => isRendered(navigation))
			expect(index).toHaveLength(1)
			proven.add('Journey')
		},
	)

	it(
		'moves the Board session card through both stages',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'board'),
				states: ['board-screen', 'board'],
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			const start = JOURNAL.steps.length
			await buildJourney(OWN, false)
			await clickContents('Board')
			const board = page.getByRole('region', { name: 'Plan a release', exact: true }).element()
			// The complete screen is the Board as it arrives, before any card moves.
			expect(readPerception('Board status')).toBe('Board ready.')
			await placeShowcaseCapture(PORTFOLIO, 'board-screen', CAPTURE)
			placed.add('board-screen')
			await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
			await clickAccessibleWithin('Plan a release', 'button', 'Next stage Review navigation labels')
			expect(readPerception('Board status')).toContain('moved to In progress')
			JOURNAL.record('move', 'Next stage Review navigation labels', readPerception('Board status'))
			await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
			await clickAccessibleWithin('Plan a release', 'button', 'Next stage Review navigation labels')
			expect(readPerception('Board status')).toContain('moved to Complete')
			JOURNAL.record('move', 'Next stage Review navigation labels', readPerception('Board status'))
			JOURNAL.record('observe', 'Board accessibility', describeTree(board))
			JOURNAL.record('observe', 'Board focus order', describeFocus(board))
			await placeShowcaseCapture(PORTFOLIO, 'board', CAPTURE)
			placed.add('board')

			const steps = JOURNAL.steps.slice(start)
			expect(steps).not.toHaveLength(0)
			expect(steps.map(({ action, trigger }) => [action, trigger])).toEqual(
				requireValue(WORKING_EXAMPLES.find((entry) => entry.id === 'board')).steps,
			)
			for (const step of steps) expect(step.result.trim()).not.toBe('')
			workingContributions.set('board', steps)
			proven.add('Journey')
		},
	)

	it(
		'preserves the Records selection, reviews, undoes, and clears an empty filter',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'records'),
				states: [
					'records-selected',
					'records-reviewed',
					'records-undo',
					'records-empty',
					'records-screen',
				],
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			const start = JOURNAL.steps.length
			await buildJourney(OWN, false)
			await clickContents('Records')
			const selection = requireValue(document.querySelector('[data-record-selected]'))
			const pagination = requireValue(document.querySelector('output[data-table-range]'))
			await clickAccessibleWithin('Review the work', 'checkbox', 'Select Navigation labels')
			expect(selection.textContent).toBe('1 selected across pages')
			JOURNAL.record(
				'select',
				'Select Navigation labels',
				JSON.stringify({
					selection: selection.textContent,
					page: pagination.textContent,
					status: readPerception('Records status'),
				}),
			)
			await clickAccessibleWithin('Review the work', 'button', 'Next')
			await waitForCondition(
				'Records announces page 2',
				() => pagination.textContent?.includes('Page 2') === true,
			)
			expect(pagination.textContent).toContain('Page 2')
			expect(selection.textContent).toBe('1 selected across pages')
			JOURNAL.record(
				'page',
				'Records Next',
				JSON.stringify({
					selection: selection.textContent,
					page: pagination.textContent,
					status: readPerception('Records status'),
				}),
			)
			await clickAccessibleWithin('Review the work', 'checkbox', 'Select Theme contrast')
			expect(selection.textContent).toBe('2 selected across pages')
			JOURNAL.record(
				'select',
				'Select Theme contrast',
				JSON.stringify({
					selection: selection.textContent,
					page: pagination.textContent,
					status: readPerception('Records status'),
				}),
			)
			await placeShowcaseCapture(PORTFOLIO, 'records-selected', CAPTURE)
			placed.add('records-selected')
			await clickContents('Board')
			await clickContents('Records')
			expect(selection.textContent).toBe('2 selected across pages')
			expect(pagination.textContent).toContain('Page 2')
			expect(resolveAccessible('checkbox', 'Select Theme contrast')).toHaveProperty('checked', true)
			await clickAccessibleWithin('Review the work', 'button', 'Mark reviewed')
			expect(readPerception('Records status')).toContain('2 selected records marked reviewed')
			JOURNAL.record(
				'review',
				'Mark reviewed',
				JSON.stringify({
					selection: selection.textContent,
					page: pagination.textContent,
					status: readPerception('Records status'),
				}),
			)
			const comparison = page.getByRole('region', { name: 'Review the work', exact: true })
			const theme = comparison.getByRole('row', { name: /Theme contrast/u })
			expect(theme.element().getAttribute('data-table-key')).toBe('WK-106')
			expect(theme.getByRole('cell', { name: 'Reviewed', exact: true }).element().textContent).toBe(
				'Reviewed',
			)
			expect(theme.getByRole('checkbox').element()).toHaveProperty('checked', true)
			expect(
				comparison
					.getByRole('row', { name: /Release notes/u })
					.getByRole('cell', { name: 'Open', exact: true })
					.element().textContent,
			).toBe('Open')
			JOURNAL.record('observe', 'Reviewed Records page 2', readPerception('Work records'))
			await clickAccessibleWithin('Review the work', 'button', 'Previous')
			await waitForCondition(
				'Records announces page 1',
				() => pagination.textContent?.includes('Page 1') === true,
			)
			expect(pagination.textContent).toContain('Page 1')
			const navigation = comparison.getByRole('row', { name: /Navigation labels/u })
			expect(navigation.element().getAttribute('data-table-key')).toBe('WK-101')
			expect(
				navigation.getByRole('cell', { name: 'Reviewed', exact: true }).element().textContent,
			).toBe('Reviewed')
			expect(navigation.getByRole('checkbox').element()).toHaveProperty('checked', true)
			expect(
				comparison
					.getByRole('row', { name: /Narrow layout review/u })
					.getByRole('cell', { name: 'Reviewed', exact: true })
					.element().textContent,
			).toBe('Reviewed')
			JOURNAL.record('observe', 'Reviewed Records page 1', readPerception('Work records'))
			await placeShowcaseCapture(PORTFOLIO, 'records-reviewed', CAPTURE)
			placed.add('records-reviewed')
			await clickAccessibleWithin('Review the work', 'button', 'Undo')
			expect(readPerception('Records status')).toContain('Previous statuses restored')
			JOURNAL.record(
				'undo',
				'Undo',
				JSON.stringify({
					selection: selection.textContent,
					page: pagination.textContent,
					status: readPerception('Records status'),
				}),
			)
			expect(
				navigation.getByRole('cell', { name: 'Open', exact: true }).element().textContent,
			).toBe('Open')
			expect(navigation.getByRole('checkbox').element()).toHaveProperty('checked', true)
			expect(
				comparison
					.getByRole('row', { name: /Narrow layout review/u })
					.getByRole('cell', { name: 'Reviewed', exact: true })
					.element().textContent,
			).toBe('Reviewed')
			JOURNAL.record('observe', 'Restored Records page 1', readPerception('Work records'))
			await clickAccessibleWithin('Review the work', 'button', 'Next')
			await waitForCondition(
				'Records announces page 2 after Undo',
				() => pagination.textContent?.includes('Page 2') === true,
			)
			expect(pagination.textContent).toContain('Page 2')
			expect(
				theme.getByRole('cell', { name: 'In progress', exact: true }).element().textContent,
			).toBe('In progress')
			expect(theme.getByRole('checkbox').element()).toHaveProperty('checked', true)
			expect(
				comparison
					.getByRole('row', { name: /Release notes/u })
					.getByRole('cell', { name: 'Open', exact: true })
					.element().textContent,
			).toBe('Open')
			expect(selection.textContent).toBe('2 selected across pages')
			JOURNAL.record('observe', 'Restored Records page 2', readPerception('Work records'))
			await placeShowcaseCapture(PORTFOLIO, 'records-undo', CAPTURE)
			placed.add('records-undo')
			await typeAccessible('Find by title', 'no such sample')
			expect(readPerception('Records status')).toBe('0 matching records.')
			expect(readPerception('Review the work')).toContain('No records match these filters')
			expect(readControlValue('searchbox', 'Find by title')).toBe('no such sample')
			expect(
				isReachable(resolveAccessibleWithin('Review the work', 'button', 'Clear filters')),
			).toBe(true)
			const empty = page.getByRole('region', { name: 'Review the work', exact: true }).element()
			JOURNAL.record('observe', 'Records empty accessibility', describeTree(empty))
			JOURNAL.record('observe', 'Records empty focus order', describeFocus(empty))
			await placeShowcaseCapture(PORTFOLIO, 'records-empty', CAPTURE)
			placed.add('records-empty')
			JOURNAL.record(
				'filter',
				'Find by title: no such sample',
				JSON.stringify({
					selection: selection.textContent,
					page: pagination.textContent,
					status: readPerception('Records status'),
				}),
			)
			await clickAccessibleWithin('Review the work', 'button', 'Clear filters')
			expect(readControlValue('searchbox', 'Find by title')).toBe('')
			await waitForCondition(
				'Records announces the restored page',
				() => pagination.textContent?.includes('Page 1') === true,
			)
			expect(pagination.textContent).toContain('Page 1')
			expect(readPerception('Records status')).not.toBe('0 matching records.')
			JOURNAL.record(
				'clear',
				'Clear',
				JSON.stringify({
					selection: selection.textContent,
					page: pagination.textContent,
					status: readPerception('Records status'),
				}),
			)
			const records = page.getByRole('region', { name: 'Review the work', exact: true }).element()
			JOURNAL.record('observe', 'Records accessibility', describeTree(records))
			JOURNAL.record('observe', 'Records focus order', describeFocus(records))
			await placeShowcaseCapture(PORTFOLIO, 'records-screen', CAPTURE)
			placed.add('records-screen')
			expect(placed).toContain('records-empty')
			for (const filename of expandCaptures(['records-empty'], [OWN]))
				expect(PORTFOLIO.files).toContain(`examples/${filename}`)

			const steps = JOURNAL.steps.slice(start)
			expect(steps).not.toHaveLength(0)
			expect(steps.map(({ action, trigger }) => [action, trigger])).toEqual(
				requireValue(WORKING_EXAMPLES.find((entry) => entry.id === 'records')).steps,
			)
			for (const step of steps) expect(step.result.trim()).not.toBe('')
			workingContributions.set('records', steps)
			proven.add('Journey')
		},
	)

	it(
		'edits Prices by keyboard and pointer and keeps its edits across sort, pages, and search until Save',
		buildCaptureTest(
			{
				states: [
					'prices-screen',
					'prices-editing',
					'prices-unsaved',
					'prices-invalid',
					'prices-duplicate',
					'prices-discard',
					'prices-saved',
					'prices-empty',
				],
				owner: resolveRegistryOwner(GROUPS, 'prices'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			const start = JOURNAL.steps.length
			await buildJourney(OWN, false)
			await clickContents('Prices')
			const stage = requireValue(document.querySelector<HTMLElement>('#prices'))
			const task = page.getByRole('region', { name: PRICES_TASK, exact: true }).element()
			const region = page.getByRole('region', { name: 'Products', exact: true }).element()
			expect(readPerception('Prices status')).toBe('No unsaved changes.')
			expect(readRowKeys(stage)).toEqual(['PL-101', 'PL-102', 'PL-103', 'PL-104', 'PL-105'])
			// The region is the only scroller: it scrolls sideways at 390 and holds its height from lg.
			expect(collectScrollRegions(stage).filter((scroller) => scroller !== region)).toEqual([])
			expect(collectScrollRegions(stage, 'inline')).toEqual(OWN.width < 992 ? [region] : [])
			expect(collectScrollRegions(stage, 'block')).toEqual([])
			// Control: a region held to a quarter of the viewport scrolls its rows too.
			region.classList.replace('svh-lg-50', 'svh-25')
			try {
				expect(collectScrollRegions(stage, 'block')).toEqual([region])
			} finally {
				region.classList.replace('svh-25', 'svh-lg-50')
			}
			JOURNAL.record('observe', 'Prices accessibility', describeTree(task))
			JOURNAL.record('observe', 'Prices focus order', describeFocus(task))
			await placeShowcaseCapture(PORTFOLIO, 'prices-screen', CAPTURE)
			placed.add('prices-screen')
			// Keyboard path: Tab into a Price cell, type, Tab on, and save with Enter.
			await traverseAccessible('Price (required) PL-101')
			await pressKeys('{Control>}a{/Control}{Backspace}0.95')
			const edited = resolveRendered('Price (required) PL-101')
			expect(document.activeElement).toBe(edited)
			expect(edited).toHaveProperty('value', '0.95')
			expect(readPerception('Prices status')).toBe('1 unsaved change in 1 product.')
			expect(readRowKeys(stage, PRICES_UNSAVED)).toEqual(['PL-101'])
			const badge = requireValue(
				stage.querySelector<HTMLElement>('tr[data-table-key="PL-101"] [data-price-unsaved]'),
			)
			expect(readContrast(badge, CANVAS_COLOR)).toBeGreaterThanOrEqual(4.5)
			expect(
				matchesColor(
					readStyle(edited, 'border-top-color'),
					readToken(edited, '--vn-form-focus-border'),
				),
			).toBe(true)
			JOURNAL.record('type', 'Price (required) PL-101', readPerception('Prices status'))
			await placeShowcaseCapture(PORTFOLIO, 'prices-editing', CAPTURE)
			placed.add('prices-editing')
			await pressKeys('{Tab}')
			expect(document.activeElement).toBe(resolveRendered('Pack size (required) PL-101'))
			await pressKeys('{Enter}')
			await waitForCondition(
				'Enter saves the edited price',
				() => readPerception('Prices status') === 'Saved 1 change in 1 product.',
			)
			expect(readRowKeys(stage, PRICES_UNSAVED)).toEqual([])
			expect(resolveRendered('Price (required) PL-101')).toHaveProperty('value', '0.95')
			JOURNAL.record(
				'save',
				'Enter in Pack size (required) PL-101',
				readPerception('Prices status'),
			)
			// Pointer path: sort, edit two products, turn the page, and edit a third.
			await clickAccessibleWithin(PRICES_TASK, 'button', 'Price')
			await waitForCondition(
				'the rows sort by saved price',
				() => readRowKeys(stage).join() === 'PL-101,PL-102,PL-103,PL-106,PL-105',
			)
			JOURNAL.record('sort', 'Price', readRowKeys(stage).join())
			await typeAccessible('Price (required) PL-102', '1.35')
			await typeAccessible('Pack size (required) PL-103', '30')
			await clickAccessibleWithin(PRICES_TASK, 'button', 'Next')
			await waitForCondition(
				'page 2 draws in saved price order',
				() => readRowKeys(stage).join() === 'PL-108,PL-104,PL-107',
			)
			await typeAccessible('Price (required) PL-107', '5.00')
			expect(readPerception('Prices status')).toBe(
				'3 unsaved changes in 3 products. 2 products are out of view.',
			)
			expect(readRowKeys(stage, PRICES_UNSAVED)).toEqual(['PL-107'])
			JOURNAL.record('page', 'Next', readPerception('Prices status'))
			await placeShowcaseCapture(PORTFOLIO, 'prices-unsaved', CAPTURE)
			placed.add('prices-unsaved')
			// A refused Save: two invalid cells, both flagged, focus on the first.
			await typeAccessible('Price (required) PL-107', '24')
			await typeAccessible('Price (required) PL-108', '0.00')
			await clickAccessible('button', 'Save')
			// The rows sit in saved price order, so PL-108 is the first refused cell in the document.
			const first = resolveRendered('Price (required) PL-108')
			await waitForCondition(
				'the refused cells show their refusal and the first takes focus',
				() =>
					document.activeElement === first &&
					first.classList.contains('is-invalid') &&
					resolveRendered('Price (required) PL-107').classList.contains('is-invalid'),
			)
			expect(readPerception('Prices status')).toBe('Fix 2 cells before saving.')
			expect(readPriceFeedback('Price (required) PL-107')).toBe('Use cents, as in 12.50.')
			expect(readPriceFeedback('Price (required) PL-108')).toBe('Use more than 0.00.')
			const marks = collectStateMarks(stage)
			expect(marks.filter((mark) => mark.matches('.is-invalid'))).toHaveLength(2)
			expect(marks.filter((mark) => readMarkContrast(mark) < 3)).toEqual([])
			// The sweep holds the typed cell values and the visible Unsaved badges, so a pair under the bar
			// in either fails it.
			const subjects = collectTextSubjects(stage)
			expect(subjects).toContain(first)
			expect(subjects.filter((subject) => subject.matches(PRICES_UNSAVED))).toHaveLength(2)
			expect(
				subjects
					.filter((subject) => readContrast(subject, CANVAS_COLOR) < 4.5)
					.map((subject) => describeSubject(subject, readContrast(subject, CANVAS_COLOR))),
			).toEqual([])
			const contrast = buildContrast(4.5)
			mount(contrast.root)
			try {
				expect(readContrast(contrast.refused, CANVAS_COLOR)).toBeLessThan(4.5)
				expect(readContrast(contrast.accepted, CANVAS_COLOR)).toBeGreaterThanOrEqual(4.5)
			} finally {
				contrast.root.remove()
			}
			JOURNAL.record('refuse', 'Save two invalid prices', readPerception('Prices status'))
			await placeShowcaseCapture(PORTFOLIO, 'prices-invalid', CAPTURE)
			placed.add('prices-invalid')
			// A duplicate product name, after both prices are fixed.
			await typeAccessible('Price (required) PL-107', '5.00')
			await typeAccessible('Price (required) PL-108', '9.95')
			expect(first.classList.contains('is-invalid')).toBe(false)
			await typeAccessible('Product (required) PL-108', ' bubble WRAP roll ')
			await clickAccessible('button', 'Save')
			const name = resolveRendered('Product (required) PL-108')
			await waitForCondition(
				'the duplicate name takes focus and shows its refusal',
				() => document.activeElement === name && name.classList.contains('is-invalid'),
			)
			expect(readPerception('Prices status')).toBe('Fix 1 cell before saving.')
			expect(readPriceFeedback('Product (required) PL-108')).toBe('Another product has this name.')
			expect(readRowKeys(stage, PRICES_UNSAVED)).toEqual(['PL-108', 'PL-107'])
			JOURNAL.record('refuse', 'Save a duplicate name', readPerception('Prices status'))
			await placeShowcaseCapture(PORTFOLIO, 'prices-duplicate', CAPTURE)
			placed.add('prices-duplicate')
			// Discard arms on its first press and drops nothing, then Escape disarms it.
			await typeAccessible('Product (required) PL-108', 'Corner protectors, foam')
			await clickAccessible('button', 'Discard')
			expect(readPerception('Prices status')).toBe(
				'Discard drops 5 unsaved changes. Choose Confirm to discard.',
			)
			expect(resolveRendered('Price (required) PL-107')).toHaveProperty('value', '5.00')
			JOURNAL.record('discard', 'Discard armed', readPerception('Prices status'))
			await placeShowcaseCapture(PORTFOLIO, 'prices-discard', CAPTURE)
			placed.add('prices-discard')
			await pressKeys('{Escape}')
			await waitForCondition(
				'Escape disarms Discard',
				() =>
					readPerception('Prices status') ===
					'5 unsaved changes in 4 products. 2 products are out of view.',
			)
			// Save writes every edit, and the sort by Price moves the repriced product to page 1.
			await clickAccessible('button', 'Save')
			await waitForCondition(
				'the save lands',
				() => readPerception('Prices status') === 'Saved 5 changes in 4 products.',
			)
			expect(readRowKeys(stage, PRICES_UNSAVED)).toEqual([])
			expect(readRowKeys(stage).join()).toBe('PL-105,PL-108,PL-104')
			await clickAccessibleWithin(PRICES_TASK, 'button', 'Previous')
			await waitForCondition(
				'page 1 draws in the saved price order',
				() => readRowKeys(stage).join() === 'PL-101,PL-102,PL-103,PL-106,PL-107',
			)
			expect(resolveRendered('Price (required) PL-102')).toHaveProperty('value', '1.35')
			expect(resolveRendered('Pack size (required) PL-103')).toHaveProperty('value', '30')
			JOURNAL.record('save', 'Save', readPerception('Prices status'))
			await placeShowcaseCapture(PORTFOLIO, 'prices-saved', CAPTURE)
			placed.add('prices-saved')
			// A search with no match keeps the edit it holds and offers its recovery.
			await typeAccessible('Price (required) PL-106', '4.10')
			await typeAccessible('Find a product', 'no such product')
			await waitForCondition('the search matches nothing', () => readRowKeys(stage).length === 0)
			expect(readPerception('Prices status')).toBe(
				'1 unsaved change in 1 product. 1 product is out of view.',
			)
			expect(isReachable(resolveAccessibleWithin(PRICES_TASK, 'button', 'Clear search'))).toBe(true)
			JOURNAL.record('filter', 'Find a product: no such product', readPerception('Prices status'))
			await placeShowcaseCapture(PORTFOLIO, 'prices-empty', CAPTURE)
			placed.add('prices-empty')
			await clickAccessibleWithin(PRICES_TASK, 'button', 'Clear search')
			await waitForCondition('the rows return', () => readRowKeys(stage).length === 5)
			expect(resolveRendered('Price (required) PL-106')).toHaveProperty('value', '4.10')
			expect(readRowKeys(stage, PRICES_UNSAVED)).toEqual(['PL-106'])
			JOURNAL.record('clear', 'Clear search', readPerception('Prices status'))
			expect(JOURNAL.steps.slice(start).map(({ action, trigger }) => [action, trigger])).toEqual([
				['observe', 'Prices accessibility'],
				['observe', 'Prices focus order'],
				['type', 'Price (required) PL-101'],
				['save', 'Enter in Pack size (required) PL-101'],
				['sort', 'Price'],
				['page', 'Next'],
				['refuse', 'Save two invalid prices'],
				['refuse', 'Save a duplicate name'],
				['discard', 'Discard armed'],
				['save', 'Save'],
				['filter', 'Find a product: no such product'],
				['clear', 'Clear search'],
			])
			for (const step of JOURNAL.steps.slice(start)) expect(step.result.trim()).not.toBe('')
			for (const state of PRICES_STATES) expect(placed).toContain(state)
			for (const filename of expandCaptures(PRICES_STATES, [OWN]))
				expect(PORTFOLIO.files).toContain(`examples/${filename}`)
			await commands.writeFile(
				`tmp/journey/${VARIANT}-prices.txt`,
				JOURNAL.steps
					.slice(start)
					.map(({ action, trigger, result }) => `${action} ${trigger}: ${result}`)
					.join('\n'),
			)
			proven.add('Journey')
		},
	)
	it(
		'reveals the reference skip link by keyboard and records its focused state',
		buildCaptureTest(
			{
				states: ['visually-hidden-specimen-focused'],
				owner: resolveRegistryOwner(GROUPS, 'visually-hidden'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Visually hidden')
			const link = await traverseFocus('link', 'Skip to the shipment list')
			expect(document.activeElement).toBe(link)
			expect(isRendered(link)).toBe(true)
			expect(link.getBoundingClientRect().width).toBeGreaterThan(1)
			expect(link.getBoundingClientRect().height).toBeGreaterThan(1)
			const region = page.getByRole('region', { name: 'Visually hidden', exact: true }).element()
			const reading = `${describeTree(region)}\n${describeFocus(region)}`
			JOURNAL.record('observe', 'Reference skip link focused', reading)
			for (const path of CAPTURE_NOTES)
				await commands.writeFile(path, `Focused: ${readFocus() ?? ''}\n${reading}\n`)
			await placeShowcaseCapture(PORTFOLIO, 'visually-hidden-specimen-focused', CAPTURE, region)
			placed.add('visually-hidden-specimen-focused')
			expect(document.activeElement).toBe(link)
			proven.add('Journey')
		},
	)

	it(
		'marks the current reference section in Contents and follows its link',
		buildCaptureTest(
			{
				states: ['contents-current'],
				owner: resolveRegistryOwner(GROUPS, 'contents'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Buttons')
			await openContents()
			const current = page
				.getByRole('region', { name: 'Contents', exact: true })
				.getByRole('link', { name: 'Buttons', exact: true })
				.element()
			expect(current.getAttribute('aria-current')).toBe('location')
			await placeViewportCapture(PORTFOLIO, 'contents-current', CAPTURE)
			placed.add('contents-current')
			await clickContents('Buttons')
			expect(document.title).toContain('Buttons')
			expect(readName(requireValue(document.activeElement))).toBe('Buttons')
			proven.add('Journey')
		},
	)

	// J2 Tabs through the Overview and the Reference index at 1280 px. With Bootstrap's own focus
	// shadows on each stop it measured 134 s on the shared host on 2026-10-15, so the cap is four
	// minutes.
	it(
		'exposes the focused shell skip link for visually-hidden',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'visually-hidden'),
				states: ['visually-hidden-skip-focused'],
				variant: VARIANT,
				timeout: 240_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await traverseAccessible('Skip to content')
			// The walk to the skip link can end a cycle away from the page top, and the Home key takes the
			// focused link's page back to the viewport a person lands in.
			await pressKeys('{Home}')
			await settleShowcaseScroll()
			expect(scrollY).toBe(0)
			expect(document.activeElement).toBe(
				page.getByRole('link', { name: 'Skip to content', exact: true }).element(),
			)
			await placeViewportCapture(PORTFOLIO, 'visually-hidden-skip-focused', CAPTURE)
			placed.add('visually-hidden-skip-focused')
			proven.add('Journey')
		},
	)

	// J2
	it.each(SHELL_ROUTES)(
		'crosses the shell to Form controls by keyboard',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'overview'),
				states: [],
				variant: VARIANT,
				timeout: 240_000,
			},
			RULES,
		),
		async ({ opener, arrive }) => {
			await buildJourney(OWN, false)
			await traverseAccessible('Skip to content')
			await pressKeys('{Enter}')
			await waitForCondition(
				'skip focuses main',
				() => readRole(requireValue(document.activeElement)) === 'main',
				COMPONENT_WAIT,
			)
			expect(document.title).toContain('Overview')
			for (const name of [...THEMES.map(({ label }) => label), PACK_LABEL]) {
				await traverseAccessible(name)
				JOURNAL.record('tab', name, readFocus() ?? '')
			}
			await traverseAccessible(opener)
			await pressKeys('{Enter}')
			await arrive()
			await traverseAccessible('Find a section')
			await typeAccessible('Find a section', 'Form controls')
			// Contents is a Tree: Tab reaches its one row stop, the filtered Forms group, and the arrow
			// keys move between its rows.
			await pressKeys('{Tab}')
			const group = requireValue(
				(await walkFocus((focused) => readRole(focused) === 'treeitem')).at(-1),
			)
			expect(readRole(group)).toBe('treeitem')
			expect(group.getAttribute('aria-level')).toBe('1')
			expect(readText(group)).toBe('Forms')
			await pressKeys('{ArrowDown}')
			const row = requireValue(document.activeElement)
			expect(readRole(row)).toBe('treeitem')
			expect(row.getAttribute('aria-level')).toBe('2')
			expect(readName(requireValue(row.querySelector('a')))).toBe('Form controls')
			JOURNAL.record('arrow', 'Form controls', readFocus() ?? '')
			await pressKeys('{Enter}')
			await waitForCondition(
				'Form controls is active',
				() => document.title.includes('Form controls'),
				COMPONENT_WAIT,
			)
			const field = await traverseFocus('textbox', 'Email address')
			expect(document.activeElement).toBe(field)
			JOURNAL.record('tab', 'Email address', readFocus() ?? '')
			proven.add('Journey')
		},
	)

	for (const row of GROUPS.filter(({ area }) => !area)) {
		describe.each([row])(
			'$id',
			buildCaptureTest(
				{
					owner: requireValue(
						collectCaptureAncestors(
							resolveRegistryOwner(GROUPS, requireValue(row.sections[0]).id),
						).at(1),
					),
					variant: VARIANT,
				},
				RULES,
			),
			(group) => {
				for (const specimen of group.sections) {
					// J3
					it.each([specimen])(
						"browses '$title' through the contents",
						buildCaptureTest(
							{
								owner: resolveRegistryOwner(GROUPS, specimen.id),
								states: [specimen.id],
								variant: VARIANT,
								timeout: 60_000,
							},
							RULES,
						),
						async (section) => {
							// The last registry section retains the default-motion landing.
							await buildJourney(
								OWN,
								CAPTURE || section === SECTIONS.at(-1),
								{},
								['themes', 'color-modes', 'tokens'].includes(section.id),
							)
							createVeneer(requireValue(document.querySelector<HTMLElement>('[data-workbench]')))
							expect(document.getElementById('navs-tabs-disabled-tab')?.tabIndex).toBe(-1)
							await openContents()
							const contents = page.getByRole('region', { name: 'Contents', exact: true })
							const contentsCensus = readCensus(contents.element())
							expect(readOpenGroups()).toEqual([])
							const label = section.title
							const destination = requireValue(
								contents
									.element()
									.querySelector<HTMLAnchorElement>(`a[href="#${CSS.escape(section.id)}"]`),
							)
							// Tree items own keyboard focus; their native links remain visible pointer targets.
							expect(destination.getAttribute('tabindex')).toBe('-1')
							// A fresh section case starts with its destination group collapsed.
							expect(isRendered(destination)).toBe(false)
							const heading = requireValue(document.getElementById(`${section.id}-title`))
							expect(
								CAPTURE ||
									section !== SECTIONS.at(-1) ||
									getComputedStyle(document.documentElement).scrollBehavior === 'smooth',
							).toBe(true)
							await clickContents(label)
							referenceVisited.add(section.id)
							expect(readOpenGroups()).toEqual([section.group])
							expect(document.title).toContain(section.title)
							expect(readPage()).not.toMatch(LEAKED_VALUES)
							expect(document.activeElement).toBe(heading)
							expect(
								document.querySelectorAll('[data-workbench-screen]:not([hidden])'),
							).toHaveLength(1)
							// A followed link folds the phone drawer and leaves the wide rail showing.
							const summary = requireValue(
								document.querySelector('button[aria-controls="contents-panel"]'),
							)
							assert.isTrue(OWN.width !== 390 || readStates(summary).includes('collapsed'))
							assert.equal(
								readStyle(requireValue(document.getElementById('contents-panel')), 'visibility'),
								OWN.width === 390 ? 'hidden' : 'visible',
							)
							await waitForCondition(
								`the ${section.title} heading lands clear of the header`,
								() => {
									const top = heading.getBoundingClientRect().top
									return (
										isRendered(heading) &&
										top >= page.getByRole('banner').element().getBoundingClientRect().bottom - 1 &&
										top < innerHeight / 4
									)
								},
								{ budget: 5000 },
							)
							// The arrival reads the root's scroll padding, which the sticky engine sizes to the banner.
							assert.closeTo(
								Number.parseFloat(readStyle(document.documentElement, 'scroll-padding-top')),
								page.getByRole('banner').element().getBoundingClientRect().height,
								0.5,
							)
							JOURNAL.record('click', section.title, location.hash)
							await settleShowcaseScroll()
							const region = page
								.getByRole('region', { name: section.title, exact: true })
								.element()
							JOURNAL.record('observe', `${section.title} accessibility`, describeTree(region))
							JOURNAL.record('observe', `${section.title} focus order`, describeFocus(region))
							referenceCensus.set(section.id, [contentsCensus, readCensus(region)])
							const scrollers = collectScrollRegions(region, 'inline')
							assert.isTrue(
								section.id !== 'overflow' ||
									OWN.width !== 390 ||
									scrollers.some(
										(scroller) =>
											scroller ===
											page.getByRole('region', { name: 'Both axes', exact: true }).element(),
									),
								'the Both axes specimen scrolls inline at phone width',
							)
							const unhinted = scrollers
								.filter((scroller) => {
									const hint = scroller.previousElementSibling
									return hint === null || hint.localName !== 'p' || !isRendered(hint)
								})
								.map((scroller) => scroller.getAttribute('aria-labelledby'))
							expect(unhinted).toEqual([])
							placed.add(section.id)
							// The pointer parks first, so no hovered specimen paints its hover state into the capture.
							await parkPointer()
							await placeShowcaseCapture(PORTFOLIO, section.id, CAPTURE, region)
							// A section with an On this page strip lands the figure its first link names.
							const strip = page
								.elementLocator(region)
								.getByRole('navigation', { name: 'On this page', exact: true })
							for (const link of strip.getByRole('link').elements().slice(0, 1)) {
								const href = requireValue(link.getAttribute('href'))
								await page.elementLocator(link).click()
								await settleShowcaseScroll()
								assert.equal(location.hash, href)
							}
							proven.add('Journey')
						},
					)
				}
			},
		)
	}

	it(
		'reaches the Focus ring link by Tab and frames the painted ring',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'focus-ring'),
				states: ['focus-ring-focused'],
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			createVeneer(requireValue(document.querySelector<HTMLElement>('[data-workbench]')))
			await clickContents('Focus ring')
			await settleShowcaseScroll()
			await parkPointer()
			const region = page.getByRole('region', { name: 'Focus ring', exact: true }).element()
			// A Tab to the link paints the ring the section teaches, so the frame shows it.
			const link = await traverseAccessible('Open shipment LF-2041')
			assert.equal(document.activeElement, link)
			await placeShowcaseCapture(PORTFOLIO, 'focus-ring-focused', CAPTURE, region)
			placed.add('focus-ring-focused')
			proven.add('Journey')
		},
	)

	it(
		'slides the Border sides columns under the pinned Value column by keyboard',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'borders'),
				states: ['borders-scrolled'],
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			createVeneer(requireValue(document.querySelector<HTMLElement>('[data-workbench]')))
			await clickContents('Borders')
			await settleShowcaseScroll()
			await parkPointer()
			const region = page.getByRole('region', { name: 'Borders', exact: true }).element()
			// Tab reaches the Border sides table, the one matrix that scrolls at every variant,
			// and one ArrowRight slides its columns under the pinned Value column. The frame
			// shows the pin, which a table held at its origin never does.
			const sides = await traverseAccessibleWithin('Borders', 'region', 'Border sides')
			await pressKeys('{ArrowRight}')
			// A key scroll animates over several frames, so the offset is read once it has
			// started and then once it has stopped changing: the asserts and the frame see the
			// whole step, not its first pixels.
			await waitForCondition(
				'the Border sides table scrolls under ArrowRight',
				() => sides.scrollLeft > 0,
				{ budget: 5000 },
			)
			await waitForStability(
				'the Border sides table stops scrolling',
				() => String(sides.scrollLeft),
				{ budget: 5000 },
			)
			assert.isAbove(sides.scrollLeft, 0)
			assert.equal(scrollX, 0)
			const box = sides.getBoundingClientRect()
			const headers = [...sides.querySelectorAll('thead th:first-child, tbody th')]
			assert.isAbove(headers.length, 1)
			for (const header of headers) {
				const cell = header.getBoundingClientRect()
				assert.isAtLeast(cell.left, box.left - 0.5)
				assert.isAtMost(cell.right, box.right + 0.5)
			}
			await placeShowcaseCapture(PORTFOLIO, 'borders-scrolled', CAPTURE, region)
			placed.add('borders-scrolled')
			proven.add('Journey')
		},
	)

	it(
		'fills the Form controls email field and frames its value',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'form-controls'),
				states: ['form-controls-screen'],
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			createVeneer(requireValue(document.querySelector<HTMLElement>('[data-workbench]')))
			await clickContents('Form controls')
			await settleShowcaseScroll()
			await parkPointer()
			const region = page.getByRole('region', { name: 'Form controls', exact: true }).element()
			await typeAccessible('Email address', 'reference@example.test')
			assert.equal(readControlValue('textbox', 'Email address'), 'reference@example.test')
			await placeShowcaseCapture(PORTFOLIO, 'form-controls-screen', CAPTURE, region)
			placed.add('form-controls-screen')
			proven.add('Journey')
		},
	)

	it(
		'lands the Buttons Outline variants figure one gap under the banner',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'buttons'),
				states: ['reference-anchor'],
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			createVeneer(requireValue(document.querySelector<HTMLElement>('[data-workbench]')))
			await clickContents('Buttons')
			await settleShowcaseScroll()
			// The shell lands the followed figure as it lands every arrival: at the root's scroll
			// padding plus the scroll margin of the nearest arrival target that holds it. The capture
			// frames the landed figure, so it reads as the landing itself.
			const link = page
				.getByRole('region', { name: 'Buttons', exact: true })
				.getByRole('navigation', { name: 'On this page', exact: true })
				.getByRole('link', { name: 'Outline variants', exact: true })
			const href = requireValue(link.element().getAttribute('href'))
			await link.click()
			await settleShowcaseScroll()
			assert.equal(location.hash, href)
			const target = requireValue(document.getElementById(href.slice(1)))
			const holder =
				target.closest<HTMLElement>(`.${CLASS_NAMES.veneer.modifiers.sticky.target}`) ?? target
			const landing =
				Number.parseFloat(readStyle(document.documentElement, 'scroll-padding-top')) +
				Number.parseFloat(readStyle(holder, 'scroll-margin-top'))
			assert.isAbove(landing, page.getByRole('banner').element().getBoundingClientRect().bottom)
			assert.closeTo(target.getBoundingClientRect().top, landing, 1)
			// The click left the pointer over a specimen button, so it parks before the shot.
			await parkPointer()
			await waitForAnimations(target)
			await placeShowcaseCapture(PORTFOLIO, 'reference-anchor', CAPTURE, target)
			placed.add('reference-anchor')
			proven.add('Journey')
		},
	)

	it(
		'reaches the Reference composition',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'reference'),
				states: ['reference-composition'],
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Reference')
			expect(isRendered(requireValue(document.getElementById('reference-title')))).toBe(true)
			placed.add('reference-composition')
			await placeShowcaseCapture(
				PORTFOLIO,
				'reference-composition',
				CAPTURE,
				page.getByRole('region', { name: 'Find the part you need', exact: true }).element(),
			)
			JOURNAL.record(
				'observe',
				'Reference accessibility',
				describeTree(page.getByRole('main').element()),
			)
			proven.add('Journey')
		},
	)

	it(
		'keeps two visited Contents groups open',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'contents'),
				variant: VARIANT,
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			const first = requireValue(GROUPS.find((group) => !group.area && group.sections.length > 1))
			const second = requireValue(
				GROUPS.find((group) => !group.area && group.id !== first.id && group.sections.length > 0),
			)
			const destinations = [
				requireValue(first.sections[0]),
				requireValue(first.sections[1]),
				requireValue(second.sections[0]),
				requireValue(first.sections[0]),
			]
			for (const [index, section] of destinations.entries()) {
				await openContents()
				const opened = new Set(destinations.slice(0, index).map(({ group }) => group))
				expect([...readOpenGroups()].sort()).toEqual([...opened].sort())
				const destination = requireValue(
					page
						.getByRole('region', { name: 'Contents', exact: true })
						.element()
						.querySelector<HTMLAnchorElement>(`a[href="#${CSS.escape(section.id)}"]`),
				)
				expect(destination.getAttribute('tabindex')).toBe('-1')
				expect(isRendered(destination)).toBe(opened.has(section.group))
				await clickContents(section.title)
				expect(location.hash).toBe(`#${section.id}`)
				expect([...readOpenGroups()].sort()).toEqual(
					[...new Set(destinations.slice(0, index + 1).map(({ group }) => group))].sort(),
				)
				JOURNAL.record('click', section.title, location.hash)
			}
			proven.add('Journey')
		},
	)

	it(
		'reads the Customize values that follow the pack and the color mode',
		buildCaptureTest({ owner: 'reference:customize', variant: VARIANT, timeout: 120_000 }, RULES),
		async () => {
			await buildJourney(OWN, CAPTURE, {}, true)
			const other = THEME === 'light' ? 'dark' : 'light'
			await clickContents('Tokens')
			const tokens = page.getByRole('region', { name: 'Tokens', exact: true }).element()
			const [stock, resting] = readTokenCatalog(tokens, '--vn-btn-primary-hover-bg')
			expect(resting).toBe(stock)
			// The One Half button retunes what the page resolves and leaves the sheet's default.
			await applyPack(true)
			const [kept, retuned] = readTokenCatalog(tokens, '--vn-btn-primary-hover-bg')
			expect(kept).toBe(stock)
			expect(retuned).not.toBe(stock)
			await applyPack(false)
			expect(readTokenCatalog(tokens, '--vn-btn-primary-hover-bg')).toStrictEqual([stock, stock])
			JOURNAL.record('observe', 'Tokens pack reading', `${String(stock)} ${String(retuned)}`)

			await clickContents('Color modes')
			const modes = page.getByRole('region', { name: 'Color modes', exact: true }).element()
			const [before, dark, light] = readModeBackgrounds(modes)
			expect(matchesColor(requireValue(before), BODY_BACKGROUNDS[THEME])).toBe(true)
			// The other mode button repaints the page reading, and each subtree keeps its own mode.
			await applyTheme(other)
			const [after, ...subtrees] = readModeBackgrounds(modes)
			expect(matchesColor(requireValue(after), BODY_BACKGROUNDS[other])).toBe(true)
			expect(subtrees).toStrictEqual([dark, light])
			await applyTheme(THEME)
			proven.add('Journey')
		},
	)

	// J6
	it(
		'speaks no engine vocabulary',
		buildCaptureTest({ owner: resolveRegistryOwner(GROUPS, 'overview'), variant: VARIANT }, RULES),
		async () => {
			await buildJourney(OWN, false)
			for (const destination of [
				'Overview',
				'Board',
				'Settings',
				'Records',
				'Prices',
				'Files',
				'Workspace',
				'Reference',
			]) {
				await enterShowcaseRegion(destination)
				const text = readPage()
				expect(text).toContain('Veneer')
				expect(text).toContain(`${THEME_LABELS[THEME]} color mode`)
				expect(text).not.toMatch(LEAKED_VALUES)
			}
			proven.add('Journey')
		},
	)

	// No color mode changes what this reads; each width keeps one reading, in opposite themes.
	// J7
	it.each(JOURNEY_PLACEMENTS.shared.filter((variant) => variant === VARIANT))(
		'fills, checks, picks, slides, follows, and submits specimen controls with no engine',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'reference'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
			await clickContents('Form controls')
			await typeAccessible('Email address', 'ines@larkspur.example')
			expect(readControlValue('textbox', 'Email address')).toBe('ines@larkspur.example')
			await typeAccessible('Delivery notes', 'Ring the gate bell')
			expect(readControlValue('textbox', 'Delivery notes')).toBe('Ring the gate bell')

			await clickContents('Select')
			await traverseAccessible('Destination port')
			await pressKeys('{ArrowDown}')
			expect(readControlValue('combobox', 'Destination port')).toBe('Gdańsk')

			await clickContents('Checks and radios')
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

			await clickContents('Range')
			await traverseAccessible('Pallet count')
			await pressKeys('{ArrowRight}')
			expect(readControlValue('slider', 'Pallet count')).toBe('19')

			await clickContents('Floating labels')
			await typeAccessible('Work email', 'ops@larkspur.example')
			expect(readControlValue('textbox', 'Work email')).toBe('ops@larkspur.example')
			JOURNAL.record('type', 'Work email', readControlValue('textbox', 'Work email'))

			await clickContents('Alerts')
			resolveAccessible('link', 'Open the export')
			const linked = { x: scrollX, y: scrollY, href: location.href }
			await clickAccessible('link', 'Open the export')
			await waitForFrame()
			expect({ x: scrollX, y: scrollY, href: location.href }).toEqual(linked)

			await clickContents('Form layout')
			resolveAccessible('button', 'Book shipment')
			const submitted = { x: scrollX, y: scrollY, href: location.href }
			await clickAccessible('button', 'Book shipment')
			await waitForFrame()
			expect({ x: scrollX, y: scrollY, href: location.href }).toEqual(submitted)
			await clickContents('Floating labels')
			expect(readControlValue('textbox', 'Work email')).toBe('ops@larkspur.example')
			JOURNAL.record('submit', 'Book shipment', location.href)
			proven.add('Journey')
		},
	)
	// No color mode changes what this reads; each width keeps one reading, in opposite themes.
	// J8
	it.each(JOURNEY_PLACEMENTS.shared.filter((variant) => variant === VARIANT))(
		'drives the engine through the component sections and opens nothing on arrival',
		buildCaptureTest(
			{
				owner: resolveRegistryOwner(GROUPS, 'reference'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, VARIANT === 'light-390')
			expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(VARIANT !== 'light-390')
			const engine = createVeneer(
				requireValue(document.querySelector<HTMLElement>('[data-workbench]')),
			)
			try {
				expect(collectOverlays()).toEqual([])
				expect(countDialogs()).toBe(0)

				await clickContents('Alerts')
				expect(readPerception('Alerts')).toContain('Unsaved changes.')
				await clickAccessibleWithin('Alerts', 'button', 'Close the unsaved changes alert')
				await waitForCondition(
					'the dismissible alert leaves the Alerts section',
					() => !readPerception('Alerts').includes('Unsaved changes.'),
					COMPONENT_WAIT,
				)
				expect(await collectMissingShowcaseClasses()).toEqual([])
				await clickContents('JavaScript')
				await clickAccessibleWithin('JavaScript', 'button', 'Dismiss notice')
				await waitForCondition(
					'the live notice leaves',
					() => !readPerception('JavaScript').includes('This is an example notice.'),
					COMPONENT_WAIT,
				)
				expect(await collectMissingShowcaseClasses()).toEqual([])

				await clickContents('Buttons')
				await clickAccessible('button', 'Desktop alerts')
				await waitForState('button', 'Desktop alerts', 'pressed=true')
				expect(readStates(resolveRendered('button', 'Email updates'))).toContain('pressed=true')

				await clickContents('Carousel')
				await clickAccessible('button', 'Next route')
				await waitForState('button', 'Route 2', 'current')
				await waitForState('button', 'Route 1', 'current', { absent: true })
				await waitForPaint()

				await clickContents('Accordion')
				await clickAccessible('button', 'Returns and exchanges')
				await waitForState('button', 'Returns and exchanges', 'expanded')
				await waitForState('button', 'Shipping and delivery', 'collapsed')
				await waitForPaint()
				expect(readPerception('Accordion')).toContain('Unworn items return free of charge')
				await clickAccessible('button', 'Returns and exchanges')
				await waitForState('button', 'Returns and exchanges', 'collapsed')
				await waitForPaint()

				await clickContents('Dropdowns')
				const before = location.href
				await clickAccessible('button', 'Export')
				await waitForState('button', 'Export', 'expanded')
				await clickAccessible('link', 'CSV file')
				await waitForState('button', 'Export', 'collapsed')
				expect(location.href).toBe(before)

				await clickContents('Modal')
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
					await clickContents(selected === 'Stock' ? 'List group' : 'Navs and tabs')
					await clickAccessible('tab', selected)
					await pressKeys(key)
					await waitForState('tab', next, 'selected=true')
					expect(readFocus()).toBe(next)
					expect(
						readStates(page.getByRole('tab', { name: selected, exact: true }).element()),
					).toContain('selected=false')
					await waitForPaint()
				}
				await clickContents('Navs and tabs')
				expect(readPerception('History')).toBe('Created on 2026-09-29 and paid on 2026-09-30.')

				await clickContents('Toasts')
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

				await clickContents('Tooltips')
				await hoverAccessible('button', 'Hint above')
				await waitForState('button', 'Hint above', 'described')
				expect(
					page.getByRole('tooltip', { name: 'Tooltip on top', exact: true }).elements(),
				).toHaveLength(1)
				await hoverAccessible('button', 'Hint below')
				await waitForState('button', 'Hint above', 'described', { absent: true })
				await waitForState('button', 'Hint below', 'described')

				await clickContents('Popovers')
				await clickAccessible('button', 'Delivery status')
				await waitForState('button', 'Delivery status', 'described')
				expect(page.getByRole('tooltip', { name: /^Out for delivery/ }).elements()).toHaveLength(1)
				await clickAccessible('button', 'Delivery status')
				await waitForState('button', 'Delivery status', 'described', { absent: true })

				await clickContents('Offcanvas')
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
		},
	)
	it.skipIf(CAPTURE)('writes no capture when the isolated output is disabled', async () => {
		// A disabled portfolio of its own, so no earlier case's placement decides the outcome.
		const portfolio = createPortfolio({
			states: ['arrival'],
			variants: VARIANTS,
			variant: VARIANT,
			directory: inject('directory'),
			scope: SCOPE,
			enabled: false,
		})
		expect(await portfolio.place('arrival')).toBeUndefined()
		await expect(portfolio.place('arrival')).rejects.toThrow(
			'Capture state "arrival" is already placed',
		)
		await expect(portfolio.view('arrival')).rejects.toThrow(
			'Capture state "arrival" is already placed',
		)
		await expect(portfolio.place('unregistered')).rejects.toThrow('is not registered')
		expect(portfolio.observed).toEqual(['arrival'])
		expect(portfolio.placements).toEqual([])
		expect(await commands.readCaptureFrames()).toEqual([])
	})
	it(
		'places every registered state and writes the variant artifact',
		buildCaptureTest({ states: [], variant: VARIANT, tags: TAGS }, RULES),
		async ({ task }) => {
			const cases = collectCaptureCases(task.file)
			const names = cases.map(({ name }) => name)
			expect(
				names.filter((name, index) => names.indexOf(name) !== index),
				'Duplicate full case names',
			).toEqual([])
			const packed = PACKED.map((screen) => ({
				id: screen.id,
				name: `showcase matrix keeps the '${screen.id}' destination and contrast under One Half`,
			}))
			const packedCases = cases.filter(({ name }) =>
				name.endsWith(' destination and contrast under One Half'),
			)
			expect(packedCases.map(({ name }) => name).sort(), 'Collected PACKED registrations').toEqual(
				packed.map(({ name }) => name).sort(),
			)
			const packedPassed = packed.filter(
				(entry) => cases.find(({ name }) => name === entry.name)?.result?.state === 'pass',
			)
			expect([...packedContributors].sort(), 'PACKED contributors').toEqual(
				packedPassed.map(({ id }) => id).sort(),
			)
			const packedComplete = packedPassed.length === packed.length
			const workingCases = cases.filter(({ name }) =>
				WORKING_EXAMPLES.some((entry) => entry.name === name),
			)
			expect(
				workingCases.map(({ name }) => name).sort(),
				'Collected working-example registrations',
			).toEqual(WORKING_EXAMPLES.map(({ name }) => name).sort())
			const workingPassed = WORKING_EXAMPLES.filter(
				(entry) => cases.find(({ name }) => name === entry.name)?.result?.state === 'pass',
			)
			expect([...workingContributions.keys()].sort(), 'Working-example contributors').toEqual(
				workingPassed.map(({ id }) => id).sort(),
			)
			const workingSteps = workingPassed.flatMap(({ id }) =>
				requireValue(workingContributions.get(id)),
			)
			const workingComplete = workingPassed.length === WORKING_EXAMPLES.length
			assert.deepEqual(
				workingSteps.map(({ action, trigger }) => [action, trigger]),
				workingPassed.flatMap(({ steps }) => steps),
				'Passed working-example journal',
			)
			await commands.writeFile(
				`tmp/journey/${VARIANT}-working-examples.txt`,
				workingSteps
					.map(({ action, trigger, result }) => `${action} ${trigger}: ${result}`)
					.join('\n'),
			)

			const geometry = GEOMETRY_ARRIVALS.map((arrival) => ({
				...arrival,
				name: `showcase journeys keeps the intro and window geometry on arrival at '${arrival.name}'`,
			}))
			expect(
				cases
					.filter(({ name }) =>
						name.includes(' keeps the intro and window geometry on arrival at '),
					)
					.map(({ name }) => name)
					.sort(),
				'Collected geometry arrivals',
			).toEqual(geometry.map(({ name }) => name).sort())
			const geometryPassed = geometry.filter(
				(arrival) => cases.find(({ name }) => name === arrival.name)?.result?.state === 'pass',
			)
			expect([...geometryReadings.keys()].sort(), 'Geometry measurement contributors').toEqual(
				geometryPassed.map(({ id }) => id).sort(),
			)
			await commands.writeFile(
				`tmp/journey/shell-geometry-${VARIANT}.json`,
				JSON.stringify(geometryPassed.map(({ id }) => requireValue(geometryReadings.get(id)))),
			)
			const reference = SECTIONS.map((section) => {
				const group = requireValue(
					GROUPS.find(
						(entry) =>
							!entry.area &&
							entry.id === section.group &&
							entry.sections.some(({ id }) => id === section.id),
					),
				)
				return {
					id: section.id,
					name: `showcase journeys ${group.id} browses '${section.title}' through the contents`,
				}
			})
			expect(reference, 'Expected J3 registry population').not.toHaveLength(0)
			const referenceCases = cases.filter(
				({ name }) => name.includes(' browses ') && name.endsWith(' through the contents'),
			)
			expect(referenceCases.map(({ name }) => name).sort(), 'Collected J3 registrations').toEqual(
				reference.map(({ name }) => name).sort(),
			)
			for (const entry of reference) {
				expect(
					requireValue(referenceCases.find(({ name }) => name === entry.name)).meta.owner,
					`${entry.name}: section owner`,
				).toBe(resolveRegistryOwner(GROUPS, entry.id))
			}
			const referencePassed = reference.filter(
				(entry) => referenceCases.find(({ name }) => name === entry.name)?.result?.state === 'pass',
			)
			const referenceComplete = referencePassed.length === reference.length
			const registered = SECTIONS.map(({ id }) => id)
			for (const [contributors, label] of [
				[[...referenceVisited], 'J3 visited sections'],
				[[...referenceCensus.keys()], 'J3 census contributors'],
			] as const) {
				assert.deepEqual(
					referencePassed.map(({ id }) => id).filter((id) => !contributors.includes(id)),
					[],
					label,
				)
				assert.deepEqual(
					contributors.filter((id) => !registered.includes(id)),
					[],
					label,
				)
			}
			for (const [id, readings] of referenceCensus) {
				for (const reading of readings) {
					assert.isAbove(reading.elements, 0, `${id}: census population`)
					assert.isNotEmpty(reading.tokens, `${id}: census tokens`)
				}
			}
			const census = new Set(
				[...referenceCensus.values()].flatMap((readings) =>
					readings.flatMap(({ tokens }) => tokens),
				),
			)
			// A scoped run reads only the sections it passed, so the whole registry is owed by a complete one.
			assert.deepEqual(
				REGISTRY.filter(
					(token) =>
						referenceComplete &&
						!collectNames(CLASS_NAMES.veneer.modifiers).includes(token) &&
						!census.has(token),
				),
				[],
				'Complete reference nonmodifier census',
			)
			const definedTags = buildCaptureTags(RULES.owners)
			for (const stylesheet of [
				'dist/src/bootstrap/index.css',
				'dist/src/styles/index.css',
				'dist/src/styles/themes/index.css',
			]) {
				expect(inject('inputs')).toContain(stylesheet)
				expect(CAPTURE_SHARED).toContain(stylesheet)
			}
			expect(inject('sources'), 'Wrapper SOURCES mirror').toEqual({
				shared: CAPTURE_SHARED,
				tests: CAPTURE_TESTS,
			})
			expect(
				TAGS.filter((tag) => !definedTags.includes(tag)),
				'Stray OWNERS paths',
			).toEqual([])
			expect(
				definedTags.filter((tag) => !TAGS.includes(tag)),
				'Missing OWNERS paths',
			).toEqual([])
			expect(
				cases
					.filter(({ meta }) => meta.owner === undefined)
					.map(({ name }) => name)
					.sort(),
			).toEqual(
				[
					'showcase journeys writes no capture when the isolated output is disabled',
					'showcase journeys places every registered state and writes the variant artifact',
				].sort(),
			)
			for (const entry of cases) {
				expect(
					entry.tags.filter((tag) => !definedTags.includes(tag)),
					`${entry.name}`,
				).toEqual([])
				expect(
					entry.tags.some((tag) => !tag.startsWith('owner:')) && entry.meta.states === undefined,
					`${entry.name}: capture tags require meta.states`,
				).toBe(false)
			}
			for (const entry of cases.filter(({ meta }) => meta.owner !== undefined)) {
				const owner = requireValue(entry.meta.owner)
				expect(entry.meta.variant, `${entry.name}`).toBe(VARIANT)
				expect(
					entry.tags.filter((tag) => tag.startsWith('owner:')).sort(),
					`${entry.name}: owner tags`,
				).toEqual(
					collectCaptureAncestors(owner)
						.map((path) => `owner:${path}`)
						.sort(),
				)
				expect([...entry.tags].sort(), `${entry.name}`).toEqual(
					[
						...buildCaptureTest(
							{
								owner,
								...(entry.meta.states === undefined ? {} : { states: entry.meta.states }),
								variant: VARIANT,
							},
							RULES,
						).tags,
					].sort(),
				)
			}
			const declarations = cases.flatMap((entry) =>
				(entry.meta.states ?? []).map((state) => ({ state, name: entry.name })),
			)
			const ownStates = [...STATES, ...(OWN.width === 390 ? ['contents-first-focused'] : [])]
			const auxiliaryStates = JOURNEY_PLACEMENTS.shared.includes(VARIANT) ? ['files-reading'] : []
			for (const declaredState of new Set([
				...ownStates,
				...auxiliaryStates,
				...declarations.map(({ state }) => state),
			])) {
				expect(
					declarations.filter((entry) => entry.state === declaredState).map(({ name }) => name),
					`${declaredState}: declaring cases`,
				).toHaveLength(1)
				expect(definedTags).toContain(`owner:${resolveCapturePart(GROUPS, declaredState)}`)
			}
			expect(
				declarations
					.filter(({ state }) => state !== 'files-reading')
					.map(({ state }) => state)
					.sort(),
				'Primary and drawer declarations',
			).toEqual([...ownStates].sort())
			expect(
				declarations.filter(({ state }) => state === 'files-reading').map(({ state }) => state),
				'Auxiliary Files declarations',
			).toEqual(auxiliaryStates)
			for (const table of COMPONENT_TABLES)
				expect(resolveRegistryOwner(GROUPS, table.section)).toMatch(/^reference:/)
			expect(
				JOURNEY_PLACEMENTS.reachability.flatMap(({ sections }) => sections).sort(),
				'Reachability places every destination exactly once across the variant pairs',
			).toEqual(
				GROUPS.flatMap(({ sections }) => sections)
					.map(({ id }) => id)
					.sort(),
			)
			expect(JOURNEY_PLACEMENTS.reachability.map(({ variants }) => variants)).toEqual([
				['light-390', 'dark-1280'],
				['dark-390', 'light-1280'],
			])
			for (const expectedTable of [
				{
					prefix:
						'showcase journeys moves a selected Board group to an empty stage through trusted ',
					contains: '',
					names: BOARD_INPUTS.map((input) =>
						'showcase journeys moves a selected Board group to an empty stage through trusted %s input'.replace(
							'%s',
							input,
						),
					),
				},
				{
					prefix: 'showcase journeys keeps long Files names and native controls readable at 320',
					contains: '',
					names: JOURNEY_PLACEMENTS.shared
						.filter((variant) => variant === VARIANT)
						.map(
							() => 'showcase journeys keeps long Files names and native controls readable at 320',
						),
				},
				{
					prefix:
						"showcase journeys paints the returns queue's insertion line in its drag-success class",
					contains: '',
					names: JOURNEY_PLACEMENTS.shared
						.filter((variant) => variant === VARIANT)
						.map(
							() =>
								"showcase journeys paints the returns queue's insertion line in its drag-success class",
						),
				},
				{
					prefix: 'showcase journeys moves a parcel across the board by touch at phone width',
					contains: '',
					names: JOURNEY_PLACEMENTS.touch
						.filter((variant) => variant === VARIANT)
						.map(() => 'showcase journeys moves a parcel across the board by touch at phone width'),
				},
				{
					prefix: 'showcase transport retains ',
					contains: '',
					names: PAGE_SECTIONS.map(({ title }) =>
						'showcase transport retains $title through navigation and resets its session while remembering both theme choices'.replace(
							'$title',
							"'" + title + "'",
						),
					),
				},
				{
					prefix:
						'showcase journeys fills, checks, picks, slides, follows, and submits specimen controls with no engine',
					contains: '',
					names: JOURNEY_PLACEMENTS.shared
						.filter((variant) => variant === VARIANT)
						.map(
							() =>
								'showcase journeys fills, checks, picks, slides, follows, and submits specimen controls with no engine',
						),
				},
				{
					prefix:
						'showcase journeys drives the engine through the component sections and opens nothing on arrival',
					contains: '',
					names: JOURNEY_PLACEMENTS.shared
						.filter((variant) => variant === VARIANT)
						.map(
							() =>
								'showcase journeys drives the engine through the component sections and opens nothing on arrival',
						),
				},
				{
					prefix:
						'showcase refusals reaches every rendered enabled control through its native Tab and pointer routes in ',
					contains: '',
					names: GROUPS.flatMap(({ sections }) => sections)
						.filter(({ id }) =>
							JOURNEY_PLACEMENTS.reachability.some(
								({ variants, sections }) => variants.includes(VARIANT) && sections.includes(id),
							),
						)
						.map(({ title }) =>
							'showcase refusals reaches every rendered enabled control through its native Tab and pointer routes in %s'.replace(
								'%s',
								title,
							),
						),
				},
				{
					prefix:
						'showcase refusals keeps every shipped disabled engine route unchanged after activation',
					contains: '',
					names: JOURNEY_PLACEMENTS.shared
						.filter((variant) => variant === VARIANT)
						.map(
							() =>
								'showcase refusals keeps every shipped disabled engine route unchanged after activation',
						),
				},
				{
					prefix:
						'showcase refusals leaves every frozen-state specimen where it was drawn when the engine runs',
					contains: '',
					names: JOURNEY_PLACEMENTS.shared
						.filter((variant) => variant === VARIANT)
						.map(
							() =>
								'showcase refusals leaves every frozen-state specimen where it was drawn when the engine runs',
						),
				},
				{
					prefix: 'showcase matrix reads ',
					contains: ' text, state marks, controls, and autocomplete in both looks',
					names: PAGE_SECTIONS.map(({ title }) =>
						'showcase matrix reads $title text, state marks, controls, and autocomplete in both looks'.replace(
							'$title',
							"'" + title + "'",
						),
					),
				},
				{
					prefix: 'showcase statecharts drives the ',
					contains: ' header table ',
					names: Object.entries({
						theme: JOURNEY_PLACEMENTS.theme,
						pack: JOURNEY_PLACEMENTS.pack,
					})
						.filter(([, variants]) => variants.includes(VARIANT))
						.map(([family]) =>
							'showcase statecharts drives the $family header table through the header buttons'.replace(
								'$family',
								"'" + family + "'",
							),
						),
				},
				{
					prefix: 'showcase statecharts drives the ',
					contains: ' table through its controls ',
					names: COMPONENT_TABLES.filter(({ variant }) => variant === VARIANT).flatMap((table) =>
						(table.motion ? [true, false] : [true]).map((motion) =>
							'showcase statecharts drives the $family table through its controls with motion=$motion'
								.replace('$family', "'" + table.family + "'")
								.replace('$motion', String(motion)),
						),
					),
				},
			]) {
				expect(
					names
						.filter(
							(name) =>
								name.startsWith(expectedTable.prefix) && name.includes(expectedTable.contains),
						)
						.sort(),
					`Collected table rows: ${expectedTable.prefix}`,
				).toEqual([...expectedTable.names].sort())
			}
			const eligible = cases.filter(
				({ meta }) => meta.owner !== undefined && meta.eligible !== false,
			)
			const complete = eligible.every(({ result }) => result?.state === 'pass')
			const ran = eligible.filter(
				({ result }) => result?.state === 'pass' || result?.state === 'fail',
			)
			const selected = eligible.filter(
				({ name, meta }) =>
					SELECTION !== undefined &&
					matchesCaptureSelector(requireValue(meta.owner), SELECTION.selector) &&
					(SELECTION.case === undefined || name === SELECTION.case) &&
					(SELECTION.command !== 'capture' || (meta.states?.length ?? 0) > 0),
			)
			assert.deepEqual(
				selected.filter(({ result }) => result?.state !== 'pass').map(({ name }) => name),
				[],
				'Selected cases did not pass',
			)
			const ranStates = ran.flatMap(({ meta }) => meta.states ?? [])
			const ranOwners = [...new Set(ran.map(({ meta }) => requireValue(meta.owner)))].sort()
			const ranParts = [
				...new Set([
					...ranStates.map((state) => resolveCapturePart(GROUPS, state)),
					...ranOwners.filter((owner) => deriveCaptureOwners(GROUPS).includes(owner)),
				]),
			].sort()
			const expectedStates = complete
				? ownStates
				: ranStates.filter((state) => state !== 'files-reading')
			const expectedPrimary = expectedStates.filter((state) => state !== 'contents-first-focused')
			const emittedStates = expectedStates.filter(
				(state) => SELECTION?.state === undefined || state === SELECTION.state,
			)
			expect(
				observed.filter(({ state }) => state === 'files-reading').map(({ state }) => state),
			).toEqual(ranStates.filter((state) => state === 'files-reading'))
			await buildJourney(OWN, false)
			const files = expandCaptures(STATES, VARIANTS, SCOPE)
			expect([...PORTFOLIO.files].sort()).toEqual([...files].sort())
			expect(new Set(files).size).toBe(files.length)
			expect(files.length).toBe(STATES.length * VARIANTS.length)
			expect(placed).toEqual(new Set(expectedStates))
			expect(new Set(PORTFOLIO.placements)).toEqual(
				new Set(
					CAPTURE
						? expectedPrimary.filter(
								(state) => SELECTION?.state === undefined || state === SELECTION.state,
							)
						: [],
				),
			)
			const missingInvalid = new Set(ownStates)
			missingInvalid.delete('settings-invalid')
			expect(missingInvalid).not.toEqual(new Set(ownStates))
			const missingEmpty = new Set(ownStates)
			missingEmpty.delete('records-empty')
			expect(missingEmpty).not.toEqual(new Set(ownStates))
			const written = [...PORTFOLIO.paths, ...(DRAWER_PORTFOLIO?.paths ?? [])].map((path) =>
				readCaptureName(path, DIRECTORY),
			)
			expect(new Set(written).size).toBe(written.length)
			expect([...written].sort()).toEqual(
				CAPTURE ? [...expandCaptures(emittedStates, [OWN], SCOPE)].sort() : [],
			)
			const frames = await commands.readCaptureFrames()
			assert.deepEqual(CAPTURE ? [] : frames, [], 'Frames written without capture')
			const disk = frames.filter((name) => name.endsWith(`--${VARIANT}.png`))
			const full = expandCaptures(ownStates, [OWN], SCOPE)
			assert.deepEqual(
				written.filter((name) => name === undefined || !disk.includes(name)),
				[],
				'Missing written frames',
			)
			// A complete capture run owes every frame, so the disk equals the full sorted population.
			const owed = CAPTURE && complete && SELECTION?.state === undefined
			assert.deepEqual(
				disk,
				full.filter((name) => owed || disk.includes(name)).sort(),
				'Orphan or missing frames',
			)
			const families = new Set([...proven, ...(CAPTURE ? ['Capture'] : [])])
			const copy = `tmp/journey/${VARIANT}${complete ? '' : '-scoped'}.txt`
			// Each invocation keeps its own artifact, so a later run never replaces one a record names.
			const invocation =
				SELECTION === undefined
					? requireValue(RECORD.split('/').at(-2))
					: `${SELECTION.id}/${SELECTION.stage}`
			const artifact = `tmp/journey/runs/${invocation}/${VARIANT}.txt`
			const registry = buildCaptureDestinations(cases, RULES, {
				project: `journey:${VARIANT}`,
				portfolios: [
					{
						portfolio: 'states',
						states: [...STATES, ...(OWN.width === 390 ? ['contents-first-focused'] : [])],
						variant: VARIANT,
						directory: 'tmp/captures/states',
						scoped: true,
					},
					{
						portfolio: 'files-focused',
						states: auxiliaryStates,
						variant: `${THEME}-320`,
						directory: 'tmp/captures/files-focused',
						scoped: false,
					},
				],
			})
			const run = buildCaptureRun({
				cases,
				registry,
				observed: observed.map(({ state }) => state),
				emitted: collectCaptureEmissions(observed),
				variant: VARIANT,
				time: new Date().toISOString(),
				...(SELECTION === undefined ? {} : { request: SELECTION }),
			})
			const passedStates = eligible
				.filter(({ result }) => result?.state === 'pass')
				.flatMap(({ meta }) => meta.states ?? [])
			expect(run.complete, 'Record completeness').toBe(complete)
			expect(run.reference, 'Record reference completeness').toBe(referenceComplete)
			expect([...run.observed].sort(), 'Record observations').toEqual([...passedStates].sort())
			expect(run.entries.map(({ state }) => state).sort(), 'Record entries').toEqual(
				CAPTURE
					? passedStates
							.filter((state) => SELECTION?.state === undefined || state === SELECTION.state)
							.sort()
					: [],
			)
			const journal = [
				`# ${VARIANT}`,
				`coverage=${complete ? 'complete' : SELECTION?.case === undefined ? 'scoped' : 'case-scoped'}`,
				`selection=${SELECTION?.selector ?? 'unrecorded'}`,
				`case=${SELECTION?.case ?? ''}`,
				`owners=${ranOwners.join(', ')}`,
				`parts=${ranParts.join(', ')}`,
				`sections=${ranParts.filter((owner) => owner.startsWith('reference:')).join(', ')}`,
				`reference-coverage=${referenceComplete ? 'complete' : referenceVisited.size > 0 ? 'partial' : 'none'}`,
				`reference-expected=${reference.map(({ id }) => id).join(', ')}`,
				`reference-passed=${referencePassed.map(({ id }) => id).join(', ')}`,
				`packed-coverage=${packedComplete ? 'complete' : packedPassed.length > 0 ? 'partial' : 'none'}`,
				`packed-expected=${packed.map(({ id }) => id).join(', ')}`,
				`packed-passed=${packedPassed.map(({ id }) => id).join(', ')}`,
				`packed-contributors=${[...packedContributors].sort().join(', ')}`,
				`working-coverage=${workingComplete ? 'complete' : workingPassed.length > 0 ? 'partial' : 'none'}`,
				`working-passed=${workingPassed.map(({ id }) => id).join(', ')}`,
				`reference-visited=${[...referenceVisited].sort().join(', ')}`,
				`reference-contributors=${[...referenceCensus.keys()].sort().join(', ')}`,
				`requested-state=${SELECTION?.state ?? 'none'}`,
				...renderCaptureArtifact(RECORD, run),
				'',
				'## Accessible tree of the whole screen',
				describeTree(document.body),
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
			].join('\n')
			// The artifact binds its record once and names each eligible case that passed, in order.
			const lines = journal.split('\n')
			expect(
				lines.filter((line) => line.startsWith('record=')),
				'Artifact record binding',
			).toEqual([`record=${RECORD}`])
			expect(
				lines.filter((line) => line.startsWith('case-ran=')),
				'Artifact passed cases',
			).toEqual(
				eligible
					.filter(({ result }) => result?.state === 'pass')
					.map(({ name }) => `case-ran=${name}`),
			)
			await commands.writeFile(artifact, journal)
			await commands.writeFile(copy, journal)
			// The record binds this run's own artifact, so readers never judge a later run's file.
			const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(journal))
			const hex = Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0'))
			assert.deepEqual(
				[...families].filter((family) => !FAMILIES.has(family)),
				[],
				'Undeclared families',
			)
			assert.deepEqual(
				[...FAMILIES].filter((family) => complete && !families.has(family)),
				[],
				'Unproven families',
			)
			const record = { ...run, artifact: { file: artifact, digest: hex.join('') } }
			await commands.writeFile(RECORD, `${JSON.stringify(record)}\n`)
			console.info(`Capture run record: ${RECORD}`)
		},
	)
})

import { createSection } from '../app/browser/factories.js'
import { collectFamilies, collectNames } from '../app/browser/helpers.js'
import { OWNERSHIP } from '../app/browser/constants.js'
import type { CaptureRequest, CaptureRunOptions } from '@orkestrel/capture'
import {
	CAPTURE_VERSION,
	buildCaptureDestinations,
	buildCaptureRun,
	buildCaptureTags,
	buildCaptureTest,
	collectCaptureAncestors,
	collectCaptureCases,
	requireCaptureCases,
} from '@orkestrel/capture'
import { readDepartures } from './setup.js'
import veneerGuide from '../guides/veneer.md?raw'
import type { CapturePlacement, CaptureSourceOptions } from './setupBrowser.js'
import derived from './fixtures/styles/one-half.json'
import bootstrap from '../dist/src/bootstrap/index.css?raw'
import styles from '../dist/src/styles/index.css?raw'
import themes from '../dist/src/styles/themes/index.css?raw'
import {
	DOCUMENT_SEEDS,
	EXAMPLE_SECTIONS,
	FRAGMENTS,
	GROUPS,
	PAGE_FRAGMENTS,
	PAGE_SECTIONS,
	SECTIONS,
	TITLE,
} from '../app/browser/constants.js'
import { CLASS_NAMES } from '@src/core'
import { readTable } from '@orkestrel/table/browser'
import { createWorkspace } from '@orkestrel/workspace'
import {
	BOOTSTRAP_COLLAPSE_EVENTS,
	BootstrapLock,
	VeneerRegistry,
	createBootstrapButtonPlugin,
	createBootstrapPlugins,
	createBootstrapCollapse,
	createVeneerDragPlugin,
	createBootstrapToast,
	createVeneer,
} from '@src/browser'
import {
	AUTOCOMPLETE_INPUT_TYPES,
	BOARD_INPUTS,
	BROWSER_PROOFS,
	DOCUMENT_WIDTHS,
	DragReaction,
	FILE_CAPTURE_ACTIONS,
	FROZEN_CONTROLS,
	PACK_SCREENS,
	PANE_TERMS,
	REFUSAL_ATTRIBUTES,
	REFUSED_CONTROLS,
	REQUIRED_MARKER,
	SUMMARY_HOOKS,
	buildConflict,
	buildComponentLifetime,
	buildEnginePlugin,
	buildOverlayHolds,
	buildScrollspy,
	clickContents,
	clickDialogBackdrop,
	collectAutocompleteFields,
	collectFrozenShowcase,
	collectMissingShowcaseClasses,
	collectPageControls,
	collectRequiredControls,
	collectShowcaseControls,
	collectShowcaseReferences,
	collectShowcaseTabStops,
	countCDPListeners,
	createAdapterFormDocument,
	createAdapterTableDocument,
	describeSubject,
	enterExample,
	enterPage,
	enterShowcaseRegion,
	guardShowcaseScenarios,
	holdPreferenceFixture,
	isModalSettled,
	isPageLocked,
	observeShowcaseRefusal,
	observeShowcaseStability,
	openContents,
	openGoTo,
	openPreferenceFixture,
	pressScrollKey,
	readAnchorStylesheet,
	readArrivalOffset,
	readCDPField,
	readDestinations,
	readFrozenShowcase,
	readOpenGroups,
	readOutlineColors,
	readOverlayHolds,
	readPanelLengths,
	readReferenceIsolation,
	readScrollspyScroller,
	readScrollspySelection,
	readShellSheets,
	readShowcasePointer,
	readShowcaseWindow,
	readStageOverflow,
	readStrayTipPanels,
	readTouchListeners,
	readEventListeners,
	releaseTouchDrag,
	renderDragGroup,
	renderDragReactions,
	renderTouchGroup,
	settleScrollspy,
	settleShowcaseScroll,
	startNativeDrag,
	startTouchDrag,
	visitPackScreen,
	writePreferenceFixture,
} from './setupBrowser.js'
import {
	createRecorder,
	createTeardown,
	executeScenarios,
	requireValue,
	waitForCondition,
	waitForEvent,
	waitForDelay,
} from '@orkestrel/test'
import {
	FOCUSABLE_SELECTOR,
	MEDIA_STAGE,
	POINTER_HOLD,
	adoptSheet,
	build,
	clickAccessible,
	clickAccessibleWithin,
	collectScrollRegions,
	createHarness,
	createJournal,
	createKeyboardEvent,
	createPointerEvent,
	createPortfolio,
	createStorage,
	describeFocus,
	hoverAccessible,
	isOutsideViewport,
	isRendered,
	matchesColor,
	parkPointer,
	parseColor,
	pressKeys,
	readAnimations,
	readColorContrast,
	readContrast,
	readName,
	readPerception,
	readRefusal,
	readRole,
	readShotPixel,
	readStates,
	readStyle,
	readToken,
	releaseMedia,
	releasePane,
	removeDatabase,
	render,
	resolveAccessibleWithin,
	sendProtocol,
	stageMedia,
	stagePane,
	traverseAccessible,
	waitForAnimations,
	waitForFrame,
	walkFocus,
} from '@orkestrel/test/browser'
import { commands, page, userEvent } from 'vitest/browser'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { CAPTURE_GROUPS, resolveCapturePart } from './setupBrowser.js'
import * as capture from './setupBrowser.js'
import {
	RESIZER_REFUSALS,
	ShowcaseMount,
	appendImageSpecimen,
	buildCaptureRoutes,
	buildCommandRow,
	buildFailingComponent,
	buildOverlay,
	buildPopperInput,
	buildPreviousOverlay,
	buildThrowingOffset,
	buildUnreachableRefusal,
	buildVirtualReference,
	collectAncestors,
	collectBareNavigationIndexes,
	collectCatalogs,
	collectClassed,
	collectControlsById,
	collectExposedIcons,
	collectFrozenWordIds,
	collectListRows,
	collectLiteralTokens,
	collectMarkedInvalid,
	collectMisplacedHeaders,
	collectNonDisplayTokens,
	collectOffSurface,
	collectOwnedElements,
	collectStatusLines,
	collectTablistLines,
	collectTextNodes,
	collectTokenMisses,
	collectVisibleFigureIds,
	measureColumnDrift,
	computeTint,
	countLineRows,
	fillStorageFrom,
	hasBoxes,
	matchesSelectorSafely,
	matchesTokenColor,
	openViewsDrawer,
	plantLayerSheets,
	readAccountCell,
	readActiveBackground,
	readActiveMarks,
	readBoardRegions,
	readBoxWidth,
	readButtonReadings,
	readCardReach,
	readCellWidths,
	readColumnLefts,
	readControlTypes,
	readCornerElement,
	readDisabledStates,
	readDismissNames,
	readDismissStates,
	readEtaLines,
	readFirstLineBox,
	readFirstTextNode,
	readFocusStops,
	readFollowOffset,
	readFrameLabels,
	readFrameMirror,
	readGutter,
	readHeaderLines,
	readHintedLabels,
	readIconColor,
	readLabelledButton,
	readListTexts,
	readLogEntries,
	readMiddle,
	readModeBackgrounds,
	readMoveEdges,
	readOutputGap,
	readOwnedInks,
	readOwnedState,
	readPackName,
	readPaintStates,
	readPlacementPoint,
	readRecordCells,
	readRenderedHeadings,
	readResizerRollback,
	readRowRules,
	readScrollerLabels,
	readSelectorText,
	readSeparatorRange,
	readShadowDarkening,
	readSideRoom,
	readTabRings,
	readTableCells,
	readTokenCatalog,
	readTokenRows,
	readTokens,
	readTopOffset,
	readTreeLines,
	readWrapReading,
	readWrappedAccounts,
	readWrappedCells,
	readWrappedHeaders,
	recordFrameStep,
	recordPaneStep,
	replaceTipHtml,
	resolveColor,
	resolveRelativeTime,
	waitForPointerDown,
	walkTabRings,
} from './setupBrowser.js'
import {
	ALERT_SCENARIOS,
	BAR_INSETS,
	BODY_BACKGROUNDS,
	BOUNDARY_CONTROLS,
	BUTTON_SCENARIOS,
	COMPONENT_TABLES,
	COMPONENT_WAIT,
	CONTENDED_TEXT,
	CONTRAST_LOOKS,
	DARK_SPECIMENS,
	DEMONSTRATION_FILLS,
	DIALOG_DROPDOWN_SCENARIOS,
	DROPDOWN_SCENARIOS,
	DepartureLedger,
	CONTRAST_FIELDS,
	FOCUS_CONTROLS,
	JOURNEY_PLACEMENTS,
	LEAKED_VALUES,
	LISTBOX_PORTS,
	MODAL_SCENARIOS,
	NAVBAR_SCENARIOS,
	ORACLE_EVENTS,
	OVERLAID_CONTROLS,
	PACK_BACKGROUNDS,
	PACK_LABEL,
	PACK_SCENARIOS,
	PALETTE_ACTIONS,
	THEME_SCENARIOS,
	TIP_TRANSCRIPT_SAMPLE,
	TOAST_SCENARIOS,
	VIEWPORT_FRAMES,
	applyPack,
	applyTheme,
	buildAlert,
	buildComponent,
	buildContendedWorkspace,
	buildDisabledControls,
	buildJourney,
	buildModal,
	buildShowcase,
	clickDialogControl,
	clickNavigationControl,
	collectBareFocus,
	collectBootstrapGroups,
	collectBoundaryBoxes,
	collectContrastSubjects,
	collectDisabledSubjects,
	collectBrowserOutlines,
	collectDarkRings,
	countDarkPixels,
	collectHeavyRings,
	collectOverlays,
	collectPlaceholderSubjects,
	collectPlanted,
	collectStateMarks,
	collectTextSubjects,
	compareTranscripts,
	countDialogs,
	createCapturePortfolio,
	createCodeErrorListener,
	createEngineErrorListener,
	createErrorListener,
	createOracle,
	createPlacementFixture,
	createPortFormDocument,
	describePage,
	destroyShowcase,
	dispatchFilesDrop,
	dispatchIntakeSelection,
	dropTipPlacement,
	executeShowcaseHarness,
	fillStorage,
	indexByName,
	isDimension,
	matchesRingShadow,
	matchesTipAnchors,
	normalizeTipTranscript,
	parseTheme,
	placeShowcaseCapture,
	placeViewportCapture,
	plantBrowserOutline,
	plantHeavyRing,
	buildBadgeMarkup,
	buildShadowCell,
	buildWideImage,
	readBackgroundAlpha,
	readBadgeReading,
	readBarEdges,
	readBarOffsets,
	readDisabledContrast,
	readFieldWalk,
	readFocusRing,
	readFocusWalk,
	readHighlightText,
	readImageLuminance,
	readInlineShortfall,
	readListboxOptions,
	readListboxState,
	readMarkContrast,
	readMissingAutocomplete,
	readOpacityChain,
	readPack,
	readPaintContrastById,
	readPaneNames,
	readPanelReach,
	readPlacementGeometry,
	readPressed,
	readRowKeys,
	readRunBoxes,
	readScrollOffsets,
	readShowcaseRings,
	readPickerOutline,
	readRingWidth,
	readShowcaseTargets,
	readTextEdge,
	readTheme,
	readTipTranscript,
	recordAttribute,
	recordBlockSizes,
	recordTranscript,
	recordWindowErrors,
	renderComboboxFixture,
	renderComboboxOptions,
	renderAttachFixture,
	renderContrastLook,
	renderIntakeFixture,
	renderListboxFixture,
	renderListboxOptions,
	renderPaletteFixture,
	renderResizerFixture,
	renderResizerLook,
	renderSplitterFixture,
	renderSplitterLook,
	renderSurfaceLook,
	renderTagsFixture,
	renderTranscriptReading,
	renderTreeFixture,
	resetShowcase,
	resolveSpecimen,
	runSteps,
	sequenceComponentScenarios,
	traverseFocus,
	waitForPaint,
} from './setupBrowser.js'

const teardown = createTeardown()

describe('browser setup', () => {
	afterEach(async () => {
		try {
			await teardown.destroy()
			destroyShowcase()
			history.replaceState(null, '', `${location.pathname}${location.search}`)
			if (document.documentElement.hasAttribute(MEDIA_STAGE)) await releaseMedia()
		} finally {
			await parkPointer()
		}
	})

	describe('relocated browser infrastructure', () => {
		it('measures listbox overrun against its own field', () => {
			const root = render(
				'<div data-vn-autocomplete style="width:120px;height:60px"><input autocomplete="off" style="display:block;box-sizing:border-box;width:100px;height:30px"><div><ul role="listbox"></ul></div></div>',
			)
			try {
				const host = requireValue(root.querySelector<HTMLElement>('[data-vn-autocomplete]'))
				const result = capture.readHostOverrun(host)
				expect(result.inline).toBeCloseTo(20)
				expect(result.block).toBeCloseTo(30)
			} finally {
				root.remove()
			}
		})
		it('sizes and restores figure viewports and returns a placed figure state', async () => {
			const viewport = { width: innerWidth, height: innerHeight }
			const shots = createRecorder<readonly [string, Element | undefined]>()
			try {
				await capture.sizeFigures()
				expect(innerWidth).toBe(1280)
				expect(innerHeight).toBe(800)
				await capture.buildShowcase()
				const portfolio = capture.createCapturePortfolio(async (state, element) => {
					shots.handler(state, element)
					return undefined
				})
				expect(
					await capture.frameFigure(
						portfolio,
						false,
						'Pagination',
						'pagination-current',
						'pagination-current',
					),
				).toBe('pagination-current')
				expect(shots.calls).toEqual([
					['pagination-current', document.getElementById('pagination-current')],
				])
				expect(document.getElementById('pagination-current')).not.toBeNull()
			} finally {
				await capture.restoreFigures(viewport)
			}
			expect(innerWidth).toBe(viewport.width)
			expect(innerHeight).toBe(viewport.height)
			expect(location.hash).toBe('')
		})
		it('reads section membership and refuses missing sections and groups', () => {
			const FAMILIES = collectFamilies(collectNames(CLASS_NAMES), OWNERSHIP)
			expect(capture.readSection('badge', createSection, SECTIONS, FAMILIES).id).toBe('badge')
			expect(() =>
				capture.readSection('absent-section', createSection, SECTIONS, FAMILIES),
			).toThrow('Value is required')
			const group = requireValue(GROUPS.find((entry) => entry.sections.length > 0))
			expect(capture.readGroupSections(group.id, GROUPS)).toEqual(
				group.sections.map(({ id }) => id),
			)
			expect(() => capture.readGroupSections('absent-group', GROUPS)).toThrow('Value is required')
			expect(capture.holdsScrollSpy('scrollspy', FRAGMENTS)).toBe(true)
			expect(capture.holdsScrollSpy('absent-section', FRAGMENTS)).toBe(false)
		})
		it('reads named buttons, sibling menus, panels, slides, and navigation marks', () => {
			const root = render(
				'<div><button aria-describedby="helper-panel">Open menu</button><div class="dropdown-menu"></div></div><div id="helper-panel"></div><div class="carousel-item active"> Active slide </div><nav><div><a aria-current="page">Current</a><a>Other</a><a aria-current="page">Also current</a></div></nav>',
			)
			try {
				const button = capture.readButton(root, 'Open menu')
				expect(() => capture.readButton(root, 'Missing')).toThrow('Value is required')
				expect(capture.readMenu(button)).toBe(root.querySelector('.dropdown-menu'))
				expect(capture.readPanel(button)?.id).toBe('helper-panel')
				button.removeAttribute('aria-describedby')
				expect(capture.readPanel(button)).toBeUndefined()
				expect(capture.readSlide(root)).toBe('Active slide')
				const mark = requireValue(root.querySelector<HTMLElement>('a'))
				expect(capture.readOthers(mark, 'a').map((node) => node.textContent)).toEqual(['Other'])
				const before = capture.readLook(mark)
				mark.style.color = 'rgb(255, 0, 0)'
				expect(capture.readLook(mark)).not.toBe(before)
			} finally {
				root.remove()
			}
		})
		it('waits for overlay and description states and clicks a real element', async () => {
			const root = render(
				'<button aria-describedby="helper-tip">Trigger</button><div id="helper-tip" class="show"></div>',
			)
			const trigger = capture.readButton(root, 'Trigger')
			const panel = requireValue(root.querySelector<HTMLElement>('#helper-tip'))
			const clicks = createRecorder<readonly [Event]>()
			trigger.addEventListener('click', clicks.handler)
			try {
				expect(await capture.waitForPanel(trigger)).toBe(panel)
				await capture.waitForOpen(panel, false)
				expect(capture.readShown(panel)).toBe(true)
				panel.classList.add('showing')
				expect(capture.readShown(panel)).toBe(false)
				panel.className = ''
				await capture.waitForClosed(panel)
				panel.remove()
				await capture.waitForNoPanel(trigger)
				await capture.clickElement(trigger)
				expect(clicks.count).toBe(1)
				const backdrop = build('div', { classes: 'modal-backdrop' })
				root.append(backdrop)
				expect(capture.findOverlayBackdrop()).toBe(backdrop)
				backdrop.classList.add('position-absolute')
				expect(capture.findOverlayBackdrop()).toBeUndefined()
			} finally {
				root.remove()
			}
		})
		it('opens and closes a real dropdown through the relocated drivers', async () => {
			const root = render(
				'<div class="dropdown"><button data-bs-toggle="dropdown" aria-expanded="false">Helper menu</button><div class="dropdown-menu"><button class="dropdown-item">Choice</button></div></div>',
			)
			const engine = createVeneer(root, { plugins: createBootstrapPlugins() })
			try {
				const toggle = capture.readButton(root, 'Helper menu')
				await capture.openMenu('Helper menu', toggle)
				expect(toggle.getAttribute('aria-expanded')).toBe('true')
				await capture.closeMenu(toggle)
				expect(toggle.getAttribute('aria-expanded')).toBe('false')
			} finally {
				engine.destroy()
				root.remove()
			}
		})
		it('reads field words and query membership without including unrelated fields', () => {
			const root = render(
				'<label for="helper-query"> Find   ports </label><input id="helper-query" aria-label="Search routes" placeholder="Filter destinations"><input type="search"><input role="searchbox"><input placeholder="Account name">',
			)
			try {
				const field = requireValue(root.querySelector('input'))
				expect(capture.readWords(field)).toBe('Find ports | Search routes | Filter destinations')
				expect(capture.collectQueries(root)).toEqual(
					[...root.querySelectorAll('input')].slice(0, 3),
				)
				expect(capture.SHOWCASE_QUERY.test('Account name')).toBe(false)
			} finally {
				root.remove()
			}
		})
		it('reads provenance and caption badges from explicit evidence', () => {
			const root = render(
				'<figure><figcaption><code>createVeneer</code></figcaption><button class="helper-veneer" data-vn-proof command="--clear">--helper-token</button></figure>',
			)
			const figure = requireValue(root.querySelector('figure'))
			try {
				expect(capture.readBadge(figure)).toBe(false)
				expect(
					capture.readVeneer(figure, new Set(['helper-veneer']), ['--helper-token'], new Set(), [
						'button',
					]),
				).toEqual([
					'createVeneer()',
					'.helper-veneer',
					'[data-vn-proof]',
					'[command="--clear"]',
					'button',
					'--helper-token',
				])
				const badge = build('span', { classes: 'badge', text: 'Veneer' })
				requireValue(figure.querySelector('figcaption')).append(badge)
				expect(capture.readBadge(figure)).toBe(true)
				badge.textContent = 'Bootstrap'
				expect(capture.readBadge(figure)).toBe(false)
			} finally {
				root.remove()
			}
		})
		it('reads header framing and price feedback without asserting in setup', () => {
			const root = render(
				'<div data-workbench-frame><header style="border-bottom:1px solid; background:transparent; box-shadow:none"><h1>Helper page</h1></header><header><h2>Subheading</h2></header></div><input aria-label="Helper price" aria-describedby="helper-feedback"><span id="helper-feedback">Required price</span>',
			)
			try {
				expect(capture.readPageHeaders()).toEqual([
					{ heading: 'Helper page', border: '1px', background: 'rgba(0, 0, 0, 0)', shadow: 'none' },
				])
				expect(capture.readPriceFeedback('Helper price')).toBe('Required price')
				requireValue(root.querySelector('#helper-feedback')).remove()
				expect(capture.readPriceFeedback('Helper price')).toBeUndefined()
			} finally {
				root.remove()
			}
		})
		it('preserves detail fixture options and separator geometry', async () => {
			await stagePane(1280, 800)
			const fixture = capture.renderDetailTable({ motion: false, panels: 2 })
			try {
				expect(fixture.rows).toHaveLength(2)
				expect(fixture.model.count).toBe(2)
				expect(fixture.root.querySelector('style')?.textContent).toContain('transition:none')
				const button = requireValue(fixture.root.querySelector<HTMLButtonElement>('button'))
				const origin = capture.readSeparatorPoint(button)
				const shifted = capture.readSeparatorPoint(button, 7)
				expect(shifted.x - origin.x).toBeCloseTo(7)
				expect(shifted.y).toBe(origin.y)
			} finally {
				fixture.adapter.destroy()
				fixture.model.destroy()
				fixture.root.remove()
				await releasePane()
			}
		})
		it('returns alert comparison controls without embedding assertions', () => {
			const row = {
				scenario: 'helper-alert',
				path: '$::errors',
				bootstrap: '0',
				engine: '2',
				reason: 'Control',
				proof: 'bootstrap/BootstrapAlert.test.ts: helper alert',
			}
			const ledger = new DepartureLedger([row], 'BootstrapAlert')
			const result = capture.compareAlertErrors(
				ledger,
				[{ label: 'helper-alert', readings: [{ path: '$', property: 'errors', value: '0' }] }],
				[{ label: 'helper-alert', readings: [{ path: '$', property: 'errors', value: '2' }] }],
				ledger.rows,
			)
			expect(result.rows).toEqual([row])
			expect(result.comparison).toEqual({ differences: [], unused: [] })
			expect(result.missing.differences).toHaveLength(1)
			expect(result.orphan.unused).toEqual([row])
			expect(result.wrong.differences).toHaveLength(2)
			expect(result.wrong.unused).toHaveLength(1)
		})
		it('drives toast adapter calls and refuses a missing delay', async () => {
			const root = build('div')
			const calls = createRecorder<readonly [Element, string, readonly unknown[]]>()
			const target = { root, call: calls.handler }
			await capture.driveToast(target, root, 'wait', [])
			expect(calls.count).toBe(0)
			await capture.driveToast(target, root, 'show', [])
			expect(calls.calls).toEqual([[root, 'show', []]])
			await expect(capture.driveToast(target, root, 'delay', [])).rejects.toThrow(
				'Missing toast delay',
			)
		})
		it('runs relocated oracle comparisons with explicit ledgers', async () => {
			const rows = readDepartures(veneerGuide, 'Engine departures')
			const alert = await capture.compareAlert(
				new DepartureLedger(rows, 'BootstrapAlert'),
				false,
				[],
			)
			expect(alert.comparison).toEqual({ differences: [], unused: [] })
			const toast = await capture.compareToast(new DepartureLedger(rows, 'BootstrapToast'), [])
			expect(toast.comparison).toEqual({ differences: [], unused: [] })
			const carousel = await capture.compareCarousel(
				new DepartureLedger(rows, 'BootstrapCarousel'),
				'synchronous',
				[],
			)
			expect(carousel.index).toBe(0)
			expect(carousel.comparison).toEqual({ differences: [], unused: [] })
			const button = await capture.compareButton(
				new DepartureLedger(rows, 'BootstrapButton'),
				rows.filter((row) => row.scenario.startsWith('button')),
				[{ action: 'call', selector: '.btn', method: 'toggle' }],
			)
			expect(button.events).toBe(1)
			expect(button.comparisons).toEqual([{ differences: [], unused: [] }])
		})
	})

	describe('capture namespaces', () => {
		it('derives owner ancestors and capture parts from destinations and shell chrome', () => {
			expect(capture).toHaveProperty('deriveCaptureOwners')
			const tags = buildCaptureTags(capture.deriveCaptureOwners(CAPTURE_GROUPS))
			expect(tags).toEqual(
				expect.arrayContaining([
					'owner:reference',
					'owner:reference:components',
					'owner:reference:components:buttons',
					'reference',
					'reference:components',
					'owner:shell:header',
					'shell:header',
					'owner:examples:files',
					'examples:files',
					'owner:pages:mail',
					'pages:mail',
				]),
			)
			expect(tags).not.toContain('reference:components:buttons')
			expect(tags).not.toContain('owner:reference:components:timeline')
			expect(new Set(tags).size).toBe(tags.length)
		})
		it('renames a fixture destination in both namespaces and refuses the obsolete path', () => {
			expect(capture).toHaveProperty('deriveCaptureOwners')
			const renamed = CAPTURE_GROUPS.map((group) => ({
				...group,
				sections: group.sections.map((section) => ({
					...section,
					id: section.id === 'mail' ? 'inbox' : section.id,
				})),
			}))
			const tags = buildCaptureTags(capture.deriveCaptureOwners(renamed))
			expect(tags).toContain('owner:pages:inbox')
			expect(tags).toContain('pages:inbox')
			expect(tags).not.toContain('owner:pages:mail')
			expect(tags).not.toContain('pages:mail')
			expect(capture.deriveCaptureOwners(renamed)).not.toContain('pages:mail')
			expect(() => resolveCapturePart(renamed, 'mail-screen')).toThrow('mail-screen')
		})
	})

	describe('capture case options', () => {
		const rules = capture.buildCaptureRules(CAPTURE_GROUPS, capture.CAPTURE_SOURCES)
		it('derives tags, metadata, applicability, and timeout without an app import', () => {
			expect(capture).toHaveProperty('buildCaptureRules')
			expect(
				buildCaptureTest(
					{
						owner: 'reference:components:buttons',
						states: ['buttons-rest'],
						variant: 'light-390',
						eligible: false,
						timeout: 1200,
					},
					rules,
				),
			).toEqual({
				tags: [
					'owner:reference',
					'owner:reference:components',
					'owner:reference:components:buttons',
					'reference',
					'reference:components',
				],
				meta: {
					owner: 'reference:components:buttons',
					states: ['buttons-rest'],
					variant: 'light-390',
					eligible: false,
				},
				timeout: 1200,
			})
			expect(buildCaptureTest({ owner: 'pages:mail', variant: 'dark-390' }, rules)).toEqual({
				tags: ['owner:pages', 'owner:pages:mail'],
				meta: { owner: 'pages:mail', variant: 'dark-390' },
			})
		})
		it('refuses unknown and obsolete owners and undeclared capture tags', () => {
			expect(() =>
				buildCaptureTest({ owner: 'pages:missing', variant: 'light-390' }, rules),
			).toThrow('pages:missing')
			expect(() =>
				buildCaptureTest(
					{ owner: 'reference:forms:remote-suggestions', variant: 'light-390' },
					rules,
				),
			).toThrow('reference:forms:remote-suggestions')
			expect(() =>
				buildCaptureTest(
					{ owner: 'pages:mail', tags: ['pages:mail'], variant: 'light-390' },
					rules,
				),
			).toThrow('states')
		})
		it('rejects every foreign state without a case-name exception', () => {
			for (const variant of capture.CAPTURE_CASE_VARIANTS) {
				for (const state of capture.CAPTURE_FOREIGN_STATES) {
					expect(() =>
						buildCaptureTest(
							{ owner: 'shell:overview', states: ['arrival', state], variant },
							rules,
						),
					).toThrow(
						`${state} belongs to ${capture.resolveCapturePart(CAPTURE_GROUPS, state)}, outside owner shell:overview`,
					)
				}
			}
			expect(
				buildCaptureTest(
					{ owner: 'shell:overview', states: ['arrival'], variant: 'light-390' },
					rules,
				).meta,
			).toEqual({ owner: 'shell:overview', states: ['arrival'], variant: 'light-390' })
		})
		it('refuses cross-section ownership and accepts section-owned extras', () => {
			expect(() =>
				buildCaptureTest(
					{ owner: 'shell:reference', states: ['reference-anchor'], variant: 'light-390' },
					rules,
				),
			).toThrow(
				'reference-anchor belongs to reference:components:buttons, outside owner shell:reference',
			)
			expect(
				buildCaptureTest(
					{
						owner: 'reference:components:buttons',
						states: ['buttons', 'reference-anchor'],
						variant: 'light-390',
					},
					rules,
				),
			).toEqual({
				tags: [
					'owner:reference',
					'owner:reference:components',
					'owner:reference:components:buttons',
					'reference',
					'reference:components',
				],
				meta: {
					owner: 'reference:components:buttons',
					states: ['buttons', 'reference-anchor'],
					variant: 'light-390',
				},
			})
		})
		it('leaves harness cases ownerless', () => {
			expect(buildCaptureTest({ variant: 'light-390' }, rules)).toEqual({
				tags: [],
				meta: { variant: 'light-390' },
			})
		})
		it('resolves sources through the registry tables, beside an owner the registry lacks', () => {
			expect(rules.owners).toEqual(capture.deriveCaptureOwners(CAPTURE_GROUPS))
			expect(rules.part('mail-reader')).toBe('pages:mail')
			expect(rules.sources('reference:components:buttons')).toEqual({
				own: ['app/browser/sections/buttons.html'],
				shared: capture.CAPTURE_SHARED,
				tests: capture.CAPTURE_TESTS,
			})
			expect(() => rules.part('missing-screen')).toThrow('Unknown capture state: missing-screen')
			expect(() => rules.sources('pages:missing')).toThrow(
				'Unknown capture source owner: pages:missing',
			)
		})
	})

	describe('capture geometry arrivals', () => {
		it('declares destination-owned geometry arrivals independently of observed readings', () => {
			expect(capture.GEOMETRY_ARRIVALS.map(({ id, name, state }) => [id, name, state])).toEqual([
				['mail', 'Mail', 'mail-screen'],
				['dispatch', 'Dispatch', 'dispatch-screen'],
				['accounts', 'Accounts', 'accounts-screen'],
				['sign-in', 'Sign in', 'sign-in-screen'],
				['files', 'Files', 'files-empty'],
				['workspace', 'Workspace', 'workspace-clean'],
				['launch', 'Launch', 'launch-screen'],
				['article', 'Article', 'article-screen'],
			])
			expect(
				capture.GEOMETRY_ARRIVALS.map(({ id }) => capture.resolveRegistryOwner(GROUPS, id)),
			).toEqual([
				'pages:mail',
				'pages:dispatch',
				'pages:accounts',
				'pages:sign-in',
				'examples:files',
				'examples:workspace',
				'pages:launch',
				'pages:article',
			])
		})
	})

	describe('journey placements', () => {
		it('partitions every destination between opposite-theme phone and desktop pairs', () => {
			const { reachability, ...other } = JOURNEY_PLACEMENTS
			expect(other).toEqual({
				theme: ['light-390'],
				pack: ['light-390'],
				shared: ['dark-1280', 'light-390'],
				touch: ['light-390'],
			})
			expect(reachability.map(({ variants }) => variants)).toEqual([
				['light-390', 'dark-1280'],
				['dark-390', 'light-1280'],
			])
			expect(reachability.flatMap(({ sections }) => sections).sort()).toEqual(
				GROUPS.flatMap(({ sections }) => sections)
					.map(({ id }) => id)
					.sort(),
			)
			const rules = capture.buildCaptureRules(GROUPS, {
				fragments: Object.keys(FRAGMENTS),
				pages: Object.keys(PAGE_FRAGMENTS),
				examples: capture.EXAMPLE_SOURCES,
				shared: capture.CAPTURE_SHARED,
				tests: capture.CAPTURE_TESTS,
			})
			for (const { sections, variants } of reachability) {
				expect(sections.length).toBeGreaterThan(0)
				for (const id of sections) {
					const owner = capture.resolveRegistryOwner(GROUPS, id)
					for (const variant of variants) {
						expect(buildCaptureTest({ owner, variant }, rules)).toEqual({
							tags: collectCaptureAncestors(owner).map((path) => `owner:${path}`),
							meta: { owner, variant },
						})
					}
				}
			}
		})
	})

	describe('capture parking', () => {
		const rules = capture.buildCaptureRules(CAPTURE_GROUPS, capture.CAPTURE_SOURCES)
		it('refuses a filtered contributor by full name, owner, and foreign state', () => {
			for (const variant of capture.CAPTURE_CASE_VARIANTS) {
				expect(() =>
					requireCaptureCases(
						capture.CAPTURE_PARKING_CASES.map((entry) => ({
							...entry,
							meta: { ...entry.meta, variant },
						})),
						rules,
						{ selector: 'pages:mail' },
					),
				).toThrow(/Fixture parked.*shell:overview.*mail-screen/u)
			}
			expect(() => requireCaptureCases(capture.CAPTURE_PARKING_CASES, rules)).not.toThrow()
			expect(() =>
				requireCaptureCases(capture.CAPTURE_PARKING_CASES, rules, { selector: 'all' }),
			).not.toThrow()
		})
		it('checks the exact requested full name alone', () => {
			expect(() =>
				requireCaptureCases(capture.CAPTURE_PARKING_CASES, rules, {
					selector: 'pages:mail',
					case: 'Fixture mail',
				}),
			).not.toThrow()
			expect(() =>
				requireCaptureCases(capture.CAPTURE_PARKING_CASES, rules, {
					selector: 'pages:mail',
					case: 'Fixture parked',
				}),
			).toThrow('Fixture parked')
		})
		it('collects nested filtered declarations without losing their metadata', ({ task }) => {
			const cases = collectCaptureCases(task.file)
			expect(
				cases.find(
					(entry) => entry.name === 'capture assignment assigns the overlay frame to Tooltips',
				),
			).toBeDefined()
			expect(
				cases.find(
					(entry) =>
						entry.name ===
						'capture parking collects nested filtered declarations without losing their metadata',
				),
			).toMatchObject({ mode: 'run' })
		})
	})

	describe('capture recording', () => {
		it('records accepted disabled placements and views and preserves the installed refusals', async () => {
			expect(capture).toHaveProperty('createRecordedPortfolio')
			const log: CapturePlacement[] = []
			const portfolio = capture.createRecordedPortfolio(
				createPortfolio({
					states: ['files-reading', 'files-viewed'],
					variants: [{ name: 'light-320', width: 320, height: 800 }],
					variant: 'light-320',
					directory: 'tmp/captures/no-capture-light-320',
					enabled: false,
				}),
				log,
			)
			expect(await portfolio.place('files-reading')).toBeUndefined()
			expect(await portfolio.view('files-viewed')).toBeUndefined()
			expect(log).toEqual([
				{ state: 'files-reading', portfolio, variant: 'light-320' },
				{ state: 'files-viewed', portfolio, variant: 'light-320' },
			])
			expect(portfolio.observed).toEqual(['files-reading', 'files-viewed'])
			expect(portfolio.paths).toEqual([])
			expect(portfolio.placements).toEqual([])
			expect(portfolio.files).toEqual([
				'files-reading--light-320.png',
				'files-viewed--light-320.png',
			])
			await expect(portfolio.place('files-reading')).rejects.toThrow('already')
			await expect(portfolio.view('files-viewed')).rejects.toThrow('already')
			await expect(portfolio.view('files-reading')).rejects.toThrow('already')
			await expect(portfolio.place('nothing-here')).rejects.toThrow('registered')
			await expect(portfolio.view('nothing-here')).rejects.toThrow('registered')
			expect(log.map(({ state }) => state)).toEqual(['files-reading', 'files-viewed'])
			expect(portfolio.observed).toEqual(['files-reading', 'files-viewed'])
		})
		it('pairs each written state with its path and skips a state accepted unwritten', () => {
			const written = {
				...capture.createCapturePortfolio(async () => undefined),
				placements: ['mail-reader'],
				paths: ['tmp/captures/states/pages/mail-reader--light-390.png'],
			}
			const unwritten = capture.createCapturePortfolio(async () => undefined)
			expect(
				capture.collectCaptureEmissions([
					{ state: 'mail-screen', portfolio: unwritten, variant: 'light-390' },
					{ state: 'mail-reader', portfolio: written, variant: 'light-390' },
				]),
			).toEqual([['mail-reader', 'tmp/captures/states/pages/mail-reader--light-390.png']])
			expect(capture.collectCaptureEmissions([])).toEqual([])
			expect(() =>
				capture.collectCaptureEmissions([
					{ state: 'mail-reader', portfolio: { ...written, paths: [] }, variant: 'light-390' },
				]),
			).toThrow('Capture placements differ from written paths')
		})
	})

	describe('capture scope composition', () => {
		const scope = capture.buildCaptureScope(CAPTURE_GROUPS)
		it('names each state scope by its owner and refuses a state no destination owns', () => {
			expect(
				['arrival', 'contents-first-focused', 'buttons-rest', 'files-empty', 'mail-screen'].map(
					scope,
				),
			).toEqual(['shell', 'shell', 'reference', 'examples', 'pages'])
			expect(() => scope('missing-screen')).toThrow('Unknown capture state: missing-screen')
		})
		it('qualifies the full file membership by scope while recording every disabled placement', async () => {
			const states = ['arrival', 'buttons-rest', 'files-empty', 'mail-screen']
			const log: CapturePlacement[] = []
			const portfolio = capture.createRecordedPortfolio(
				createPortfolio({
					states,
					variants: [
						{ name: 'light-390', width: 390, height: 844 },
						{ name: 'dark-1280', width: 1280, height: 800 },
					],
					variant: 'light-390',
					directory: 'tmp/captures/no-capture-scope-composition',
					scope,
					enabled: false,
				}),
				log,
			)
			for (const state of states) {
				expect(await portfolio.place(state)).toBeUndefined()
			}
			expect(log).toEqual([
				{ state: 'arrival', portfolio, variant: 'light-390' },
				{ state: 'buttons-rest', portfolio, variant: 'light-390' },
				{ state: 'files-empty', portfolio, variant: 'light-390' },
				{ state: 'mail-screen', portfolio, variant: 'light-390' },
			])
			expect(portfolio.observed).toEqual(states)
			expect(portfolio.paths).toEqual([])
			expect(portfolio.placements).toEqual([])
			expect([...portfolio.files].sort()).toEqual([
				'examples/files-empty--dark-1280.png',
				'examples/files-empty--light-390.png',
				'pages/mail-screen--dark-1280.png',
				'pages/mail-screen--light-390.png',
				'reference/buttons-rest--dark-1280.png',
				'reference/buttons-rest--light-390.png',
				'shell/arrival--dark-1280.png',
				'shell/arrival--light-390.png',
			])
		})
		it('writes each scope into its own directory and retains interleaved emission order', async () => {
			const root = render('<main>Scoped capture fixture</main>')
			teardown.add(() => root.remove())
			const portfolio = createPortfolio({
				states: ['arrival', 'buttons-rest', 'files-empty', 'mail-screen'],
				variants: [{ name: 'light-390', width: 390, height: 844 }],
				variant: 'light-390',
				directory: '../tmp/captures/s5-composition-routing',
				scope,
				enabled: true,
			})
			teardown.add(async () => {
				for (const path of portfolio.paths) await commands.removeFile(path)
			})
			for (const state of ['mail-screen', 'arrival', 'files-empty', 'buttons-rest']) {
				requireValue(await portfolio.place(state, root))
			}
			expect(portfolio.placements).toEqual([
				'mail-screen',
				'arrival',
				'files-empty',
				'buttons-rest',
			])
			expect(portfolio.paths.map((path) => path.replaceAll('\\', '/'))).toEqual([
				expect.stringContaining('/s5-composition-routing/pages/mail-screen--light-390.png'),
				expect.stringContaining('/s5-composition-routing/shell/arrival--light-390.png'),
				expect.stringContaining('/s5-composition-routing/examples/files-empty--light-390.png'),
				expect.stringContaining('/s5-composition-routing/reference/buttons-rest--light-390.png'),
			])
		})
		it('emits only the requested state while observing suppressed states and preserving installed guards', async () => {
			const root = render('<main>Projected capture fixture</main>')
			teardown.add(() => root.remove())
			const log: CapturePlacement[] = []
			const portfolio = capture.createRecordedPortfolio(
				createPortfolio({
					states: ['mail-screen', 'mail-reader', 'buttons-rest'],
					variants: [
						{ name: 'light-390', width: 390, height: 844 },
						{ name: 'dark-1280', width: 1280, height: 800 },
					],
					variant: 'light-390',
					directory: '../tmp/captures/s5-composition-projection',
					scope,
					enabled: true,
					state: 'mail-reader',
				}),
				log,
			)
			teardown.add(async () => {
				for (const path of portfolio.paths) await commands.removeFile(path)
			})
			expect(await portfolio.place('mail-screen', root)).toBeUndefined()
			const path = requireValue(await portfolio.place('mail-reader', root))
			expect(await portfolio.place('buttons-rest', root)).toBeUndefined()
			expect(log).toEqual([
				{ state: 'mail-screen', portfolio, variant: 'light-390' },
				{ state: 'mail-reader', portfolio, variant: 'light-390' },
				{ state: 'buttons-rest', portfolio, variant: 'light-390' },
			])
			expect(portfolio.placements).toEqual(['mail-reader'])
			expect(portfolio.paths).toEqual([path])
			expect(path.replaceAll('\\', '/')).toContain(
				'/s5-composition-projection/pages/mail-reader--light-390.png',
			)
			expect([...portfolio.files].sort()).toEqual([
				'pages/mail-reader--dark-1280.png',
				'pages/mail-reader--light-390.png',
				'pages/mail-screen--dark-1280.png',
				'pages/mail-screen--light-390.png',
				'reference/buttons-rest--dark-1280.png',
				'reference/buttons-rest--light-390.png',
			])
			await expect(portfolio.place('mail-screen', root)).rejects.toThrow('already placed')
			await expect(portfolio.place('mail-reader', root)).rejects.toThrow('already placed')
			await expect(portfolio.place('mail-missing', root)).rejects.toThrow('not registered')
			expect(log.map(({ state }) => state)).toEqual(['mail-screen', 'mail-reader', 'buttons-rest'])
			expect(portfolio.observed).toEqual(['mail-screen', 'mail-reader', 'buttons-rest'])
		})
		it('keeps a requested state disabled and refuses unknown requests and empty-registry placements', async () => {
			const unrequested = {
				states: ['mail-screen', 'buttons-rest'],
				variants: [{ name: 'light-390', width: 390, height: 844 }],
				variant: 'light-390',
				directory: '../tmp/captures/s5-composition-disabled',
				scope,
				enabled: false,
			}
			const options = { ...unrequested, state: 'mail-screen' }
			const portfolio = createPortfolio(options)
			expect(await portfolio.place('mail-screen')).toBeUndefined()
			expect(await portfolio.place('buttons-rest')).toBeUndefined()
			expect(portfolio.placements).toEqual([])
			expect(portfolio.paths).toEqual([])
			expect(portfolio.files).toEqual([
				'pages/mail-screen--light-390.png',
				'reference/buttons-rest--light-390.png',
			])
			expect(() => createPortfolio({ ...options, state: 'missing-screen' })).toThrow(
				'Capture state "missing-screen" is not registered',
			)
			expect(() => createPortfolio({ ...unrequested, states: ['missing-screen'] })).toThrow(
				'Unknown capture state: missing-screen',
			)
			const empty = createPortfolio({ ...unrequested, states: [] })
			expect(empty.files).toEqual([])
			await expect(empty.place('mail-screen')).rejects.toThrow('not registered')
		})
		it('routes the drawer to shell and accepts supplied Files auxiliary output variants', async () => {
			const drawer = createPortfolio({
				states: ['contents-first-focused'],
				variants: [{ name: 'light-390', width: 390, height: 844 }],
				variant: 'light-390',
				directory: '../tmp/captures/s5-composition-drawer',
				scope,
				enabled: false,
			})
			expect(drawer.files).toEqual(['shell/contents-first-focused--light-390.png'])
			expect(await drawer.place('contents-first-focused')).toBeUndefined()
			for (const variant of ['light-320', 'dark-320']) {
				const auxiliary = createPortfolio({
					states: ['files-reading'],
					variants: [{ name: variant, width: 320, height: 844 }],
					variant,
					directory: '../tmp/captures/s5-composition-auxiliary',
					scope,
					enabled: false,
					state: 'files-reading',
				})
				expect(auxiliary.files).toEqual([`examples/files-reading--${variant}.png`])
				expect(await auxiliary.place('files-reading')).toBeUndefined()
			}
		})
	})

	describe('capture source attribution', () => {
		it('attributes controllers and every registered Reference section with or without a fragment', () => {
			const sources: CaptureSourceOptions = {
				fragments: Object.keys(FRAGMENTS),
				pages: Object.keys(PAGE_FRAGMENTS),
				examples: capture.EXAMPLE_SOURCES,
				shared: capture.CAPTURE_SHARED,
				tests: capture.CAPTURE_TESTS,
			}
			expect(Object.keys(capture.EXAMPLE_SOURCES).sort()).toEqual(
				EXAMPLE_SECTIONS.map(({ id }) => id).sort(),
			)
			expect(Object.keys(capture.PAGE_SOURCES).sort()).toEqual(
				PAGE_SECTIONS.map(({ id }) => id).sort(),
			)
			expect(Object.keys(PAGE_FRAGMENTS).sort()).toEqual(PAGE_SECTIONS.map(({ id }) => id).sort())
			expect(
				EXAMPLE_SECTIONS.map(
					({ id }) => capture.resolveCaptureSources(GROUPS, `examples:${id}`, sources).own,
				),
			).toEqual([
				['app/browser/Board.ts'],
				[
					'app/browser/Settings.ts',
					'app/browser/Preferences.ts',
					'app/browser/sections/settings.html',
				],
				['app/browser/Records.ts'],
				['app/browser/Prices.ts'],
				['app/browser/Files.ts'],
				['app/browser/Documents.ts', 'app/browser/sections/workspace.html'],
			])
			expect(
				PAGE_SECTIONS.map(
					({ id }) => capture.resolveCaptureSources(GROUPS, `pages:${id}`, sources).own,
				),
			).toEqual([
				['app/browser/pages/dispatch.html', 'app/browser/Dispatch.ts'],
				['app/browser/pages/mail.html', 'app/browser/Mail.ts'],
				['app/browser/pages/accounts.html', 'app/browser/Accounts.ts'],
				['app/browser/pages/launch.html', 'app/browser/Launch.ts'],
				['app/browser/pages/sign-in.html', 'app/browser/Access.ts'],
				['app/browser/pages/article.html', 'app/browser/Article.ts'],
			])
			for (const section of SECTIONS) {
				expect(
					capture.resolveCaptureSources(GROUPS, `reference:${section.group}:${section.id}`, sources)
						.own,
				).toEqual(
					Object.hasOwn(FRAGMENTS, section.id) ? [`app/browser/sections/${section.id}.html`] : [],
				)
			}
			expect(SECTIONS.find(({ id }) => id === 'grid')).toMatchObject({
				id: 'grid',
				group: 'layout',
			})
			expect(sources.fragments).not.toContain('grid')
			expect(capture.resolveCaptureSources(GROUPS, 'reference:layout:grid', sources)).toEqual({
				own: [],
				shared: capture.CAPTURE_SHARED,
				tests: capture.CAPTURE_TESTS,
			})
			expect(capture.resolveCaptureSources(GROUPS, 'shell:overview', sources).own).toEqual([])
			expect(capture.resolveCaptureSources(GROUPS, 'shell:contents', sources).own).toEqual([])
			expect(sources.fragments).not.toContain('settings')
			expect(sources.fragments).not.toContain('workspace')
		})
		it('keeps shared product patterns separate from conservative registry and lookup test inputs', () => {
			expect(capture.CAPTURE_SHARED).toEqual([
				'src/**',
				'dist/src/bootstrap/index.css',
				'dist/src/styles/index.css',
				'dist/src/styles/themes/index.css',
				'app/core/**',
				'app/browser/constants.ts',
				'app/browser/errors.ts',
				'app/browser/factories.ts',
				'app/browser/helpers.ts',
				'app/browser/templates.ts',
				'app/browser/types.ts',
				'app/browser/validators.ts',
				'app/browser/Showcase.ts',
				'app/browser/Reference.ts',
				'app/browser/main.ts',
				'app/browser/index.ts',
				'app/browser/index.html',
				'app/browser/sections/*.ts',
				'vite.config.ts',
				'configs/app/vite.journey.config.ts',
				'package-lock.json',
			])
			expect(capture.CAPTURE_TESTS).toEqual([
				'tests/app/browser/integration.test.ts',
				'tests/setup.ts',
				'tests/setupBrowser.ts',
			])
			const shared = ['app/browser/Reference.ts', 'app/browser/sections/*.ts']
			const tests = ['tests/setupBrowser.ts']
			const sources = capture.resolveCaptureSources(
				CAPTURE_GROUPS,
				'reference:components:buttons',
				{
					fragments: ['buttons'],
					pages: ['mail'],
					examples: { board: ['Board.ts'], settings: ['Settings.ts'], files: ['Files.ts'] },
					shared,
					tests,
				},
			)
			expect(sources).toEqual({
				own: ['app/browser/sections/buttons.html'],
				shared: ['app/browser/Reference.ts', 'app/browser/sections/*.ts'],
				tests: ['tests/setupBrowser.ts'],
			})
			expect(sources.shared).not.toBe(shared)
			expect(sources.tests).not.toBe(tests)
		})
		it('refuses unknown owners, missing page fragments and controllers, and example coverage mismatches', () => {
			const sources: CaptureSourceOptions = {
				fragments: ['buttons'],
				pages: ['mail'],
				examples: { board: ['Board.ts'], settings: ['Settings.ts'], files: ['Files.ts'] },
				shared: [],
				tests: [],
			}
			expect(() => capture.resolveCaptureSources(CAPTURE_GROUPS, 'pages:missing', sources)).toThrow(
				'Unknown capture source owner: pages:missing',
			)
			expect(() =>
				capture.resolveCaptureSources(CAPTURE_GROUPS, 'reference:components:missing', sources),
			).toThrow('Unknown capture source owner: reference:components:missing')
			expect(() =>
				capture.resolveCaptureSources(CAPTURE_GROUPS, 'pages:dispatch', sources),
			).toThrow('Missing capture sources for pages:dispatch')
			const added = CAPTURE_GROUPS.map((group) =>
				group.id === 'pages'
					? {
							...group,
							sections: [...group.sections, { id: 'inbox', title: 'Inbox', group: 'pages' }],
						}
					: group,
			)
			expect(() =>
				capture.resolveCaptureSources(added, 'pages:inbox', { ...sources, pages: ['inbox'] }),
			).toThrow('Missing capture sources for pages:inbox')
			expect(() =>
				capture.resolveCaptureSources(CAPTURE_GROUPS, 'examples:board', {
					...sources,
					examples: { board: ['Board.ts'], settings: ['Settings.ts'] },
				}),
			).toThrow('missing files')
			expect(() =>
				capture.resolveCaptureSources(CAPTURE_GROUPS, 'examples:board', {
					...sources,
					examples: { ...sources.examples, orphan: ['Orphan.ts'] },
				}),
			).toThrow('stray orphan')
			expect(() =>
				capture.resolveCaptureSources(CAPTURE_GROUPS, 'examples:files', {
					...sources,
					examples: { ...sources.examples, files: [] },
				}),
			).toThrow('missing files')
		})
	})

	describe('capture run records', () => {
		const rules = capture.buildCaptureRules(CAPTURE_GROUPS, capture.CAPTURE_SOURCES)
		const scope = capture.buildCaptureScope(CAPTURE_GROUPS)
		it('retains filtered and ineligible declarations while recording a capture-free journey', async () => {
			const observed: CapturePlacement[] = []
			const portfolio = capture.createRecordedPortfolio(
				createPortfolio({
					states: ['mail-screen', 'mail-reader', 'buttons-rest'],
					variants: [{ name: 'light-390', width: 390, height: 844 }],
					variant: 'light-390',
					directory: '../tmp/captures/s5-record-journey',
					scope,
					enabled: false,
				}),
				observed,
			)
			await portfolio.place('mail-screen')
			await portfolio.view('mail-reader')
			const registry = buildCaptureDestinations(capture.CAPTURE_RECORD_CASES, rules, {
				project: 'journey:light-390',
				portfolios: [
					{
						portfolio: 'states',
						states: ['mail-screen', 'mail-reader', 'buttons-rest'],
						variant: 'light-390',
						directory: 'tmp/captures/states',
						scoped: true,
					},
				],
			})
			const options: CaptureRunOptions = {
				cases: capture.CAPTURE_RECORD_CASES,
				registry,
				observed: observed.map(({ state }) => state),
				emitted: capture.collectCaptureEmissions(observed),
				variant: 'light-390',
				time: '2026-10-25T00:00:00.000Z',
			}
			const record = buildCaptureRun(options)
			expect(record.version).toBe(2)
			expect(record.complete).toBe(false)
			expect(record.reference).toBe(false)
			expect(record).not.toHaveProperty('identity')
			expect(record).not.toHaveProperty('request')
			expect(record.declarations).toEqual([
				{
					case: 'Fixture Mail',
					owner: 'pages:mail',
					states: ['mail-screen', 'mail-reader'],
					variant: 'light-390',
					eligible: true,
				},
				{
					case: 'Fixture Buttons',
					owner: 'reference:components:buttons',
					states: ['buttons-rest'],
					variant: 'light-390',
					eligible: true,
				},
				{
					case: 'Fixture Files',
					owner: 'examples:files',
					states: ['files-empty'],
					variant: 'light-390',
					eligible: false,
				},
			])
			expect(record.registry.map(({ state }) => state)).toEqual([
				'mail-screen',
				'mail-reader',
				'buttons-rest',
			])
			expect(record.passed).toEqual(['Fixture Mail'])
			expect(record.observed).toEqual(['mail-screen', 'mail-reader'])
			expect(record.entries).toEqual([])
			const request: CaptureRequest = {
				version: CAPTURE_VERSION,
				id: 'journey-record-fixture',
				stage: 'narrow',
				config: 'configs/app/vite.journey.config.ts',
				pid: 123,
				command: 'journey',
				selector: 'pages:mail',
				variants: ['light-390'],
				args: [],
			}
			const requested = buildCaptureRun({ ...options, request })
			expect(requested.version).toBe(2)
			expect(requested.request).toEqual(request)
			expect(requested.entries).toEqual([])
			const empty = buildCaptureRun({
				...options,
				observed: [],
				cases: capture.CAPTURE_RECORD_CASES.map(({ result: _result, ...entry }) => entry),
			})
			expect(empty.registry).toEqual(registry)
			expect(empty.declarations).toEqual(record.declarations)
			expect(empty.passed).toEqual([])
			expect(empty.observed).toEqual([])
			expect(empty.entries).toEqual([])
			expect(empty.complete).toBe(false)
			expect(
				capture.readCaptureName(
					'C:\\portfolio\\pages\\mail-screen--light-390.png',
					'C:\\portfolio',
				),
			).toBe('pages/mail-screen--light-390.png')
			expect(() => capture.readCaptureName('C:/other/mail-screen.png', 'C:/portfolio')).toThrow(
				'outside its portfolio',
			)
		})
		it('binds identity to singleton entries while retaining the declaring flow observations', async () => {
			const observed: CapturePlacement[] = []
			const root = render('<main>Run record fixture</main>')
			teardown.add(() => root.remove())
			const portfolio = capture.createRecordedPortfolio(
				createPortfolio({
					states: ['mail-screen', 'mail-reader', 'buttons-rest'],
					variants: [{ name: 'light-390', width: 390, height: 844 }],
					variant: 'light-390',
					directory: '../tmp/captures/s5-record-projection',
					scope,
					enabled: true,
					state: 'mail-reader',
				}),
				observed,
			)
			teardown.add(async () => {
				for (const path of portfolio.paths) await commands.removeFile(path)
			})
			await portfolio.place('mail-screen', root)
			const path = requireValue(await portfolio.place('mail-reader', root))
			const emitted = capture.collectCaptureEmissions(observed)
			expect(emitted).toEqual([['mail-reader', path]])
			const registry = buildCaptureDestinations(capture.CAPTURE_RECORD_CASES, rules, {
				project: 'journey:light-390',
				portfolios: [
					{
						portfolio: 'states',
						states: ['mail-screen', 'mail-reader', 'buttons-rest'],
						variant: 'light-390',
						directory: 'tmp/captures/s5-record-projection',
						scoped: true,
					},
				],
			})
			const request: CaptureRequest = {
				version: CAPTURE_VERSION,
				id: 'record-fixture',
				stage: 'narrow',
				config: 'configs/app/vite.journey.config.ts',
				pid: 123,
				command: 'capture',
				selector: 'pages:mail',
				state: 'mail-reader',
				variants: ['light-390'],
				args: [],
			}
			const record = buildCaptureRun({
				cases: capture.CAPTURE_RECORD_CASES,
				registry,
				observed: observed.map(({ state }) => state),
				emitted,
				variant: 'light-390',
				time: '2026-10-25T00:00:00.000Z',
				request,
			})
			expect(record.version).toBe(2)
			expect(record.identity).toEqual({
				id: 'record-fixture',
				stage: 'narrow',
				config: 'configs/app/vite.journey.config.ts',
				pid: 123,
			})
			expect(record.request).toEqual(request)
			expect(record.observed).toEqual(['mail-screen', 'mail-reader'])
			expect(record.entries).toEqual([
				{ ...requireValue(registry.find(({ state }) => state === 'mail-reader')), duration: 12 },
			])
			expect(record.registry.map(({ state }) => state)).toContain('buttons-rest')
		})
		it('maps Files output to its supplied producing project and refuses overlapping portfolio mappings', () => {
			const cases = [
				{
					name: 'Files auxiliary',
					mode: 'run',
					tags: [],
					meta: { owner: 'examples:files', states: ['files-reading'], variant: 'dark-1280' },
				},
			]
			const files = capture.buildCaptureRules(CAPTURE_GROUPS, {
				fragments: [],
				pages: [],
				examples: { board: ['Board.ts'], settings: ['Settings.ts'], files: ['Files.ts'] },
				shared: [],
				tests: ['tests/setupBrowser.ts'],
			})
			const portfolios = [
				{
					portfolio: 'files-focused',
					states: ['files-reading'],
					variant: 'dark-320',
					directory: 'tmp/captures/files-focused',
					scoped: false,
				},
			]
			expect(
				buildCaptureDestinations(cases, files, { project: 'journey:dark-1280', portfolios }),
			).toEqual([
				{
					portfolio: 'files-focused',
					state: 'files-reading',
					scope: 'examples',
					part: 'files',
					variant: 'dark-320',
					project: 'journey:dark-1280',
					file: 'tmp/captures/files-focused/files-reading--dark-320.png',
					case: 'Files auxiliary',
					sources: { own: ['Files.ts'], shared: [], tests: ['tests/setupBrowser.ts'] },
				},
			])
			expect(() =>
				buildCaptureDestinations(cases, files, { project: 'journey:dark-1280', portfolios: [] }),
			).toThrow('needs exactly one portfolio mapping')
			expect(() =>
				buildCaptureDestinations(cases, files, {
					project: 'journey:dark-1280',
					portfolios: [...portfolios, ...portfolios],
				}),
			).toThrow('needs exactly one portfolio mapping')
		})
	})

	describe('capture packed screens', () => {
		it('keeps workflow names and the complete journal expectation independently declared', () => {
			expect(capture.WORKING_EXAMPLES.map(({ id, name }) => [id, name])).toEqual([
				['board', 'showcase journeys moves the Board session card through both stages'],
				[
					'settings',
					'showcase transport rejects invalid Settings preferences and restores its saved device values',
				],
				[
					'records',
					'showcase journeys preserves the Records selection, reviews, undoes, and clears an empty filter',
				],
			])
			expect(capture.WORKING_EXAMPLES.flatMap(({ steps }) => steps)).toEqual([
				['move', 'Next stage Review navigation labels'],
				['move', 'Next stage Review navigation labels'],
				['observe', 'Board accessibility'],
				['observe', 'Board focus order'],
				['refuse', 'Save invalid workspace preferences'],
				['observe', 'Settings invalid accessibility'],
				['observe', 'Settings invalid focus order'],
				['save', 'Workspace preferences'],
				['observe', 'Settings accessibility'],
				['observe', 'Settings focus order'],
				['restore', 'Workspace preferences after remount'],
				['select', 'Select Navigation labels'],
				['page', 'Records Next'],
				['select', 'Select Theme contrast'],
				['review', 'Mark reviewed'],
				['observe', 'Reviewed Records page 2'],
				['observe', 'Reviewed Records page 1'],
				['undo', 'Undo'],
				['observe', 'Restored Records page 1'],
				['observe', 'Restored Records page 2'],
				['observe', 'Records empty accessibility'],
				['observe', 'Records empty focus order'],
				['filter', 'Find by title: no such sample'],
				['clear', 'Clear'],
				['observe', 'Records accessibility'],
				['observe', 'Records focus order'],
			])
			for (const entry of capture.WORKING_EXAMPLES) expect(entry.steps).not.toHaveLength(0)
		})

		it('keeps the declared picks and resolves their titles from the registry', () => {
			expect(capture).toHaveProperty('buildPackedScreens')
			expect(capture.buildPackedScreens(GROUPS).map(({ id }) => id)).toEqual([
				'overview',
				'board',
				'dispatch',
				'settings',
				'themes',
				'splitter',
				'keycaps',
				'flush-controls',
				'details',
			])
			expect(capture.buildPackedScreens(GROUPS).map(({ title }) => title)).toEqual([
				'Overview',
				'Board',
				'Dispatch',
				'Settings',
				'Themes',
				'Splitter',
				'Keycaps',
				'Flush controls',
				'Details',
			])
		})
		it('keeps a picked section when its fixture group changes', () => {
			expect(capture).toHaveProperty('buildPackedScreens')
			const moved = CAPTURE_GROUPS.map((group) => ({
				...group,
				id: group.id === 'layout' ? 'structure' : group.id,
				sections: group.sections.map((section) => ({
					...section,
					group: section.group === 'layout' ? 'structure' : section.group,
					title: section.id === 'splitter' ? 'Moved splitter' : section.title,
				})),
			}))
			expect(capture.buildPackedScreens(moved).find(({ id }) => id === 'splitter')).toEqual({
				id: 'splitter',
				title: 'Moved splitter',
				area: 'Reference',
				state: 'splitter-one-half',
			})
			expect(resolveCapturePart(moved, 'splitter-one-half')).toBe('reference:structure:splitter')
		})
	})

	describe('capture component owners', () => {
		it('resolves every component table section and preserves width-family ownership', () => {
			for (const row of COMPONENT_TABLES) {
				expect(row).toHaveProperty('section')
				expect(resolveCapturePart(GROUPS, row.section)).toBe(`reference:components:${row.section}`)
			}
			expect(
				COMPONENT_TABLES.filter(({ family }) => family.startsWith('navbar-')).map(
					({ section }) => section,
				),
			).toEqual(['navbar', 'navbar'])
			expect(
				COMPONENT_TABLES.filter(({ family }) => family.startsWith('responsive-offcanvas-')).map(
					({ section }) => section,
				),
			).toEqual(['offcanvas', 'offcanvas'])
		})
	})

	describe('capture assignment', () => {
		it('assigns frame exceptions before matching a destination prefix', () => {
			expect(resolveCapturePart(CAPTURE_GROUPS, 'modal-entry-closed')).toBe(
				'reference:getting-started:javascript',
			)
		})
		it('assigns the overlay frame to Tooltips', () => {
			expect(resolveCapturePart(CAPTURE_GROUPS, 'overlay-screen')).toBe(
				'reference:components:tooltips',
			)
		})
		it('assigns the reference anchor frame to Buttons', () => {
			expect(resolveCapturePart(CAPTURE_GROUPS, 'reference-anchor')).toBe(
				'reference:components:buttons',
			)
		})
		it('matches the longest destination prefix and refuses an unknown state', () => {
			expect(resolveCapturePart(CAPTURE_GROUPS, 'remote-suggestions-loading')).toBe(
				'reference:search-selection:remote-suggestions',
			)
			expect(resolveCapturePart(CAPTURE_GROUPS, 'contents-first-focused')).toBe('shell:contents')
			expect(resolveCapturePart(CAPTURE_GROUPS, 'files-reading')).toBe('examples:files')
			expect(resolveCapturePart(CAPTURE_GROUPS, 'file-drop-over')).toBe('reference:forms:file-drop')
			expect(() => resolveCapturePart(CAPTURE_GROUPS, 'nothing-here')).toThrow('nothing-here')
		})
	})

	it('releases a touch-started drag and a held native mouse drag', async () => {
		const { root, item, grip } = renderTouchGroup()
		document.body.append(root)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const ends = createRecorder<readonly [Event]>()
		root.addEventListener('end.vn.drag', ends.handler)
		const nativeStarts = createRecorder<readonly [DragEvent]>()
		const nativeEnds = createRecorder<readonly [DragEvent]>()
		grip.addEventListener('dragstart', nativeStarts.handler)
		grip.addEventListener('dragend', nativeEnds.handler)
		try {
			await startTouchDrag(grip)
			expect(item.hasAttribute('data-vn-dragging')).toBe(true)
			expect(ends.count).toBe(0)
			await releaseTouchDrag()
			await waitForCondition('touch cleanup ends the drag', () => ends.count === 1)
			expect(root.querySelector('[data-vn-dragging], [data-vn-over], [data-vn-insert]')).toBeNull()
			expect(matchMedia('(pointer: coarse)').matches).toBe(false)
			scope.destroy()
			await startNativeDrag(grip)
			await waitForCondition('the native mouse drag starts', () => nativeStarts.count === 1)
			expect(nativeStarts.calls[0]?.[0].isTrusted).toBe(true)
			expect(nativeEnds.count).toBe(0)
			await releaseTouchDrag()
			await waitForCondition('cleanup releases the native mouse drag', () => nativeEnds.count === 1)
			expect(nativeEnds.calls[0]?.[0].isTrusted).toBe(true)
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			root.remove()
		}
	})

	it('creates explicit caller-owned documents for form and table adapter proofs', () => {
		const form = createAdapterFormDocument()
		const root = render(
			'<table><thead><tr><th>Name</th><th>Count</th></tr></thead><tbody><tr><td>B</td><td>2</td></tr><tr><td>A</td><td>1</td></tr></tbody></table>',
		)
		const host = requireValue(root.querySelector('table'))
		const table = createAdapterTableDocument(host, ['text', 'number'])
		try {
			expect(form.baseline).toEqual({ title: 'Dispatch' })
			expect(form.dirty).toBe(false)
			expect(readTable(host).rows).toEqual([
				{ id: 'row-0', '0': 'B', '1': 2 },
				{ id: 'row-1', '0': 'A', '1': 1 },
			])
			expect(table.rows.rows()).toEqual(readTable(host).rows)
			expect(host.querySelector('button[data-table-sort]')).toBeNull()
		} finally {
			form.destroy()
			table.destroy()
		}
	})

	it('names the pane of a tab content that holds each element, in the order given, and leaves out an outsider', () => {
		const root = render(
			'<div class="tab-content"><div><button>Rest</button></div><div><span><button>Failure</button></span><a href="#top">Link</a></div></div><button>Outside</button>',
		)
		try {
			const content = requireValue(root.querySelector('.tab-content'))
			const buttons = Array.from(root.querySelectorAll('button'))
			const names = ['rest', 'failure']
			expect(readPaneNames(content, buttons, names)).toEqual(['rest', 'failure'])
			// The order given rules, not the document order.
			expect(readPaneNames(content, [...buttons].reverse(), names)).toEqual(['failure', 'rest'])
			expect(readPaneNames(content, Array.from(root.querySelectorAll('a')), names)).toEqual([
				'failure',
			])
			expect(readPaneNames(content, [], names)).toEqual([])
			// Control: a pane without a name is refused rather than named by position.
			expect(() => readPaneNames(content, buttons, ['rest'])).toThrow(
				'A pane that holds an element has no name',
			)
		} finally {
			root.remove()
		}
	})

	describe('tree fixture', () => {
		it('mounts flat preorder rows with a lazy parent and returns their authored identity', () => {
			const { host, nodes } = renderTreeFixture()
			try {
				expect(host.isConnected).toBe(true)
				expect(host.getAttribute('role')).toBe('tree')
				expect([...host.children]).toEqual(nodes)
				expect(nodes.map((node) => node.getAttribute('aria-level'))).toEqual([
					'1',
					'2',
					'3',
					'2',
					'1',
					'2',
					'1',
				])
				expect(nodes.at(-1)?.hasAttribute('data-vn-lazy')).toBe(true)
				expect(host.querySelector('[role="treeitem"] [role="treeitem"]')).toBeNull()
			} finally {
				host.remove()
			}
		})
	})

	describe('preference fixtures', () => {
		it('writes native records and holds a transaction until explicitly released', async () => {
			const name = `preference-fixture-${crypto.randomUUID()}`
			await writePreferenceFixture(name, { id: 'workspace', value: 7 })
			const block = await holdPreferenceFixture(name)
			const connection = await openPreferenceFixture(name)
			try {
				const pending = new Promise<unknown>((resolve, reject) => {
					const request = connection
						.transaction('preferences')
						.objectStore('preferences')
						.get('workspace')
					request.addEventListener('success', () => resolve(request.result))
					request.addEventListener('error', () => reject(request.error))
				})
				block.release()
				await block.done
				expect(await pending).toEqual({ id: 'workspace', value: 7 })
			} finally {
				block.release()
				await block.done
				connection.close()
				await removeDatabase(name)
			}
		})
	})

	describe('drag reaction fixture', () => {
		beforeAll(() => {
			if (!customElements.get('vn-drag-reaction'))
				customElements.define('vn-drag-reaction', DragReaction)
		})

		it('reports real connection and state-preserving custom-element movement from the drag reaction fixture', () => {
			const root = document.createElement('div')
			const reaction = document.createElement('vn-drag-reaction')
			const sibling = document.createElement('span')
			const events = createRecorder<readonly [Event]>()
			reaction.addEventListener('reaction', events.handler)
			document.body.append(root)
			try {
				root.append(reaction, sibling)
				expect(events.count).toBe(1)
				root.moveBefore(reaction, null)
				expect(events.count).toBe(2)
				expect(events.calls.map(([event]) => event.target)).toEqual([reaction, reaction])
			} finally {
				root.remove()
			}
		})
	})

	it('renders drag reaction hosts and reports only removal of existing paint attributes', () => {
		const root = renderDragReactions(true)
		const source = requireValue(root.querySelector('#packing-queue'))
		const first = requireValue(source.firstElementChild)
		const events = createRecorder<readonly [Event]>()
		first.addEventListener('cleanup', events.handler)
		document.body.append(root)
		try {
			expect(source).toBeInstanceOf(DragReaction)
			expect(Array.from(source.children).every((child) => child instanceof DragReaction)).toBe(true)
			expect(Array.from(source.children, (child) => child.getAttribute('data-vn-key'))).toEqual([
				'Desk lamp',
				'Trail boots',
				'Gift wrap',
			])
			for (const name of ['data-vn-dragging', 'data-vn-over', 'data-vn-insert']) {
				first.setAttribute(name, '')
				first.setAttribute(name, 'active')
				first.removeAttribute(name)
				first.removeAttribute(name)
			}
			expect(
				events.calls.map(([event]) => (event instanceof CustomEvent ? event.detail : undefined)),
			).toEqual(['data-vn-dragging', 'data-vn-over', 'data-vn-insert'])
			expect(first.querySelector('button[command="--last"]')).not.toBeNull()
		} finally {
			root.remove()
		}
	})

	it('renders optional stable keys on direct drag fixture children without changing the keyless fixture', () => {
		const keyed = renderDragGroup(undefined, '', true)
		const plain = renderDragGroup()
		try {
			expect(
				Array.from(keyed.querySelectorAll('[data-vn-key]'), (element) =>
					element.getAttribute('data-vn-key'),
				),
			).toEqual(['Desk lamp', 'Trail boots', 'Gift wrap', 'Garden hose', 'Book bundle'])
			expect(plain.querySelector('[data-vn-key]')).toBeNull()
			expect(keyed.querySelectorAll('[draggable="true"]')).toHaveLength(5)
			expect(keyed.querySelectorAll('button[command="--first"]')).toHaveLength(5)
			expect(keyed.querySelectorAll('button[command="--last"]')).toHaveLength(5)
		} finally {
			keyed.remove()
			plain.remove()
		}
	})

	describe('scrollspy delivery witness', () => {
		it('waits for each realm at initial, changed, and unchanged intersections', async () => {
			const fixture = buildScrollspy()
			const oracle = await createOracle({ plugin: 'ScrollSpy', markup: fixture.markup })
			oracle.frame.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;border:0'
			document.body.append(fixture.element)
			try {
				for (const spy of [
					requireValue(oracle.root.querySelector<HTMLElement>('#spy')),
					fixture.spy,
				]) {
					const realm = requireValue(spy.ownerDocument.defaultView)
					const readings = createRecorder<readonly [readonly IntersectionObserverEntry[]]>()
					const observer = new realm.IntersectionObserver(readings.handler, {
						root: spy,
						rootMargin: '0px 0px -25%',
						threshold: [0.1, 0.5, 1],
					})
					try {
						for (const id of ['first', 'second', 'café'])
							observer.observe(requireValue(spy.querySelector(`[id="${id}"]`)))
						await settleScrollspy(spy)
						expect(
							readings.calls.flatMap(([entries]) => entries.map((entry) => entry.target.id)),
						).toEqual(['first', 'second', 'café'])
						spy.scrollTo({ top: 420, behavior: 'instant' })
						await settleScrollspy(spy)
						expect(
							readings.calls
								.at(-1)?.[0]
								.some((entry) => entry.target.id === 'second' && entry.isIntersecting),
						).toBe(true)
						const count = readings.count
						spy.scrollTo({ top: 430, behavior: 'instant' })
						await settleScrollspy(spy)
						expect(readings.count).toBe(count)
					} finally {
						observer.disconnect()
					}
				}
			} finally {
				oracle.destroy()
				fixture.element.remove()
			}
		})
	})

	describe('consumer plugin recorder', () => {
		it.each([
			CLASS_NAMES.bootstrap.components.tooltip.base,
			CLASS_NAMES.bootstrap.components.popover.base,
		])('reads stray %s panels without the owned panel or nested specimens', (base) => {
			const stray = document.createElement('div')
			const owned = document.createElement('div')
			const main = document.createElement('main')
			const specimen = document.createElement('div')
			for (const element of [stray, owned, specimen]) element.classList.add(base)
			main.append(specimen)
			document.body.append(stray, owned, main)
			try {
				expect(readStrayTipPanels(owned)).toEqual([stray])
				expect(readStrayTipPanels(undefined)).toEqual([stray, owned])
				stray.remove()
				expect(readStrayTipPanels(owned)).toEqual([])
			} finally {
				stray.remove()
				owned.remove()
				main.remove()
			}
		})
		it('includes the composition proof in the authored browser proof population', () => {
			expect(BROWSER_PROOFS['./src/browser/integration.test.ts']).toContain(
				"describe('browser composition'",
			)
			expect(BROWSER_PROOFS['./src/browser/Veneer.test.ts']).toContain(
				"describe('engine contexts and routing'",
			)
		})
		it('reads computed author anchors and independently anchored geometry', () => {
			const root = render(
				'<button style="position:fixed;left:120px;top:180px;width:100px;height:40px;anchor-name:--reader-author, --reader-owned">Host</button><div style="position:fixed;position-anchor:--reader-author;left:anchor(left);top:anchor(bottom);width:10px;height:10px">Follower</div>',
			)
			try {
				expect(
					readAnchorStylesheet(
						requireValue(root.querySelector('button')),
						requireValue(root.querySelector('div')),
						'--reader-owned',
					),
				).toEqual([
					{ path: 'reference', property: 'anchor', value: '--reader-author' },
					{ path: 'follower', property: 'position', value: '120,220' },
				])
			} finally {
				root.remove()
			}
		})
		it('narrows the replies of a protocol command without the provider types', () => {
			expect(readCDPField({ object: { objectId: 'node-1' } }, ['object', 'objectId'])).toBe(
				'node-1',
			)
			expect(readCDPField({ object: 'node-1' }, ['object', 'objectId'])).toBeUndefined()
			expect(readCDPField(undefined, ['searchId'])).toBeUndefined()
			const reply = { listeners: [{ type: 'mouseover' }, { type: 'click' }, { type: 'mouseover' }] }
			expect(countCDPListeners(reply, 'mouseover')).toBe(2)
			expect(countCDPListeners(reply, 'keydown')).toBe(0)
			expect(countCDPListeners({ listeners: 'none' }, 'mouseover')).toBe(0)
		})
		it('reads native listeners of several types on an element and on its owner document with a sentinel control', async () => {
			const root = render('<button>Host</button>')
			const host = requireValue(root.querySelector('button'))
			const controller = new AbortController()
			const type = `probe-${crypto.randomUUID()}`
			try {
				expect(await readEventListeners(host, ['click', type])).toEqual([0, 0])
				expect(await readEventListeners(host, [type], true)).toEqual([0])
				host.addEventListener('click', () => {}, { signal: controller.signal })
				host.addEventListener(type, () => {}, { signal: controller.signal })
				host.addEventListener(type, () => {}, { signal: controller.signal, capture: true })
				document.addEventListener(type, () => {}, { signal: controller.signal })
				expect(await readEventListeners(host, ['click', type])).toEqual([1, 2])
				expect(await readEventListeners(host, [type], true)).toEqual([1])
				controller.abort()
				expect(await readEventListeners(host, ['click', type])).toEqual([0, 0])
				expect(await readEventListeners(host, [type], true)).toEqual([0])
				expect(host.getAttributeNames()).toEqual([])
			} finally {
				controller.abort()
				root.remove()
			}
		})
		it('reads native listeners with a sentinel control and leaves the host as it found it', async () => {
			const root = render('<button>Host</button>')
			const host = requireValue(root.querySelector('button'))
			const controller = new AbortController()
			try {
				expect(await readTouchListeners(host)).toBe(0)
				host.addEventListener('mouseover', () => {}, { signal: controller.signal })
				expect(await readTouchListeners(host)).toBe(1)
				controller.abort()
				expect(await readTouchListeners(host)).toBe(0)
				expect(host.getAttributeNames()).toEqual([])
			} finally {
				controller.abort()
				root.remove()
			}
		})
		it('constructs a real registered family and rejects an unknown family', () => {
			const host = build('button')
			const hook = createRecorder<readonly [Event]>()
			const component = buildConflict('button', host, hook.handler)
			try {
				expect(new VeneerRegistry(document).component(createBootstrapButtonPlugin(), host)).toBe(
					component,
				)
				host.dispatchEvent(new Event('toggle.vn.button'))
				expect(hook.count).toBe(1)
				expect(() => buildConflict('unknown', host, hook.handler)).toThrow('Unknown family unknown')
			} finally {
				component.destroy()
			}
			expect(
				new VeneerRegistry(document).component(createBootstrapButtonPlugin(), host),
			).toBeUndefined()
		})
		it('forwards the originating registry through the consumer plugin fixture', () => {
			const registry = new VeneerRegistry(document)
			const host = build('button')
			const fixture = buildEnginePlugin({
				create: (element, context, originating) => {
					expect(originating).toBe(registry)
					expect(context.admits(element)).toBe(true)
					return buildComponentLifetime(element)
				},
			})
			try {
				const component = fixture.plugin.create(host, registry)
				expect(registry.component(fixture.plugin, host)).toBe(component)
			} finally {
				registry.component(fixture.plugin, host)?.destroy()
			}
		})
		it('records creation, typed dispatch, and clearing around a real DOM lifetime', () => {
			const fixture = buildEnginePlugin()
			const registry = new VeneerRegistry(document)
			const host = build('button')
			const component = fixture.plugin.create(host, registry)
			try {
				expect(fixture.creations.count).toBe(1)
				expect(fixture.plugin.is(component)).toBe(true)
				expect(registry.component(fixture.plugin, host)).toBe(component)
				requireValue(fixture.plugin.routes[0]).execute({ trigger: host, registry })
				expect(fixture.dispatches.calls[0]?.[0]).toBe(component)
				const event = new Event('mechanics-clear')
				fixture.plugin.clear?.execute(event, registry)
				expect(fixture.clears.calls[0]?.[0]).toBe(event)
				expect(fixture.clears.calls[0]?.[1].component(host)).toBe(component)
			} finally {
				component.destroy()
			}
			expect(registry.component(fixture.plugin, host)).toBeUndefined()
		})
	})

	describe('showcase mount', () => {
		it('declares document layout widths and visible pane discovery queries', () => {
			expect(DOCUMENT_WIDTHS).toEqual([1280, 390, 320])
			expect(PANE_TERMS).toEqual(['panes', 'resizable', 'collapsible'])
			expect(BOARD_INPUTS).toEqual(['mouse', 'touch', 'pen'])
			expect(Object.isFrozen(BOARD_INPUTS)).toBe(true)
			expect(Object.isFrozen(DOCUMENT_WIDTHS)).toBe(true)
			expect(Object.isFrozen(PANE_TERMS)).toBe(true)
		})
		it('follows hinted Contents links with unchanged titles and enters Files by region name', async () => {
			await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, false)
			await clickContents('Files')
			expect(location.hash).toBe('#files')
			expect(document.title).toBe('Files · Veneer showcase')
			expect(isRendered(page.getByRole('region', { name: 'Files', exact: true }).element())).toBe(
				true,
			)
			expect(readPerception('Files')).toContain('Add files')
			await clickContents('Form controls')
			expect(location.hash).toBe('#form-controls')
			expect(document.title).toBe('Form controls · Veneer showcase')
			expect(
				isRendered(page.getByRole('region', { name: 'Form controls', exact: true }).element()),
			).toBe(true)
			await enterShowcaseRegion('Files')
			expect(location.hash).toBe('#files')
			expect(document.title).toBe('Files · Veneer showcase')
			expect(readPerception('Files')).toContain('Add files')
			const region = page.getByRole('region', { name: 'Files', exact: true }).element()
			await enterShowcaseRegion('Files')
			expect(page.getByRole('region', { name: 'Files', exact: true }).element()).toBe(region)
		})

		it('enters a specimen through visible navigation and leaves an active region mounted', async () => {
			await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, false)
			expect(document.title).toBe('Overview · Veneer showcase')
			await enterShowcaseRegion('Board')
			expect(location.hash).toBe('#board')
			expect(document.title).toBe('Board · Veneer showcase')
			const board = page.getByRole('region', { name: 'Plan a release', exact: true }).element()
			expect(isRendered(board)).toBe(true)
			await enterShowcaseRegion('Board')
			expect(page.getByRole('region', { name: 'Plan a release', exact: true }).element()).toBe(
				board,
			)
			await enterShowcaseRegion('JavaScript')
			expect(location.hash).toBe('#javascript')
			const region = page.getByRole('region', { name: 'JavaScript', exact: true }).element()
			await enterShowcaseRegion('JavaScript')
			expect(page.getByRole('region', { name: 'JavaScript', exact: true }).element()).toBe(region)
			await enterShowcaseRegion('Form controls')
			expect(location.hash).toBe('#form-controls')
			expect(isRendered(region)).toBe(false)
		})

		it('compares reference inheritance and intrinsic geometry with the published sheets and detects a leak', async () => {
			await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, false)
			await clickContents('Form controls')
			const field = page.getByRole('textbox', { name: 'Email address', exact: true }).element()
			expect(await readReferenceIsolation(field)).toEqual([])
			// The leak is an unlayered rule over the shell root, the shape an app sheet would take.
			const leak = adoptSheet(
				'[data-workbench] #form-controls input { letter-spacing: 7px !important }',
			)
			try {
				expect(await readReferenceIsolation(field)).toContain('letter-spacing: 7px != normal')
			} finally {
				leak.release()
			}
			expect(await readReferenceIsolation(field)).toEqual([])
			expect(document.querySelector('iframe[title="Published sheet isolation"]')).toBeNull()
			await clickContents('Tables')
			const cell = requireValue(page.getByRole('cell').elements().find(isRendered))
			expect(await readReferenceIsolation(cell)).toEqual([])
			await clickContents('Buttons')
			const outline = page
				.getByRole('figure', { name: 'Outline variants', exact: true })
				.getByRole('button', { name: 'Secondary', exact: true })
				.element()
			expect(await readReferenceIsolation(outline)).toEqual([])
			const outlineLeak = adoptSheet(
				'[data-workbench] #buttons .btn-outline-secondary { letter-spacing: 7px !important }',
			)
			try {
				expect(await readReferenceIsolation(outline)).toContain('letter-spacing: 7px != normal')
			} finally {
				outlineLeak.release()
			}
			expect(await readReferenceIsolation(outline)).toEqual([])
		})

		it('opens Contents idempotently and folds it after a section pick', async () => {
			const original = { width: innerWidth, height: innerHeight }
			const href = location.href
			try {
				await page.viewport(390, 844)
				await buildShowcase()
				const summary = requireValue(
					document.querySelector('button[aria-controls="contents-panel"]'),
				)
				const panel = requireValue(document.getElementById('contents-panel'))
				await openContents()
				expect(readStates(summary)).toContain('expanded')
				expect(isRendered(requireValue(panel.querySelector('nav')))).toBe(true)
				await openContents()
				expect(readStates(summary)).toContain('expanded')
				await clickContents('Accordion')
				expect(location.hash).toBe('#accordion')
				expect(readStates(summary)).toContain('collapsed')
				expect(readStyle(panel, 'visibility')).toBe('hidden')
				expect(
					['show', 'showing', 'hiding'].filter((name) => panel.classList.contains(name)),
				).toEqual([])
				await expect(clickAccessibleWithin('Contents', 'link', 'Accordion')).rejects.toThrow(
					'Interactive target "Accordion" is not reachable inside "Contents"',
				)
				for (const name of ['Background', 'Float', 'Text']) {
					await clickContents(name)
					expect(location.hash).toBe(`#${name.toLowerCase()}`)
					expect(readStates(summary)).toContain('collapsed')
				}
				await page.viewport(1280, 800)
				await openContents()
				expect(isRendered(summary)).toBe(false)
				expect(readStates(summary)).toContain('collapsed')
				expect(isRendered(requireValue(panel.querySelector('nav')))).toBe(true)
			} finally {
				await parkPointer()
				history.replaceState(null, '', href)
				await page.viewport(original.width, original.height)
			}
		})
		it('reads the visible Contents and Go to destinations and opens Go to from its button', async () => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await page.viewport(1280, 800)
				await buildShowcase()
				// Every Contents group arrives collapsed, so no link reads until a person opens its group.
				expect(readOpenGroups()).toStrictEqual([])
				expect(readDestinations().contents).toStrictEqual([])
				// From lg the Contents rail renders only in the Reference area, which arrives collapsed too.
				await openContents()
				expect(readOpenGroups()).toStrictEqual([])
				const region = page.getByRole('region', { name: 'Contents', exact: true })
				await region.getByRole('treeitem', { name: 'Getting started', exact: true }).click()
				await region.getByRole('treeitem', { name: 'Components', exact: true }).click()
				await waitForCondition(
					'the two groups open',
					() => readOpenGroups().join() === 'getting-started,components',
					COMPONENT_WAIT,
				)
				const all = readDestinations()
				expect(Object.isFrozen(readOpenGroups())).toBe(true)
				expect(Object.isFrozen(all)).toBe(true)
				expect(Object.isFrozen(all.contents)).toBe(true)
				expect(Object.isFrozen(all.palette)).toBe(true)
				expect(all.contents).toEqual(expect.arrayContaining(['#javascript', '#accordion']))
				expect(all.contents).not.toContain('#files')
				expect(all.palette).toEqual(
					expect.arrayContaining([...all.contents, '#overview', '#files']),
				)
				await openGoTo(false)
				expect(document.activeElement?.id).toBe('go-to-input')
				await pressKeys('files')
				expect(readDestinations()).toStrictEqual({ contents: all.contents, palette: ['#files'] })
				await pressKeys('{Enter}')
				await waitForCondition(
					'Go to lands on Files',
					() => document.activeElement?.id === 'files-title',
					COMPONENT_WAIT,
				)
				// Control: the Recent copy of Files stays out of the reading, so Files counts once.
				await openGoTo(false)
				expect(document.querySelector('#go-to [data-vn-recent] [href="#files"]')).not.toBeNull()
				expect(readDestinations().palette).toStrictEqual(all.palette)
				await pressKeys('{Escape}')
				await waitForCondition(
					'Go to closes',
					() => !requireValue(document.getElementById('go-to')).classList.contains('show'),
					COMPONENT_WAIT,
				)
				// Control: a link inside a hidden element leaves the contents reading.
				const item = requireValue(
					document.querySelector('#contents-panel nav a[href="#accordion"]')?.parentElement,
				)
				item.hidden = true
				expect(readDestinations().contents).toStrictEqual(
					all.contents.filter((href) => href !== '#accordion'),
				)
				item.hidden = false
				// Control: below md the button is not rendered, so the button route refuses.
				await page.viewport(390, 844)
				await expect(openGoTo(false)).rejects.toThrow('Go to')
			} finally {
				await resetShowcase(original)
			}
		})

		it('prepares every journey mount at its declared viewport and color mode', async () => {
			const clicks = createRecorder<readonly [string]>()
			const controller = new AbortController()
			document.addEventListener(
				'click',
				(event) => {
					const button = event.target instanceof Element ? event.target.closest('button') : null
					if (button !== null) clicks.handler(readName(button))
				},
				{ signal: controller.signal },
			)
			try {
				const original = { width: innerWidth, height: innerHeight }
				try {
					localStorage.removeItem('veneer.workbench.theme')
					await buildJourney({ name: 'light-390', width: 390, height: 844 }, true)
					expect([innerWidth, innerHeight, readTheme()]).toEqual([390, 844, 'light'])
					expect(clicks.calls).toEqual([])
					await buildJourney({ name: 'dark-390', width: 390, height: 844 }, true)
					expect([innerWidth, innerHeight, readTheme()]).toEqual([390, 844, 'dark'])
					expect(clicks.calls).toEqual([['Dark']])
					await buildJourney({ name: 'dark-390', width: 390, height: 844 }, true)
					expect(readTheme()).toBe('dark')
					expect(clicks.calls).toEqual([['Dark']])
					await buildJourney({ name: 'dark-390', width: 390, height: 844 }, true, {}, true)
					expect(clicks.calls).toEqual([['Dark'], ['Dark']])
					await page.viewport(800, 600)
					await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, true)
					expect([innerWidth, innerHeight, readTheme()]).toEqual([1280, 800, 'light'])
					expect(clicks.calls).toEqual([['Dark'], ['Dark'], ['Light']])
				} finally {
					await page.viewport(original.width, original.height)
				}
			} finally {
				controller.abort()
				localStorage.removeItem('veneer.workbench.theme')
				await parkPointer()
			}
		})

		it.each([false, true])('declares motion %s before mounting the engine page', async (motion) => {
			// The suite hook destroys the showcase, releases the media stage, and parks the pointer.
			await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, motion)
			expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(!motion)
			createVeneer(requireValue(document.querySelector<HTMLElement>('[data-workbench]')))
			await clickContents('Collapse')
			const button = page.getByRole('button', { name: 'Depot hours', exact: true }).element()
			const panel = requireValue(
				document.getElementById(requireValue(button.getAttribute('aria-controls'))),
			)
			await clickAccessible('button', 'Depot hours')
			expect(
				panel
					.getAnimations()
					.some(
						(animation) => animation instanceof CSSTransition && animation.playState === 'running',
					),
			).toBe(motion)
		})

		it('refuses default motion while a reduced stage holds', async () => {
			// The suite hook destroys the showcase, releases the media stage, and parks the pointer.
			await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, false)
			await expect(
				buildJourney({ name: 'light-1280', width: 1280, height: 800 }, true),
			).rejects.toThrow('Default-motion journey found reduced motion')
		})

		it('indexes names while refusing missing and requested repeated names', () => {
			const root = render('<h3>Unique</h3><h3>Repeated</h3><h3>Repeated</h3><h3 hidden>Hidden</h3>')
			try {
				const lookup = indexByName('heading', { level: 3 })
				expect(readName(lookup('Unique'))).toBe('Unique')
				expect(() => lookup('Missing')).toThrow(
					'Role heading name "Missing" resolves to 0 elements',
				)
				expect(() => lookup('Repeated')).toThrow(
					'Role heading name "Repeated" resolves to 2 elements',
				)
				expect(() => lookup('Hidden')).toThrow('Role heading name "Hidden" resolves to 0 elements')
			} finally {
				root.remove()
			}
		})

		it('mounts one page per build and removes it on destroy', async () => {
			try {
				const first = await buildShowcase()
				expect(document.querySelectorAll('main')).toHaveLength(1)
				expect(document.title).toContain('Overview')
				const second = await buildShowcase()
				expect(second).not.toBe(first)
				expect(document.querySelectorAll('main')).toHaveLength(1)
				destroyShowcase()
				expect(document.querySelectorAll('main')).toHaveLength(0)
				destroyShowcase()
				expect(document.querySelectorAll('main')).toHaveLength(0)
			} finally {
				await parkPointer()
			}
		})

		it('resets what a case leaves behind: the mounted showcase, the hash, and the viewport, keeping the query', async () => {
			const original = { width: innerWidth, height: innerHeight }
			const search = location.search
			try {
				await page.viewport(800, 600)
				await buildShowcase()
				history.replaceState(null, '', `${location.pathname}${search}#mail`)
				expect(location.hash).toBe('#mail')
				await resetShowcase(original)
				expect(document.querySelectorAll('main')).toHaveLength(0)
				expect(location.hash).toBe('')
				expect(location.search).toBe(search)
				expect([innerWidth, innerHeight]).toEqual([original.width, original.height])
				// Control: with no showcase mounted the reset still restores the viewport.
				await page.viewport(800, 600)
				await resetShowcase(original)
				expect([innerWidth, innerHeight]).toEqual([original.width, original.height])
			} finally {
				await resetShowcase(original)
				await parkPointer()
			}
		})
	})

	describe('component statechart setup', () => {
		it('removes the preceding popover before clicking the next specimen', async () => {
			const controller = new AbortController()
			try {
				const variant = { name: 'light-1280', width: 1280, height: 800 }
				await buildJourney(variant, true)
				const table = requireValue(COMPONENT_TABLES.find(({ family }) => family === 'popover'))
				const first = requireValue(
					table.scenarios.find(({ specimen }) => specimen.control === 'Delivery status'),
				)
				const second = requireValue(
					table.scenarios.find(({ specimen }) => specimen.control === 'Billing status'),
				)
				const previous = await buildComponent(first, variant)
				await first.arrange(previous, 'shown')
				const panel = requireValue(
					document.getElementById(
						requireValue(previous.buttons?.get(previous.control)?.getAttribute('aria-describedby')),
					),
				)
				const context = await buildComponent(second, variant)
				const trigger = requireValue(context.buttons?.get(context.control))
				const readings =
					createRecorder<readonly [boolean, readonly Element[], Element | null, boolean]>()
				trigger.addEventListener(
					'pointerdown',
					(event) => {
						const box = trigger.getBoundingClientRect()
						readings.handler(
							panel.isConnected,
							readStrayTipPanels(undefined),
							document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2),
							event.isTrusted,
						)
					},
					{ signal: controller.signal },
				)
				await second.arrange(context, 'shown')
				expect(readings.calls).toEqual([[false, [], trigger, true]])
				expect(table.state(context)).toBe('shown')
				const owned = requireValue(
					document.getElementById(requireValue(trigger.getAttribute('aria-describedby'))),
				)
				await second.arrange(context, 'shown')
				expect(owned.isConnected).toBe(true)
				expect(readings.count).toBe(1)
			} finally {
				controller.abort()
				await parkPointer()
			}
		}, 30_000)
		it.each([true, false])(
			'fires scrollend on the voyage log for ArrowDown with motion=%s',
			async (motion) => {
				try {
					await stageMedia({ motion })
					await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, false)
					createVeneer(requireValue(document.querySelector<HTMLElement>('[data-workbench]')))
					const table = requireValue(
						COMPONENT_TABLES.find(({ family }) => family === 'scrollspy-1280'),
					)
					const row = requireValue(table.scenarios[0])
					await enterShowcaseRegion(row.specimen.region)
					await row.arrange(row.specimen, 'Booked')
					const region = page
						.getByRole('region', { name: row.specimen.control, exact: true })
						.element()
					const scroller = readScrollspyScroller(region)
					const emitter = scroller === region ? region : document
					const before = scroller.scrollTop
					expect(Math.ceil(before + scroller.clientHeight)).toBeLessThan(scroller.scrollHeight)
					expect(document.activeElement).toBe(region)
					const [events] = await Promise.all([
						waitForEvent<readonly [Event]>(
							(listener) => {
								emitter.addEventListener('scrollend', listener)
								return () => emitter.removeEventListener('scrollend', listener)
							},
							'the voyage log scroller emits scrollend for ArrowDown',
							COMPONENT_WAIT,
						),
						pressKeys('{ArrowDown}'),
					])
					expect(events[0].target).toBe(emitter)
					expect(scroller.scrollTop).toBeGreaterThan(before)
				} finally {
					await parkPointer()
					await releaseMedia()
				}
			},
		)
		it.each([true, false])(
			'reads scrollspy selection after the intersection wait with motion=%s',
			async (motion) => {
				try {
					await stageMedia({ motion })
					await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, false)
					createVeneer(requireValue(document.querySelector<HTMLElement>('[data-workbench]')))
					const table = requireValue(
						COMPONENT_TABLES.find(({ family }) => family === 'scrollspy-1280'),
					)
					const row = requireValue(table.scenarios[0])
					await enterShowcaseRegion(row.specimen.region)
					await row.arrange(row.specimen, 'Booked')
					const region = page
						.getByRole('region', { name: row.specimen.control, exact: true })
						.element()
					const navigation = requireValue(row.specimen.navigation)
					if (!(region instanceof HTMLElement))
						throw new Error('Scrollspy region is not an HTML element')
					expect(readScrollspySelection(row.specimen)).toBe('Booked')
					await pressScrollKey(region, '{End}', navigation)
					await pressScrollKey(region, '{End}', navigation)
					expect(readScrollspySelection(row.specimen)).toBe('Berthed')
					await pressScrollKey(region, '{Home}', navigation)
					expect(readScrollspySelection(row.specimen)).toBe('Booked')
					const scroller = readScrollspyScroller(region)
					await pressScrollKey(region, '{PageDown}', navigation)
					expect(scroller.scrollTop).toBeGreaterThan(0)
					const top = scroller.scrollTop
					await pressScrollKey(region, '{PageUp}', navigation)
					expect(scroller.scrollTop).toBeLessThan(top)
				} finally {
					await parkPointer()
					await releaseMedia()
				}
			},
		)
		it('settles a boundary End at the region edge and leaves Escape unchanged', async () => {
			try {
				await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, false)
				createVeneer(requireValue(document.querySelector<HTMLElement>('[data-workbench]')))
				const table = requireValue(
					COMPONENT_TABLES.find(({ family }) => family === 'scrollspy-1280'),
				)
				const row = requireValue(table.scenarios[0])
				await enterShowcaseRegion(row.specimen.region)
				await row.arrange(row.specimen, 'Berthed')
				const region = page
					.getByRole('region', { name: row.specimen.control, exact: true })
					.element()
				const navigation = requireValue(row.specimen.navigation)
				if (!(region instanceof HTMLElement))
					throw new Error('Scrollspy region is not an HTML element')
				const scroller = readScrollspyScroller(region)
				const top = scroller.scrollTop
				expect(Math.ceil(top + scroller.clientHeight)).toBe(scroller.scrollHeight)
				expect(document.activeElement).toBe(region)
				await pressScrollKey(region, '{End}', navigation)
				expect(scroller.scrollTop).toBe(top)
				expect(document.activeElement).toBe(region)
				await pressScrollKey(region, '{Escape}', navigation)
				expect(scroller.scrollTop).toBe(top)
				expect(readScrollspySelection(row.specimen)).toBe('Berthed')
			} finally {
				await parkPointer()
				await releaseMedia()
			}
		})
		it('refuses an unreachable scrollspy destination at the bottom before input or a scroll wait', async () => {
			const recorder = createRecorder<readonly [Event]>()
			const controller = new AbortController()
			try {
				await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, false)
				createVeneer(requireValue(document.querySelector<HTMLElement>('[data-workbench]')))
				const table = requireValue(
					COMPONENT_TABLES.find(({ family }) => family === 'scrollspy-1280'),
				)
				const row = requireValue(table.scenarios[0])
				await enterShowcaseRegion(row.specimen.region)
				await row.arrange(row.specimen, 'Berthed')
				const region = page
					.getByRole('region', { name: row.specimen.control, exact: true })
					.element()
				if (!(region instanceof HTMLElement))
					throw new Error('Scrollspy region is not an HTML element')
				const scroller = readScrollspyScroller(region)
				const top = scroller.scrollTop
				expect(Math.ceil(top + scroller.clientHeight)).toBe(scroller.scrollHeight)
				region.blur()
				document.addEventListener('keydown', recorder.handler, { signal: controller.signal })
				await expect(row.act(row.specimen, 'down:Booked')).rejects.toThrow(
					'Scrolling {ArrowDown} cannot reach Booked',
				)
				expect(recorder.count).toBe(0)
				expect(scroller.scrollTop).toBe(top)
				await expect(
					pressScrollKey(region, '{ArrowUp}', requireValue(row.specimen.navigation)),
				).rejects.toThrow('has focus outside its region: <body')
				expect(recorder.count).toBe(0)
			} finally {
				controller.abort()
				await parkPointer()
				await releaseMedia()
			}
		})
		it.each(
			MODAL_SCENARIOS.filter(
				({ specimen, transition }) =>
					specimen.control === 'Open the static dialog' &&
					(transition.event === 'escape:shown' || transition.event === 'backdrop:shown'),
			),
		)('records the modal bounce through $transition.event under reduced motion', async (row) => {
			const cleanup = createTeardown()
			cleanup.add(releaseMedia)
			cleanup.add(parkPointer)
			try {
				const variant = { name: 'light-1280', width: 1280, height: 800 }
				await stageMedia({ motion: false })
				await buildJourney(variant, false)
				const context = await buildComponent(row, variant)
				await row.arrange(context, row.transition.from)
				const host = page
					.getByRole('dialog', { name: requireValue(context.dialog), exact: true })
					.element()
				const records: MutationRecord[] = []
				const observer = new MutationObserver((mutations) => records.push(...mutations))
				observer.observe(host, { attributes: true, attributeOldValue: true, childList: true })
				try {
					const dismissal =
						row.transition.event === 'escape:shown'
							? pressKeys('{Escape}')
							: clickDialogBackdrop(requireValue(context.dialog))
					await dismissal
					await waitForCondition(
						'the modal bounce settles',
						() => isModalSettled(host),
						COMPONENT_WAIT,
					)
				} finally {
					records.push(...observer.takeRecords())
					observer.disconnect()
				}
				const changes = records.filter((record) => record.attributeName === 'class')
				const states = changes.map((record) => record.oldValue?.split(/\s+/u) ?? [])
				states.push([...host.classList])
				const name = CLASS_NAMES.bootstrap.components.modal.static
				expect(
					states.some((state, index) => !state.includes(name) && states[index + 1]?.includes(name)),
				).toBe(true)
				expect(
					states.some(
						(state, index) => state.includes(name) && states[index + 1]?.includes(name) === false,
					),
				).toBe(true)
				expect(isModalSettled(host)).toBe(true)
			} finally {
				await cleanup.destroy()
			}
		})

		it('settles the static dialog refusals before guarded acts return under reduced motion', async () => {
			const cleanup = createTeardown()
			cleanup.add(releaseMedia)
			cleanup.add(parkPointer)
			try {
				const variant = { name: 'light-1280', width: 1280, height: 800 }
				await stageMedia({ motion: false })
				await buildJourney(variant, false)
				const table = requireValue(COMPONENT_TABLES.find(({ family }) => family === 'modal'))
				const rows = guardShowcaseScenarios(table).filter(
					({ specimen, transition }) =>
						specimen.control === 'Open the static dialog' &&
						(transition.event === 'escape:shown' || transition.event === 'backdrop:shown'),
				)
				expect(rows.map((row) => row.transition.event)).toEqual(['escape:shown', 'backdrop:shown'])
				for (const row of rows) {
					const context = await buildComponent(row, variant)
					await row.arrange(context, row.transition.from)
					const host = page
						.getByRole('dialog', { name: requireValue(context.dialog), exact: true })
						.element()
					await row.act(context, row.transition.event)
					expect(isModalSettled(host)).toBe(true)
				}
			} finally {
				await cleanup.destroy()
			}
		})

		it('settles accepted disclosure bursts and excludes refused clicks and sibling lifecycles', async () => {
			const cleanup = createTeardown()
			cleanup.add(releaseMedia)
			cleanup.add(parkPointer)
			try {
				const variant = { name: 'dark-390', width: 390, height: 844 }
				await buildJourney(variant, false)
				const table = requireValue(COMPONENT_TABLES.find(({ family }) => family === 'collapse'))
				const row = requireValue(
					guardShowcaseScenarios(table).find(
						({ specimen, transition }) =>
							specimen.control === 'Expand details' &&
							transition.from === 'hidden' &&
							transition.event === '{Enter}{Enter}',
					),
				)
				const context = await buildComponent(row, variant)
				const trigger = requireValue(context.buttons?.get(context.control))
				const panel = requireValue(
					document.getElementById(requireValue(trigger.getAttribute('aria-controls'))),
				)
				const controller = new AbortController()
				cleanup.add(() => controller.abort())
				const events = createRecorder<readonly [Event]>()
				const inputs = createRecorder<readonly [Event]>()
				for (const name of Object.values(BOOTSTRAP_COLLAPSE_EVENTS))
					panel.addEventListener(name, events.handler, { signal: controller.signal })
				trigger.addEventListener('click', inputs.handler, { signal: controller.signal })
				const immediate = adoptSheet(
					`#${CSS.escape(panel.id)}.collapsing { transition: height 1s; }`,
				)
				cleanup.add(() => immediate.release())
				const completion = new AbortController()
				cleanup.add(() => completion.abort())
				// Cancelling native transitions makes both activations eligible before the next key arrives.
				trigger.addEventListener(
					'click',
					() => {
						for (const animation of panel.getAnimations()) animation.cancel()
					},
					{ signal: completion.signal },
				)
				await row.arrange(context, row.transition.from)
				events.clear()
				inputs.clear()
				await row.act(context, row.transition.event)
				expect(inputs.count).toBe(2)
				expect(table.state(context)).toBe('hidden')
				expect(events.calls.map(([event]) => event.type)).toEqual([
					'show.bs.collapse',
					'shown.bs.collapse',
					'hide.bs.collapse',
					'hidden.bs.collapse',
				])
				await row.assert(context, row.transition.to)
				await row.arrange(context, row.transition.from)
				completion.abort()
				immediate.release()
				const delayed = adoptSheet(
					`#${CSS.escape(panel.id)}.collapsing { transition: opacity 1s; }`,
				)
				cleanup.add(() => delayed.release())
				const outside = render('<div class="collapse">Unrelated panel</div>')
				cleanup.add(() => outside.remove())
				const sibling = requireValue(outside.querySelector<HTMLElement>('.collapse'))
				const component = createBootstrapCollapse(sibling, { toggle: false })
				cleanup.add(() => component.destroy())
				const unrelated = createRecorder<readonly [Event]>()
				sibling.addEventListener('show.bs.collapse', unrelated.handler, {
					signal: controller.signal,
				})
				trigger.addEventListener('click', () => component.show(), { signal: controller.signal })
				events.clear()
				inputs.clear()
				await row.act(context, row.transition.event)
				expect(inputs.count).toBe(2)
				expect(unrelated.count).toBe(1)
				expect(events.calls.map(([event]) => event.type)).toEqual([
					'show.bs.collapse',
					'shown.bs.collapse',
				])
				await row.assert(context, row.transition.to)
			} finally {
				await cleanup.destroy()
			}
		})

		it.each(
			NAVBAR_SCENARIOS.filter(
				({ specimen, transition }) =>
					specimen.navigation === 'Expands from xl' && transition.event === '{Escape}',
			),
		)(
			'settles disclosure arrangement at $transition.from when no CSS animation runs',
			async (row) => {
				try {
					const variant = { name: 'dark-390', width: 390, height: 844 }
					await buildJourney(variant, false)
					const context = await buildComponent(row, variant)
					const trigger = requireValue(context.buttons?.get(context.control))
					const panel = requireValue(
						document.getElementById(requireValue(trigger.getAttribute('aria-controls'))),
					)
					// Opacity stays unchanged, so only the engine's computed completion timer can settle this act.
					const sheet = adoptSheet('#navbar-expand-xl-menu.collapsing { transition: opacity 1s; }')
					const controller = new AbortController()
					const events = createRecorder<readonly [Event]>()
					try {
						for (const name of Object.values(BOOTSTRAP_COLLAPSE_EVENTS))
							panel.addEventListener(name, events.handler, { signal: controller.signal })
						await row.arrange(context, row.transition.from)
						expect(panel.getAnimations()).toEqual([])
						expect(events.calls.map(([event]) => event.type)).toEqual(
							row.transition.from === 'shown'
								? ['show.bs.collapse', 'shown.bs.collapse']
								: [
										'show.bs.collapse',
										'shown.bs.collapse',
										'hide.bs.collapse',
										'hidden.bs.collapse',
									],
						)
						events.clear()
						await row.act(context, row.transition.event)
						await row.assert(context, row.transition.to)
						expect(events.calls).toEqual([])
					} finally {
						controller.abort()
						sheet.release()
					}
				} finally {
					await parkPointer()
					await releaseMedia()
				}
			},
		)
		it('waits for a component animation beyond the default condition budget', async () => {
			try {
				const root = render('<div>Settling component</div>')
				// 1,100 ms exceeds the library's 1,000 ms default and fits the 5,000 ms budget.
				const animation = root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1_100 })
				try {
					await waitForCondition(
						'the component animation finishes beyond the default budget',
						() => animation.playState === 'finished',
						COMPONENT_WAIT,
					)
					expect(animation.playState).toBe('finished')
				} finally {
					animation.cancel()
					root.remove()
				}
			} finally {
				await parkPointer()
			}
		})
		it('waits for a component animation beyond the default animation budget', async () => {
			try {
				const root = render('<div>Settling component</div>')
				// 1,100 ms exceeds the library's 1,000 ms default and fits the 5,000 ms budget.
				const animation = root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1_100 })
				try {
					await waitForAnimations(root, COMPONENT_WAIT)
					expect(animation.playState).toBe('finished')
				} finally {
					animation.cancel()
					root.remove()
				}
			} finally {
				await parkPointer()
			}
		})
		it('records Bootstrap accepting rapid sibling activations after both panels were initialized', async () => {
			try {
				await buildShowcase()
				await clickContents('Accordion')
				const markup = page
					.getByRole('region', { name: 'Accordion', exact: true })
					.element().innerHTML
				const oracle = await createOracle({ plugin: 'Collapse', markup })
				try {
					const first = requireValue(
						oracle.document.querySelector<HTMLButtonElement>(
							'[data-bs-target="#accordion-default-shipping"]',
						),
					)
					const second = requireValue(
						oracle.document.querySelector<HTMLButtonElement>(
							'[data-bs-target="#accordion-default-returns"]',
						),
					)
					const panel = requireValue(oracle.document.getElementById('accordion-default-shipping'))
					second.click()
					await waitForCondition(
						'Bootstrap closes its initial panel',
						() => panel.classList.contains('collapse') && !panel.classList.contains('show'),
					)
					const secondPanel = requireValue(
						oracle.document.getElementById('accordion-default-returns'),
					)
					await waitForCondition(
						'Bootstrap opens the second panel',
						() =>
							secondPanel.classList.contains('collapse') && secondPanel.classList.contains('show'),
					)
					second.click()
					await waitForCondition(
						'Bootstrap closes the second panel',
						() =>
							secondPanel.classList.contains('collapse') && !secondPanel.classList.contains('show'),
					)
					const recorder = createRecorder<readonly [Event]>()
					for (const name of [
						'show.bs.collapse',
						'shown.bs.collapse',
						'hide.bs.collapse',
						'hidden.bs.collapse',
					])
						oracle.root.addEventListener(name, recorder.handler)
					first.click()
					second.click()
					await waitForCondition(
						'Bootstrap finishes both rapid activations',
						() => recorder.count === 4,
					)
					expect(recorder.calls.map(([event]) => event.type)).toEqual([
						'show.bs.collapse',
						'show.bs.collapse',
						'shown.bs.collapse',
						'shown.bs.collapse',
					])
					expect(first.getAttribute('aria-expanded')).toBe('true')
					expect(second.getAttribute('aria-expanded')).toBe('true')
				} finally {
					oracle.destroy()
				}
			} finally {
				await parkPointer()
			}
		}, 30_000)
		it('scopes a navigation toggle and refuses ambiguous or hidden controls', async () => {
			try {
				const root = render(
					'<nav aria-label="Harbor"><button>Toggle navigation</button><a href="#navigation-fixture">Workspace</a></nav><nav aria-label="Notes"><button>Toggle navigation</button><a href="#navigation-fixture">Workspace</a></nav>',
				)
				teardown.add(() => root.remove())
				const recorder = createRecorder<readonly [Event]>()
				root.addEventListener('click', recorder.handler)
				const navigation = page.getByRole('navigation', { name: 'Notes', exact: true })
				const control = navigation.getByRole('button').element()
				await clickNavigationControl('Notes', 'Toggle navigation')
				expect(recorder.calls[0]?.[0].target).toBe(control)
				expect(recorder.calls[0]?.[0].isTrusted).toBe(true)
				const duplicate = build('button', { text: 'Toggle navigation' })
				navigation.element().append(duplicate)
				await expect(clickNavigationControl('Notes', 'Toggle navigation')).rejects.toThrow(
					'Navigation "Notes" has 2 reachable buttons named "Toggle navigation"',
				)
				duplicate.remove()
				control.setAttribute('hidden', '')
				await expect(clickNavigationControl('Notes', 'Toggle navigation')).rejects.toThrow(
					'Navigation "Notes" has 0 reachable buttons named "Toggle navigation"',
				)
				await clickNavigationControl('Notes', 'Workspace', 'link')
				expect(recorder.calls.at(-1)?.[0].target).toBe(
					navigation.getByRole('link', { name: 'Workspace', exact: true }).element(),
				)
				expect(recorder.calls.at(-1)?.[0].isTrusted).toBe(true)
				const link = navigation.getByRole('link', { name: 'Workspace', exact: true }).element()
				link.setAttribute('hidden', '')
				await expect(clickNavigationControl('Notes', 'Workspace', 'link')).rejects.toThrow(
					'Navigation "Notes" has 0 reachable links named "Workspace"',
				)
			} finally {
				await parkPointer()
			}
		})
		it('opens nested controls before reading their names and retains the region inventory', async () => {
			try {
				const variant = { name: 'light-1280', width: 1280, height: 800 }
				const button = requireValue(
					BUTTON_SCENARIOS.find(({ specimen }) => specimen.region === 'JavaScript'),
				)
				const region = await buildComponent(button, variant)
				const nested = await buildComponent(requireValue(DIALOG_DROPDOWN_SCENARIOS[0]), variant)
				expect(countDialogs('Dialog example')).toBe(1)
				expect(nested.buttons?.get('Example menu')).toBe(
					page.getByRole('button', { name: 'Example menu', exact: true }).element(),
				)
				expect((await buildComponent(button, variant)).buttons).toBe(region.buttons)
			} finally {
				await parkPointer()
			}
		}, 30_000)
		it('retains reachable statechart buttons when hidden menu items share their names', async () => {
			try {
				const variant = { name: 'dark-1280', width: 1280, height: 800 }
				for (const name of ['Export', 'Assign']) {
					const scenario = requireValue(
						DROPDOWN_SCENARIOS.find(({ specimen }) => specimen.control === name),
					)
					const context = await buildComponent(scenario, variant)
					const button = resolveAccessibleWithin('Dropdowns', 'button', name)
					expect(context.buttons?.get(name)).toBe(button)
					expect(button.getAttribute('aria-expanded')).toBe('false')
				}
			} finally {
				await parkPointer()
			}
		})
		it('scopes a dialog activation and refuses a duplicate or unreachable control', async () => {
			try {
				const root = render(
					'<div role="dialog" aria-label="Archive"><button>Close</button></div><div role="dialog" aria-label="Review"><button>Close</button></div>',
				)
				teardown.add(() => root.remove())
				const recorder = createRecorder<readonly [Event]>()
				root.addEventListener('click', recorder.handler)
				const dialog = page.getByRole('dialog', { name: 'Review', exact: true })
				const control = dialog.getByRole('button', { name: 'Close', exact: true }).element()
				await clickDialogControl('Review', 'Close')
				expect(recorder.calls[0]?.[0].target).toBe(control)
				expect(recorder.calls[0]?.[0].isTrusted).toBe(true)
				const duplicate = build('button', { text: 'Close' })
				dialog.element().append(duplicate)
				await expect(clickDialogControl('Review', 'Close')).rejects.toThrow(
					'Dialog "Review" has 2 reachable buttons named "Close"',
				)
				duplicate.remove()
				control.setAttribute('disabled', '')
				await expect(clickDialogControl('Review', 'Close')).rejects.toThrow(
					'Dialog "Review" has 0 reachable buttons named "Close"',
				)
			} finally {
				await parkPointer()
			}
		})
		it('chains compatible rows without losing rows or changing the input order', () => {
			const rows = [0, 1, 4, 7].map((index) => requireValue(BUTTON_SCENARIOS[index]))
			const before = [...rows]
			expect(sequenceComponentScenarios(rows)).toEqual([rows[0], rows[2], rows[1], rows[3]])
			expect(rows).toEqual(before)
			expect(sequenceComponentScenarios([])).toEqual([])
			expect(
				sequenceComponentScenarios([requireValue(rows[0]), requireValue(rows[0])]),
			).toHaveLength(2)
		})
		it('reuses one engine mount and restores a dismissed specimen before the next row', async () => {
			try {
				const variant = { name: 'light-1280', width: 1280, height: 800 }
				const button = requireValue(BUTTON_SCENARIOS[0])
				const alert = requireValue(ALERT_SCENARIOS[0])
				const first = await buildComponent(button, variant)
				const reused = await buildComponent(button, variant)
				expect(reused.buttons).toBe(first.buttons)
				expect(reused.tabs).toBe(first.tabs)
				const original = page.getByRole('main').element()
				const before = await buildComponent(alert, variant)
				expect(page.getByRole('main').element()).toBe(original)
				await clickAccessibleWithin('Alerts', 'button', 'Close the unsaved changes alert')
				await waitForCondition(
					'alert leaves the page',
					() => !readPerception('Alerts').includes('Unsaved changes.'),
				)
				const after = await buildComponent(alert, variant)
				expect(after.buttons).not.toBe(before.buttons)
				expect(page.getByRole('main').element()).not.toBe(original)
				expect(readPerception('Alerts')).toContain('Unsaved changes.')
				destroyShowcase()
				expect(original.isConnected).toBe(false)
				expect(page.getByRole('main').elements()).toHaveLength(0)
			} finally {
				await parkPointer()
			}
		}, 30_000)

		it('declares distinct doors and an unchanged state in every component table', () => {
			expect(COMPONENT_TABLES.map(({ family }) => family)).toEqual([
				'button',
				'alert',
				'tooltip',
				'popover',
				'tab',
				'dropdown',
				'collapse',
				'accordion',
				'toast',
				'carousel',
				'offcanvas',
				'modal',
				'scrollspy-390',
				'navbar-390',
				'responsive-offcanvas-390',
				'scrollspy-1280',
				'navbar-1280',
				'responsive-offcanvas-1280',
			])
			for (const table of COMPONENT_TABLES) {
				expect(new Set(table.scenarios.map(({ transition }) => transition.name)).size).toBe(
					table.scenarios.length,
				)
				expect(table.scenarios.some(({ transition }) => transition.from === transition.to)).toBe(
					true,
				)
			}
		})
		it('retains the complete baseline component transition membership', async () => {
			const membership = COMPONENT_TABLES.flatMap(({ family, scenarios }) =>
				scenarios.map(({ transition }) => [
					family,
					transition.name,
					transition.from,
					transition.event,
					transition.to,
				]),
			).sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)))
			const digest = await crypto.subtle.digest(
				'SHA-256',
				new TextEncoder().encode(JSON.stringify(membership)),
			)
			expect(
				Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, '0')).join(''),
			).toBe('ff4d56ef0daa83fc8b745ea9ec79ca82502eff5b8a9e3d8eded71cff787ef2b1')
		})
		it('keeps wide navbar and drawer availability with an unchanged row in each table', () => {
			expect(
				requireValue(COMPONENT_TABLES.find(({ family }) => family === 'navbar-1280'))
					.scenarios.map(({ transition }) => transition.name)
					.sort(),
			).toEqual([
				'Expands from xxl hidden through click',
				'Expands from xxl shown through click',
				'Field notes hidden through click',
				'Field notes hidden through {Escape}',
				'Field notes shown through click',
			])
			expect(
				requireValue(COMPONENT_TABLES.find(({ family }) => family === 'responsive-offcanvas-1280'))
					.scenarios.map(({ transition }) => transition.event)
					.sort(),
			).toEqual(['0:click', 'escape:hidden', 'open:click'])
		})

		it('restores a dismissed toast only when the requested specimen has no show door', async () => {
			try {
				const variant = { name: 'light-1280', width: 1280, height: 800 }
				const dismiss = requireValue(
					TOAST_SCENARIOS.find(({ specimen }) => specimen.opener === undefined),
				)
				const show = requireValue(
					TOAST_SCENARIOS.find(({ specimen }) => specimen.opener !== undefined),
				)
				const before = await buildComponent(dismiss, variant)
				const original = page.getByRole('main').element()
				await clickAccessibleWithin(dismiss.specimen.region, 'button', dismiss.specimen.control)
				await waitForCondition(
					'the dismissed toast leaves the reading',
					() =>
						!readPerception(dismiss.specimen.region).includes(requireValue(dismiss.specimen.text)),
				)
				await buildComponent(show, variant)
				expect(page.getByRole('main').element()).toBe(original)
				const after = await buildComponent(dismiss, variant)
				expect(page.getByRole('main').element()).not.toBe(original)
				expect(after.buttons).not.toBe(before.buttons)
				expect(readPerception(dismiss.specimen.region)).toContain(dismiss.specimen.text)
				destroyShowcase()
			} finally {
				await parkPointer()
			}
		}, 30_000)
	})

	describe('traverseFocus', () => {
		it('reads role and name at each real Tab stop, passing a same-name control of another role', async () => {
			try {
				const root = render(
					'<button>Begin</button><button>Destination</button><input aria-label="Destination">',
				)
				teardown.add(() => root.remove())
				await clickAccessible('button', 'Begin')
				const reached = await traverseFocus('textbox', 'Destination')
				expect(document.activeElement).toBe(reached)
				expect([readRole(reached), readName(reached)]).toEqual(['textbox', 'Destination'])
			} finally {
				await parkPointer()
			}
		})

		it('refuses a hidden Tab stop before the destination', async () => {
			try {
				const root = render(
					'<button>Begin</button><button aria-hidden="true">Hidden</button><input aria-label="Destination">',
				)
				teardown.add(() => root.remove())
				await clickAccessible('button', 'Begin')
				await expect(traverseFocus('textbox', 'Destination')).rejects.toThrow(
					'Tab reached a hidden or disabled stop',
				)
			} finally {
				await parkPointer()
			}
		})

		it('refuses a missing destination after the available Tab order', async () => {
			try {
				const root = render('<button>Begin</button><button>End</button>')
				teardown.add(() => root.remove())
				await clickAccessible('button', 'Begin')
				await expect(traverseFocus('textbox', 'Destination')).rejects.toThrow(
					'Tab never reached textbox "Destination":',
				)
			} finally {
				await parkPointer()
			}
		})
	})

	describe('pressed readings', () => {
		it('reads the color mode the header buttons announce', async () => {
			try {
				await buildShowcase()
				expect(readPressed('Light')).toBe(true)
				expect(readPressed('Dark')).toBe(false)
				expect(readTheme()).toBe('light')
				await clickAccessible('button', 'Dark')
				expect(readPressed('Light')).toBe(false)
				expect(readPressed('Dark')).toBe(true)
				expect(readTheme()).toBe('dark')
			} finally {
				await parkPointer()
			}
		})

		it('refuses a color mode group that announces both modes or neither, and an absent button', () => {
			const both = render(
				'<button type="button" aria-pressed="true">Light</button><button type="button" aria-pressed="true">Dark</button>',
			)
			teardown.add(() => both.remove())
			expect(() => readTheme()).toThrow('The Color mode buttons announce both as pressed')
			for (const button of both.querySelectorAll('button'))
				button.setAttribute('aria-pressed', 'false')
			expect(() => readTheme()).toThrow('The Color mode buttons announce neither as pressed')
			expect(() => readPressed('Archive')).toThrow(
				'No interactive element has the accessible name "Archive"',
			)
		})
	})

	describe('parseTheme', () => {
		it('reads the theme a theme or a variant name opens with', () => {
			expect(parseTheme('dark-390')).toBe('dark')
			expect(parseTheme('light-1280')).toBe('light')
			expect(parseTheme('light')).toBe('light')
			expect(parseTheme('desktop')).toBeUndefined()
			expect(parseTheme('darkness-390')).toBeUndefined()
			expect(parseTheme('')).toBeUndefined()
		})
	})

	describe('waitForPaint', () => {
		it('waits for a running finite animation to finish', async () => {
			try {
				const element = render('div', 'd-block')
				teardown.add(() => element.remove())
				const animation = element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 40 })
				expect(animation.playState).toBe('running')
				await waitForPaint()
				expect(animation.playState).toBe('finished')
			} finally {
				await parkPointer()
			}
		})
	})

	describe('applyTheme', () => {
		it('selects a color mode through the header buttons', async () => {
			try {
				await buildShowcase()
				await applyTheme('dark-390')
				expect(readTheme()).toBe('dark')
				expect(
					matchesColor(readStyle(document.body, 'background-color'), BODY_BACKGROUNDS.dark),
				).toBe(true)
				await applyTheme('light')
				expect(readTheme()).toBe('light')
				expect(
					matchesColor(readStyle(document.body, 'background-color'), BODY_BACKGROUNDS.light),
				).toBe(true)
			} finally {
				await parkPointer()
			}
		})

		it('refuses a name that selects no theme and a page that renders no button', async () => {
			try {
				await expect(applyTheme('desktop')).rejects.toThrow(
					'The name desktop selects no color mode',
				)
				await expect(applyTheme('dark')).rejects.toThrow(
					'No interactive element has the accessible name "Dark"',
				)
			} finally {
				await parkPointer()
			}
		})
	})

	describe('pack readings', () => {
		it('applies and reads One Half through its Theme button and paints the declared body in each mode', async () => {
			try {
				expect(PACK_LABEL).toBe('One Half')
				expect(PACK_BACKGROUNDS).toStrictEqual({
					light: derived.light['--bs-body-bg'],
					dark: derived.dark['--bs-body-bg'],
				})
				await buildShowcase()
				await applyTheme('light')
				// Excluded control: Bootstrap's own look reads no pack and paints none of the pack's bodies.
				expect(readPack()).toBeUndefined()
				expect(
					matchesColor(readStyle(document.body, 'background-color'), PACK_BACKGROUNDS.light),
				).toBe(false)
				await applyPack(true)
				expect(readPack()).toBe('one-half')
				expect(readPressed(PACK_LABEL)).toBe(true)
				expect(document.documentElement.getAttribute('data-vn-theme')).toBe('one-half')
				expect(
					matchesColor(readStyle(document.body, 'background-color'), PACK_BACKGROUNDS.light),
				).toBe(true)
				// A request that matches the pressed state presses nothing.
				await applyPack(true)
				expect(readPack()).toBe('one-half')
				await applyTheme('dark')
				expect(readPack()).toBe('one-half')
				expect(
					matchesColor(readStyle(document.body, 'background-color'), PACK_BACKGROUNDS.dark),
				).toBe(true)
				await applyPack(false)
				expect(readPack()).toBeUndefined()
				expect(document.documentElement.hasAttribute('data-vn-theme')).toBe(false)
				expect(
					matchesColor(readStyle(document.body, 'background-color'), BODY_BACKGROUNDS.dark),
				).toBe(true)
				await applyPack(false)
				expect(readPack()).toBeUndefined()
			} finally {
				localStorage.removeItem('veneer.workbench.pack')
				localStorage.removeItem('veneer.workbench.theme')
				await parkPointer()
			}
		})

		it('refuses to read or apply a pack on a page that renders no Theme button', async () => {
			try {
				expect(() => readPack()).toThrow(
					'No interactive element has the accessible name "One Half"',
				)
				await expect(applyPack(true)).rejects.toThrow(
					'No interactive element has the accessible name "One Half"',
				)
			} finally {
				await parkPointer()
			}
		})

		it('fills storage until a one-character key throws and frees it through the returned keys', () => {
			const keys = fillStorage(localStorage)
			try {
				expect(keys.length).toBeGreaterThan(0)
				expect(keys.every((key) => localStorage.getItem(key) !== null)).toBe(true)
				expect(() => localStorage.setItem('Z', '')).toThrow('exceeded the quota')
			} finally {
				for (const key of keys) localStorage.removeItem(key)
			}
			// Control: with the fill removed, the same write is accepted.
			localStorage.setItem('Z', '')
			expect(localStorage.getItem('Z')).toBe('')
			localStorage.removeItem('Z')
		})
	})

	describe('capture frames', () => {
		it('holds every rendered vh-100 and svh frame at its measured height through a capture viewport change and restores each style attribute, beside an unheld inline control', async () => {
			const original = { width: innerWidth, height: innerHeight }
			// Layout rounds a fraction of the viewport to a sub-pixel; the readings sit hundreds of pixels
			// from the control's, so the tolerance leaves no overlap.
			const tolerance = 0.5
			try {
				await page.viewport(1280, 800)
				const base = adoptSheet(bootstrap)
				teardown.add(() => base.release())
				const veneer = adoptSheet(styles)
				teardown.add(() => veneer.release())
				const root = render(
					[
						'<div class="vh-100" data-box="vh-100"></div>',
						'<div class="svh-75" data-box="svh-75"></div>',
						'<div class="svh-50" data-box="svh-50" hidden></div>',
						'<div class="svh-lg-25" data-box="svh-25" style="color: rgb(10, 20, 30)"></div>',
						'<div data-box="control" style="height: 75vh"></div>',
					].join(''),
				)
				teardown.add(() => root.remove())
				const boxes = ['vh-100', 'svh-75', 'svh-50', 'svh-25', 'control'].map((name) =>
					requireValue(root.querySelector<HTMLElement>(`[data-box="${name}"]`)),
				)
				const styleBefore = boxes.map((box) => box.getAttribute('style'))
				expect(styleBefore).toEqual([null, null, null, 'color: rgb(10, 20, 30)', 'height: 75vh'])
				for (const [index, expected] of [800, 600, 0, 200, 600].entries())
					expect(
						Math.abs((boxes[index]?.getBoundingClientRect().height ?? Number.NaN) - expected),
					).toBeLessThanOrEqual(tolerance)
				const inside =
					createRecorder<
						[viewport: number, heights: readonly number[], styles: ReadonlyArray<string | null>]
					>()
				const portfolio = createCapturePortfolio(async () => {
					await page.viewport(1280, 400)
					inside.handler(
						innerHeight,
						boxes.map((box) => box.getBoundingClientRect().height),
						boxes.map((box) => box.getAttribute('style')),
					)
					return undefined
				})
				expect(await placeShowcaseCapture(portfolio, 'any-state', true)).toBeUndefined()
				const [viewport, heights, held] = requireValue(inside.calls[0])
				expect(viewport).toBe(400)
				// The held frames keep their 800-pixel layout, the unheld control follows the viewport, and
				// the hidden box is never borrowed.
				for (const [index, expected] of [800, 600, 0, 200, 300].entries())
					expect(Math.abs((heights[index] ?? Number.NaN) - expected)).toBeLessThanOrEqual(tolerance)
				expect(held[0]).toContain('height')
				expect(held[1]).toContain('height')
				expect(held[2]).toBeNull()
				expect(held[3]).toContain('color: rgb(10, 20, 30)')
				expect(held[3]).toContain('height')
				expect(held[4]).toBe('height: 75vh')
				// After the helper returns every frame follows the 400-pixel viewport again and each style
				// attribute reads as it did before the call.
				for (const [index, expected] of [400, 300, 0, 100, 300].entries())
					expect(
						Math.abs((boxes[index]?.getBoundingClientRect().height ?? Number.NaN) - expected),
					).toBeLessThanOrEqual(tolerance)
				expect(boxes.map((box) => box.getAttribute('style'))).toEqual(styleBefore)
				expect(document.getElementById('capture-page')).toBeNull()
				expect(VIEWPORT_FRAMES.split(', ')).toEqual([
					'.vh-100',
					'.svh-25',
					'.svh-50',
					'.svh-75',
					'.svh-100',
					'.svh-sm-25',
					'.svh-sm-50',
					'.svh-sm-75',
					'.svh-sm-100',
					'.svh-md-25',
					'.svh-md-50',
					'.svh-md-75',
					'.svh-md-100',
					'.svh-lg-25',
					'.svh-lg-50',
					'.svh-lg-75',
					'.svh-lg-100',
					'.svh-xl-25',
					'.svh-xl-50',
					'.svh-xl-75',
					'.svh-xl-100',
					'.svh-xxl-25',
					'.svh-xxl-50',
					'.svh-xxl-75',
					'.svh-xxl-100',
				])
			} finally {
				await page.viewport(original.width, original.height)
			}
		})

		it('frames a whole page from its top at the document height and leaves no frame behind, beside an uncaptured control', async () => {
			const tolerance = 0.5
			const root = render('<div style="height: 3000px">Tall page</div>')
			teardown.add(() => root.remove())
			teardown.add(() => scrollTo(0, 0))
			scrollTo(0, 500)
			const height = document.documentElement.scrollHeight
			expect(height).toBeGreaterThan(innerHeight)
			expect(scrollY).toBeGreaterThan(0)
			const inside = createRecorder<[id: string, top: number, left: number, size: DOMRect]>()
			const portfolio = createCapturePortfolio(async (state, element) => {
				const frame = requireValue(element)
				const box = frame.getBoundingClientRect()
				inside.handler(frame.id, box.top + scrollY, box.left + scrollX, box)
				return `${state}.png`
			})
			expect(await placeShowcaseCapture(portfolio, 'tall-page', true)).toBe('tall-page.png')
			const [id, top, left, size] = requireValue(inside.calls[0])
			expect(id).toBe('capture-page')
			expect(Math.abs(top)).toBeLessThanOrEqual(tolerance)
			expect(Math.abs(left)).toBeLessThanOrEqual(tolerance)
			expect(Math.abs(size.width - document.documentElement.clientWidth)).toBeLessThanOrEqual(
				tolerance,
			)
			expect(Math.abs(size.height - height)).toBeLessThanOrEqual(tolerance)
			expect(document.getElementById('capture-page')).toBeNull()
			expect(document.documentElement.scrollHeight).toBe(height)
			// Control: an uncaptured run frames nothing and stages no frame.
			const idle = createRecorder<[element: Element | undefined, frame: Element | null]>()
			const uncaptured = createCapturePortfolio(async (state, element) => {
				idle.handler(element, document.getElementById('capture-page'))
				return `${state}.png`
			})
			expect(await placeShowcaseCapture(uncaptured, 'tall-page', false)).toBe('tall-page.png')
			expect(idle.calls).toEqual([[undefined, null]])
		})

		it('views the viewport a person has at the scroll the page keeps and stages no page frame, beside a whole-page frame and an uncaptured control', async () => {
			const tolerance = 0.5
			const root = render('<div style="height: 3000px">Tall page</div>')
			teardown.add(() => root.remove())
			teardown.add(() => scrollTo(0, 0))
			scrollTo(0, 500)
			const scrolled = scrollY
			expect(scrolled).toBeGreaterThan(0)
			// Each call records its method, its state, the frame it was handed or the page frame staged
			// beside it, and the scroll at that moment.
			const calls =
				createRecorder<
					[method: string, state: string, frame: string, scroll: number, box: DOMRect | undefined]
				>()
			const portfolio = createCapturePortfolio(
				async (state, element) => {
					calls.handler(
						'place',
						state,
						element?.id ?? '',
						scrollY,
						element?.getBoundingClientRect(),
					)
					return `${state}.png`
				},
				async (state) => {
					calls.handler(
						'view',
						state,
						document.getElementById('capture-page')?.id ?? '',
						scrollY,
						undefined,
					)
					return `${state}.png`
				},
			)
			expect(await placeViewportCapture(portfolio, 'viewport', true)).toBe('viewport.png')
			expect(calls.calls).toEqual([['view', 'viewport', '', scrolled, undefined]])
			expect(scrollY).toBe(scrolled)
			// Control: the whole-page frame goes through place, lies at the document top, above the
			// scrolled viewport, and stands taller than it.
			await placeShowcaseCapture(portfolio, 'page', true)
			expect(calls.calls.map(([method, state, frame]) => [method, state, frame])).toEqual([
				['view', 'viewport', ''],
				['place', 'page', 'capture-page'],
			])
			const whole = requireValue(calls.calls[1]?.[4])
			expect(whole.top).toBeLessThan(-scrolled + tolerance)
			expect(whole.height).toBeGreaterThan(innerHeight)
			// Control: an uncaptured run views the state and places nothing.
			const idle = createRecorder<[method: string, state: string]>()
			const uncaptured = createCapturePortfolio(
				async (state) => {
					idle.handler('place', state)
					return `${state}.png`
				},
				async (state) => {
					idle.handler('view', state)
					return `${state}.png`
				},
			)
			expect(await placeViewportCapture(uncaptured, 'viewport', false)).toBe('viewport.png')
			expect(idle.calls).toEqual([['view', 'viewport']])
		})

		it('settles a capture by parking the pointer, waiting out transitions, and holding endless animations at their first frame, beside the page left unsettled', async () => {
			const root = render(
				[
					'<style>',
					'.capture-fill { background-color: rgb(255, 255, 255); transition: background-color 400ms linear; }',
					'.capture-fill:hover { background-color: rgb(200, 0, 0); }',
					'@keyframes capture-turn { to { transform: rotate(360deg); } }',
					'.capture-turn { width: 20px; height: 20px; animation: capture-turn 800ms linear infinite; }',
					'</style>',
					'<button class="capture-fill" type="button">Hover target</button>',
					'<div class="capture-turn"></div>',
				].join(''),
			)
			teardown.add(() => root.remove())
			const button = requireValue(root.querySelector('button'))
			const turn = requireValue(root.querySelector<HTMLElement>('.capture-turn'))
			// The script reads the page at the moment the frame would be shot.
			const inside =
				createRecorder<
					[
						state: string,
						hovered: boolean,
						finite: number,
						held: string | undefined,
						time: CSSNumberish | null | undefined,
						background: string,
					]
				>()
			const portfolio = createCapturePortfolio(async (state) => {
				const [held] = turn.getAnimations()
				inside.handler(
					state,
					button.matches(':hover'),
					readAnimations(document.documentElement).finite.length,
					held?.playState,
					held?.currentTime,
					readStyle(button, 'background-color'),
				)
				return undefined
			})
			await userEvent.hover(button)
			// Control: before the placement the pointer holds the hover, a transition runs, and the spinner turns.
			expect(button.matches(':hover')).toBe(true)
			expect(readAnimations(document.documentElement).finite.length).toBeGreaterThan(0)
			expect(
				readAnimations(document.documentElement).endless.map((animation) => animation.playState),
			).toEqual(['running'])
			await placeShowcaseCapture(portfolio, 'whole', true)
			await placeViewportCapture(portfolio, 'viewport', true)
			expect(inside.calls).toEqual([
				['whole', false, 0, 'paused', 0, 'rgb(255, 255, 255)'],
				['viewport', false, 0, 'paused', 0, 'rgb(255, 255, 255)'],
			])
			expect(turn.getAnimations()[0]?.playState).toBe('running')
			// Control: an uncaptured placement leaves the hover and the turning spinner as the journey left
			// them, and a capture asked to leave the pointer keeps the hover a drag in flight depends on.
			await userEvent.hover(button)
			await placeShowcaseCapture(portfolio, 'idle', false)
			await placeShowcaseCapture(portfolio, 'dragging', true, undefined, false)
			const later = inside.calls.slice(2).map(([state, hovered, , held]) => [state, hovered, held])
			expect(later).toEqual([
				['idle', true, 'running'],
				['dragging', true, 'paused'],
			])
		})

		it('describes the mounted main region as its accessible tree followed by its forward Tab order, beside a control outside it', () => {
			const root = render(
				[
					'<button type="button">Outside control</button>',
					'<main><h1>Dispatch board</h1><button type="button">Assign driver</button><a href="#top">Open route</a></main>',
				].join(''),
			)
			teardown.add(() => root.remove())
			const lines = describePage().split('\n')
			expect(lines.slice(0, 4)).toEqual([
				'main',
				'  heading "Dispatch board"',
				'  button "Assign driver"',
				'  link "Open route"',
			])
			expect(lines.slice(4)).toEqual(['1. button "Assign driver"', '2. link "Open route"'])
			// Control: a second main region is ambiguous, so the description refuses rather than choosing one.
			const second = render('<main>Second region</main>')
			teardown.add(() => second.remove())
			expect(() => describePage()).toThrow("getByRole('main') resolved to 2 elements")
		})

		it('shows each scroll region at its origin for a whole-page frame except the one holding focus, restores every offset, and logs the regions, beside element, viewport, and uncaptured placements', async () => {
			const text = Array.from({ length: 40 }, (_, line) => `Line ${String(line)}`).join('\n')
			const root = render(
				[
					'<style>',
					'@keyframes capture-turn { to { transform: rotate(360deg); } }',
					'.capture-turn { width: 20px; height: 20px; animation: capture-turn 800ms linear infinite; }',
					'</style>',
					'<div id="pane" style="overflow: auto; height: 60px"><div style="height: 300px">Pane</div></div>',
					`<textarea id="editor" aria-label="Editor" rows="2" style="overflow: auto">${text}</textarea>`,
					'<div id="rail" style="overflow: auto; height: 60px"><div style="height: 300px">Rail</div></div>',
					'<div class="capture-turn"></div>',
				].join(''),
			)
			teardown.add(() => root.remove())
			const pane = requireValue(root.querySelector<HTMLElement>('#pane'))
			const editor = requireValue(root.querySelector<HTMLTextAreaElement>('#editor'))
			const rail = requireValue(root.querySelector<HTMLElement>('#rail'))
			const turn = requireValue(root.querySelector<HTMLElement>('.capture-turn'))
			pane.scrollTop = 120
			rail.scrollTop = 80
			editor.focus()
			editor.scrollTop = 40
			expect(readScrollOffsets([pane, rail, editor])).toEqual([120, 80, 40])
			const inside =
				createRecorder<
					[element: string, offsets: readonly number[], animation: string | undefined]
				>()
			const portfolio = createCapturePortfolio(async (_state, element) => {
				inside.handler(
					element?.id ?? '',
					readScrollOffsets([pane, rail, editor]),
					turn.getAnimations()[0]?.playState,
				)
				return undefined
			})
			const journal = createJournal()
			journal.start()
			try {
				await placeShowcaseCapture(portfolio, 'whole-frame', true)
				await placeShowcaseCapture(portfolio, 'element-frame', true, rail)
				await placeViewportCapture(portfolio, 'viewport-frame', true)
				await placeShowcaseCapture(portfolio, 'idle-frame', false)
			} finally {
				journal.stop()
			}
			const [whole, element, viewport, idle] = inside.calls
			// The whole-page frame resets the regions that do not hold focus, and the focused editor keeps its offset.
			expect(whole?.[1]).toEqual([0, 0, 40])
			// Control: an element frame, a viewport frame, and an uncaptured placement reset nothing.
			expect(element?.[1]).toEqual([120, 80, 40])
			expect(viewport?.[1]).toEqual([120, 80, 40])
			expect(idle?.[1]).toEqual([120, 80, 40])
			expect(readScrollOffsets([pane, rail, editor])).toEqual([120, 80, 40])
			// Every capturing placement holds the endless animation, and the uncaptured one leaves it running.
			expect([whole?.[2], element?.[2], viewport?.[2], idle?.[2]]).toEqual([
				'paused',
				'paused',
				'paused',
				'running',
			])
			expect(turn.getAnimations()[0]?.playState).toBe('running')
			const logged = journal.output.filter((line) => line.startsWith('info: capture '))
			expect(logged.map((line) => line.split('\n')[0])).toEqual([
				'info: capture whole-frame',
				'info: capture element-frame',
				'info: capture viewport-frame',
			])
			expect(logged[0]).toContain('scroll div#pane: left 0/0 top 120/')
			expect(logged[0]).toContain('scroll textarea#editor "Editor": left 0/0 top 40/')
			expect(logged[1]).toContain('scroll div#rail: left 0/0 top 80/')
			expect(logged[1]).not.toContain('#pane')
		})

		it('rounds a fractional crop down to whole pixels for the shot and restores the box afterwards, beside a whole-pixel crop', async () => {
			const root = render(
				[
					'<div id="fractional" style="width: 100.25px; height: 71.5px">Fractional</div>',
					'<div id="whole" style="width: 100px; height: 72px">Whole</div>',
				].join(''),
			)
			teardown.add(() => root.remove())
			const fractional = requireValue(root.querySelector<HTMLElement>('#fractional'))
			const whole = requireValue(root.querySelector<HTMLElement>('#whole'))
			expect(fractional.getBoundingClientRect().height).toBe(71.5)
			const seen =
				createRecorder<[id: string, width: number, height: number, style: string | null]>()
			const portfolio = createCapturePortfolio(async (_state, element) => {
				const frame = requireValue(element)
				const box = frame.getBoundingClientRect()
				seen.handler(frame.id, box.width, box.height, frame.getAttribute('style'))
				return undefined
			})
			await placeShowcaseCapture(portfolio, 'fractional', true, fractional)
			await placeShowcaseCapture(portfolio, 'whole', true, whole)
			const [first, second] = seen.calls
			expect([first?.[1], first?.[2]]).toEqual([100, 71])
			expect(first?.[3]).toContain('box-sizing')
			// Control: a box already in whole pixels keeps its size and gains no size style.
			expect([second?.[1], second?.[2]]).toEqual([100, 72])
			expect(second?.[3]).not.toContain('box-sizing')
			expect(fractional.getBoundingClientRect().height).toBe(71.5)
			expect(fractional.getAttribute('style')).toBe('width: 100.25px; height: 71.5px')
		})

		it('stages no taller viewport and keeps the scroll for a viewport frame, beside the whole-page frame that restages both', async () => {
			const original = { width: innerWidth, height: innerHeight }
			const root = render('<div style="height: 3000px">Tall page</div>')
			teardown.add(() => root.remove())
			teardown.add(() => scrollTo(0, 0))
			const readings =
				createRecorder<[method: string, frame: string, viewport: number, scroll: number]>()
			// A placement restages the tester at the frame's height, never below the viewport, as
			// `captureFrame` does; a view reads the viewport the journey left.
			const portfolio = createCapturePortfolio(
				async (_state, element) => {
					await stagePane(
						1280,
						Math.max(800, Math.ceil(element?.getBoundingClientRect().height ?? 0)),
					)
					readings.handler('place', element?.id ?? '', innerHeight, scrollY)
					return undefined
				},
				async () => {
					readings.handler('view', '', innerHeight, scrollY)
					return undefined
				},
			)
			try {
				await page.viewport(1280, 800)
				await stagePane(1280, 800)
				scrollTo(0, 1100)
				expect(scrollY).toBe(1100)
				await placeViewportCapture(portfolio, 'viewport', true)
				// Control: the whole-page frame restages a viewport as tall as the page, which brings the
				// scroll back to the page top.
				await placeShowcaseCapture(portfolio, 'page', true)
				const [viewport, whole] = [requireValue(readings.calls[0]), requireValue(readings.calls[1])]
				expect(viewport).toEqual(['view', '', 800, 1100])
				expect(whole.slice(0, 2)).toEqual(['place', 'capture-page'])
				expect(whole[2]).toBeGreaterThanOrEqual(3000)
				expect(whole[3]).toBe(0)
			} finally {
				await releasePane()
				await page.viewport(original.width, original.height)
			}
		})

		it('paints the framed element with the surface behind it while its clipping ancestor opens, beside an unclipped control', async () => {
			const surface = 'rgb(240, 248, 255)'
			const transparent = 'rgba(0, 0, 0, 0)'
			const root = render(
				[
					`<div data-stage style="background-color: ${surface}">`,
					'<header style="height: 24px">Banner</header>',
					'<div style="height: 120px">',
					'<div data-scroller style="height: 100px; overflow-y: auto">',
					'<nav data-index style="height: 400px; color: rgb(10, 20, 30)">Index</nav>',
					'</div>',
					'</div>',
					'<footer style="height: 200px; background-color: rgb(255, 0, 0)">Later content</footer>',
					'<aside data-free style="height: 40px">Unclipped</aside>',
					'</div>',
				].join(''),
			)
			teardown.add(() => root.remove())
			const stage = requireValue(root.querySelector<HTMLElement>('[data-stage]'))
			const scroller = requireValue(root.querySelector<HTMLElement>('[data-scroller]'))
			const index = requireValue(root.querySelector<HTMLElement>('[data-index]'))
			const free = requireValue(root.querySelector<HTMLElement>('[data-free]'))
			const priors = [scroller, index, free].map((owner) => owner.getAttribute('style'))
			expect(readStyle(index, 'background-color')).toBe(transparent)
			expect(readStyle(index, 'position')).toBe('static')
			const inside =
				createRecorder<
					[
						framed: boolean,
						overflow: string,
						background: string,
						position: string,
						order: string,
						shots: ReadonlyArray<readonly number[]>,
					]
				>()
			const portfolio = createCapturePortfolio(async (_state, element) => {
				const overflow = readStyle(scroller, 'overflow-y')
				const background = readStyle(index, 'background-color')
				const position = readStyle(index, 'position')
				const order = readStyle(index, 'z-index')
				// The point lies on the footer's band, inside the span the opened element covers.
				const painted = await readShotPixel(stage, 0.9, 0.6)
				index.style.removeProperty('background-color')
				const bare = await readShotPixel(stage, 0.9, 0.6)
				index.style.setProperty('background-color', background)
				index.style.removeProperty('position')
				index.style.removeProperty('z-index')
				const unlifted = await readShotPixel(stage, 0.9, 0.6)
				inside.handler(element === index, overflow, background, position, order, [
					painted,
					bare,
					unlifted,
				])
				return undefined
			})
			await placeShowcaseCapture(portfolio, 'any-state', true, index)
			const [framed, overflow, background, position, order, shots] = requireValue(inside.calls[0])
			expect(framed).toBe(true)
			expect(overflow).toBe('visible')
			// The element of the opened scroller paints the opaque surface it sits on and rises above the
			// footer that follows it, so the footer's red cannot show through the frame.
			expect(matchesColor(background, surface)).toBe(true)
			expect([position, order]).toEqual(['relative', '1'])
			// Controls: the same point reads the footer's red without the paint, and again without the rise
			// above the in-flow footer.
			expect(shots).toEqual([
				[240, 248, 255, 1],
				[255, 0, 0, 1],
				[255, 0, 0, 1],
			])
			expect([scroller, index, free].map((owner) => owner.getAttribute('style'))).toEqual(priors)
			expect(readStyle(index, 'background-color')).toBe(transparent)
			expect(readStyle(scroller, 'overflow-y')).toBe('auto')
			// Control: an element with no clipping ancestor to open keeps its own transparent paint and its
			// flow position, and carries only the banner clearance the staging gives every element.
			const unclipped =
				createRecorder<[background: string, position: string, style: string | null]>()
			const control = createCapturePortfolio(async () => {
				unclipped.handler(
					readStyle(free, 'background-color'),
					readStyle(free, 'position'),
					free.getAttribute('style'),
				)
				return undefined
			})
			await placeShowcaseCapture(control, 'any-state', true, free)
			expect(unclipped.calls).toEqual([
				[transparent, 'static', `${String(priors[2])}; scroll-margin-top: 24px;`],
			])
			expect(free.getAttribute('style')).toBe(priors[2])
		})

		it.each([
			{ framing: 'a whole page', clipped: false },
			{ framing: 'an element inside a clipping scroller', clipped: true },
		])(
			'restores every borrowed style and removes the frame when the placement rejects, framing $framing',
			async ({ clipped }) => {
				const root = render(
					[
						'<header style="height: 24px">Banner</header>',
						'<div class="vh-100" data-frame style="color: rgb(10, 20, 30)">Frame</div>',
						'<div data-scroller style="height: 100px; overflow-y: auto">',
						'<nav data-index style="height: 400px">Index</nav>',
						'</div>',
					].join(''),
				)
				teardown.add(() => root.remove())
				const owners = ['frame', 'scroller', 'index'].map((name) =>
					requireValue(root.querySelector<HTMLElement>(`[data-${name}]`)),
				)
				const priors = owners.map((owner) => owner.getAttribute('style'))
				const during = createRecorder<[styles: ReadonlyArray<string | null>, framed: string]>()
				const portfolio = createCapturePortfolio(async (_state, element) => {
					during.handler(
						owners.map((owner) => owner.getAttribute('style')),
						requireValue(element).id,
					)
					throw new Error('never settled')
				})
				await expect(
					placeShowcaseCapture(portfolio, 'any-state', true, clipped ? owners[2] : undefined),
				).rejects.toThrow('never settled')
				// The staging borrowed the styles while the placement ran, so the restoration that follows is
				// not a reading of untouched attributes.
				const [styled, framed] = requireValue(during.calls[0])
				expect(styled[0]).toContain('height')
				expect(styled[1]?.includes('overflow: visible')).toBe(clipped)
				expect(framed).toBe(clipped ? '' : 'capture-page')
				expect(owners.map((owner) => owner.getAttribute('style'))).toEqual(priors)
				expect(document.getElementById('capture-page')).toBeNull()
			},
		)

		it('creates a portfolio that delegates each state name to its script and lists no placement', async () => {
			const placed = createRecorder<[state: string, element: Element | undefined]>()
			const portfolio = createCapturePortfolio(async (state, element) => {
				placed.handler(state, element)
				return `${state}.png`
			})
			expect(Object.isFrozen(portfolio)).toBe(true)
			expect([portfolio.placements, portfolio.paths, portfolio.files]).toEqual([[], [], []])
			expect(await portfolio.place('first')).toBe('first.png')
			expect(await portfolio.place('second', document.body)).toBe('second.png')
			expect(placed.calls).toEqual([
				['first', undefined],
				['second', document.body],
			])
		})
	})

	describe('layout and recording readings', () => {
		it('records each reported block size of every element in order and stops at disconnect', async () => {
			const root = render(
				'<div data-box="first" style="height: 40px"></div><div data-box="second" style="height: 60px"></div>',
			)
			teardown.add(() => root.remove())
			const first = requireValue(root.querySelector<HTMLElement>('[data-box="first"]'))
			const second = requireValue(root.querySelector<HTMLElement>('[data-box="second"]'))
			const recording = recordBlockSizes([first, second])
			await waitForFrame()
			await waitForFrame()
			expect(recording.sizes).toEqual([40, 60])
			// A fractional height records as the nearest pixel.
			first.style.height = '41.4px'
			await waitForFrame()
			await waitForFrame()
			expect(recording.sizes).toEqual([40, 60, 41])
			// Control: a change after disconnect records nothing.
			recording.disconnect()
			second.style.height = '80px'
			await waitForFrame()
			await waitForFrame()
			expect(recording.sizes).toEqual([40, 60, 41])
		})

		it('records one reading per batch of changes to the named attribute and nothing after disconnect', async () => {
			const root = render('<div data-box data-state="idle" data-other="x"></div>')
			teardown.add(() => root.remove())
			const box = requireValue(root.querySelector<HTMLElement>('[data-box]'))
			const recording = recordAttribute(box, 'data-state', () => box.getAttribute('data-state'))
			expect(recording.count).toBe(0)
			box.setAttribute('data-state', 'busy')
			await waitForCondition('the first change is read', () => recording.count === 1)
			box.setAttribute('data-state', 'done')
			await waitForCondition('the second change is read', () => recording.count === 2)
			// Two changes in one task arrive as one batch that reads the last value.
			box.setAttribute('data-state', 'draft')
			box.setAttribute('data-state', 'final')
			await waitForCondition('the batch is read', () => recording.count === 3)
			expect(recording.calls).toEqual(['busy', 'done', 'final'])
			// Controls: another attribute records nothing, and neither does a change after disconnect.
			box.setAttribute('data-other', 'y')
			await waitForFrame()
			expect(recording.count).toBe(3)
			recording.disconnect()
			box.setAttribute('data-state', 'late')
			await waitForFrame()
			expect(recording.calls).toEqual(['busy', 'done', 'final'])
		})

		it('reads a bar against its window edges, again with padded columns, and leaves the columns as they were', () => {
			const base = adoptSheet(bootstrap)
			teardown.add(() => base.release())
			const root = render(
				[
					'<div data-window style="width: 400px">',
					'<nav data-bar class="px-3">',
					'<div class="row g-0 align-items-center">',
					'<div class="col"><a href="#home">Brand</a></div>',
					'<div class="col-auto"><button class="btn btn-sm btn-primary" type="button">Go</button></div>',
					'</div>',
					'</nav>',
					'</div>',
				].join(''),
			)
			teardown.add(() => root.remove())
			const bar = requireValue(root.querySelector<HTMLElement>('[data-bar]'))
			const columns = Array.from(requireValue(bar.firstElementChild).children)
			const inset = Number.parseFloat(getComputedStyle(bar).paddingLeft)
			const box = bar.getBoundingClientRect()
			const lead = box.left + inset
			const trail = box.right - inset
			const before = columns.map((column) => column.className)
			const offsets = readBarOffsets(bar, lead, trail)
			expect(Math.abs(offsets.lead)).toBeLessThanOrEqual(0.5)
			expect(Math.abs(offsets.trail)).toBeLessThanOrEqual(0.5)
			// A different edge moves the reading by the same distance.
			expect(readBarOffsets(bar, lead + 10, trail - 10).lead).toBeCloseTo(-10, 0)
			expect(readBarOffsets(bar, lead + 10, trail - 10).trail).toBeCloseTo(10, 0)
			const [aligned, padded] = readBarEdges(bar, lead, trail)
			expect(aligned).toEqual(offsets)
			// Control: padding every column moves the brand in and the right-most control back.
			const padding = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) * 3
			expect(padded.lead).toBeCloseTo(padding, 0)
			expect(padded.trail).toBeCloseTo(-padding, 0)
			expect(
				BAR_INSETS.some((name) => columns.some((column) => column.classList.contains(name))),
			).toBe(false)
			expect(columns.map((column) => column.className)).toEqual(before)
			expect(() => readBarOffsets(document.createElement('nav'), 0, 0)).toThrow('Value is required')
			expect(() => readBarEdges(document.createElement('nav'), 0, 0)).toThrow('Value is required')
		})

		it('reads a placed panel as reachable only while it sits whole in the viewport with its controls on top', () => {
			const base = adoptSheet(bootstrap)
			teardown.add(() => base.release())
			const root = render(
				[
					'<div data-menu class="position-fixed bg-body" style="top: 0; left: 0; width: 160px">',
					'<button class="btn btn-sm" type="button">First</button>',
					'<button class="btn btn-sm" type="button">Second</button>',
					'</div>',
					'<div data-tip class="position-fixed start-0 bg-body" style="top: 120px; width: 80px; height: 40px">Tip</div>',
					'<div data-frame class="position-relative overflow-hidden" style="height: 10px; margin-top: 200px">',
					'<div data-clipped class="position-absolute bg-body" style="top: 30px; width: 80px"><button class="btn btn-sm" type="button">Clipped</button></div>',
					'</div>',
				].join(''),
			)
			teardown.add(() => root.remove())
			const menu = requireValue(root.querySelector<HTMLElement>('[data-menu]'))
			const tip = requireValue(root.querySelector<HTMLElement>('[data-tip]'))
			const clipped = requireValue(root.querySelector<HTMLElement>('[data-clipped]'))
			expect(readPanelReach(menu)).toBe(true)
			expect(readPanelReach(tip)).toBe(true)
			// Control: a panel whose bottom leaves the viewport is not whole.
			menu.style.top = `${innerHeight - 10}px`
			expect(readPanelReach(menu)).toBe(false)
			menu.style.top = '0'
			expect(readPanelReach(menu)).toBe(true)
			// Control: an element on top of the panel takes the pointer from its controls and from the
			// panel itself.
			const cover = root.appendChild(document.createElement('div'))
			cover.className = 'position-fixed top-0 start-0 w-100 h-100'
			cover.style.zIndex = '2000'
			expect([readPanelReach(menu), readPanelReach(tip)]).toEqual([false, false])
			cover.remove()
			expect([readPanelReach(menu), readPanelReach(tip)]).toEqual([true, true])
			// Control: a panel inside the viewport but clipped by an overflow-hidden ancestor reads out of
			// reach.
			const place = clipped.getBoundingClientRect()
			expect(place.top >= 0 && place.bottom <= innerHeight).toBe(true)
			expect(readPanelReach(clipped)).toBe(false)
		})

		it('reads an element background alpha as its own layer, beside a stock toast and a detached element', () => {
			const base = adoptSheet(bootstrap)
			teardown.add(() => base.release())
			const root = render(
				[
					'<div data-layer="half" style="background-color: rgb(10 20 30 / 0.5)"></div>',
					'<div data-layer="solid" style="background-color: rgb(10 20 30)"></div>',
					'<div data-layer="clear"></div>',
					'<div data-layer="stock" class="toast"></div>',
					'<div data-layer="body" class="toast bg-body"></div>',
				].join(''),
			)
			teardown.add(() => root.remove())
			const alphas = Object.fromEntries(
				['half', 'solid', 'clear', 'stock', 'body'].map((name) => [
					name,
					readBackgroundAlpha(requireValue(root.querySelector(`[data-layer="${name}"]`))),
				]),
			)
			expect(alphas).toEqual({ half: 0.5, solid: 1, clear: 0, stock: 0.85, body: 1 })
			// Control: a detached element resolves no color.
			expect(() => readBackgroundAlpha(document.createElement('div'))).toThrow(
				'The resolved background color is not a color',
			)
		})

		it('reads the keys of drawn body rows in order, and only the rows whose mark renders when asked', () => {
			const root = render(
				[
					'<table><thead><tr data-table-key="head"><th>Name</th></tr></thead><tbody>',
					'<tr data-table-key="WK-102"><td>Pier lighting <span data-mark>Unsaved</span></td></tr>',
					'<tr><td>Unkeyed</td></tr>',
					'<tr data-table-key="WK-101"><td>Navigation labels <span data-mark style="visibility: hidden">Unsaved</span></td></tr>',
					'<tr data-table-key="WK-103"><td>Harbour <span data-mark hidden>Unsaved</span></td></tr>',
					'</tbody></table>',
				].join(''),
			)
			teardown.add(() => root.remove())
			expect(readRowKeys(root)).toEqual(['WK-102', 'WK-101', 'WK-103'])
			expect(Object.isFrozen(readRowKeys(root))).toBe(true)
			// A mark kept in place but hidden, or not rendered at all, leaves its row out.
			expect(readRowKeys(root, '[data-mark]')).toEqual(['WK-102'])
			// Control: a row that loses its mark leaves the marked list, and the keyed list keeps it.
			requireValue(root.querySelector('[data-table-key="WK-102"] [data-mark]')).remove()
			expect(readRowKeys(root, '[data-mark]')).toEqual([])
			expect(readRowKeys(root)).toEqual(['WK-102', 'WK-101', 'WK-103'])
			expect(readRowKeys(document.createElement('div'))).toEqual([])
		})

		it('reads the start and end edges of a control text inside its border and padding', () => {
			const root = render(
				[
					'<div style="position: absolute; left: 100px; top: 0">',
					'<input data-field style="box-sizing: border-box; width: 200px; border: 3px solid; padding: 0 12px 0 7px">',
					'</div>',
				].join(''),
			)
			teardown.add(() => root.remove())
			const field = requireValue(root.querySelector<HTMLElement>('[data-field]'))
			const box = field.getBoundingClientRect()
			expect(readTextEdge(field, false)).toBeCloseTo(box.left + 10, 3)
			expect(readTextEdge(field, true)).toBeCloseTo(box.right - 15, 3)
			// Control: more padding moves each edge inward by the padding it adds.
			field.style.padding = '0 20px 0 17px'
			expect(readTextEdge(field, false)).toBeCloseTo(box.left + 20, 3)
			expect(readTextEdge(field, true)).toBeCloseTo(box.right - 23, 3)
		})

		it('reads the width a select lacks to show its widest option, and restores the style it found', () => {
			const root = render(
				[
					'<select data-narrow style="width: 40px"><option>A</option><option>Protection and padding</option></select>',
					'<select data-wide style="width: 400px; color: rgb(10, 20, 30)"><option>A</option><option>Protection and padding</option></select>',
					'<input data-date type="date" value="2026-11-16">',
				].join(''),
			)
			teardown.add(() => root.remove())
			const narrow = requireValue(root.querySelector<HTMLElement>('[data-narrow]'))
			const wide = requireValue(root.querySelector<HTMLElement>('[data-wide]'))
			const date = requireValue(root.querySelector<HTMLElement>('[data-date]'))
			expect(readInlineShortfall(narrow)).toBeGreaterThan(0.5)
			expect(narrow.getAttribute('style')).toBe('width: 40px')
			expect(readInlineShortfall(wide)).toBeLessThan(0)
			expect(wide.getAttribute('style')).toBe('width: 400px; color: rgb(10, 20, 30)')
			// A field at its intrinsic width lacks nothing and gains no style attribute.
			expect(readInlineShortfall(date)).toBeCloseTo(0, 3)
			expect(date.hasAttribute('style')).toBe(false)
			expect(root.querySelectorAll('select, input')).toHaveLength(3)
			// Control: the narrow select widened past its option lacks nothing.
			narrow.style.width = '400px'
			expect(readInlineShortfall(narrow)).toBeLessThan(0)
			expect(narrow.getAttribute('style')).toBe('width: 400px;')
		})

		it('reads a control shortfall without writing an attribute to the control', () => {
			const root = render('<input data-date type="date" value="2026-11-16">')
			teardown.add(() => root.remove())
			const date = requireValue(root.querySelector<HTMLElement>('[data-date]'))
			const observer = new MutationObserver(() => undefined)
			observer.observe(date, { attributes: true })
			try {
				// Control: a write to the control, even one undone, reaches the observer.
				date.style.setProperty('width', 'auto')
				date.removeAttribute('style')
				expect(observer.takeRecords().length).toBeGreaterThan(0)
				// The reader writes nothing to the control.
				readInlineShortfall(date)
				expect(observer.takeRecords()).toHaveLength(0)
			} finally {
				observer.disconnect()
			}
		})

		it('reads one box per rendered line, each at its own edge, beside an element with no text', () => {
			const root = render(
				[
					'<div style="width: 70px; font: 16px monospace">',
					'<p data-run="start" style="text-align: left">abcdef gh</p>',
					'<p data-run="center" style="text-align: center">abcdef gh</p>',
					'<p data-run="end" style="text-align: right">abcdef gh</p>',
					'<p data-run="empty"></p>',
					'<p data-run="nested"><span>abcdef gh</span></p>',
					'<p data-run="icon"><i style="display: inline-block; width: 10px; height: 10px"></i>abcdef gh</p>',
					'</div>',
				].join(''),
			)
			teardown.add(() => root.remove())
			expect(readRunBoxes(root, 'start')).toHaveLength(2)
			// The start run begins both lines at the block's edge; the centered run's shorter line begins
			// inside it; the end run's lines meet the block's right edge instead.
			const [first = 0, second = 0] = readRunBoxes(root, 'start').map((box) => box.left)
			expect(second).toBeCloseTo(first, 1)
			const [centerFirst = 0, centerSecond = 0] = readRunBoxes(root, 'center').map(
				(box) => box.left,
			)
			expect(centerSecond).toBeGreaterThan(centerFirst)
			const rights = readRunBoxes(root, 'end').map((box) => box.right)
			expect(rights[1]).toBeCloseTo(rights[0] ?? 0, 0)
			// An inline element adds no border box of its own: text inside a span, or beside an icon, still
			// reads one box per line.
			expect(readRunBoxes(root, 'nested')).toHaveLength(2)
			expect(readRunBoxes(root, 'icon')).toHaveLength(2)
			// Control: an element with no text has no line.
			expect(readRunBoxes(root, 'empty')).toEqual([])
		})
	})

	describe('sweep populations', () => {
		it('collects each rendered element with its own text and leaves out the excluded subtrees', () => {
			const root = render(
				[
					'<p>Harbor manifest</p>',
					'<p><span>Berth 4</span></p>',
					'<p> </p>',
					'<p hidden>Hidden note</p>',
					'<div aria-hidden="true"><span>Decorative</span></div>',
					'<span class="visually-hidden">Screen reader note</span>',
					'<button type="button" disabled>Disabled save</button>',
					'<fieldset disabled><legend>Locked group</legend></fieldset>',
					'<a href="#manifest" aria-disabled="true">Unavailable link</a>',
					'<span class="disabled">Off</span>',
					'<span class="placeholder">Loading</span>',
					'<select aria-label="Pier"><option>North pier</option></select>',
					'<div style="display: none">Undisplayed</div>',
					'<figure class="card"><div class="card-body"><p>Example text</p></div></figure>',
					'<section><nav aria-label="Breadcrumb"><a href="#reference">Reference</a></nav>',
					'<figure class="card"><div class="card-body"><p>Specimen text</p></div>',
					'<figcaption class="card-footer"><span>Caption title</span></figcaption></figure></section>',
				].join(''),
			)
			teardown.add(() => root.remove())
			// The select joins by its selected label, which its own color paints.
			expect(collectTextSubjects(root).map((element) => element.textContent)).toStrictEqual([
				'Harbor manifest',
				'Berth 4',
				'North pier',
				'Example text',
				'Reference',
				'Caption title',
			])
			const paragraph = requireValue(root.querySelector('p'))
			expect(collectTextSubjects(paragraph)).toStrictEqual([paragraph])
			// Admitted control: the excluded button joins the population once it is enabled.
			const button = requireValue(root.querySelector('button'))
			button.disabled = false
			expect(collectTextSubjects(root)).toContain(button)
		})

		it('collects the rendered state marks and reads each paint against the surface behind it', () => {
			const root = render(
				[
					'<div style="background: #ffffff; padding: 4px">',
					'<ul class="nav nav-pills"><li><a class="nav-link active" href="#north" style="background: #0d6efd">North</a></li>',
					'<li><a class="nav-link" href="#south">South</a></li></ul>',
					'<input class="form-check-input" type="checkbox" checked aria-label="Checked" style="background-color: #0d6efd">',
					'<input class="form-check-input" type="checkbox" aria-label="Unchecked">',
					'<input class="form-check-input" type="checkbox" checked disabled aria-label="Disabled">',
					'<input class="form-control is-invalid" aria-label="Invalid" style="border: 1px solid #dc3545">',
					'<div class="list-group"><a class="list-group-item active" href="#faint" style="background: #e9ecef">Faint</a></div>',
					'<p class="is-valid" hidden>Hidden valid</p>',
					'<button type="button" class="btn" aria-pressed="true" style="background: #0d6efd; color: #ffffff">Pressed</button>',
					'<button type="button" class="btn active" style="background: #f8f9fa">Faint active</button>',
					'<button type="button" class="btn" aria-pressed="false" style="background: #f8f9fa">Released</button>',
					'</div>',
				].join(''),
			)
			teardown.add(() => root.remove())
			const marks = collectStateMarks(root)
			// A pressed or active button is a mark by its fill; a released one is not.
			expect(marks.map((mark) => readName(mark))).toStrictEqual([
				'North',
				'Checked',
				'Unchecked',
				'Invalid',
				'Faint',
				'Pressed',
				'Faint active',
			])
			const ratios = marks.map((mark) => Number(readMarkContrast(mark).toFixed(2)))
			expect(ratios.slice(0, 4).every((ratio) => ratio >= 3)).toBe(true)
			expect(requireValue(ratios[5])).toBeGreaterThanOrEqual(3)
			// Excluded controls: a mark painted near its surface reads under the bar.
			expect(ratios[4]).toBeLessThan(3)
			expect(requireValue(ratios[6])).toBeLessThan(3)
			expect(Number(readMarkContrast(requireValue(marks[0])).toFixed(2))).toBe(4.5)
		})

		it('reads an active option and a pressed selector inside an active row by the solid fill that carries the selection', () => {
			const root = render(
				'<section style="background: white"><div data-vn-combobox><button role="option" aria-selected="true" style="background: #0d6efd">Option</button><button role="option" aria-selected="false" style="background: #eeeeee">Idle</button></div><div class="list-group"><div class="list-group-item active" style="background: #0d6efd"><button class="btn" aria-pressed="true" style="background: transparent">File</button></div></div><button class="btn" aria-pressed="true" style="background: transparent">Loose</button></section>',
			)
			teardown.add(() => root.remove())
			// The idle option is no mark; the active row and its pressed selector are.
			expect(collectStateMarks(root).map((mark) => readName(mark))).toEqual([
				'Option',
				'',
				'File',
				'Loose',
			])
			const [option, row, file, loose] = collectStateMarks(root).map((mark) =>
				Number(readMarkContrast(mark).toFixed(2)),
			)
			expect([option, row, file]).toEqual([4.5, 4.5, 4.5])
			// Control: a pressed button outside an active row reads its own transparent fill.
			expect(loose).toBe(1)
			const active = requireValue(root.querySelector<HTMLElement>('[aria-selected="true"]'))
			active.style.backgroundColor = '#eeeeee'
			// Control: a faint option fill reads under the bar.
			expect(readMarkContrast(active)).toBeLessThan(3)
		})

		it('reads an unchecked box by its rest boundary over its own fill, beside a box with a faint boundary', () => {
			const root = render(
				[
					'<div style="background: #ffffff; padding: 4px">',
					'<input class="form-check-input" type="checkbox" aria-label="Strong" style="appearance: none; background: #ffffff; border: 1px solid #595c5f">',
					'<input class="form-check-input" type="checkbox" aria-label="Faint" style="appearance: none; background: #ffffff; border: 1px solid #dee2e6">',
					'<input class="form-check-input" type="radio" aria-label="Radio" style="appearance: none; background: #ffffff; border: 1px solid #595c5f">',
					'<input class="form-check-input" type="checkbox" aria-label="Mixed" style="appearance: none; background: #ffffff; border: 1px solid #dee2e6">',
					'<input class="form-check-input" type="checkbox" aria-label="Checked" checked style="appearance: none; background: #ffffff; border: 1px solid #dee2e6">',
					'<input class="form-check-input" type="checkbox" aria-label="Off" disabled style="appearance: none; background: #ffffff; border: 1px solid #dee2e6">',
					'</div>',
				].join(''),
			)
			teardown.add(() => root.remove())
			const mixed = requireValue(root.querySelector<HTMLInputElement>('[aria-label="Mixed"]'))
			mixed.indeterminate = true
			const marks = collectStateMarks(root).map((mark) => [
				readName(mark),
				Number(readMarkContrast(mark).toFixed(2)),
			])
			// The disabled box is outside the population; the indeterminate box reads its fill, not its border.
			expect(marks.map(([name]) => name)).toStrictEqual([
				'Strong',
				'Faint',
				'Radio',
				'Mixed',
				'Checked',
			])
			const reading = Object.fromEntries(marks)
			expect(requireValue(reading.Strong)).toBeGreaterThanOrEqual(3)
			expect(requireValue(reading.Radio)).toBeGreaterThanOrEqual(3)
			expect(requireValue(reading.Faint)).toBeLessThan(3)
			// A faint border reads the same on the box's own white fill as on the white surface behind it.
			expect(requireValue(reading.Faint)).toBeCloseTo(1.3, 1)
		})

		it('reads a table badge against the state shadow its cell paints, beside a cell that paints none', () => {
			const root = render(
				[
					'<table><tbody><tr>',
					buildShadowCell('rgba(0, 0, 0, 0.1)', buildBadgeMarkup('#e9ecef', '0 solid transparent')),
					buildShadowCell('rgba(0, 0, 0, 0.1)', buildBadgeMarkup('#e9ecef', '1px solid #6c757d')),
					buildShadowCell('rgba(0, 0, 0, 0)', buildBadgeMarkup('#e9ecef', '0 solid transparent')),
					'</tr></tbody></table>',
					'<span id="orphan">Open</span>',
				].join(''),
			)
			teardown.add(() => root.remove())
			const [flat, ruled, plain] = Array.from(
				root.querySelectorAll('span:not(#orphan)'),
				(element) => readBadgeReading(element),
			)
			// A fill that matches the shaded surface reads as no fill at all, and draws no border.
			expect(requireValue(flat).fill).toBeLessThan(1.1)
			expect(requireValue(flat).border).toBe(1)
			expect(requireValue(flat).text).toBeGreaterThanOrEqual(4.5)
			// A drawn border sets the badge off by its own contrast against the same surface.
			expect(requireValue(ruled).fill).toBeCloseTo(requireValue(flat).fill, 5)
			expect(requireValue(ruled).border).toBeGreaterThan(3)
			// Control: the same fill in a cell that paints no state shadow reads against the cell's own
			// background, so the reading follows the shadow and not the fill alone.
			expect(requireValue(plain).fill).toBeGreaterThan(requireValue(flat).fill + 0.1)
			expect(() => readBadgeReading(requireValue(root.querySelector('#orphan')))).toThrow(
				'Value is required',
			)
		})

		it('collects rendered values, selected labels, and shown placeholders as text a person sees', () => {
			const root = render(
				[
					'<div style="background: #ffffff; padding: 4px">',
					'<input class="form-control" aria-label="Filled" value="Harbor" style="color: #212529">',
					'<input class="form-control" aria-label="Empty" placeholder="Find a berth" style="color: #212529">',
					'<input class="form-control" aria-label="Faint hint" placeholder="Faint" style="color: #212529">',
					'<input class="form-control" aria-label="Blank" placeholder=" ">',
					'<textarea class="form-control" aria-label="Notes">Drafted</textarea>',
					'<select class="form-select" aria-label="Pier"><option>North pier</option></select>',
					'<input type="checkbox" class="form-check-input" aria-label="Box" value="on">',
					'<input type="hidden" value="secret">',
					'</div>',
				].join(''),
			)
			teardown.add(() => root.remove())
			const sheet = adoptSheet(
				'input[aria-label="Faint hint"]::placeholder { color: #c0c0c0 } input[aria-label="Empty"]::placeholder { color: #212529 }',
			)
			teardown.add(() => sheet.release())
			// The filled field, the textarea, and the select carry text their own color paints; the
			// empty fields, the box, and the hidden input do not.
			expect(collectTextSubjects(root).map((element) => readName(element))).toStrictEqual([
				'Filled',
				'Notes',
				'Pier',
			])
			const placeholders = collectPlaceholderSubjects(root)
			expect(placeholders.map((element) => readName(element))).toStrictEqual([
				'Empty',
				'Faint hint',
			])
			const [legible, faint] = placeholders.map((field) =>
				readColorContrast(field, readStyle(field, 'color', '::placeholder')),
			)
			expect(legible).toBeGreaterThanOrEqual(4.5)
			// Excluded control: a faint placeholder reads under the bar.
			expect(faint).toBeLessThan(4.5)
			// A typed value takes the field out of the placeholder population and into the text one.
			const empty = requireValue(root.querySelector<HTMLInputElement>('input[aria-label="Empty"]'))
			empty.value = 'Berth'
			expect(collectPlaceholderSubjects(root).map((element) => readName(element))).toStrictEqual([
				'Faint hint',
			])
			expect(collectTextSubjects(root)).toContain(empty)
		})
	})

	describe('focus ring readings', () => {
		it('renders the planted controls on two surfaces under each look and walks one ring per Tab stop', async () => {
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			for (const look of CONTRAST_LOOKS) {
				const fixture = renderContrastLook(look, '', FOCUS_CONTROLS)
				teardown.add(() => fixture.remove())
				const root = requireValue(fixture.firstElementChild)
				expect(root.getAttribute('data-bs-theme')).toBe(look.mode)
				expect(root.getAttribute('data-vn-theme')).toBe(look.pack ? 'one-half' : null)
				expect(fixture.querySelectorAll('[data-surface]')).toHaveLength(2)
				// Each toggle id is unique per surface, so every label drives its own input.
				const ids = Array.from(fixture.querySelectorAll('[id]'), (element) => element.id)
				expect(new Set(ids).size).toBe(ids.length)
				const readings = await readFocusWalk(fixture)
				const stops = Array.from(fixture.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
					(element) => !element.hasAttribute('data-start') && !element.hasAttribute('data-end'),
				)
				expect(readings.map(({ name }) => name)).toEqual(
					stops.map(
						(element) =>
							`${element.localName}${element.classList.length === 0 ? '' : `.${[...element.classList].join('.')}`}`,
					),
				)
				expect(readings.every(({ visible }) => visible)).toBe(true)
				expect(document.activeElement).toBe(requireValue(fixture.querySelector('[data-end]')))
			}
			const empty = render('<div><button type="button">Lone</button></div>')
			teardown.add(() => empty.remove())
			await expect(readFocusWalk(empty)).rejects.toThrow('The root holds no start element')
		})

		it('refuses a walk whose Tab stops loop back without reaching the end', async () => {
			const fixture = render(
				'<div><button type="button" data-start>Start</button><button type="button">A</button><button type="button" data-last>B</button></div>',
			)
			teardown.add(() => fixture.remove())
			const start = requireValue(fixture.querySelector<HTMLElement>('[data-start]'))
			// A focus trap: Tab on the last stop returns to the start, so the order never leaves the root.
			requireValue(fixture.querySelector<HTMLElement>('[data-last]')).addEventListener(
				'keydown',
				(event) => {
					if (event.key !== 'Tab') return
					event.preventDefault()
					start.focus()
				},
			)
			await expect(readFocusWalk(fixture)).rejects.toThrow('The focus walk did not end')
		})

		it('reads a ring from the control that holds it, from a toggle label, and none from an unfocused control', async () => {
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = renderContrastLook(
				requireValue(CONTRAST_LOOKS[0]),
				'',
				'<button type="button" class="btn btn-primary">Save</button><input type="checkbox" class="btn-check" id="focus-toggle"><label class="btn btn-outline-primary" for="focus-toggle">Toggle</label>',
			)
			teardown.add(() => fixture.remove())
			const [save, toggle] = await readFocusWalk(fixture)
			// Bootstrap draws each button's ring as its variant shadow, which the reading measures.
			expect(requireValue(save).shadow).not.toBe('none')
			expect(requireValue(save).ratio).toBeDefined()
			// The hidden input draws no ring of its own; its label wears the reading.
			expect(requireValue(toggle).name).toBe('input.btn-check')
			expect(requireValue(toggle).shadow).not.toBe('none')
			expect(requireValue(toggle).ratio).toBeDefined()
			// Control: read from the hidden input itself, the same stop shows no ring.
			const input = requireValue(fixture.querySelector<HTMLElement>('.btn-check'))
			input.focus()
			expect(readFocusRing(input).shadow).toBe('none')
			// A control that holds no focus reads no ring.
			const idle = requireValue(fixture.querySelector<HTMLElement>('.btn-primary'))
			idle.blur()
			const unfocused = readFocusRing(idle)
			expect(unfocused.visible).toBe(false)
			expect(unfocused.ratio).toBeUndefined()
		})

		it('renders one resizable table under each look with a named separator in its first header cell', () => {
			for (const look of CONTRAST_LOOKS) {
				const { fixture, surface, table, cell, separator, start } = renderResizerLook(look)
				teardown.add(() => fixture.remove())
				expect(surface.getAttribute('data-bs-theme'), `${look.name}`).toBe(look.mode)
				expect(surface.getAttribute('data-vn-theme'), `${look.name}`).toBe(
					look.pack ? 'one-half' : null,
				)
				expect(surface.className, `${look.name}`).toBe('bg-body text-body')
				expect(table.hasAttribute('data-vn-resizer')).toBe(true)
				expect(table.style.width).toBe('480px')
				expect(cell).toBe(table.tHead?.rows[0]?.cells[0])
				expect(separator.parentElement).toBe(cell)
				expect(separator.getAttribute('role')).toBe('separator')
				expect(separator.getAttribute('aria-label')).toBe('Destination column width')
				expect(separator.tabIndex).toBe(0)
				expect(start.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
			}
		})

		it('renders one splitter under each look with its parts, a hidden primary when collapsed, and an Intake window when tinted', () => {
			for (const look of CONTRAST_LOOKS) {
				const plain = renderSplitterLook(look)
				const collapsed = renderSplitterLook(look, { collapsed: true })
				const over = renderSplitterLook(look, { over: true })
				for (const fixture of [plain, collapsed, over]) teardown.add(() => fixture.fixture.remove())
				expect(plain.surface.getAttribute('data-bs-theme'), `${look.name}`).toBe(look.mode)
				expect(plain.surface.getAttribute('data-vn-theme'), `${look.name}`).toBe(
					look.pack ? 'one-half' : null,
				)
				expect(plain.surface.className, `${look.name}`).toBe('bg-body text-body')
				expect(plain.host.style.width).toBe('400px')
				expect(plain.host.style.height).toBe('240px')
				expect(plain.host.children).toHaveLength(3)
				expect(plain.separator.getAttribute('role')).toBe('separator')
				expect(plain.separator.tabIndex).toBe(0)
				expect(plain.start.hasAttribute('data-start')).toBe(true)
				expect(plain.primary.hasAttribute('hidden')).toBe(false)
				expect(collapsed.primary.hasAttribute('hidden')).toBe(true)
				expect(plain.host.parentElement).toBe(plain.surface)
				expect(over.host.parentElement?.hasAttribute('data-vn-intake')).toBe(true)
				expect(over.host.parentElement?.hasAttribute('data-vn-over')).toBe(true)
			}
		})

		it('reads a splitter separator ring from its grip, and none where the grip paints no ring', async () => {
			const bare = adoptSheet(bootstrap)
			teardown.add(() => bare.release())
			const { fixture } = renderSplitterLook(requireValue(CONTRAST_LOOKS[0]))
			teardown.add(() => fixture.remove())
			// Without the Veneer sheet the separator's own box keeps the browser's ring and its grip paints
			// none, so the reading carries no ratio: the control a ring reading must be able to fail on.
			const [stock] = await readFocusWalk(fixture)
			expect(requireValue(stock).owned).toBe(true)
			expect(requireValue(stock).visible).toBe(true)
			expect(requireValue(stock).style).toBe('none')
			expect(requireValue(stock).shadow).toBe('none')
			expect(requireValue(stock).ratio).toBeUndefined()
			const veneer = adoptSheet(styles)
			teardown.add(() => veneer.release())
			const [ring] = await readFocusWalk(fixture)
			expect(requireValue(ring).visible).toBe(true)
			// The grip draws Bootstrap's ring as a shadow halo and no outline, so the reading takes the
			// shadow and carries no outline ratio.
			expect(requireValue(ring).style).toBe('none')
			expect(requireValue(ring).width).toBe(0)
			expect(requireValue(ring).shadow).toMatch(/0px 0px 0px 4px$/)
			expect(requireValue(ring).ratio).toBeUndefined()
		})

		it("names the readings that show no focus, the ones that draw the heavy ring, and the ones that draw the browser's own outline, beside the pack's treatment", async () => {
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const controls =
				'<button type="button" class="btn btn-secondary">Button</button><input class="form-control" aria-label="Field"><a href="#focus-link">Link</a>'
			const stock = renderContrastLook(requireValue(CONTRAST_LOOKS[0]), '', controls)
			teardown.add(() => stock.remove())
			const heavy = renderContrastLook(requireValue(CONTRAST_LOOKS[0]), '', controls)
			teardown.add(() => heavy.remove())
			const release = plantHeavyRing(requireValue(heavy.firstElementChild))
			teardown.add(release)
			// Bootstrap's shadow on the button and field and the floor's outline on the link all show focus.
			const readings = await readFocusWalk(stock)
			expect(readings.map(({ label }) => label)).toEqual([
				'Button',
				'Field',
				'Link',
				'Button',
				'Field',
				'Link',
			])
			expect(readings.map(({ shadow, style }) => (shadow === 'none' ? style : 'shadow'))).toEqual([
				'shadow',
				'shadow',
				'solid',
				'shadow',
				'shadow',
				'solid',
			])
			expect(collectBareFocus(readings)).toEqual([])
			expect(collectHeavyRings(readings)).toEqual([])
			expect(collectBrowserOutlines(readings)).toEqual([])
			// Control: the planted browser outline draws on every one of the same controls, and shows focus.
			const outlined = renderContrastLook(requireValue(CONTRAST_LOOKS[0]), '', controls)
			teardown.add(() => outlined.remove())
			const releaseOutline = plantBrowserOutline(requireValue(outlined.firstElementChild))
			teardown.add(releaseOutline)
			const autos = await readFocusWalk(outlined)
			expect(collectBrowserOutlines(autos).map(({ label }) => label)).toEqual(
				autos.map(({ label }) => label),
			)
			expect(collectBareFocus(autos)).toEqual([])
			releaseOutline()
			expect(collectBrowserOutlines(await readFocusWalk(outlined))).toEqual([])
			// Control: the planted heavy ring draws on every one of the same controls.
			const scoped = await readFocusWalk(heavy)
			expect(collectHeavyRings(scoped).map(({ label }) => label)).toEqual(
				scoped.map(({ label }) => label),
			)
			expect(collectBareFocus(scoped)).toEqual([])
			// Released, the same controls fall back to Bootstrap's own treatment.
			release()
			expect(collectHeavyRings(await readFocusWalk(heavy))).toEqual([])
			// A reading never shown, and one with no outline and no shadow, show no focus.
			const [button] = readings
			const planted = [
				{ ...requireValue(button), visible: false },
				{ ...requireValue(button), style: 'none', shadow: 'none' },
				{ ...requireValue(button), style: 'solid', width: 0, shadow: 'none' },
				{ ...requireValue(button), style: 'auto', shadow: 'none' },
			]
			expect(collectBareFocus(planted)).toEqual(planted.slice(0, 3))
			// The browser's outline counts only on a visible reading.
			expect(
				collectBrowserOutlines([
					{ ...requireValue(button), visible: false, style: 'auto' },
					{ ...requireValue(button), style: 'solid' },
				]),
			).toEqual([])
			// A ring in another color or of no width is not the heavy ring; a thinner one and an owned
			// control's are.
			const [ring] = scoped
			const thin = { ...requireValue(ring), width: 2 }
			const owned = { ...requireValue(ring), owned: true }
			expect(
				collectHeavyRings([
					{ ...requireValue(ring), color: 'rgb(13, 110, 253)' },
					{ ...requireValue(ring), width: 0 },
				]),
			).toEqual([])
			expect(collectHeavyRings([thin, owned])).toEqual([thin, owned])
		})

		it('names a near-black ring in an outline or a spread shadow, and no blurred shadow, half-opaque ring, bright ring, or ring that does not show', async () => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = renderContrastLook(
				requireValue(CONTRAST_LOOKS[2]),
				'',
				'<button type="button" class="btn btn-secondary">Button</button><a href="#focus-link">Link</a>',
			)
			teardown.add(() => fixture.remove())
			const readings = await readFocusWalk(fixture)
			expect(readings).not.toHaveLength(0)
			expect(collectDarkRings(readings)).toEqual([])
			// Control: the planted heavy ring is near black in a light mode, on every one of the same controls.
			const release = plantHeavyRing(requireValue(fixture.firstElementChild))
			teardown.add(release)
			const heavy = await readFocusWalk(fixture)
			expect(collectDarkRings(heavy).map(({ label }) => label)).toEqual(
				heavy.map(({ label }) => label),
			)
			const ring = requireValue(readings[0])
			const shadows = [
				'rgb(16, 16, 16) 0px 0px 0px 2px',
				'rgba(0, 0, 0, 0.8) 0px 0px 0px 2px inset',
				'rgb(255, 255, 255) 0px 0px 0px 1px, rgb(40, 44, 52) 0px 0px 0px 3px',
				'rgba(0, 0, 0, 0.5) 0px 0px 0px 2px',
				'rgb(0, 0, 0) 0px 8px 16px 0px',
				'rgb(0, 0, 0) 0px 0px 0px 0px',
				'rgb(97, 175, 239) 0px 0px 0px 2px',
				'none',
			]
			expect(
				shadows.map((shadow) => collectDarkRings([{ ...ring, style: 'none', shadow }]).length),
			).toEqual([1, 1, 1, 0, 0, 0, 0, 0])
			expect(
				collectDarkRings([
					{ ...ring, shadow: 'none', style: 'solid', width: 0, color: 'rgb(0, 0, 0)' },
					{
						...ring,
						shadow: 'none',
						style: 'solid',
						width: 2,
						color: 'rgb(0, 0, 0)',
						visible: false,
					},
				]),
			).toEqual([])
		})

		it('counts the near-black pixels of a black box and none of a dark surface', async () => {
			const fixture = render(
				'<div style="width: 20px; height: 20px; background: rgb(33, 37, 41)" data-surface></div><div style="width: 20px; height: 20px; background: rgb(16, 16, 16)" data-black></div>',
			)
			teardown.add(() => fixture.remove())
			expect(await countDarkPixels(requireValue(fixture.querySelector('[data-surface]')))).toBe(0)
			expect(
				await countDarkPixels(requireValue(fixture.querySelector('[data-black]'))),
			).toBeGreaterThan(0)
		})

		it('reads the ring width and matches the ring shadow of a field, which renders no child, and of a box in the default look and One Half, and refuses another width, color, or inset', () => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			for (const look of CONTRAST_LOOKS) {
				const fixture = renderContrastLook(
					look,
					'',
					'<input class="form-control" aria-label="Field"><div class="card">Box</div>',
				)
				teardown.add(() => fixture.remove())
				const width = look.pack ? 2 : 4
				for (const scope of fixture.querySelectorAll('input, .card')) {
					const label = `${look.name} ${scope.localName}`
					const ring = `${readToken(scope, '--bs-focus-ring-color')} 0px 0px 0px`
					expect(readRingWidth(scope), `${label}`).toBe(width)
					expect(
						[
							`${ring} ${String(width)}px`,
							`${ring} ${String(width)}px inset`,
							`${ring} 3px`,
							`rgb(0, 0, 0) 0px 0px 0px ${String(width)}px`,
							'none',
						].map((shadow) => [
							matchesRingShadow(shadow, scope),
							matchesRingShadow(shadow, scope, true),
						]),
						`${label}`,
					).toEqual([
						[true, false],
						[false, true],
						[false, false],
						[false, false],
						[false, false],
					])
				}
			}
		})

		it('reads the outline of the picker button inside a date field after Tab presses reach it, and none on a text field', async () => {
			const fixture = render(
				'<button type="button" data-start>Start</button><input type="date" aria-label="Day" data-date><input type="text" aria-label="Note" data-text>',
			)
			teardown.add(() => fixture.remove())
			const date = requireValue(fixture.querySelector<HTMLInputElement>('[data-date]'))
			const text = requireValue(fixture.querySelector<HTMLInputElement>('[data-text]'))
			requireValue(fixture.querySelector<HTMLElement>('[data-start]')).focus()
			expect(requireValue(await readPickerOutline(date)).style).toBe('none')
			let outline = await readPickerOutline(date)
			for (let presses = 0; presses < 8 && outline?.style === 'none'; presses++) {
				await userEvent.tab()
				outline = await readPickerOutline(date)
			}
			expect(requireValue(outline).style).not.toBe('none')
			expect(document.activeElement).toBe(date)
			expect(await readPickerOutline(text)).toBeUndefined()
		})

		it("reads each target that script focuses and the browser draws its own outline on, beside the pack's floor that replaces it", async () => {
			const fixture = render(
				'<button type="button">Start</button><h2 tabindex="-1">Delivery</h2><a href="#harbor" tabindex="-1">Berths</a><div inert><a href="#harbor" tabindex="-1">Held</a></div><div hidden><a href="#harbor" tabindex="-1">Away</a></div>',
			)
			teardown.add(() => fixture.remove())
			const bare = await readShowcaseTargets()
			expect(bare.map(({ label }) => label)).toEqual(['Delivery', 'Berths'])
			expect(collectBrowserOutlines(bare).map(({ label }) => label)).toEqual(['Delivery', 'Berths'])
			// Control: with the floor adopted the heading draws no ring and the link draws the pack's.
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const floored = await readShowcaseTargets()
			expect(floored.map(({ style }) => style)).toEqual(['none', 'solid'])
			expect(collectBrowserOutlines(floored)).toEqual([])
		})

		it('reads every reachable control of the mounted page, leaving out the overlaid quote controls by default', async () => {
			try {
				await page.viewport(1280, 900)
				await buildShowcase()
				await enterPage('Launch')
				const readings = await readShowcaseRings()
				const labels = readings.map(({ label }) => label)
				expect(readings.length).toBeGreaterThan(20)
				expect(labels).toContain('Contact sales')
				for (const label of ['Quote 1', 'Quote 2', 'Quote 3', 'Previous quote', 'Next quote'])
					expect(labels).not.toContain(label)
				expect(document.querySelectorAll(OVERLAID_CONTROLS)).toHaveLength(5)
				const everything = await readShowcaseRings('[data-none]')
				expect(everything.map(({ label }) => label)).toEqual(
					expect.arrayContaining(['Quote 1', 'Previous quote', 'Next quote']),
				)
				expect(everything).toHaveLength(readings.length + 5)
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
			}
		})

		it('collects the planted check controls of one state from each surface', () => {
			const fixture = renderContrastLook(
				requireValue(CONTRAST_LOOKS[0]),
				'contrast-check',
				BOUNDARY_CONTROLS,
			)
			teardown.add(() => fixture.remove())
			for (const state of [
				'check',
				'radio',
				'switch',
				'checked',
				'mixed',
				'invalid',
				'valid',
				'disabled',
			]) {
				const boxes = collectBoundaryBoxes(fixture, state)
				expect(boxes, `${state}`).toHaveLength(2)
				expect(
					boxes.map((box) => box.closest('[data-surface]')?.getAttribute('data-surface')),
				).toEqual(['body', 'tertiary'])
			}
			expect(collectBoundaryBoxes(fixture, 'absent')).toEqual([])
		})

		it('reads a field at rest by its boundary over its own fill, and leaves out a focused, flush, disabled, or held field', () => {
			const root = render(
				[
					'<div style="background: #ffffff; padding: 4px">',
					'<input class="form-control" data-state="strong" aria-label="Strong" style="appearance: none; background: #ffffff; border: 1px solid #595c5f">',
					'<input class="form-control" data-state="faint" aria-label="Faint" style="appearance: none; background: #ffffff; border: 1px solid #dee2e6">',
					'<select class="form-select" data-state="select" aria-label="Pier" style="background: #ffffff; border: 1px solid #595c5f"><option>Pier</option></select>',
					'<div class="input-group"><span class="input-group-text" data-state="addon" style="background: #ffffff; border: 1px solid #595c5f">@</span></div>',
					'<input class="form-control form-control-flush" data-state="flush" aria-label="Flush" style="border: 1px solid #dee2e6">',
					'<input class="form-control" data-state="disabled" aria-label="Off" disabled style="border: 1px solid #dee2e6">',
					'<div class="form-control" data-state="held" style="border: 1px solid #dee2e6"><input disabled aria-label="Held"></div>',
					'</div>',
				].join(''),
			)
			teardown.add(() => root.remove())
			expect(collectStateMarks(root).map((mark) => mark.getAttribute('data-state'))).toEqual([
				'strong',
				'faint',
				'select',
				'addon',
			])
			const [strong, faint, select, addon] = ['strong', 'faint', 'select', 'addon'].map((state) =>
				readMarkContrast(requireValue(collectPlanted(root, state)[0])),
			)
			expect(requireValue(strong)).toBeGreaterThanOrEqual(3)
			expect(requireValue(select)).toBeGreaterThanOrEqual(3)
			expect(requireValue(addon)).toBeGreaterThanOrEqual(3)
			// A faint border reads the same on the field's own white fill as on the white surface behind it.
			expect(requireValue(faint)).toBeLessThan(3)
			expect(requireValue(faint)).toBeCloseTo(1.3, 1)
			// A focused field draws its own focus border, so it leaves the population.
			requireValue(collectPlanted(root, 'strong')[0]).focus()
			expect(collectStateMarks(root).map((mark) => mark.getAttribute('data-state'))).toEqual([
				'faint',
				'select',
				'addon',
			])
		})

		it('collects the disabled text subjects a contrast-disabled scope reaches, and reads their contrast beside group opacity', () => {
			const root = render(
				[
					'<div class="contrast-disabled" style="background: #ffffff">',
					'<button type="button" disabled style="color: #595c5f">Scoped</button>',
					'<div class="form-check"><input class="form-check-input" type="checkbox" disabled><label class="form-check-label" style="color: #595c5f">Label</label></div>',
					'<div class="form-floating"><input class="form-control" disabled value="Ada" style="background: #e9ecef; color: #595c5f"><label style="color: #595c5f">Floating</label></div>',
					'<button type="button">Enabled</button>',
					'<div class="contrast-none"><button type="button" disabled>Stock</button></div>',
					'<div style="opacity: 0.5"><button type="button" disabled style="color: #595c5f">Dimmed</button></div>',
					'<button type="button" disabled hidden>Hidden</button>',
					'</div>',
					'<button type="button" disabled>Outside</button>',
				].join(''),
			)
			teardown.add(() => root.remove())
			const subjects = collectDisabledSubjects(root)
			expect(
				subjects.map((subject) =>
					subject instanceof HTMLInputElement ? subject.value : subject.textContent,
				),
			).toEqual(['Scoped', 'Label', 'Ada', 'Floating', 'Dimmed'])
			const [scoped, , , floating, dimmed] = subjects
			expect(readOpacityChain(requireValue(scoped))).toBe(1)
			expect(readOpacityChain(requireValue(dimmed))).toBe(0.5)
			// A floating label reads against the field's fill, which is darker than the page behind it.
			expect(readDisabledContrast(requireValue(floating))).toBeLessThan(
				readContrast(requireValue(floating)),
			)
			expect(readDisabledContrast(requireValue(scoped))).toBe(readContrast(requireValue(scoped)))
		})

		it('renders planted fields on four surfaces, collects them by state, walks them by Tab, and builds each disabled control beside its enabled twin', async () => {
			const fixture = renderSurfaceLook(
				requireValue(CONTRAST_LOOKS[0]),
				'contrast-field',
				CONTRAST_FIELDS,
			)
			teardown.add(() => fixture.remove())
			expect(
				collectPlanted(fixture, 'input').map((field) =>
					field.closest('[data-surface]')?.getAttribute('data-surface'),
				),
			).toEqual(['body', 'card', 'tertiary', 'secondary'])
			expect(collectPlanted(fixture, 'absent')).toEqual([])
			const stops = await readFieldWalk(fixture)
			const names = stops.map(([state]) => state)
			expect(names.filter((name) => name === 'input')).toHaveLength(4)
			expect(names).toContain('tagger')
			// A disabled field is no Tab stop.
			expect(names).not.toContain('disabled')
			expect(stops.every((stop) => stop.length === 5)).toBe(true)
			const [disabled, enabled] = [true, false].map((state) => render(buildDisabledControls(state)))
			teardown.add(() => disabled?.remove())
			teardown.add(() => enabled?.remove())
			const [disabledStates, enabledStates] = [disabled, enabled].map((root) =>
				Array.from(requireValue(root).querySelectorAll('[data-state]'), (control) =>
					control.getAttribute('data-state'),
				),
			)
			expect(disabledStates).toEqual(enabledStates)
			expect(
				[disabled, enabled].map((root) =>
					collectPlanted(requireValue(root), 'btn-primary')[0]?.hasAttribute('disabled'),
				),
			).toEqual([true, false])
			expect(
				[disabled, enabled].map((root) =>
					collectPlanted(requireValue(root), 'pending')[0]?.getAttribute('aria-busy'),
				),
			).toEqual(['true', null])
		})
	})

	describe('specimen readings', () => {
		it('reads half-stage panel dimensions and detects a displaced center', () => {
			const root = render(
				'<figure><div class="card-body"><div class="ratio" style="position:relative;width:200px;height:100px"><div class="z-3" style="position:absolute;left:0;top:0;width:100px;height:50px"></div><div class="z-2" style="position:absolute;left:50px;top:25px;width:100px;height:50px"></div><div class="z-1" style="position:absolute;right:0;bottom:0;width:100px;height:50px"></div></div></div></figure>',
			)
			try {
				expect(readPanelLengths(root).every((row) => row.actual === row.expected)).toBe(true)
				expect(
					readPanelLengths(root)
						.filter((row) => row.property === 'width')
						.map((row) => row.actual),
				).toStrictEqual([100, 100, 100])
				const center = requireValue(root.querySelector('.z-2'))
				const style = requireValue(center.getAttribute('style'))
				center.setAttribute('style', style.replace('left:50px', 'left:60px'))
				expect(
					readPanelLengths(root)
						.filter((row) => row.actual !== row.expected)
						.map((row) => row.property),
				).toStrictEqual(['x'])
				center.setAttribute('style', style)
				expect(readPanelLengths(root).every((row) => row.actual === row.expected)).toBe(true)
			} finally {
				root.remove()
			}
			expect(() => readPanelLengths(document.createElement('figure'))).toThrow('Value is required')
		})
		it('resolves a specimen figure by its caption title and refuses an absent or doubled one', async () => {
			try {
				await buildShowcase()
				await clickContents('Z-index')
				expect(resolveSpecimen('Index over source order').localName).toBe('figure')
				expect(() => resolveSpecimen('Shipping manifest')).toThrow(
					'Specimen "Shipping manifest" names 0 figures',
				)
				const twin = render(
					'<figure aria-labelledby="twin-title"><figcaption id="twin-title">Index over source order</figcaption></figure>',
				)
				teardown.add(() => twin.remove())
				expect(() => resolveSpecimen('Index over source order')).toThrow(
					'Specimen "Index over source order" names 2 figures',
				)
			} finally {
				await parkPointer()
			}
		})

		it('resolves an exact generated caption name and refuses a partial name and a non-HTML figure', () => {
			const root = render(
				'<style>.lane-caption::before { content: "Generated " } .lane-caption::after { content: " end" }</style><figure aria-labelledby="lane-caption"><figcaption id="lane-caption" class="lane-caption"><span>Har</span><span>bor</span></figcaption><span style="opacity: .5">Value</span></figure><svg role="figure" aria-label="Vector"></svg>',
			)
			try {
				expect(resolveSpecimen('Generated Harbor end')).toBe(root.querySelector('figure'))
				for (const [specimen, message] of [
					['Absent', 'Specimen "Absent" names 0 figures'],
					['Vector', 'Specimen "Vector" is not an HTML figure'],
					['Harbor', 'Specimen "Harbor" names 0 figures'],
				]) {
					expect(() => resolveSpecimen(requireValue(specimen))).toThrow(message)
				}
				const twin = requireValue(root.querySelector('figure')).cloneNode(true)
				root.append(twin)
				expect(() => resolveSpecimen('Generated Harbor end')).toThrow(
					'Specimen "Generated Harbor end" names 2 figures',
				)
			} finally {
				root.remove()
			}
		})
	})

	describe('specimen paint readings', () => {
		it('reads a painted color against the stage behind it, at its alpha and opacity', () => {
			const root = render(
				'<div id="stage" style="background: rgb(0, 0, 0)"><span id="solid" style="display: block; background: rgb(255, 255, 255)">a</span><span id="half" style="display: block; background: rgb(255, 255, 255); opacity: 0.5">b</span><span id="bare" style="display: block">c</span><span id="edge" style="display: block; border: 2px solid rgb(255, 255, 255)">d</span></div>',
			)
			try {
				const stage = requireValue(root.querySelector('#stage'))
				expect(readPaintContrastById(root, stage, 'solid', 'background-color')).toBeCloseTo(21, 0)
				expect(readPaintContrastById(root, stage, 'half', 'background-color')).toBeGreaterThan(4)
				expect(readPaintContrastById(root, stage, 'half', 'background-color')).toBeLessThan(
					readPaintContrastById(root, stage, 'solid', 'background-color'),
				)
				expect(readPaintContrastById(root, stage, 'bare', 'background-color')).toBe(1)
				expect(readPaintContrastById(root, stage, 'edge', 'border-top-color')).toBeCloseTo(21, 0)
			} finally {
				root.remove()
			}
		})

		it('reads the mean luminance of a data-URI image, black against white', async () => {
			expect(await readImageLuminance(buildWideImage('000000'))).toBeLessThan(0.01)
			expect(await readImageLuminance(buildWideImage('ffffff'))).toBeGreaterThan(0.99)
			expect(await readImageLuminance(buildWideImage('808080'))).toBeGreaterThan(0.1)
			expect(await readImageLuminance(buildWideImage('808080'))).toBeLessThan(0.3)
		})

		it('lists the demonstration shapes and the dark specimen sections each with a reader', () => {
			expect(DEMONSTRATION_FILLS.map(([template]) => template)).toStrictEqual([
				'size',
				'viewport',
				'column',
				'offset',
				'margin',
				'padding',
				'item',
			])
			expect(DARK_SPECIMENS.map(([section]) => section)).toStrictEqual([
				'navbar',
				'tables',
				'list-group',
				'close-button',
				'color-background',
				'placeholders',
			])
		})
	})

	describe('population readings', () => {
		it('collects every group block and the contrast subjects', async () => {
			try {
				expect(() => collectBootstrapGroups()).toThrow(
					"Cannot find element with locator: getByRole('main')",
				)
				expect(() => collectContrastSubjects()).toThrow(
					"Cannot find element with locator: getByRole('main')",
				)
				await buildShowcase()
				const blocks = collectBootstrapGroups()
				expect(blocks.map(({ id }) => id)).toEqual([
					'board',
					'settings',
					'records',
					'prices',
					'files',
					'workspace',
					...PAGE_SECTIONS.map(({ id }) => id),
					'reference',
					...SECTIONS.map(({ id }) => id),
					'missing',
				])
				expect(blocks.map(({ id }) => id)).toContain('state-classes')
				expect(blocks.at(-1)?.id).toBe('missing')
				await clickContents('Containers')
				await openContents()
				const subjects = collectContrastSubjects()
				// The heading, the lead, the two breadcrumb links, the caption title, the seven caption code
				// tokens, the Contents link, and the footer's secondary line.
				expect(subjects.map(({ localName }) => localName)).toEqual([
					'h1',
					'p',
					'a',
					'a',
					'span',
					...Array.from({ length: 7 }, () => 'code'),
					'a',
					'span',
				])
				expect(subjects.at(2)?.textContent).toBe('Reference')
				expect(subjects.at(-2)?.getAttribute('href')).toBe('#containers')
				expect(
					page
						.getByRole('contentinfo')
						.element()
						.contains(requireValue(subjects.at(-1))),
				).toBe(true)
			} finally {
				await parkPointer()
			}
		})

		it('reads an example stage eyebrow and scope pill among the contrast subjects', async () => {
			try {
				// From md the eyebrow renders, and below lg the Contents region renders beside the stage.
				await buildJourney({ name: 'light-800', width: 800, height: 900 }, false)
				await enterShowcaseRegion('Board')
				const stage = page.getByRole('region', { name: 'Plan a release', exact: true }).element()
				const board = requireValue(EXAMPLE_SECTIONS.find(({ id }) => id === 'board'))
				expect(
					collectContrastSubjects()
						.filter((subject) => stage.contains(subject))
						.map((subject) => subject.textContent),
				).toEqual(
					expect.arrayContaining([
						'Example',
						board.scope === 'device' ? 'This device' : 'Page session',
					]),
				)
			} finally {
				await parkPointer()
			}
		})

		it('counts rendered dialogs and collects only the window-wide backdrops', () => {
			expect([countDialogs(), collectOverlays()]).toEqual([0, []])
			const container = render(
				'<div role="dialog" aria-label="Customs hold"></div><div role="dialog" aria-label="Berth plan" hidden></div><div class="modal-backdrop position-absolute"></div><div class="offcanvas-backdrop"></div>',
			)
			teardown.add(() => container.remove())
			expect([countDialogs(), countDialogs('Customs hold'), countDialogs('Berth plan')]).toEqual([
				1, 1, 0,
			])
			expect(collectOverlays()).toEqual([container.querySelector('.offcanvas-backdrop')])
		})
	})

	describe('`LEAKED_VALUES`', () => {
		it('matches a leaked JavaScript value and spares the words that contain one', () => {
			for (const text of ['Port undefined', 'NaN pallets', '[object Object]', 'Owner: null']) {
				expect(text).toMatch(LEAKED_VALUES)
			}
			for (const text of ['Nullable fields', 'Banana crates', 'An object list', 'undefinedness']) {
				expect(text).not.toMatch(LEAKED_VALUES)
			}
		})
	})

	describe('statechart tables', () => {
		it('derives unchanged observation windows from computed collapse timing and reduced motion', async () => {
			try {
				const variant = { name: 'light-1280', width: 1280, height: 800 }
				await buildJourney(variant, true)
				const root = render('<div class="collapse" style="transition-delay: 0.025s"></div>')
				try {
					const panel = requireValue(root.firstElementChild)
					const before = panel.outerHTML
					const reference = render(
						'<div class="collapsing" style="transition-delay: 0.025s"></div>',
					)
					try {
						const style = getComputedStyle(requireValue(reference.firstElementChild))
						expect(readShowcaseWindow([panel], 'collapse')).toBe(
							Math.ceil(
								(Number.parseFloat(style.transitionDuration) +
									Number.parseFloat(style.transitionDelay)) *
									1000 +
									5,
							),
						)
						expect(readShowcaseWindow([panel], 'collapse')).toBeGreaterThan(150)
					} finally {
						reference.remove()
					}
					expect(panel.outerHTML).toBe(before)
					expect(root.children).toHaveLength(1)
					expect(readShowcaseWindow([panel], 'button')).toBe(5)
					expect(readShowcaseWindow([panel], 'dropdown')).toBe(5)
					await stageMedia({ motion: false })
					expect(readShowcaseWindow([panel], 'collapse')).toBe(5)
				} finally {
					root.remove()
					await releaseMedia()
				}
			} finally {
				await parkPointer()
			}
		})
		it.each(REFUSAL_ATTRIBUTES)(
			'rejects a transient delayed %s write even when its final value is restored',
			async (attribute) => {
				const root = render('<div class="fade" aria-expanded="false"></div>')
				const panel = requireValue(root.firstElementChild)
				const timers: Array<ReturnType<typeof setTimeout>> = []
				try {
					const before = panel.getAttribute(attribute)
					await expect(
						observeShowcaseStability([root], 'collapse', async () => {
							timers.push(
								setTimeout(
									() => {
										panel.setAttribute(attribute, 'changed')
										panel.setAttribute(attribute, requireValue(before))
									},
									Math.floor(readShowcaseWindow([panel], 'collapse') / 2),
								),
							)
						}),
					).rejects.toThrow('Refusal changed state: delayed class, ARIA, or connection mutation')
					expect(panel.getAttribute(attribute)).toBe(before)
				} finally {
					for (const timer of timers) clearTimeout(timer)
					root.remove()
				}
			},
		)
		it('rejects a transient delayed connection change even when the descendant is reattached', async () => {
			const root = render('<div><div class="fade" aria-expanded="false"></div></div>')
			const parent = requireValue(root.firstElementChild)
			const panel = requireValue(parent.firstElementChild)
			const timers: Array<ReturnType<typeof setTimeout>> = []
			try {
				const before = root.innerHTML
				await expect(
					observeShowcaseStability([root], 'collapse', async () => {
						timers.push(
							setTimeout(
								() => {
									panel.remove()
									parent.append(panel)
								},
								Math.floor(readShowcaseWindow([panel], 'collapse') / 2),
							),
						)
					}),
				).rejects.toThrow('Refusal changed state: delayed class, ARIA, or connection mutation')
				expect(panel.isConnected).toBe(true)
				expect(panel.parentElement).toBe(parent)
				expect(root.innerHTML).toBe(before)
			} finally {
				for (const timer of timers) clearTimeout(timer)
				root.remove()
			}
		})
		it('filters delayed sibling lifecycle events while rejecting root and descendant events', async () => {
			const root = render('<section><div class="toast"></div></section><div class="toast"></div>')
			const parent = requireValue(root.querySelector('section'))
			const panel = requireValue(parent.querySelector<HTMLElement>('.toast'))
			const sibling = requireValue(root.querySelector<HTMLElement>(':scope > .toast'))
			const inside = createBootstrapToast(panel, {
				animation: false,
				dismiss: { automatic: false },
			})
			const outside = createBootstrapToast(sibling, {
				animation: false,
				dismiss: { automatic: false },
			})
			const delivered = createRecorder<readonly [Event]>()
			const controller = new AbortController()
			const timers: Array<ReturnType<typeof setTimeout>> = []
			try {
				sibling.addEventListener('shown.bs.toast', delivered.handler, { signal: controller.signal })
				await observeShowcaseStability([panel], 'toast', async () => {
					timers.push(setTimeout(() => outside.show(), 0))
				})
				expect(delivered.count).toBe(1)
				expect(delivered.calls[0]?.[0].target).toBe(sibling)
				await expect(
					observeShowcaseStability([panel], 'toast', async () => {
						timers.push(setTimeout(() => inside.show(), 0))
					}),
				).rejects.toThrow('Refusal emitted a delayed lifecycle event')
				inside.hide()
				await expect(
					observeShowcaseStability([parent], 'toast', async () => {
						timers.push(setTimeout(() => inside.show(), 0))
					}),
				).rejects.toThrow('Refusal emitted a delayed lifecycle event')
			} finally {
				for (const timer of timers) clearTimeout(timer)
				controller.abort()
				inside.destroy()
				outside.destroy()
				root.remove()
			}
		})

		it.each(COMPONENT_TABLES.filter(({ family }) => family === 'tooltip' || family === 'popover'))(
			'excludes a planted sibling from $family refusal roots while observing the trigger and its tips',
			async (table) => {
				const root = render(
					'<figure><button aria-controls="refusal-controlled" aria-describedby="refusal-described">Observed tip</button><button>Sibling tip</button><div id="refusal-controlled" role="tooltip">Controlled tip</div></figure><div id="refusal-described" role="tooltip">Described tip</div>',
				)
				const trigger = requireValue(root.querySelector('button'))
				const sibling = requireValue(root.querySelector('button + button'))
				const controlled = requireValue(root.querySelector('#refusal-controlled'))
				const described = requireValue(root.querySelector('#refusal-described'))
				const row = requireValue(table.scenarios[0])
				const context = {
					...row.specimen,
					control: 'Observed tip',
					buttons: new Map([['Observed tip', trigger]]),
				}
				const delivered = createRecorder<readonly [Event]>()
				const controller = new AbortController()
				const timers: Array<ReturnType<typeof setTimeout>> = []
				try {
					sibling.addEventListener(`shown.bs.${table.family}`, delivered.handler, {
						signal: controller.signal,
					})
					await observeShowcaseRefusal(
						{
							...row,
							transition: { ...row.transition, from: 'shown', to: 'shown' },
							act: async () => {
								timers.push(
									setTimeout(() => {
										sibling.setAttribute('aria-describedby', described.id)
										sibling.dispatchEvent(new Event(`shown.bs.${table.family}`, { bubbles: true }))
									}, 0),
								)
							},
						},
						context,
						table.state,
						table.family,
					)
					expect(delivered.count).toBe(1)
					expect(delivered.calls[0]?.[0].target).toBe(sibling)
					for (const target of [trigger, controlled, described]) {
						await expect(
							observeShowcaseRefusal(
								{
									...row,
									transition: { ...row.transition, from: 'shown', to: 'shown' },
									act: async () => {
										timers.push(
											setTimeout(() => {
												target.dispatchEvent(
													new Event(`shown.bs.${table.family}`, { bubbles: true }),
												)
											}, 0),
										)
									},
								},
								context,
								table.state,
								table.family,
							),
						).rejects.toThrow('Refusal emitted a delayed lifecycle event')
					}
					await expect(
						observeShowcaseRefusal(
							{
								...row,
								transition: { ...row.transition, from: 'shown', to: 'shown' },
								act: async () => {
									trigger.removeAttribute('aria-describedby')
								},
							},
							context,
							table.state,
							table.family,
						),
					).rejects.toThrow(`Refusal changed state: ${row.transition.name}`)
				} finally {
					for (const timer of timers) clearTimeout(timer)
					controller.abort()
					root.remove()
				}
			},
		)

		it('observes an engine target outside the refusal figure and excludes an unrelated outside element', async () => {
			const root = render(
				'<figure><button data-bs-target="#refusal-modal">Open dialog</button></figure><div id="refusal-modal" class="modal"></div><div id="refusal-unrelated"></div>',
			)
			const trigger = requireValue(root.querySelector('button'))
			const target = requireValue(root.querySelector('#refusal-modal'))
			const unrelated = requireValue(root.querySelector('#refusal-unrelated'))
			const table = requireValue(COMPONENT_TABLES.find(({ family }) => family === 'modal'))
			const row = requireValue(table.scenarios[0])
			const context = {
				...row.specimen,
				control: 'Open dialog',
				buttons: new Map([['Open dialog', trigger]]),
			}
			const delivered = createRecorder<readonly [Event]>()
			const controller = new AbortController()
			const timers: Array<ReturnType<typeof setTimeout>> = []
			try {
				unrelated.addEventListener('hide.bs.modal', delivered.handler, {
					signal: controller.signal,
				})
				await observeShowcaseRefusal(
					{
						...row,
						transition: { ...row.transition, from: 'hidden', to: 'hidden' },
						act: async () => {
							timers.push(
								setTimeout(() => {
									unrelated.dispatchEvent(new Event('hide.bs.modal', { bubbles: true }))
								}, 0),
							)
						},
					},
					context,
					table.state,
					table.family,
				)
				expect(delivered.count).toBe(1)
				expect(delivered.calls[0]?.[0].target).toBe(unrelated)
				await expect(
					observeShowcaseRefusal(
						{
							...row,
							transition: { ...row.transition, from: 'hidden', to: 'hidden' },
							act: async () => {
								timers.push(
									setTimeout(() => {
										target.dispatchEvent(new Event('hide.bs.modal', { bubbles: true }))
									}, 0),
								)
							},
						},
						context,
						table.state,
						table.family,
					),
				).rejects.toThrow('Refusal emitted a delayed lifecycle event')
			} finally {
				for (const timer of timers) clearTimeout(timer)
				controller.abort()
				root.remove()
			}
		})

		it('accepts a stable specimen before and after a change to its initial state', async () => {
			const root = render('<button aria-expanded="false">Stable</button>')
			try {
				await observeShowcaseStability([root], 'button', async () => {})
				expect(root.firstElementChild?.getAttribute('aria-expanded')).toBe('false')
				requireValue(root.firstElementChild).setAttribute('aria-expanded', 'true')
				await observeShowcaseStability([root], 'button', async () => {})
				expect(root.firstElementChild?.getAttribute('aria-expanded')).toBe('true')
			} finally {
				root.remove()
			}
		})

		it('keeps the scrollspy keyboard route visible after a boundary key scrolls the voyage log', async () => {
			try {
				await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, false)
				createVeneer(requireValue(document.querySelector<HTMLElement>('[data-workbench]')))
				const table = requireValue(
					COMPONENT_TABLES.find(({ family }) => family === 'scrollspy-1280'),
				)
				for (const row of table.scenarios.slice(0, 3)) {
					await enterShowcaseRegion(row.specimen.region)
					await row.arrange(row.specimen, row.transition.from)
					const region = page
						.getByRole('region', { name: row.specimen.control, exact: true })
						.element()
					expect(document.activeElement).toBe(region)
					expect(isOutsideViewport(region.getBoundingClientRect())).toBe(false)
					await row.act(row.specimen, row.transition.event)
					await row.assert(row.specimen, row.transition.to)
				}
			} finally {
				await parkPointer()
				await releaseMedia()
			}
		}, 30_000)
		it('reads outline states, restores the active specimen, detects a pinned foreground, and names a cover', async () => {
			try {
				await buildJourney({ name: 'light-390', width: 390, height: 844 }, false)
				await clickContents('State classes')
				const button = requireValue(
					document.querySelector<HTMLElement>('#state-classes .btn.active'),
				)
				const classes = button.className
				const focused = document.activeElement
				const colors = await readOutlineColors(button)
				// The reading leaves no pointer held and focus where it found it.
				expect(document.documentElement.hasAttribute(POINTER_HOLD)).toBe(false)
				expect(document.activeElement).toBe(focused)
				expect(colors.hover).toBe(colors.rest)
				expect([colors.press, colors.active]).toEqual([colors.solid, colors.solid])
				expect(colors.rest).not.toBe(colors.solid)
				expect(button.className).toBe(classes)
				button.classList.add('text-body-emphasis')
				try {
					const refused = await readOutlineColors(button)
					expect([refused.hover, refused.press, refused.active]).toEqual([
						refused.rest,
						refused.rest,
						refused.rest,
					])
					expect(refused.hover).not.toBe(refused.solid)
				} finally {
					button.className = classes
				}
				// A transparent cover takes the pointer at the button's centre, so the hover reading refuses
				// before the move and names what the centre reaches instead of reading a rest color as the
				// hover color.
				const cover = document.createElement('button')
				cover.type = 'button'
				cover.textContent = 'Cover'
				cover.style.cssText = 'position: fixed; inset: 0; z-index: 2000; opacity: 0'
				document.body.append(cover)
				try {
					await expect(readOutlineColors(button)).rejects.toThrow(
						'The outline hover cannot reach button "Grid": its centre reaches button "Cover"',
					)
					expect(button.className).toBe(classes)
				} finally {
					cover.remove()
				}
			} finally {
				await parkPointer()
				await releaseMedia()
			}
		})

		it('reads the scroll lock an overlay holds until it releases it', () => {
			const lock = new BootstrapLock(document)
			expect(isPageLocked()).toBe(false)
			try {
				lock.acquire()
				expect(isPageLocked()).toBe(true)
			} finally {
				lock.destroy()
			}
			expect(isPageLocked()).toBe(false)
		})

		it('censuses controls, detects an occluded pointer route, and parks real hover', async () => {
			try {
				await buildJourney({ name: 'light-390', width: 390, height: 844 }, false)
				try {
					createVeneer(requireValue(document.querySelector<HTMLElement>('[data-workbench]')))
					const stops = collectShowcaseTabStops()
					expect(stops.length).toBeGreaterThan(0)
					expect(stops.every((control) => collectShowcaseControls().includes(control))).toBe(true)
					await traverseAccessible('Skip to content')
					const reached = await walkFocus()
					expect(stops.filter((control) => !reached.includes(control))).toEqual([])
					const control = page.getByRole('button', { name: 'Light', exact: true }).element()
					expect(await readShowcasePointer(control)).toBe(true)
					const resting = control.getBoundingClientRect().toJSON()
					expect(await readShowcasePointer(control)).toBe(true)
					expect(control.getBoundingClientRect().toJSON()).toEqual(resting)
					const cover = render('<div style="position:fixed;inset:0;z-index:999999"></div>')
					try {
						expect(await readShowcasePointer(control)).toBe(false)
					} finally {
						cover.remove()
					}
					const fixture = render(
						'<div style="position:fixed;left:0;bottom:0;width:160px;height:100px;overflow:auto;z-index:999999"><button style="margin-top:300px">Nested target</button></div>',
					)
					try {
						const scroller = requireValue(fixture.firstElementChild)
						const target = page
							.getByRole('button', { name: 'Nested target', exact: true })
							.element()
						const before = target.getBoundingClientRect().top
						expect(scroller.scrollTop).toBe(0)
						expect(await readShowcasePointer(target)).toBe(true)
						expect(scroller.scrollTop).toBeGreaterThan(0)
						expect(target.getBoundingClientRect().top).toBeLessThan(before)
						const landed = target.getBoundingClientRect().toJSON()
						expect(await readShowcasePointer(target)).toBe(true)
						expect(target.getBoundingClientRect().toJSON()).toEqual(landed)
					} finally {
						fixture.remove()
					}
					await hoverAccessible('button', 'Light')
					expect(control.matches(':hover')).toBe(true)
					await parkPointer()
					expect(control.matches(':hover')).toBe(false)
					await clickContents('Images')
					const destination = page
						.getByRole('heading', { name: 'Images', exact: true, level: 1 })
						.element()
					scrollTo({ top: 0, behavior: 'instant' })
					destination.scrollIntoView({ behavior: 'smooth', block: 'start' })
					await settleShowcaseScroll()
					// The smooth scroll has landed: the heading sits at the platform's start alignment, the
					// root's scroll padding plus the heading's scroll margin. The styles sheet pads the root by
					// the banner height the sticky engine writes, so a raw scroll also lands clear of the banner.
					const padding = readStyle(document.documentElement, 'scroll-padding-top')
					const landing =
						(padding === 'auto' ? 0 : Number.parseFloat(padding)) +
						Number.parseFloat(readStyle(destination, 'scroll-margin-top'))
					expect(scrollY).toBeGreaterThan(0)
					expect(Math.abs(destination.getBoundingClientRect().top - landing)).toBeLessThan(1)
					const position = scrollY
					await waitForFrame()
					expect(scrollY).toBe(position)
				} finally {
					await parkPointer()
					await releaseMedia()
				}
			} finally {
				await parkPointer()
			}
		}, 120_000)
		it('rejects a delayed collapse reaction during an unchanged row', async () => {
			try {
				const table = requireValue(COMPONENT_TABLES.find(({ family }) => family === 'collapse'))
				const row = requireValue(
					table.scenarios.find(
						({ transition }) => transition.from === 'shown' && transition.event === '{Escape}',
					),
				)
				const variant = { name: 'light-1280', width: 1280, height: 800 }
				await buildJourney(variant, true)
				const context = await buildComponent(row, variant)
				await row.arrange(context, row.transition.from)
				const trigger = requireValue(context.buttons?.get(context.control))
				const panel = requireValue(
					document.getElementById(requireValue(trigger.getAttribute('aria-controls'))),
				)
				const controller = new AbortController()
				const delayed = createRecorder<readonly []>()
				trigger.addEventListener(
					'keydown',
					() => {
						setTimeout(() => {
							createBootstrapCollapse(panel).hide()
							delayed.handler()
						}, 150)
					},
					{ signal: controller.signal, once: true },
				)
				try {
					const guarded = requireValue(guardShowcaseScenarios({ ...table, scenarios: [row] })[0])
					await expect(guarded.act(context, row.transition.event)).rejects.toThrow(
						/Refusal (changed state|emitted a delayed lifecycle event)/u,
					)
					expect(delayed.count).toBe(1)
				} finally {
					controller.abort()
					await parkPointer()
				}
			} finally {
				await parkPointer()
			}
		}, 30_000)

		it('detects missing leaves, global duplicate ids, and dangling inserted-tip references', async () => {
			try {
				await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, true)
				createVeneer(requireValue(document.querySelector<HTMLElement>('[data-workbench]')))
				expect(await collectMissingShowcaseClasses()).toEqual([])
				expect(collectShowcaseReferences()).toEqual([])
				for (const element of [...document.getElementsByClassName('alert-dismissible')])
					element.classList.remove('alert-dismissible')
				expect(await collectMissingShowcaseClasses()).toContain('alert-dismissible')
				const planted = render(
					'<span id="content"></span><button aria-describedby="missing-tip">Probe</button>',
				)
				try {
					expect(collectShowcaseReferences()).toContain('duplicate: content')
					expect(collectShowcaseReferences()).toContain('button aria-describedby: missing-tip')
				} finally {
					planted.remove()
				}
			} finally {
				await parkPointer()
			}
		})

		it('includes roleless computed scrollers and static active tabs in its census', async () => {
			try {
				await buildJourney({ name: 'light-390', width: 390, height: 844 }, false)
				try {
					await clickContents('Overflow')
					const overflow = requireValue(document.getElementById('overflow'))
					const scroller = requireValue(collectScrollRegions(overflow, 'inline')[0])
					scroller.removeAttribute('role')
					expect(collectScrollRegions(overflow, 'inline')).toContain(scroller)
					const frozen = collectFrozenShowcase()
					const active = requireValue(frozen.find((element) => element.matches('.nav-link.active')))
					const before = readFrozenShowcase(frozen)
					active.classList.remove('active')
					expect(readFrozenShowcase(frozen)).not.toEqual(before)
				} finally {
					await releaseMedia()
				}
			} finally {
				await parkPointer()
			}
		})

		it('retains each failing row name and the error recorded by the harness', async () => {
			try {
				const row = requireValue(THEME_SCENARIOS[0])
				const harness = createHarness({
					scenarios: [
						{
							...row,
							assert: () => {
								throw new Error('Deliberately broken showcase row')
							},
						},
						requireValue(THEME_SCENARIOS[1]),
					],
					build: () => buildShowcase(),
					state: readTheme,
				})
				try {
					const failures = await executeShowcaseHarness(harness)
					expect(failures).toHaveLength(1)
					expect(failures[0]).toContain(`${row.transition.name}:`)
					expect(failures[0]).toContain('Deliberately broken showcase row')
					expect(harness.failures).toEqual([row.transition.name])
					expect(harness.passed).toBe(1)
				} finally {
					harness.destroy()
				}
			} finally {
				await parkPointer()
			}
		}, 30_000)

		it('drives every color-mode row through the header buttons', async () => {
			try {
				await executeScenarios(THEME_SCENARIOS, () => buildShowcase())
				expect(readTheme()).toBe('dark')
				expect(THEME_SCENARIOS.map(({ transition }) => transition.event)).toEqual([
					'dark',
					'light',
					'light',
					'dark',
				])
			} finally {
				await parkPointer()
			}
		}, 30_000)

		it('drives every pack row through the One Half and Dark buttons on the light-390 placement', async () => {
			try {
				expect(JOURNEY_PLACEMENTS.pack).toStrictEqual(['light-390'])
				expect(
					PACK_SCENARIOS.map(({ transition }) => [
						transition.from,
						transition.event,
						transition.to,
					]),
				).toStrictEqual([
					['bootstrap', 'one-half', 'one-half'],
					['one-half', 'one-half', 'bootstrap'],
					['one-half', 'dark', 'one-half'],
					['bootstrap', 'dark', 'bootstrap'],
				])
				await executeScenarios(PACK_SCENARIOS, () => buildShowcase())
				expect(readPack()).toBeUndefined()
				expect(readTheme()).toBe('dark')
				// Excluded control: a row that claims the Dark button removes the pack names that row.
				const row = requireValue(PACK_SCENARIOS[2])
				await expect(
					executeScenarios([{ ...row, transition: { ...row.transition, to: 'bootstrap' } }], () =>
						buildShowcase(),
					),
				).rejects.toThrow(row.transition.name)
			} finally {
				localStorage.removeItem('veneer.workbench.pack')
				localStorage.removeItem('veneer.workbench.theme')
				await parkPointer()
			}
		}, 60_000)

		it('names the row whose assertion reads a state the button did not reach', async () => {
			try {
				const row = requireValue(THEME_SCENARIOS[0])
				await expect(
					executeScenarios([{ ...row, transition: { ...row.transition, to: 'light' } }], () =>
						buildShowcase(),
					),
				).rejects.toThrow(row.transition.name)
			} finally {
				await parkPointer()
			}
		}, 30_000)
	})

	describe('bootstrap oracle', () => {
		it('records overlay fixture focus and lock writes through real method drivers', async () => {
			const fixture = buildOverlayHolds()
			const oracle = await createOracle({ plugin: 'Offcanvas', markup: fixture.markup })
			try {
				const offcanvas = oracle.construct(
					requireValue(oracle.root.querySelector('#hold-offcanvas')),
					'Offcanvas',
				)
				const modal = oracle.construct(
					requireValue(oracle.root.querySelector('#hold-modal')),
					'Modal',
				)
				const transcript = await readOverlayHolds(
					requireValue(oracle.root.querySelector<HTMLElement>('#hold-overlays')),
					(family, method) => (family === 'modal' ? modal : offcanvas).call(method),
					true,
				)
				expect(transcript.map((checkpoint) => checkpoint.label)).toEqual([
					'trap-owner:modal-first:offcanvas:show',
					'trap-owner:modal-first:modal:show',
					'trap-owner:modal-first:modal:hide',
					'trap-owner:modal-first:offcanvas:hide',
				])
				expect(transcript[0]?.readings).toContainEqual({
					path: '$',
					property: 'trap',
					value: 'hold-opener',
				})
				expect(transcript[1]?.readings).toContainEqual({
					path: 'body',
					property: 'saved',
					value: 'hidden',
				})
				expect(transcript[3]?.readings).toContainEqual({
					path: 'body',
					property: 'overflow',
					value: '',
				})
			} finally {
				oracle.destroy()
			}
		})
		it('keeps raw placement order, normalizes each panel, and drops only placement writes', () => {
			const raw = readTipTranscript(TIP_TRANSCRIPT_SAMPLE)
			expect(raw[0]?.readings.map((reading) => reading.value)).toEqual([
				'["tooltip","show"]',
				'top',
				'top',
				'["popover","show"]',
				'right',
				'bottom',
				'top',
				'top',
				'shown.bs.tooltip',
			])
			const normalized = normalizeTipTranscript(readTipTranscript(TIP_TRANSCRIPT_SAMPLE))
			expect(
				normalized[0]?.readings
					.filter(
						(reading) =>
							reading.path === 'hint' && reading.property.endsWith('.data-popper-placement.after'),
					)
					.map((reading) => reading.value),
			).toEqual(['top', 'bottom', 'top'])
			expect(normalized[0]?.readings).toEqual([
				{ path: 'hint', property: 'writes[0].data-popper-placement.after', value: 'top' },
				{ path: 'hint', property: 'writes[1].class.after', value: '["tooltip","show"]' },
				{ path: 'detail', property: 'writes[2].data-popper-placement.after', value: 'right' },
				{ path: 'detail', property: 'writes[3].class.after', value: '["popover","show"]' },
				{ path: 'hint', property: 'writes[4].data-popper-placement.after', value: 'bottom' },
				{ path: 'hint', property: 'writes[5].data-popper-placement.after', value: 'top' },
				{ path: 'hint', property: 'data-popper-placement', value: 'top' },
				{ path: '$', property: 'events[0].name', value: 'shown.bs.tooltip' },
			])
			expect(dropTipPlacement(readTipTranscript(TIP_TRANSCRIPT_SAMPLE))[0]?.readings).toEqual([
				{ path: 'hint', property: 'writes[0].class.after', value: '["tooltip","show"]' },
				{ path: 'detail', property: 'writes[1].class.after', value: '["popover","show"]' },
				{ path: 'hint', property: 'data-popper-placement', value: 'top' },
				{ path: '$', property: 'events[0].name', value: 'shown.bs.tooltip' },
			])
			expect(readTipTranscript(TIP_TRANSCRIPT_SAMPLE)).toEqual(raw)
			expect(TIP_TRANSCRIPT_SAMPLE[0]?.readings[0]?.property).toBe('writes[3].style.after')
		})
		it('consumes only owned rows from successful comparisons and keeps ledgers independent', ({
			task,
		}) => {
			const row = {
				scenario: 'ledger',
				path: '$::title',
				bootstrap: 'Before',
				engine: 'After',
				reason: 'Control',
				proof: 'bootstrap/BootstrapTip.test.ts: ledger control',
			}
			const foreign = { ...row, proof: 'Veneer.test.ts: foreign control' }
			const cited = { ...row, proof: `bootstrap/BootstrapTip.test.ts: ${task.name}` }
			const ledger = new DepartureLedger([row, cited, foreign], 'BootstrapTip')
			const separate = new DepartureLedger([row], 'BootstrapTip')
			const expected = [
				{ label: 'ledger', readings: [{ path: '$', property: 'title', value: 'Before' }] },
			]
			const actual = [
				{ label: 'ledger', readings: [{ path: '$', property: 'title', value: 'After' }] },
			]
			expect(ledger.rows).toEqual([row, cited])
			expect(ledger.unproven).toEqual([row, cited])
			expect(ledger.consumers(row)).toEqual([])
			expect(ledger.compare(expected, expected, [row]).unused).toEqual([row])
			expect(ledger.unused).toEqual([row, cited])
			expect(ledger.compare(expected, actual, [foreign])).toEqual({ differences: [], unused: [] })
			expect(ledger.unused).toEqual([row, cited])
			expect(ledger.compare(expected, actual, [row])).toEqual({ differences: [], unused: [] })
			expect(ledger.unused).toEqual([cited])
			expect(ledger.consumers(row)).toEqual([task.name])
			expect(ledger.unproven).toEqual([row, cited])
			expect(ledger.compare(expected, actual, [cited])).toEqual({ differences: [], unused: [] })
			expect(ledger.unused).toEqual([])
			expect(ledger.unproven).toEqual([row])
			expect(ledger.consumers(foreign)).toEqual([])
			expect(separate.consumers(row)).toEqual([])
			expect(separate.unused).toEqual([row])
		})
		it('matches each panel to its described host and refuses swapped or absent anchors', () => {
			const root = render(
				'<button aria-describedby="author hint" style="anchor-name: --hint, --other">Hint</button><button aria-describedby="detail" style="anchor-name: --detail">Detail</button><div id="hint" class="tooltip" style="position-anchor: --hint"></div><div id="detail" class="popover" style="position-anchor: --detail"></div>',
			)
			try {
				expect(matchesTipAnchors(root)).toBe(true)
				const host = requireValue(root.querySelector<HTMLElement>('button'))
				host.style.setProperty('anchor-name', '--detail')
				expect(matchesTipAnchors(root)).toBe(false)
				host.style.setProperty('anchor-name', '--hint')
				host.removeAttribute('aria-describedby')
				expect(matchesTipAnchors(root)).toBe(false)
				root.replaceChildren()
				expect(matchesTipAnchors(root)).toBe(false)
			} finally {
				root.remove()
			}
		})
		it('distinguishes a null node from an omitted reading when matching departures', async () => {
			const root = render('<button>Host</button>')
			try {
				const transcript = await recordTranscript(root, (checkpoint) => {
					root.dispatchEvent(new MouseEvent('show.bs.tab', { relatedTarget: null }))
					checkpoint('node')
				})
				const reading = requireValue(
					transcript[0]?.readings.find((entry) => entry.property === 'events[0].relatedTarget'),
				)
				expect(reading.value).toBe('<none>')
				const expected = [{ label: 'node', readings: [reading] }]
				const missing = [{ label: 'node', readings: [] }]
				const actual = [{ label: 'node', readings: [{ ...reading, value: '$/button[1]' }] }]
				const row = {
					scenario: 'node',
					path: `${reading.path}::${reading.property}`,
					bootstrap: '<none>',
					engine: '$/button[1]',
					reason: 'Null node control',
					proof: 'setupBrowser.test.ts: distinguishes a null node',
				}
				expect(compareTranscripts(expected, actual, [row])).toEqual({ differences: [], unused: [] })
				expect(compareTranscripts(missing, actual, [row]).differences).toHaveLength(2)
				expect(compareTranscripts(missing, actual, [row]).unused).toEqual([row])
			} finally {
				root.remove()
			}
		})
		it('distinguishes an omitted reading from a recorded valueless reading in either direction', () => {
			const reading = { path: '$', property: 'writes[0].title.before', value: undefined }
			expect(renderTranscriptReading(undefined)).toBe('<absent>')
			expect(renderTranscriptReading(reading)).toBe('<unset>')
			expect(renderTranscriptReading({ ...reading, value: 'Title' })).toBe('Title')
			const expected = [{ label: 'presence', readings: [] }]
			const actual = [{ label: 'presence', readings: [reading] }]
			const row = {
				scenario: 'presence',
				path: '$::writes[0].title.before',
				bootstrap: '<absent>',
				engine: '<unset>',
				reason: 'Presence control',
				proof: 'recorded valueless reading',
			}
			expect(compareTranscripts(expected, actual, [row])).toEqual({ differences: [], unused: [] })
			expect(compareTranscripts(actual, expected, [row]).differences).toHaveLength(2)
			expect(
				compareTranscripts(expected, actual, [
					{ ...row, bootstrap: row.engine, engine: row.bootstrap },
				]).unused,
			).toHaveLength(1)
		})
		it('separates placement styles while retaining per-panel writes and event controls', () => {
			const expected = [
				{
					label: 'both',
					readings: [
						{ path: '$/div[2]', property: 'style', value: 'position:fixed' },
						{ path: '$/div[2]', property: 'writes[5].data-popper-placement.after', value: 'right' },
						{ path: '$', property: 'events[0].name', value: 'shown.bs.popover' },
					],
				},
			]
			const normalized = readTipTranscript(expected)
			expect(normalized[0]?.readings).toEqual([
				{ path: '$/div[2]', property: 'writes[0].data-popper-placement.after', value: 'right' },
				{ path: '$', property: 'events[0].name', value: 'shown.bs.popover' },
			])
			const control = readTipTranscript([
				{
					label: 'both',
					readings: [
						{ path: '$/div[1]', property: 'writes[5].data-popper-placement.after', value: 'right' },
					],
				},
			])
			expect(compareTranscripts(normalized, control, []).differences).toHaveLength(3)
		})
		it('constructs both profiles and calls their retained handles', async () => {
			const oracle = await createOracle({
				plugin: 'Tooltip',
				markup: '<button title="Hint" data-bs-content="Body">Host</button>',
			})
			try {
				const host = requireValue(oracle.document.querySelector('button'))
				const tooltip = oracle.construct(host, 'Tooltip', { animation: false, trigger: 'manual' })
				const popover = oracle.construct(host, 'Popover', { animation: false, trigger: 'manual' })
				tooltip.call('show')
				popover.call('show')
				expect(oracle.root.querySelectorAll('.tooltip, .popover')).toHaveLength(2)
				popover.call('hide')
				expect(oracle.root.querySelector('.popover')).toBeNull()
				expect(oracle.root.querySelector('.tooltip')).not.toBeNull()
				tooltip.call('dispose')
				popover.call('dispose')
			} finally {
				oracle.destroy()
			}
		})
		it('records the frame console refusal without creating another instance on a handle call', async () => {
			const oracle = await createOracle({
				plugin: 'Tooltip',
				markup: '<button title="Hint">Host</button>',
			})
			try {
				const host = requireValue(oracle.document.querySelector('button'))
				oracle.construct(host, 'Tooltip')
				const popover = oracle.construct(host, 'Popover')
				expect(oracle.errors).toEqual([
					{
						path: '$',
						property: 'console.error[0]',
						value:
							"Bootstrap doesn't allow more than one instance per element. Bound instance: bs.tooltip.",
					},
				])
				popover.call('hide')
				expect(oracle.errors).toHaveLength(1)
			} finally {
				oracle.destroy()
			}
		})
		it('rejects a swapped shared-host description and normalizes unreferenced panels', async () => {
			const root = build('section')
			root.innerHTML =
				'<button aria-describedby="tooltip123">Host</button><div class="tooltip" id="tooltip123"></div><div class="popover" id="popover123"></div>'
			const host = requireValue(root.querySelector('button'))
			const expected = await recordTranscript(root, (checkpoint) => {
				checkpoint('tooltip')
				host.setAttribute('aria-describedby', 'popover123')
				checkpoint('popover')
				checkpoint('settled')
			})
			const actual = await recordTranscript(root, (checkpoint) => {
				host.setAttribute('aria-describedby', 'tooltip123')
				checkpoint('tooltip')
				host.setAttribute('aria-describedby', 'popover123')
				checkpoint('popover')
				host.setAttribute('aria-describedby', 'tooltip123')
				checkpoint('settled')
			})
			expect(compareTranscripts(expected.slice(-1), actual.slice(-1), []).differences).toEqual(
				expect.arrayContaining([expect.objectContaining({ property: 'aria-describedby' })]),
			)
			host.removeAttribute('aria-describedby')
			const unreferenced = await recordTranscript(root, (checkpoint) => checkpoint('unreferenced'))
			requireValue(root.querySelector('.tooltip')).id = 'tooltip987'
			requireValue(root.querySelector('.popover')).id = 'popover987'
			const renamed = await recordTranscript(root, (checkpoint) => checkpoint('unreferenced'))
			expect(compareTranscripts(unreferenced, renamed, []).differences).toEqual([])
		})
		it('preserves aria text whitespace and rejects a planted class difference', async () => {
			const expected = build('div', { attributes: { 'aria-label': 'two words' } })
			const actual = build('div', { attributes: { 'aria-label': 'two  words' } })
			const control = build('div', {
				classes: 'planted',
				attributes: { 'aria-label': 'two words' },
			})
			const transcripts = await Promise.all(
				[expected, actual, control].map((root) =>
					recordTranscript(root, (checkpoint) => checkpoint('read')),
				),
			)
			expect(
				compareTranscripts(requireValue(transcripts[0]), requireValue(transcripts[2]), [])
					.differences,
			).toHaveLength(1)
			expect(
				compareTranscripts(requireValue(transcripts[0]), requireValue(transcripts[1]), [])
					.differences,
			).toEqual([
				{
					checkpoint: 'read',
					path: '$',
					property: 'aria-label',
					expected: 'two words',
					actual: 'two  words',
				},
			])
		})
		it.each(['Dropdown', 'Tooltip', 'Popover'] as const)(
			'builds matched %s placement fixtures and releases their document state',
			async (plugin) => {
				const direction = document.documentElement.getAttribute('dir')
				const fixture = await createPlacementFixture({
					name: 'harness',
					plugin,
					placement: 'bottom',
					direction: 'rtl',
					transformed: true,
				})
				try {
					expect(fixture.oracle.window.innerWidth).toBe(innerWidth)
					expect(fixture.oracle.window.innerHeight).toBe(innerHeight)
					expect(fixture.oracle.document.documentElement.dir).toBe('rtl')
					expect(document.documentElement.dir).toBe('rtl')
					expect(fixture.wrapper.style.transform).toBe('translate(12px, 18px)')
					expect(fixture.expected.ownerDocument).toBe(fixture.oracle.document)
					expect(fixture.options.reference).toBe(fixture.toggle)
					expect(fixture.options.element).toBe(fixture.panel)
					const geometry = readPlacementGeometry(fixture.expected, fixture.expectedArrow)
					expect(geometry.box.width).toBeGreaterThan(0)
					expect(geometry.box.height).toBeGreaterThan(0)
					expect(geometry.placement).toBe(plugin === 'Dropdown' ? 'bottom-end' : 'bottom')
					expect(Boolean(geometry.arrow)).toBe(plugin !== 'Dropdown')
				} finally {
					fixture.destroy()
				}
				expect(document.documentElement.getAttribute('dir')).toBe(direction)
				expect(fixture.wrapper.isConnected).toBe(false)
				expect(fixture.panel.isConnected).toBe(false)
				expect(fixture.oracle.frame.isConnected).toBe(false)
			},
		)
		it('loads a distinct realm and measures userEvent reach with an outside control', async () => {
			const oracle = await createOracle({
				plugin: 'Alert',
				markup: '<button id="oracle-reach">Inside</button>',
			})
			const outside = document.createElement('button')
			outside.id = 'oracle-control'
			outside.textContent = 'Outside'
			document.body.prepend(outside)
			const control = createRecorder<readonly [Event]>()
			const inside = createRecorder<readonly [Event]>()
			outside.addEventListener('click', control.handler)
			const button = requireValue(oracle.document.querySelector('button'))
			button.addEventListener('click', inside.handler)
			try {
				expect(oracle.document).not.toBe(document)
				await userEvent.click(outside)
				expect(control.count).toBe(1)
				expect(control.calls[0]?.[0].isTrusted).toBe(true)
				await userEvent.click(button, { timeout: 300 })
				expect(inside.count).toBe(1)
				expect(inside.calls[0]?.[0].isTrusted).toBe(false)
				await userEvent.hover(outside)
				expect(() => userEvent.hover(button)).toThrow('hover is not a function')
			} finally {
				await parkPointer()
				outside.remove()
				oracle.destroy()
			}
		})

		it('compares Bootstrap alert dismissal against a second isolated Bootstrap frame', async () => {
			const fixture = buildAlert({ fade: true })
			const first = await createOracle({ plugin: 'Alert', markup: fixture.markup })
			try {
				const expected = await runSteps(first, [
					{ action: 'click', selector: 'button', until: 'closed.bs.alert' },
				])
				const second = await createOracle({ plugin: 'Alert', markup: fixture.markup })
				try {
					const actual = await runSteps(second, [
						{ action: 'click', selector: 'button', until: 'closed.bs.alert' },
					])
					expect(compareTranscripts(expected, actual, [])).toEqual({ differences: [], unused: [] })
					expect(expected[0]?.readings).toEqual(
						expect.arrayContaining([
							expect.objectContaining({ property: 'events[0].name', value: 'close.bs.alert' }),
							expect.objectContaining({ property: 'events[1].name', value: 'closed.bs.alert' }),
						]),
					)
					expect(first.root.querySelector('.alert')).toBeNull()
					expect(second.root.querySelector('.alert')).toBeNull()
				} finally {
					second.destroy()
				}
			} finally {
				first.destroy()
			}
		})

		it('keeps Bootstrap document listeners out of the test document', async () => {
			const fixture = buildAlert()
			const oracle = await createOracle({ plugin: 'Alert', markup: fixture.markup })
			document.body.append(fixture.element)
			try {
				requireValue(fixture.element.querySelector('button')).click()
				expect(fixture.element.isConnected).toBe(true)
				expect('bootstrap' in window).toBe(false)
				expect(oracle.root.querySelector('script')).toBeNull()
				expect(oracle.document.head.querySelector('script')?.src).toContain('bootstrap.bundle.js')
			} finally {
				fixture.element.remove()
				oracle.destroy()
			}
		})

		it('uses trusted Tab traversal in the child realm and the main-document control', async () => {
			const root = build('div')
			root.append(
				build('button', { attributes: { id: 'first' }, text: 'First' }),
				build('button', { attributes: { id: 'second' }, text: 'Second' }),
			)
			const oracle = await createOracle({ plugin: 'Alert', markup: root.innerHTML })
			document.body.append(root)
			const inside = createRecorder<readonly [Event]>()
			const outside = createRecorder<readonly [Event]>()
			oracle.root.addEventListener('keydown', inside.handler)
			root.addEventListener('keydown', outside.handler)
			try {
				await runSteps(oracle, [{ action: 'tab', selector: '#first' }])
				expect(oracle.document.activeElement?.id).toBe('second')
				expect(inside.calls[0]?.[0].isTrusted).toBe(true)
				await runSteps({ ...oracle, root }, [{ action: 'tab', selector: '#first' }])
				expect(document.activeElement?.id).toBe('second')
				expect(outside.calls[0]?.[0].isTrusted).toBe(true)
			} finally {
				root.remove()
				oracle.destroy()
			}
		})

		it('compares Bootstrap modal show and hide against a second isolated Bootstrap frame', async () => {
			const fixture = buildModal({ fade: true })
			const first = await createOracle({ plugin: 'Modal', markup: fixture.markup })
			try {
				const expected = await runSteps(first, [
					{ action: 'call', selector: '.modal', method: 'show', until: 'shown.bs.modal' },
					{ action: 'click', selector: 'button', until: 'hidden.bs.modal' },
				])
				const second = await createOracle({ plugin: 'Modal', markup: fixture.markup })
				try {
					const actual = await runSteps(second, [
						{ action: 'call', selector: '.modal', method: 'show', until: 'shown.bs.modal' },
						{ action: 'click', selector: 'button', until: 'hidden.bs.modal' },
					])
					expect(compareTranscripts(expected, actual, [])).toEqual({ differences: [], unused: [] })
					expect(expected[0]?.readings).toEqual(
						expect.arrayContaining([
							expect.objectContaining({ property: 'events[1].name', value: 'shown.bs.modal' }),
							expect.objectContaining({ property: 'focus', value: '$/div[1]' }),
						]),
					)
					expect(expected[1]?.readings).toEqual(
						expect.arrayContaining([
							expect.objectContaining({ property: 'events[1].name', value: 'hidden.bs.modal' }),
						]),
					)
					expect(first.root.querySelector('.modal-backdrop')).toBeNull()
				} finally {
					second.destroy()
				}
			} finally {
				first.destroy()
			}
		})

		it('reddens an extra transient class write even when final classes match', async () => {
			const root = build('div')
			const expected = await recordTranscript(root, (checkpoint) => checkpoint('extra'))
			const actual = await recordTranscript(root, (checkpoint) => {
				root.classList.add('planted')
				root.classList.remove('planted')
				root.removeAttribute('class')
				checkpoint('extra')
			})
			expect(compareTranscripts(expected, actual, []).differences.length).toBeGreaterThan(0)
			expect(actual[0]?.readings).toContainEqual({
				path: '$',
				property: 'writes[0].class.after',
				value: '["planted"]',
			})
		})

		it('reddens a dropped wire event', async () => {
			const root = build('div')
			const expected = await recordTranscript(root, (checkpoint) => {
				root.dispatchEvent(new Event('show.bs.modal', { bubbles: true }))
				checkpoint('dropped')
			})
			const actual = await recordTranscript(root, (checkpoint) => checkpoint('dropped'))
			expect(compareTranscripts(expected, actual, []).differences.length).toBeGreaterThan(0)
		})

		it('reddens an orphan departure row', async () => {
			const root = build('div')
			const transcript = await recordTranscript(root, (checkpoint) => checkpoint('orphan'))
			const result = compareTranscripts(transcript, transcript, [
				{
					scenario: 'orphan',
					path: '$::class',
					bootstrap: '<absent>',
					engine: '["planted"]',
					reason: 'Control',
					proof: 'orphan',
				},
			])
			expect(result.differences.length).toBeGreaterThan(0)
			expect(result.unused).toHaveLength(1)
		})

		it('reddens a departure with the wrong expected value and accepts the exact row', async () => {
			const root = build('div')
			const expected = await recordTranscript(root, (checkpoint) => checkpoint('wrong'))
			root.classList.add('planted')
			const actual = await recordTranscript(root, (checkpoint) => checkpoint('wrong'))
			const row = {
				scenario: 'wrong',
				path: '$::class',
				bootstrap: '<unset>',
				engine: '["planted"]',
				reason: 'Control',
				proof: 'wrong',
			}
			expect(compareTranscripts(expected, actual, [row])).toEqual({ differences: [], unused: [] })
			const result = compareTranscripts(expected, actual, [{ ...row, bootstrap: '["wrong"]' }])
			expect(result.differences.length).toBeGreaterThan(0)
			expect(result.unused).toHaveLength(1)
		})

		it('records cancellation, stopped propagation, legacy payload, and every wire name', async () => {
			const root = build('div')
			const button = build('button')
			root.append(button)
			button.addEventListener('show.bs.modal', (event) => {
				event.preventDefault()
				event.stopPropagation()
			})
			const transcript = await recordTranscript(root, (checkpoint) => {
				for (const name of ORACLE_EVENTS)
					button.dispatchEvent(
						Object.assign(new Event(name, { bubbles: true, cancelable: true }), {
							relatedTarget: button,
							clickEvent: new Event('click'),
							direction: 'left',
							from: 0,
							to: 1,
						}),
					)
				checkpoint('events')
			})
			expect(
				transcript[0]?.readings
					.filter((reading) => reading.property.endsWith('.name'))
					.map((reading) => reading.value),
			).toEqual(ORACLE_EVENTS)
			expect(transcript[0]?.readings).toEqual(
				expect.arrayContaining([
					expect.objectContaining({ property: 'events[12].defaultPrevented', value: 'true' }),
					expect.objectContaining({ property: 'events[0].relatedTarget', value: '$/button[1]' }),
					expect.objectContaining({ property: 'events[0].clickEvent', value: 'true' }),
					expect.objectContaining({ property: 'events[0].from', value: '0' }),
					expect.objectContaining({ property: 'events[0].to', value: '1' }),
				]),
			)
		})

		it('normalizes generated IDs by the referenced relationship and styles by property', async () => {
			const root = build('div')
			const host = build('button', { attributes: { 'aria-describedby': 'tooltip123' } })
			const tip = build('div', {
				attributes: { id: 'tooltip123', style: 'color:red; display:block' },
			})
			root.append(host, tip)
			const expected = await recordTranscript(root, (checkpoint) => checkpoint('ids'))
			host.setAttribute('aria-describedby', 'tooltip987')
			tip.id = 'tooltip987'
			tip.style.cssText = 'display: block; color: red'
			const actual = await recordTranscript(root, (checkpoint) => checkpoint('ids'))
			expect(compareTranscripts(expected, actual, []).differences).toEqual([])
			expect(expected[0]?.readings).toContainEqual({
				path: '$/div[1]',
				property: 'id',
				value: '@$/button[1]:aria-describedby[0]',
			})
			tip.style.color = 'blue'
			const control = await recordTranscript(root, (checkpoint) => checkpoint('ids'))
			expect(compareTranscripts(expected, control, []).differences.length).toBeGreaterThan(0)
		})

		it('builds safe markup and supplies real synthetic keyboard and pointer events', () => {
			const alert = buildAlert({ id: 'notice', text: '<em>Text</em>' })
			const modal = buildModal()
			expect(alert.markup).toBe(alert.element.outerHTML)
			expect(alert.element.textContent).toBe('<em>Text</em>')
			expect(alert.element.classList.contains('fade')).toBe(false)
			expect(
				modal.element.querySelector('.modal-dialog > .modal-content [data-bs-dismiss="modal"]'),
			).not.toBeNull()
			expect(createKeyboardEvent('keydown', { key: 'Escape' }).key).toBe('Escape')
			expect(createKeyboardEvent('keyup').bubbles).toBe(true)
			expect(createPointerEvent('pointerdown', { pointerType: 'touch' }).pointerType).toBe('touch')
		})

		it('drives real key, focus, hover, tab, scroll, and argument-bearing calls', async () => {
			const oracle = await createOracle({ plugin: 'Modal', markup: buildModal().markup })
			try {
				const transcript = await runSteps(oracle, [
					{
						action: 'call',
						selector: '.modal',
						method: 'show',
						arguments: [oracle.root],
						until: 'shown.bs.modal',
					},
					{ action: 'focus', selector: 'button' },
					{ action: 'hover', selector: 'button' },
					{ action: 'tab', selector: 'button' },
					{ action: 'scroll', selector: '.modal', arguments: [0, 0] },
					{ action: 'key', selector: '.modal', key: 'Escape', until: 'hidden.bs.modal' },
				])
				expect(transcript).toHaveLength(6)
				expect(transcript[0]?.readings).toContainEqual({
					path: '$/div[1]',
					property: 'events[0].relatedTarget',
					value: '$',
				})
				expect(transcript[1]?.readings).toContainEqual({
					path: '$',
					property: 'focus',
					value: '$/div[1]/div[1]/div[1]/button[1]',
				})
				expect(transcript[5]?.readings).toEqual(
					expect.arrayContaining([
						expect.objectContaining({ property: 'events[1].name', value: 'hidden.bs.modal' }),
					]),
				)
				expect(() => oracle.call(oracle.root, 'absent')).toThrow('Unknown Bootstrap method')
				await expect(runSteps(oracle, [{ action: 'focus', selector: '.absent' }])).rejects.toThrow(
					'Missing step target',
				)
			} finally {
				oracle.destroy()
			}
		})

		it('subscribes the completion on a named host that leaves the root before it fires', async () => {
			const anchor = '<a href="#alert" data-bs-dismiss="alert">Dismiss</a>'
			const oracle = await createOracle({ plugin: 'Alert', markup: buildAlert().markup + anchor })
			try {
				const transcript = await runSteps(oracle, [
					{ action: 'click', selector: 'a', host: '#alert', until: 'closed.bs.alert' },
				])
				expect(transcript).toHaveLength(1)
				expect(transcript[0]?.readings).toContainEqual({
					path: '$/div[1]',
					property: 'events[1].name',
					value: 'closed.bs.alert',
				})
				expect(oracle.root.querySelector('#alert')).toBeNull()
				await expect(
					runSteps(oracle, [
						{ action: 'click', selector: 'a', host: '.absent', until: 'closed.bs.alert' },
					]),
				).rejects.toThrow('Missing step host')
			} finally {
				oracle.destroy()
			}
		})

		it('records click cancellation, scroll positions, and settled focus', async () => {
			const root = build('div')
			const anchor = build('a', { attributes: { href: '#nowhere' }, text: 'Cancel' })
			const box = build('div', { attributes: { style: 'height:50px;overflow:auto' } })
			box.append(build('div', { attributes: { style: 'height:300px' }, text: 'Tall' }))
			const field = build('button', { text: 'Focus' })
			root.append(anchor, box, field)
			document.body.append(root)
			anchor.addEventListener('click', (event) => event.preventDefault())
			try {
				const transcript = await runSteps({ root, call: () => undefined }, [
					{ action: 'click', selector: 'a' },
					{ action: 'scroll', selector: 'div', arguments: [120, 0] },
					{ action: 'focus', selector: 'button' },
					{ action: 'click', selector: 'button' },
				])
				expect(transcript[0]?.readings).toContainEqual({
					path: '$',
					property: 'prevented',
					value: 'true',
				})
				expect(transcript[1]?.readings).toContainEqual({
					path: '$/div[1]',
					property: 'scroll',
					value: '120,0',
				})
				expect(transcript[2]?.readings).toContainEqual({
					path: '$',
					property: 'focus',
					value: '$/button[1]',
				})
				expect(transcript[3]?.readings).toContainEqual({
					path: '$',
					property: 'prevented',
					value: 'false',
				})
				field.style.display = 'none'
				const settled = await recordTranscript(root, (checkpoint) => checkpoint('hidden'))
				const focus = settled[0]?.readings.find((reading) => reading.property === 'focus')
				expect(focus?.value).toMatch(/body\[1\]$/)
			} finally {
				root.remove()
			}
		})

		it('resizes the oracle frame through the resize step and refuses a bad dimension', async () => {
			const oracle = await createOracle({ plugin: 'Modal', markup: buildModal().markup })
			try {
				const transcript = await runSteps(oracle, [{ action: 'resize', arguments: [1000, 700] }])
				expect(transcript).toHaveLength(1)
				expect(transcript[0]?.label).toBe('1:resize')
				expect([oracle.window.innerWidth, oracle.window.innerHeight]).toEqual([1000, 700])
				expect(isDimension(1000)).toBe(true)
				expect([isDimension(0), isDimension(1.5), isDimension('800')]).toEqual([
					false,
					false,
					false,
				])
				await expect(runSteps(oracle, [{ action: 'resize', arguments: [0, 700] }])).rejects.toThrow(
					'Resize arguments must be positive integer dimensions',
				)
				await expect(
					runSteps({ root: oracle.root, call: oracle.call }, [
						{ action: 'resize', arguments: [900, 700] },
					]),
				).rejects.toThrow('Missing viewport resize driver')
			} finally {
				oracle.destroy()
			}
		})

		it('disconnects after a throwing scenario and permits a fresh recording', async () => {
			const root = build('div')
			await expect(
				recordTranscript(root, () => {
					throw new Error('scenario failure')
				}),
			).rejects.toThrow('scenario failure')
			root.classList.add('after')
			await waitForDelay(0)
			const transcript = await recordTranscript(root, (checkpoint) => checkpoint('fresh'))
			expect(transcript[0]?.readings.some((reading) => reading.property.startsWith('writes'))).toBe(
				false,
			)
		})
	})

	describe('file and pane engine fixtures', () => {
		it('dispatches a drop handler fixture carrying the borrowed files in order', () => {
			const { host } = renderIntakeFixture()
			const files = [new File(['first'], 'first.txt'), new File(['second'], 'second.txt')]
			const record = createRecorder<readonly [Event]>()
			host.addEventListener('drop', record.handler)
			try {
				dispatchFilesDrop(host, files)
				const event = record.calls[0]?.[0]
				expect(event).toBeInstanceOf(DragEvent)
				if (!(event instanceof DragEvent)) throw new Error('Drop fixture missing')
				expect(Array.from(event.dataTransfer?.files ?? [])).toEqual(files)
				expect(event.isTrusted).toBe(false)
				expect(event.cancelable).toBe(true)
			} finally {
				host.remove()
			}
		})
		it('builds contained native intake markup and dispatches actual FileList fixture changes', () => {
			const { host, input } = renderIntakeFixture()
			const file = new File(['fixture'], 'fixture.txt')
			try {
				expect(host.isConnected).toBe(true)
				expect(host.contains(input)).toBe(true)
				expect(host.getAttribute('data-vn-intake')).toBe(input.id)
				dispatchIntakeSelection(input, [file])
				expect(input.files?.item(0)).toBe(file)
			} finally {
				host.remove()
			}
		})
		it('builds a named retained-selection intake inside a connected native form', () => {
			const { form, host, input, list } = renderAttachFixture(false)
			try {
				expect(form.isConnected).toBe(true)
				expect(input.form).toBe(form)
				expect(input.name).toBe('attachments')
				expect(input.multiple).toBe(false)
				expect(host.getAttribute('data-vn-intake')).toBe(input.id)
				expect(host.hasAttribute('data-vn-attach')).toBe(true)
				expect(list.parentElement).toBe(host)
				expect(list.hasAttribute('data-vn-files')).toBe(true)
				expect(list.children).toHaveLength(0)
				expect(renderAttachFixture().input.multiple).toBe(true)
			} finally {
				for (const element of document.querySelectorAll('form:has([data-vn-attach])'))
					element.remove()
			}
		})
		it('builds the seeded session store whose next save a second writer replaces, beside the same store unarmed', async () => {
			const workspace = await buildContendedWorkspace()
			const plain = createWorkspace({ id: 'showcase-documents' })
			try {
				expect(workspace.files().map((file) => file.path)).toEqual(Object.keys(DOCUMENT_SEEDS))
				workspace.write('release-notes.txt', 'Submitted text')
				expect(workspace.read('release-notes.txt')).toBe(CONTENDED_TEXT)
				workspace.write('release-notes.txt', 'Retried text')
				expect(workspace.read('release-notes.txt')).toBe('Retried text')
				// Control: the seeded store with no second writer keeps the first save.
				plain.write(DOCUMENT_SEEDS)
				plain.write('release-notes.txt', 'Submitted text')
				expect(plain.read('release-notes.txt')).toBe('Submitted text')
			} finally {
				workspace.destroy()
				plain.destroy()
			}
		})
		it('builds a marked table whose leading header cells end in named separators centered on their edges', () => {
			const { host, table, cells, separators } = renderResizerFixture()
			try {
				expect(table.hasAttribute('data-vn-resizer')).toBe(true)
				expect(cells.map((cell) => cell.textContent)).toEqual([
					'Shipment',
					'Destination',
					'Carrier',
					'Notes',
				])
				expect(separators.map((separator) => separator.getAttribute('aria-label'))).toEqual([
					'Shipment column width',
					'Destination column width',
					'Carrier column width',
				])
				expect(separators.map((separator) => separator.parentElement)).toEqual(cells.slice(0, 3))
				expect(host.getBoundingClientRect().width).toBe(640)
				for (const [index, separator] of separators.entries()) {
					const box = separator.getBoundingClientRect()
					expect(box.width).toBe(24)
					expect(box.left + 12).toBeCloseTo(
						requireValue(cells[index]).getBoundingClientRect().right,
						1,
					)
				}
			} finally {
				host.remove()
			}
		})
		it('builds direct named pane markers with measurable fixed-handle layout', () => {
			const { host, primary, separator, secondary } = renderSplitterFixture(true)
			try {
				expect(Array.from(host.children)).toEqual([primary, separator, secondary])
				expect(primary.id).not.toBe('')
				expect(separator.getAttribute('aria-label')).toBe('Primary pane size')
				expect(separator.getBoundingClientRect().height).toBe(24)
			} finally {
				host.remove()
			}
		})
		it('records only the expected native listener exception and preserves unrelated errors', () => {
			const failure = new Error('expected')
			const recorded = createRecorder<readonly [ErrorEvent]>()
			const listener = createEngineErrorListener(failure, recorded.handler)
			const unrelated = new ErrorEvent('error', { error: new Error('other'), cancelable: true })
			listener(unrelated)
			expect(recorded.count).toBe(0)
			expect(unrelated.defaultPrevented).toBe(false)
			const expected = new ErrorEvent('error', { error: failure, cancelable: true })
			listener(expected)
			expect(recorded.count).toBe(1)
			expect(expected.defaultPrevented).toBe(true)
		})
		it('records and prevents every reported error, with or without an error value', () => {
			const recorded = createRecorder<readonly [ErrorEvent]>()
			const listener = createErrorListener(recorded.handler)
			const thrown = new ErrorEvent('error', { error: new Error('thrown'), cancelable: true })
			const plain = new ErrorEvent('error', { message: 'plain', cancelable: true })
			listener(thrown)
			listener(plain)
			expect(recorded.calls.map(([event]) => event)).toEqual([thrown, plain])
			expect(thrown.defaultPrevented).toBe(true)
			expect(plain.defaultPrevented).toBe(true)
		})
		it('records a realm error until disposed and disposes through removeEventListener', () => {
			const frame = build('iframe')
			document.body.append(frame)
			const realm = requireValue(frame.contentWindow)
			const remove: unknown = Reflect.get(realm, 'removeEventListener')
			if (typeof remove !== 'function') throw new Error('Missing removeEventListener')
			const removals = createRecorder<readonly [unknown, unknown]>()
			// The runner counts a user listener down only inside this method, so the call is the claim.
			Reflect.set(realm, 'removeEventListener', (...args: readonly unknown[]) => {
				removals.handler(args[0], args[2])
				return Reflect.apply(remove, realm, args)
			})
			const recorded = createRecorder<readonly [ErrorEvent]>()
			const stop = recordWindowErrors(realm, recorded.handler)
			const following = createRecorder<readonly [Event]>()
			realm.addEventListener('error', following.handler)
			try {
				const reported = new ErrorEvent('error', { error: new Error('reported'), cancelable: true })
				realm.dispatchEvent(reported)
				expect(recorded.calls.map(([event]) => event)).toEqual([reported])
				expect(reported.defaultPrevented).toBe(true)
				expect(following.count).toBe(0)
				expect(removals.calls).toEqual([])
				stop()
				expect(removals.calls).toEqual([['error', true]])
				const later = new ErrorEvent('error', { error: new Error('later'), cancelable: true })
				realm.dispatchEvent(later)
				expect(recorded.count).toBe(1)
				expect(later.defaultPrevented).toBe(false)
				expect(following.count).toBe(1)
			} finally {
				stop()
				frame.remove()
			}
		})
	})

	describe('listbox engine fixtures', () => {
		it('renders one valued option per port and the port field with its frame, groups, and empty row', () => {
			expect(renderListboxOptions([{ label: 'Gdańsk', value: 'gdansk' }])).toBe(
				'<div role="option" class="dropdown-item" data-vn-value="gdansk">Gdańsk</div>',
			)
			expect(renderListboxOptions([])).toBe('')
			expect(new Set(LISTBOX_PORTS.map(({ value }) => value)).size).toBe(LISTBOX_PORTS.length)
			const tags = renderTagsFixture()
			expect(tags.control.multiple).toBe(true)
			expect(tags.control.required).toBe(true)
			expect(new FormData(tags.root).getAll('recipients')).toEqual(['desk@example.test'])
			expect(tags.input.autocomplete).toBe('off')
			expect(tags.frame.getAttribute('popover')).toBe('manual')
			tags.root.remove()
			const flat = renderListboxFixture()
			const grouped = renderListboxFixture({ groups: true, empty: true, form: true, popup: false })
			try {
				expect(flat.root.tagName).toBe('DIV')
				expect(flat.host.hasAttribute('data-vn-autocomplete')).toBe(true)
				expect(flat.input.getAttribute('autocomplete')).toBe('off')
				expect(flat.input.labels?.[0]?.textContent).toBe('Destination port')
				expect(flat.frame.getAttribute('popover')).toBe('manual')
				expect(flat.frame.contains(flat.listbox)).toBe(true)
				expect(flat.empty).toBeUndefined()
				expect(flat.options.map(({ textContent }) => textContent)).toEqual(
					LISTBOX_PORTS.map(({ label }) => label),
				)
				expect(grouped.root.tagName).toBe('FORM')
				expect(grouped.frame.hasAttribute('popover')).toBe(false)
				expect(grouped.empty?.parentElement).toBe(grouped.frame)
				expect(
					Array.from(
						grouped.listbox.querySelectorAll('[role="group"]'),
						(group) => group.querySelector('[role="presentation"]')?.textContent,
					),
				).toEqual(['Baltic', 'North Sea'])
				expect(grouped.options).toHaveLength(LISTBOX_PORTS.length)
			} finally {
				flat.root.remove()
				grouped.root.remove()
			}
		})

		it('reads matching option text, open state, and highlight text, each against a planted control', () => {
			const fixture = renderListboxFixture()
			const name = `vn-fixture-${crypto.randomUUID()}`
			try {
				requireValue(fixture.options[0]).hidden = true
				requireValue(fixture.options[1]).setAttribute('data-vn-active', '')
				expect(readListboxOptions(fixture.listbox)).toHaveLength(LISTBOX_PORTS.length - 1)
				expect(readListboxOptions(fixture.listbox, '[data-vn-active]')).toEqual(['Gdynia'])
				expect(readListboxState(fixture)).toEqual([false, null, false])
				fixture.frame.showPopover()
				fixture.input.setAttribute('aria-expanded', 'true')
				fixture.host.setAttribute('data-vn-expanded', '')
				expect(readListboxState(fixture)).toEqual([true, 'true', true])
				expect(readHighlightText(name)).toEqual([])
				const range = document.createRange()
				const text = requireValue(fixture.options[2]?.firstChild)
				range.setStart(text, 0)
				range.setEnd(text, 3)
				CSS.highlights.set(name, new Highlight(range))
				expect(readHighlightText(name)).toEqual(['Szc'])
			} finally {
				CSS.highlights.delete(name)
				fixture.root.remove()
			}
		})

		it('records and prevents only a reported error carrying the expected code', () => {
			const recorded = createRecorder<readonly [ErrorEvent]>()
			const listener = createCodeErrorListener('LISTBOX_ANATOMY', recorded.handler)
			const unrelated = new ErrorEvent('error', {
				error: Object.assign(new Error('other'), { code: 'SPLITTER_ANATOMY' }),
				cancelable: true,
			})
			listener(unrelated)
			listener(new ErrorEvent('error', { error: 'LISTBOX_ANATOMY', cancelable: true }))
			expect(recorded.count).toBe(0)
			expect(unrelated.defaultPrevented).toBe(false)
			const expected = new ErrorEvent('error', {
				error: Object.assign(new Error('expected'), { code: 'LISTBOX_ANATOMY' }),
				cancelable: true,
			})
			listener(expected)
			expect(recorded.count).toBe(1)
			expect(expected.defaultPrevented).toBe(true)
		})

		it('renders the port combobox over a native select with each optional part and the port form document', () => {
			expect(renderComboboxOptions([{ label: 'Kiel', value: 'kiel' }], 'kiel')).toBe(
				'<option value="kiel" selected>Kiel</option>',
			)
			expect(renderComboboxOptions([{ label: 'Kiel', value: 'kiel' }])).toBe(
				'<option value="kiel">Kiel</option>',
			)
			const flat = renderComboboxFixture()
			const full = renderComboboxFixture({
				form: true,
				groups: true,
				blank: false,
				required: true,
				value: 'riga',
				marker: 'data-port',
			})
			const model = createPortFormDocument({ required: true, default: 'kiel' })
			try {
				expect(flat.root.tagName).toBe('DIV')
				expect(flat.host.hasAttribute('data-vn-combobox')).toBe(true)
				expect(flat.control.labels[0]).toBe(flat.label)
				expect(Array.from(flat.control.options, ({ value }) => value)).toEqual([
					'',
					...LISTBOX_PORTS.map(({ value }) => value),
				])
				expect([flat.control.value, flat.control.required, flat.control.name]).toEqual([
					'',
					false,
					'port',
				])
				expect([
					flat.input.hidden,
					flat.input.name,
					flat.input.getAttribute('autocomplete'),
				]).toEqual([true, '', 'off'])
				expect(flat.frame.getAttribute('popover')).toBe('manual')
				expect(flat.listbox.children).toHaveLength(0)
				expect(flat.empty.parentElement).toBe(flat.frame)
				expect(flat.next.tagName).toBe('BUTTON')
				expect(full.root.tagName).toBe('FORM')
				expect(full.host.hasAttribute('data-port')).toBe(true)
				expect(
					Array.from(full.control.querySelectorAll('optgroup'), ({ label, children }) => [
						label,
						children.length,
					]),
				).toEqual([
					['Baltic', 8],
					['North Sea', 8],
				])
				expect([full.control.value, full.control.required]).toEqual(['riga', true])
				expect([full.next.tagName, full.next.getAttribute('name')]).toEqual(['INPUT', 'note'])
				expect(full.control.id).not.toBe(flat.control.id)
				expect(model.values.port).toBe('kiel')
				expect(model.field('port')?.rule?.required).toBe(true)
				expect(createPortFormDocument().values.port).toBeUndefined()
			} finally {
				model.destroy()
				flat.root.remove()
				full.root.remove()
			}
		})

		it('renders the palette over its actions with an opener, the reached sections and reference, and each optional part', () => {
			expect(new Set(PALETTE_ACTIONS.map(({ slug }) => slug)).size).toBe(PALETTE_ACTIONS.length)
			const full = renderPaletteFixture()
			const bare = renderPaletteFixture({ recent: false, empty: false, fade: true, popup: true })
			try {
				expect(full.host.matches('.modal[data-vn-palette]:not(.fade)')).toBe(true)
				expect(full.opener.getAttribute('data-bs-target')).toBe(`#${full.host.id}`)
				expect(full.input.getAttribute('autocomplete')).toBe('off')
				expect(full.input.closest('.modal-header')).not.toBeNull()
				expect(full.frame.contains(full.listbox)).toBe(true)
				expect(full.frame.hasAttribute('popover')).toBe(false)
				expect(full.frame.contains(full.input)).toBe(false)
				expect(full.empty?.parentElement).toBe(full.frame)
				expect(full.recent?.parentElement).toBe(full.listbox)
				expect(full.recent?.querySelectorAll('[role="option"]')).toHaveLength(0)
				expect(full.options.map(({ textContent }) => textContent)).toEqual(
					PALETTE_ACTIONS.map(({ label }) => label),
				)
				expect(
					full.options.map((option) =>
						['href', 'command', 'commandfor', 'aria-disabled'].map((name) =>
							option.getAttribute(name),
						),
					),
				).toEqual(
					PALETTE_ACTIONS.map(({ slug, path }) => [
						path === 'link' ? `#${full.section(slug).id}` : null,
						path === 'command' ? '--copy' : null,
						path === 'command' ? full.reference.id : null,
						path === 'disabled' ? 'true' : null,
					]),
				)
				expect(full.reference.textContent).toBe('REF-2041')
				expect(() => full.section('missing')).toThrow('Value is required')
				expect(bare.host.classList.contains('fade')).toBe(true)
				expect(bare.frame.getAttribute('popover')).toBe('manual')
				expect(bare.recent).toBeUndefined()
				expect(bare.empty).toBeUndefined()
				expect(bare.host.id).not.toBe(full.host.id)
			} finally {
				full.root.remove()
				bare.root.remove()
			}
		})
	})

	describe('shell instruments', () => {
		it('reads the three Veneer sheets the head holds in order and a planted named sheet beside them', async () => {
			// Control: the runner's own head sheets carry no id, so an unmounted page reads none.
			expect(document.head.querySelector('style:not([id])')).not.toBeNull()
			expect(readShellSheets()).toStrictEqual([])
			await buildShowcase()
			const sheets = readShellSheets()
			expect(Object.isFrozen(sheets)).toBe(true)
			expect(sheets).toStrictEqual(['veneer-bootstrap', 'veneer-styles', 'veneer-themes'])
			// Control: a named sheet in the head joins the reading where it sits; one in the body does not.
			const planted = document.createElement('style')
			planted.id = 'workbench-app'
			const stray = document.createElement('style')
			stray.id = 'body-sheet'
			document.head.append(planted)
			document.body.append(stray)
			try {
				expect(readShellSheets()).toStrictEqual([
					'veneer-bootstrap',
					'veneer-styles',
					'veneer-themes',
					'workbench-app',
				])
			} finally {
				planted.remove()
				stray.remove()
			}
			destroyShowcase()
			expect(readShellSheets()).toStrictEqual([])
		})

		it('enters each page through the Pages switcher with its task heading focused at 1280 and 390', async () => {
			try {
				await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, false)
				expect(page.getByRole('navigation', { name: 'Pages', exact: true }).elements()).toEqual([])
				const heading = await enterPage('Mail')
				expect(document.title).toBe(`Mail · ${TITLE}`)
				expect([readRole(heading), heading.id, document.activeElement]).toEqual([
					'heading',
					'mail-title',
					heading,
				])
				const switcher = page.getByRole('navigation', { name: 'Pages', exact: true })
				expect(
					switcher
						.getByRole('link', { name: 'Mail', exact: true })
						.element()
						.getAttribute('aria-current'),
				).toBe('location')
				expect((await enterPage('Sign in')).id).toBe('sign-in-title')
				// Control: an example title is no page, and the refusal moves nothing.
				await expect(enterPage('Board')).rejects.toThrow('No page is titled "Board"')
				expect(document.title).toBe(`Sign in · ${TITLE}`)
				await buildJourney({ name: 'light-390', width: 390, height: 844 }, false)
				expect((await enterPage('Article')).id).toBe('article-title')
				expect(document.title).toBe(`Article · ${TITLE}`)
			} finally {
				await parkPointer()
			}
		}, 60_000)

		it('enters an example through the Examples switcher with its task heading focused at 1280 and 390', async () => {
			try {
				for (const variant of [
					{ name: 'light-1280', width: 1280, height: 800 },
					{ name: 'light-390', width: 390, height: 844 },
				]) {
					await buildJourney(variant, false)
					const heading = await enterExample('Records')
					expect(document.title).toBe(`Records · ${TITLE}`)
					expect([readRole(heading), heading.id, document.activeElement]).toEqual([
						'heading',
						'records-title',
						heading,
					])
					const switcher = page.getByRole('navigation', { name: 'Examples', exact: true })
					expect(
						switcher
							.getByRole('link', { name: 'Records', exact: true })
							.element()
							.getAttribute('aria-current'),
					).toBe('location')
					expect((await enterExample('Settings')).id).toBe('settings-title')
					// Control: a page title is no example, and the refusal moves nothing.
					await expect(enterExample('Mail')).rejects.toThrow('No example is titled "Mail"')
					expect(document.title).toBe(`Settings · ${TITLE}`)
				}
			} finally {
				await parkPointer()
			}
		}, 60_000)

		it('collects the reachable controls of the current page by role and name beside the focus order', async () => {
			try {
				await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, false)
				expect(() => collectPageControls('Mail')).toThrow(
					'The page "Mail" is not the current destination',
				)
				// Control: an example's title names no page.
				expect(() => collectPageControls('Board')).toThrow('No page is titled "Board"')
				const focused = await enterPage('Mail')
				const controls = collectPageControls('Mail')
				expect(Object.isFrozen(controls)).toBe(true)
				expect(controls.map(({ role, name }) => [role, name])).toEqual(
					expect.arrayContaining([
						['searchbox', 'Search mail'],
						['button', 'Compose'],
					]),
				)
				const screen = requireValue(focused.closest('[data-workbench-screen]'))
				// A second mechanism: the focus-order description of the same screen lists the same controls.
				expect(
					controls.map(({ role, name }, index) => `${index + 1}. ${role} "${name}"`).join('\n'),
				).toBe(describeFocus(screen))
				// Control: a control out of the focus order stays out until it joins the order.
				const frame = requireValue(screen.querySelector('[data-workbench-frame]'))
				const planted = build('button', { text: 'Planted control' })
				planted.tabIndex = -1
				frame.append(planted)
				try {
					expect(collectPageControls('Mail').map(({ element }) => element)).not.toContain(planted)
					planted.tabIndex = 0
					expect(collectPageControls('Mail').at(-1)).toEqual({
						role: 'button',
						name: 'Planted control',
						element: planted,
					})
				} finally {
					planted.remove()
				}
			} finally {
				await parkPointer()
			}
		}, 60_000)

		it('reads the carrier at the rest offset after an in-app arrival, against a flush raw scroll', async () => {
			try {
				for (const variant of [
					{ name: 'light-1280', width: 1280, height: 800 },
					{ name: 'light-390', width: 390, height: 844 },
				]) {
					await buildJourney(variant, true)
					const body = requireValue(document.querySelector('[data-workbench-body]'))
					const rest =
						Number.parseFloat(readStyle(body, 'margin-top')) +
						Number.parseFloat(readStyle(body, 'padding-top'))
					await enterPage('Dispatch')
					scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
					await enterPage('Accounts')
					const carrier = page.getByRole('navigation', { name: 'Pages', exact: true }).element()
					const offset = await readArrivalOffset(carrier)
					expect(offset).toBeCloseTo(
						Math.max(rest, page.getByRole('banner').element().getBoundingClientRect().height),
						0,
					)
					// Control: a raw smooth scroll to the carrier's document position, which reads neither the
					// root's scroll padding nor the carrier's margin, lands it flush at the top.
					scrollTo({ top: carrier.getBoundingClientRect().top + scrollY, behavior: 'smooth' })
					expect(await readArrivalOffset(carrier)).toBeCloseTo(0, 0)
				}
				const hidden = render('<p hidden>Hidden carrier</p>')
				teardown.add(() => hidden.remove())
				await expect(readArrivalOffset(requireValue(hidden.firstElementChild))).rejects.toThrow(
					'The arrival carrier is not rendered',
				)
			} finally {
				await parkPointer()
			}
		}, 60_000)

		it('reads sideways overflow on the main column and not on the stage gutter', async () => {
			try {
				for (const variant of [
					{ name: 'light-1280', width: 1280, height: 800 },
					{ name: 'light-390', width: 390, height: 844 },
				]) {
					await buildJourney(variant, false)
					const main = page.getByRole('main').element()
					expect(readStageOverflow(main)).toBe(0)
					// Control: the stage section itself reads its intro row's gutter overflow, which nothing scrolls.
					const stage = page.getByRole('region', { name: 'Plan a release', exact: true }).element()
					expect(readStageOverflow(stage)).toBeGreaterThan(0)
					// Control: a block wider than the column overflows the main column.
					const wide = build('div', { attributes: { style: 'width: 3000px; height: 1px' } })
					main.append(wide)
					try {
						expect(readStageOverflow(main)).toBeGreaterThanOrEqual(3000 - main.clientWidth)
					} finally {
						wide.remove()
					}
					expect(readStageOverflow(main)).toBe(0)
				}
				const hidden = render('<main hidden></main>')
				teardown.add(() => hidden.remove())
				expect(() => readStageOverflow(requireValue(hidden.firstElementChild))).toThrow(
					'The main column is not rendered',
				)
			} finally {
				await parkPointer()
			}
		}, 60_000)

		it('censuses each field with its control, token, and whether the standard applies it', async () => {
			expect(AUTOCOMPLETE_INPUT_TYPES).toHaveLength(15)
			expect(Object.isFrozen(AUTOCOMPLETE_INPUT_TYPES)).toBe(true)
			const root = render(
				[
					'<input aria-label="Bare">',
					'<input type="search" autocomplete="off" aria-label="Find">',
					'<input type="DateTime-Local" autocomplete="off" aria-label="When">',
					'<input type="bogus" autocomplete="name" aria-label="Unknown">',
					'<input type="hidden" autocomplete="off">',
					'<input type="checkbox" aria-label="Insured">',
					'<input type="radio" autocomplete="off" aria-label="Express">',
					'<input type="file" aria-label="Lading">',
					'<input type="submit" value="Send">',
					'<textarea aria-label="Notes" autocomplete="off"></textarea>',
					'<select aria-label="Berth"><option>North</option></select>',
				].join(''),
			)
			teardown.add(() => root.remove())
			const census = collectAutocompleteFields(root)
			expect(Object.isFrozen(census)).toBe(true)
			expect(census.map(({ element }) => element)).toEqual(
				Array.from(root.querySelectorAll('input, textarea, select')),
			)
			expect(census.map(({ control, token, applies }) => [control, token, applies])).toEqual([
				['text', undefined, true],
				['search', 'off', true],
				['datetime-local', 'off', true],
				['text', 'name', true],
				['hidden', 'off', true],
				['checkbox', undefined, false],
				['radio', 'off', false],
				['file', undefined, false],
				['submit', undefined, false],
				['textarea', 'off', true],
				['select', undefined, true],
			])
			try {
				await buildShowcase()
				const fields = collectAutocompleteFields(
					requireValue(document.querySelector('[data-workbench]')),
				)
				expect(fields.length).toBeGreaterThan(100)
				expect(
					['contents-search', 'go-to-input', 'sign-in-email', 'sign-in-password'].map(
						(id) => fields.find(({ element }) => element.id === id)?.token,
					),
				).toEqual(['off', 'off', 'username', 'current-password'])
				expect(readMissingAutocomplete()).toEqual([])
				// Control: a planted bare input in the mounted page is the one field the census reports.
				const planted = build('input', { attributes: { id: 'planted-bare' } })
				page.getByRole('main').element().append(planted)
				try {
					expect(readMissingAutocomplete()).toEqual(['text#planted-bare'])
				} finally {
					planted.remove()
				}
			} finally {
				await parkPointer()
			}
		})

		it('censuses each required field with its label and whether the label carries the required marker', async () => {
			expect(REQUIRED_MARKER).toBe('(required)')
			const root = render(
				[
					'<label for="named">Name (required)</label><input id="named" aria-required="true">',
					'<label for="bare">Email</label><input id="bare" required>',
					'<label for="plain">Company <span>(optional)</span></label><input id="plain">',
					'<label for="off">Nickname</label><input id="off" aria-required="false">',
					'<label for="notes">Notes\n\t(required)</label><textarea id="notes" required></textarea>',
					'<label for="berth">Berth</label><select id="berth" aria-required="true"><option>North</option></select>',
					'<input id="unlabeled" required>',
					'<label for="twice">Port</label><label for="twice">(required)</label><input id="twice" required>',
					'<span id="who">Vessel (required)</span><span id="what">Pier</span><input id="named-by" aria-required="true" aria-labelledby="who what">',
				].join(''),
			)
			document.body.append(root)
			teardown.add(() => root.remove())
			const census = collectRequiredControls(root)
			expect(Object.isFrozen(census)).toBe(true)
			expect(census.map(({ element, label, marked }) => [element.id, label, marked])).toEqual([
				['named', 'Name (required)', true],
				['bare', 'Email', false],
				['notes', 'Notes (required)', true],
				['berth', 'Berth', false],
				['unlabeled', '', false],
				['twice', 'Port (required)', true],
				['named-by', 'Vessel (required) Pier', true],
			])
			try {
				await buildShowcase()
				const mounted = requireValue(document.querySelector('[data-workbench]'))
				expect(collectRequiredControls(mounted).length).toBeGreaterThan(15)
				expect(
					SUMMARY_HOOKS.map((hook) => [
						hook,
						mounted.querySelectorAll(`[${hook}]`).length,
						mounted.querySelector(`[${hook}]`)?.getAttribute('role'),
					]),
				).toStrictEqual(SUMMARY_HOOKS.map((hook) => [hook, 1, 'region']))
				// Control: a hook no destination carries resolves to nothing.
				expect(mounted.querySelectorAll('[data-planted-summary]')).toHaveLength(0)
			} finally {
				await parkPointer()
			}
		})

		it('visits every One Half destination through the navigation a person sees at 1280 and 390', async () => {
			try {
				expect(Object.isFrozen(PACK_SCREENS)).toBe(true)
				expect(PACK_SCREENS.map(({ id }) => id)).toEqual([
					'overview',
					'board',
					'dispatch',
					'settings',
				])
				// Each title is the title the application declares for the id, read from a second source.
				const titles = new Map<string, string>([
					['overview', 'Overview'],
					...[...SECTIONS, ...EXAMPLE_SECTIONS, ...PAGE_SECTIONS].map(
						({ id, title }) => [id, title] as const,
					),
				])
				expect(PACK_SCREENS.map(({ title }) => title)).toEqual(
					PACK_SCREENS.map(({ id }) => titles.get(id)),
				)
				expect(new Set(PACK_SCREENS.map(({ state }) => state)).size).toBe(PACK_SCREENS.length)
				expect(
					PACK_SCREENS.every(({ state, id }) => state === `one-half-${id}` || id === 'overview'),
				).toBe(true)
				for (const variant of [
					{ name: 'light-1280', width: 1280, height: 800 },
					{ name: 'light-390', width: 390, height: 844 },
				]) {
					await buildJourney(variant, false)
					for (const screen of PACK_SCREENS) {
						await visitPackScreen(screen)
						expect(document.title).toBe(`${screen.title} · ${TITLE}`)
						expect(
							Array.from(document.querySelectorAll('[data-workbench-screen]')).filter(isRendered),
						).toHaveLength(1)
					}
				}
				// Control: a destination no navigation names is refused.
				await expect(
					visitPackScreen({
						id: 'harbor',
						title: 'Harbor',
						area: 'Reference',
						state: 'one-half-harbor',
					}),
				).rejects.toThrow('Harbor')
			} finally {
				await parkPointer()
			}
		}, 120_000)

		it('describes a text subject by tag, classes, collapsed text, colors, and ratio', () => {
			const root = render(
				'<div style="background: #000000"><p class=" lead  small " style="color: #ffffff">  Harbor\n  manifest for the north berth and the south berth  </p><span style="color: #ffffff">Berth</span></div>',
			)
			teardown.add(() => root.remove())
			const paragraph = requireValue(root.querySelector('p'))
			expect(describeSubject(paragraph, readContrast(paragraph))).toBe(
				'p.lead.small "Harbor manifest for the north berth and " rgb(255, 255, 255) on 0,0,0,1 reads 21.00',
			)
			// Control: a subject without classes reads its tag alone, and the ratio prints as given.
			const span = requireValue(root.querySelector('span'))
			expect(describeSubject(span, 4.499)).toBe(
				'span "Berth" rgb(255, 255, 255) on 0,0,0,1 reads 4.50',
			)
		})

		it('pins the frozen, refused, and file capture controls to the landed markup and names', async () => {
			try {
				await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, false)
				for (const [region, name, states] of FROZEN_CONTROLS) {
					await enterShowcaseRegion(region)
					expect(readStates(resolveAccessibleWithin(region, 'button', name))).toEqual(states)
				}
				await enterShowcaseRegion('State classes')
				const previews = [
					...requireValue(document.getElementById('state-classes')).querySelectorAll(
						'button[aria-expanded]',
					),
				]
				expect(
					previews.map((button) => [
						button.textContent.trim(),
						button.getAttribute('aria-expanded'),
						button.classList.contains('collapsed'),
					]),
				).toEqual([
					['Expanded trigger', 'true', false],
					['Collapsed trigger', 'false', true],
					['Order notes', 'true', false],
				])
				// Control: a lost state changes the same direct reading despite the hidden control.
				const collapsed = requireValue(previews[1])
				collapsed.removeAttribute('aria-expanded')
				collapsed.classList.remove('collapsed')
				expect([
					collapsed.getAttribute('aria-expanded'),
					collapsed.classList.contains('collapsed'),
				]).toEqual([null, false])
				collapsed.setAttribute('aria-expanded', 'false')
				collapsed.classList.add('collapsed')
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
				// Control: a live control is not refused.
				expect(readRefusal('button', 'Light')).toBeUndefined()
				await clickContents('Files')
				expect(readName(resolveAccessibleWithin('Files', 'button', FILE_CAPTURE_ACTIONS[0]))).toBe(
					'Reset',
				)
				// Control: the retired label names no control.
				expect(() => resolveAccessibleWithin('Files', 'button', 'Reset files')).toThrow(
					'Interactive target "Reset files" is not reachable inside "Files"',
				)
			} finally {
				await parkPointer()
			}
		}, 60_000)

		it('opens the Contents rail from a page at 1280 through the Reference link and follows a section', async () => {
			try {
				await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, false)
				await enterPage('Dispatch')
				// Control: on a page from lg the Contents region is withheld until Reference shows it.
				expect(page.getByRole('region', { name: 'Contents', exact: true }).elements()).toEqual([])
				await openContents()
				expect(
					isRendered(page.getByRole('region', { name: 'Contents', exact: true }).element()),
				).toBe(true)
				await enterPage('Mail')
				await clickContents('Accordion')
				expect(location.hash).toBe('#accordion')
				expect(document.title).toBe(`Accordion · ${TITLE}`)
			} finally {
				await parkPointer()
			}
		}, 60_000)
	})

	describe('line, box, and column readers', () => {
		const proofs = createTeardown()
		afterEach(() => proofs.destroy())
		const STYLE = 'margin:0;font:16px/20px monospace'

		it('lists the text nodes under a node in document order and leaves out the node itself', () => {
			const fixture = render('<p>one <b>two</b> <i>three</i></p>')
			proofs.add(() => fixture.remove())
			const paragraph = requireValue(fixture.querySelector('p'))
			expect(collectTextNodes(paragraph).map((node) => node.textContent)).toEqual([
				'one ',
				'two',
				' ',
				'three',
			])
			expect(collectTextNodes(document.createElement('br'))).toEqual([])
		})

		it('counts the distinct lines an element lays out its text on', () => {
			const fixture = render(
				`<p id="one" style="${STYLE}">one</p><p id="many" style="${STYLE};width:60px">aaaa bbbb cccc</p>`,
			)
			proofs.add(() => fixture.remove())
			expect(countLineRows(requireValue(fixture.querySelector('#one')))).toBe(1)
			expect(countLineRows(requireValue(fixture.querySelector('#many')))).toBe(3)
		})

		it('lists the header, body, and ETA cells that wrap and leaves out visually hidden headers', () => {
			const fixture = render(
				`<table id="grid" style="table-layout:fixed;width:300px;border-collapse:collapse;${STYLE}"><thead><tr><th style="width:100px;padding:0">Short</th><th style="width:40px;padding:0">Long wrapped header</th><th style="padding:0"><span class="visually-hidden">Hidden header that wraps too</span></th></tr></thead><tbody><tr><td style="padding:0">a</td><td style="padding:0">wrap these words</td><td style="padding:0">b</td></tr></tbody></table><table id="eta" style="table-layout:fixed;width:350px;border-collapse:collapse;${STYLE}"><tbody><tr><td style="width:50px;padding:0">a</td><td style="width:50px;padding:0">a</td><td style="width:50px;padding:0">a</td><td style="width:50px;padding:0">a</td><td style="width:50px;padding:0">a</td><td style="width:50px;padding:0">a</td><td style="width:50px;padding:0">aaa bbb ccc</td></tr><tr><td>a</td><td>a</td><td>a</td><td>a</td><td>a</td><td>a</td><td>aa</td></tr></tbody></table>`,
			)
			proofs.add(() => fixture.remove())
			const grid = requireValue(fixture.querySelector<HTMLTableElement>('#grid'))
			expect(readWrappedHeaders(requireValue(grid.tHead))).toEqual(['Long wrapped header'])
			expect(readWrappedCells(grid)).toEqual(['wrap these words'])
			expect(readEtaLines(requireValue(fixture.querySelector<HTMLTableElement>('#eta')))).toEqual([
				3, 1,
			])
		})

		it('lists the wrapping name, region, and owner cells of the accounts beside the wrapping headers', () => {
			const fixture = render(
				`<table style="table-layout:fixed;width:200px;border-collapse:collapse;${STYLE}"><thead><tr><th style="width:40px;padding:0">Account name</th><th style="padding:0">Region</th></tr></thead><tbody><tr><td data-accounts-cell="name" style="width:40px;padding:0">Northwind Freight</td><td data-accounts-cell="region" style="padding:0">EU</td></tr></tbody></table>`,
			)
			proofs.add(() => fixture.remove())
			const head = requireValue(fixture.querySelector('thead'))
			expect(readWrappedAccounts(head)).toEqual(['Account name', 'Northwind Freight'])
		})

		it('reads the gap before a figure line and below an output as the margin between them', () => {
			const fixture = render(
				`<div style="display:flex;${STYLE}"><span id="near-figure">ab</span><span id="near" style="margin-left:10px">cd</span></div><div style="display:flex;${STYLE}"><span id="far-figure">ab</span><span id="far" style="margin-left:40px">cd</span></div><output style="display:block;${STYLE}">text</output><ul id="close" style="margin:0;padding:0"></ul><ul id="open" style="margin:12px 0 0;padding:0"></ul>`,
			)
			proofs.add(() => fixture.remove())
			const near = readGutter(
				requireValue(fixture.querySelector('#near')),
				requireValue(fixture.querySelector('#near-figure')),
			)
			const far = readGutter(
				requireValue(fixture.querySelector('#far')),
				requireValue(fixture.querySelector('#far-figure')),
			)
			expect(near).toBeGreaterThanOrEqual(10)
			expect(far - near).toBeCloseTo(30, 0)
			const output = requireValue(fixture.querySelector('output'))
			const close = readOutputGap(requireValue(fixture.querySelector('#close')), output)
			expect(close).toBeGreaterThanOrEqual(0)
			expect(
				readOutputGap(requireValue(fixture.querySelector('#open')), output) - close,
			).toBeCloseTo(12, 0)
		})

		it('reads the first line box of a nested element, a sort header, and the headers off their edge', () => {
			const fixture = render(
				`<table style="${STYLE}"><thead><tr><th><button type="button" data-table-sort="name" style="margin:0;padding:0;border:0;font:inherit">Name</button></th></tr></thead><tbody><tr id="row"><td><span class="x">abc</span></td></tr></tbody></table>`,
			)
			proofs.add(() => fixture.remove())
			const row = requireValue(fixture.querySelector('#row'))
			const span = requireValue(row.querySelector('.x'))
			expect(readFirstLineBox(row, '.x').left).toBeCloseTo(span.getBoundingClientRect().left, 1)
			expect(() => readFirstLineBox(row, '.none')).toThrow('Value is required')
			const table = requireValue(fixture.querySelector('table'))
			const [line] = readHeaderLines(table, 'name')
			expect(readHeaderLines(table, 'name')).toHaveLength(1)
			expect(collectMisplacedHeaders(table, [['name', 'left', requireValue(line).left]])).toEqual(
				[],
			)
			const misplaced = collectMisplacedHeaders(table, [
				['name', 'left', requireValue(line).left + 5],
			])
			expect(misplaced).toHaveLength(1)
			expect(requireValue(misplaced[0])).toContain('name left ')
			expect(() => readHeaderLines(table, 'absent')).toThrow('Value is required')
		})

		it('reads how far a wrapping specimen runs past its frame and how many lines it lays out', () => {
			const fixture = render(
				`<figure id="held"><div style="width:60px;${STYLE}"><p class="text-nowrap" style="margin:0;white-space:nowrap">aaaa bbbb cccc dddd</p></div></figure><figure id="wrapped"><div style="width:60px;${STYLE}"><p class="text-wrap" style="margin:0">aaaa bbbb cccc dddd</p></div></figure>`,
			)
			proofs.add(() => fixture.remove())
			const held = readWrapReading(requireValue(fixture.querySelector('#held')), 'nowrap')
			expect(held.lines).toBe(1)
			expect(held.over).toBeGreaterThan(50)
			const wrapped = readWrapReading(requireValue(fixture.querySelector('#wrapped')), 'wrap')
			expect(wrapped.lines).toBe(4)
			expect(wrapped.over).toBeLessThanOrEqual(0)
		})

		it('reads the left edges and widths of the cells of a row and the width of one box', () => {
			const fixture = render(
				`<div id="region" style="overflow:auto;width:200px;margin:0"><table style="table-layout:fixed;width:150px;border-collapse:collapse;${STYLE}"><thead><tr><th style="width:50px;padding:0">A</th><th style="width:100px;padding:0">B</th></tr></thead></table></div><div id="box" style="width:120px;height:5px"></div>`,
			)
			proofs.add(() => fixture.remove())
			const region = requireValue(fixture.querySelector('#region'))
			const head = requireValue(fixture.querySelector('thead'))
			const lefts = readColumnLefts(head, region)
			expect(lefts).toHaveLength(2)
			expect(requireValue(lefts[0])).toBeCloseTo(0, 0)
			expect(requireValue(lefts[1])).toBeCloseTo(50, 0)
			expect(readCellWidths(requireValue(head.rows[0]))).toEqual([50, 100])
			expect(readBoxWidth(requireValue(fixture.querySelector('#box')))).toBe(120)
		})

		it('reads an element offset, its side room, its middle, and how far a card body reaches', () => {
			const fixture = render(
				`<div id="region" style="width:200px;margin:0"><div style="height:17px"></div><div id="inner" style="width:150px;height:30px;margin:0 0 0 10px"></div></div><div id="card"><div class="card-body" style="padding:0 0 10px;height:60px;margin:0"><div class="table-responsive" style="height:20px"></div></div></div>`,
			)
			proofs.add(() => fixture.remove())
			const region = requireValue(fixture.querySelector('#region'))
			const inner = requireValue(fixture.querySelector('#inner'))
			expect(readTopOffset(inner, region)).toBe(17)
			expect(readSideRoom(inner, region)).toEqual([10, 40])
			expect(readMiddle(inner)).toBeCloseTo(inner.getBoundingClientRect().top + 15, 5)
			expect(readCardReach(requireValue(fixture.querySelector('#card')))).toBeCloseTo(40, 0)
		})

		it('reads the element painted inside the corner of a bordered frame', () => {
			const fixture = render(
				'<div id="frame" style="position:fixed;top:10px;left:10px;width:100px;height:100px;box-sizing:border-box;border:4px solid"><span id="inner" style="display:block;width:100%;height:100%"></span></div>',
			)
			proofs.add(() => fixture.remove())
			const frame = requireValue(fixture.querySelector('#frame'))
			const box = frame.getBoundingClientRect()
			expect(readCornerElement(box, 4)).toBe(fixture.querySelector('#inner'))
			expect(readCornerElement(box, 0)).toBe(frame)
		})

		it('measures how far columns moved and reads no earlier edge as not a number', () => {
			expect(measureColumnDrift([0, 10], [0, 12])).toBe(2)
			expect(measureColumnDrift([5], [5])).toBe(0)
			expect(measureColumnDrift([0], [1, 2])).toBeNaN()
		})

		it('reads the thicker rule between each pair of rows', () => {
			const fixture = render(
				'<table style="border-collapse:separate"><tbody><tr><td style="border-bottom:3px solid">a</td></tr><tr><td style="border-top:2px solid">b</td></tr></tbody></table>',
			)
			proofs.add(() => fixture.remove())
			expect(readRowRules(Array.from(fixture.querySelectorAll('tr')))).toEqual([3, 0])
		})
	})

	describe('accessibility tree readers', () => {
		const proofs = createTeardown()
		afterEach(() => proofs.destroy())

		it('reads the accessibility tree as trimmed lines and lists the tablist, status, and bare navigation entries', () => {
			const fixture = render(
				'<nav><a href="#x">One</a></nav><nav aria-label="Named"><a href="#y">Two</a></nav><div role="tablist" aria-label="Pills"><button type="button" role="tab">A</button></div><div role="tablist"></div><div role="status" aria-label="Retained notification">Kept</div>',
			)
			proofs.add(() => fixture.remove())
			expect(readTreeLines(fixture).slice(0, 4)).toEqual([
				'navigation',
				'link "One"',
				'navigation "Named"',
				'link "Two"',
			])
			expect(collectBareNavigationIndexes(fixture)).toEqual([0])
			expect(collectTablistLines(fixture)).toEqual(['tablist "Pills"', 'tablist'])
			expect(collectStatusLines(fixture)).toEqual([
				expect.stringMatching(/^status "Retained notification"/u),
			])
		})

		it('lists the board regions under the board and the buttons the Tab order reaches', () => {
			const fixture = render(
				'<div role="region" aria-label="Board"><div role="region" aria-label="Todo"></div><div role="region" aria-label="Done"></div></div><button type="button">One</button><a href="#x">Link</a><button type="button" disabled>Off</button><button type="button" tabindex="-1">Skip</button><button type="button">Two</button>',
			)
			proofs.add(() => fixture.remove())
			const board = requireValue(fixture.querySelector('[aria-label="Board"]'))
			expect(readBoardRegions(board)).toEqual(['region "Todo"', 'region "Done"'])
			expect(readFocusStops(fixture)).toEqual(['button "One"', 'button "Two"'])
		})

		it('reads the dismiss controls the tree exposes and the ones that name a state', () => {
			const fixture = render(
				'<button type="button" class="btn-close" aria-label="Close the notice"></button><button type="button" class="btn-close" aria-hidden="true" aria-label="Hidden"></button><button type="button" class="btn-close" aria-label="Frozen dismissal"></button>',
			)
			proofs.add(() => fixture.remove())
			expect(readDismissNames(fixture)).toEqual(['Close the notice', 'Frozen dismissal'])
			expect(readDismissStates(fixture)).toEqual(['Frozen dismissal'])
		})

		it('lists the icons the tree still exposes', () => {
			const fixture = render(
				'<svg id="shown"></svg><span aria-hidden="true"><svg id="nested"></svg></span><svg id="own" aria-hidden="true"></svg>',
			)
			proofs.add(() => fixture.remove())
			expect(collectExposedIcons(fixture).map((icon) => icon.id)).toEqual(['shown'])
		})

		it('reads the disabled state of named buttons and of each move pair, and refuses an unknown name', () => {
			const fixture = render(
				'<button type="button">Save</button><button type="button" disabled>Send</button><button type="button" aria-label="Move Review up" disabled></button><button type="button" aria-label="Move Review down"></button><button type="button" aria-label="Move Ship up"></button><button type="button" aria-label="Move Ship down" disabled></button>',
			)
			proofs.add(() => fixture.remove())
			expect(readDisabledStates(fixture, ['Send', 'Save'])).toEqual([true, false])
			expect(() => readDisabledStates(fixture, ['Absent'])).toThrow('Value is required')
			expect(readMoveEdges(fixture, ['Review', 'Ship'])).toEqual([
				[true, false],
				[false, true],
			])
			expect(readLabelledButton(fixture, 'Move Ship up').disabled).toBe(false)
			expect(() => readLabelledButton(fixture, 'Move Absent up')).toThrow('Value is required')
		})

		it('builds a sortable row with a grip and one command button named for each command', () => {
			const fixture = render(
				`<ul>${buildCommandRow('list', 'Review', ['move-up', 'move-down'])}</ul>`,
			)
			proofs.add(() => fixture.remove())
			const row = requireValue(fixture.querySelector('li'))
			expect(row.getAttribute('aria-label')).toBe('Review')
			expect(Array.from(row.querySelectorAll('button'), (button) => button.ariaLabel)).toEqual([
				'Move Review',
				'Review move-up',
				'Review move-down',
			])
			expect(row.querySelector('button[draggable="true"]')).not.toBeNull()
			expect(
				Array.from(row.querySelectorAll('button[command]'), (button) => [
					button.getAttribute('command'),
					button.getAttribute('commandfor'),
				]),
			).toEqual([
				['move-up', 'list'],
				['move-down', 'list'],
			])
		})

		it('refuses a control that cannot be reached with the voice the interaction helpers use', () => {
			const fixture = render(
				'<button type="button" disabled>Save</button><button type="button">Here</button>',
			)
			proofs.add(() => fixture.remove())
			expect(readRefusal('button', 'Save')).toBe(buildUnreachableRefusal('Save'))
			expect(buildUnreachableRefusal('Save')).toBe(
				'Interactive target "Save" is not visible and focus-reachable',
			)
			expect(readRefusal('button', 'Here')).toBeUndefined()
		})
	})

	describe('document and list readers', () => {
		const proofs = createTeardown()
		afterEach(() => proofs.destroy())

		it('lists the rendered headings, the list rows, and the figures a host shows', () => {
			const fixture = render(
				'<main><h1 id="a">A</h1><h1 id="b" hidden>B</h1></main><ul id="rows"><li class="list-group-item">1</li><li><a class="nav-link">2</a></li><li>3</li></ul><div id="host"><figure id="f1"></figure><figure id="f2" style="display:none"></figure></div>',
			)
			proofs.add(() => fixture.remove())
			expect(readRenderedHeadings()).toEqual(['a'])
			expect(collectListRows(requireValue(fixture.querySelector('#rows')))).toHaveLength(2)
			expect(collectVisibleFigureIds(requireValue(fixture.querySelector('#host')))).toEqual(['f1'])
		})

		it('reads the first direct text child and refuses an element that holds none', () => {
			const fixture = render('<p id="has"><b>x</b>text</p><p id="none"><b>x</b></p>')
			proofs.add(() => fixture.remove())
			expect(readFirstTextNode(requireValue(fixture.querySelector('#has'))).textContent).toBe(
				'text',
			)
			expect(() => readFirstTextNode(requireValue(fixture.querySelector('#none')))).toThrow(
				'Value is required',
			)
		})

		it('lists the ancestors of an element from its parent up to a stop', () => {
			const fixture = render(
				'<section id="stop"><div id="outer"><p id="inner"><span id="leaf"></span></p></div></section>',
			)
			proofs.add(() => fixture.remove())
			const leaf = requireValue(fixture.querySelector('#leaf'))
			expect(
				collectAncestors(leaf, requireValue(fixture.querySelector('#stop'))).map((node) => node.id),
			).toEqual(['inner', 'outer'])
			expect(collectAncestors(leaf, document.documentElement).at(-1)).toBe(document.body)
		})

		it('reads the labels of scroll frames, whether an element has a box, and the marks that render', () => {
			const fixture = render(
				'<div id="frame"><div aria-label="Log" style="overflow:auto;height:20px"><div style="height:100px"></div></div><div class="plain" style="overflow:auto;height:20px"><div style="height:100px"></div></div></div><div id="strip"><span>a</span><span style="display:none">b</span><span>c</span></div>',
			)
			proofs.add(() => fixture.remove())
			expect(readScrollerLabels(requireValue(fixture.querySelector('#frame')))).toEqual([
				'Log',
				'plain',
			])
			const strip = requireValue(fixture.querySelector('#strip'))
			expect(hasBoxes(document.body)).toBe(true)
			expect(hasBoxes(requireValue(strip.children[1]))).toBe(false)
			expect(readActiveMarks(strip, hasBoxes)).toEqual(['a', 'c'])
			expect(readActiveMarks(strip, isRendered)).toEqual(['a', 'c'])
		})

		it('reads the frame labels and the labels of the scrollers a shown hint precedes', () => {
			const fixture = render(
				'<p>Swipe</p><div aria-label="A"></div><p style="display:none">Swipe</p><div aria-label="B"></div><p>Other</p><div aria-label="C"></div><div></div>',
			)
			proofs.add(() => fixture.remove())
			const scrollers = Array.from(fixture.querySelectorAll('div'))
			expect(readFrameLabels(scrollers)).toEqual(['A', 'B', 'C', null])
			expect(readHintedLabels(scrollers, 'Swipe')).toEqual(['A'])
		})

		it('reads the text of the record cells, the table cells, the log entries, and the list items', () => {
			const fixture = render(
				'<table id="t"><tbody><tr><td> a  b </td><td>c</td></tr></tbody></table><i data-record-cell="updated">Oct 9</i><i data-record-cell="updated">Oct 10</i><ol id="log"><li>shown.bs.modal</li><li>hidden.bs.modal</li></ol><ul id="items"><li> None   yet </li></ul>',
			)
			proofs.add(() => fixture.remove())
			expect(readTableCells(fixture, '#t')).toEqual([['a b', 'c']])
			expect(readRecordCells('updated')).toEqual(['Oct 9', 'Oct 10'])
			expect(readLogEntries(requireValue(fixture.querySelector('#log')))).toEqual([
				'shown.bs.modal',
				'hidden.bs.modal',
			])
			expect(readListTexts('items')).toEqual(['None yet'])
			expect(() => readListTexts('absent')).toThrow('Value is required')
		})

		it('reads how far a bounded log or the page has scrolled', () => {
			const fixture = render(
				'<div id="log" style="overflow:auto;height:20px"><div style="height:200px"></div></div>',
			)
			proofs.add(() => fixture.remove())
			const log = requireValue(fixture.querySelector<HTMLElement>('#log'))
			log.scrollTop = 7
			expect(readFollowOffset(log, true)).toBe(7)
			expect(readFollowOffset(log, false)).toBe(scrollY)
		})

		it('lists the catalogs, frozen words, non-display tokens, classed elements, and control types', () => {
			const fixture = render(
				'<div id="tokens-color"><div class="card-body"><table><tbody></tbody></table></div></div><div id="tokens-tree"><div class="card-body"><table><tbody><tr><td>x</td></tr></tbody></table></div></div><p id="a">Frozen state</p><p id="b"><span aria-label="the frozen thing">x</span></p><p id="c">warm</p><i class="d-none foo"></i><i class="bar d-flex"></i><i class=""></i><i></i><div id="controls"><input type="email"><input><select></select><textarea></textarea><button type="button"></button></div>',
			)
			proofs.add(() => fixture.remove())
			expect(collectCatalogs(fixture, ['color', 'tree', 'absent'])).toEqual(['color'])
			expect(collectFrozenWordIds(Array.from(fixture.querySelectorAll('p')))).toEqual(['a', 'b'])
			const marks = Array.from(fixture.querySelectorAll('i'))
			expect(collectNonDisplayTokens(marks)).toEqual(['foo', 'bar'])
			expect(collectClassed(marks)).toHaveLength(3)
			expect(readControlTypes(fixture, 'controls')).toEqual([
				'email',
				'text',
				'select',
				'textarea',
				'button',
			])
			expect(collectControlsById('controls')).toHaveLength(5)
			expect(() => collectControlsById('absent')).toThrow('Value is required')
		})

		it('reads a separator range, an active background that is put back, and a safe selector match', async () => {
			const adopted = adoptSheet(
				'.probe { background-color: rgb(1, 2, 3) } .probe.active { background-color: rgb(4, 5, 6) }',
			)
			proofs.add(() => adopted.release())
			const fixture = render(
				'<div role="separator" aria-valuenow="50" aria-valuemin="0" aria-orientation="vertical"></div><div class="probe"></div>',
			)
			proofs.add(() => fixture.remove())
			expect(readSeparatorRange(requireValue(fixture.querySelector('[role="separator"]')))).toEqual(
				['50', '0', null, 'vertical'],
			)
			const probe = requireValue(fixture.querySelector<HTMLElement>('.probe'))
			expect(await readActiveBackground(probe, false)).toBe('rgb(4, 5, 6)')
			expect(probe.classList.contains('active')).toBe(false)
			expect(await readActiveBackground(probe, true)).toBe('rgb(4, 5, 6)')
			expect(probe.classList.contains('active')).toBe(true)
			expect(matchesSelectorSafely(probe, '.probe')).toBe(true)
			expect(matchesSelectorSafely(probe, '.other')).toBe(false)
			expect(matchesSelectorSafely(probe, '   ')).toBe(false)
			expect(matchesSelectorSafely(probe, ':::bad')).toBe(false)
		})

		it('appends an image specimen with an optional source and refuses a specimen that is not an image', () => {
			const fixture = render('<div id="host"></div><img id="image" alt=""><p id="text"></p>')
			proofs.add(() => fixture.remove())
			const host = requireValue(fixture.querySelector<HTMLElement>('#host'))
			const image = requireValue(fixture.querySelector<HTMLElement>('#image'))
			const source = 'data:image/gif;base64,R0lGODlhAQABAAAAACw='
			expect(appendImageSpecimen(host, image, source)).toBe(image)
			expect(host.contains(image)).toBe(true)
			expect(image.getAttribute('src')).toBe(source)
			expect(() =>
				appendImageSpecimen(host, requireValue(fixture.querySelector<HTMLElement>('#text'))),
			).toThrow('The specimen is not an image')
		})
	})

	describe('token and paint readers', () => {
		const proofs = createTeardown()
		afterEach(() => proofs.destroy())

		it('reads the token catalog rows, one catalog row, the mode backgrounds, and a selector text', () => {
			const fixture = render(
				'<section id="tokens"><div class="card-body"><table><tbody><tr><th><code>--vn-a</code><span><code>[x]</code></span></th><td><code>1rem</code></td><td><code>2rem</code></td></tr></tbody></table></div></section><div id="color-modes-page"><i data-workbench-read="--bs-body-bg">rgb(1, 1, 1)</i></div><div id="color-modes-subtree-dark"><i data-workbench-read="--bs-body-bg">rgb(2, 2, 2)</i></div><div id="color-modes-subtree-light"><i data-workbench-read="--bs-body-bg">rgb(3, 3, 3)</i></div><p data-probe>hello</p>',
			)
			proofs.add(() => fixture.remove())
			expect(readTokenRows()).toEqual(new Map([['--vn-a', ['[x]', '1rem', '2rem']]]))
			const tokens = requireValue(fixture.querySelector('#tokens'))
			expect(readTokenCatalog(tokens, '--vn-a')).toEqual(['1rem', '2rem'])
			expect(() => readTokenCatalog(tokens, '--absent')).toThrow('Value is required')
			expect(readModeBackgrounds(fixture)).toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)', 'rgb(3, 3, 3)'])
			expect(readSelectorText('[data-probe]')).toBe('hello')
			expect(() => readSelectorText('[data-absent]')).toThrow('Value is required')
		})

		it('reads tokens, the tokens that differ from a fixture, and the color a probe resolves to', () => {
			const fixture = render(
				'<div id="root" style="--a:1;--b:2;--probe: rgb(10, 20, 30)"><i id="inner"></i></div>',
			)
			proofs.add(() => fixture.remove())
			const root = requireValue(fixture.querySelector<HTMLElement>('#root'))
			expect(readTokens(root, ['--a', '--b'])).toEqual(['1', '2'])
			expect(collectTokenMisses(root, { '--a': '1', '--b': '3', 'color-scheme': 'dark' })).toEqual([
				'--b',
			])
			expect(resolveColor(root, '--probe')).toEqual(requireValue(parseColor('rgb(10, 20, 30)')))
			expect(root.children).toHaveLength(1)
		})

		it('reads the four paint states, a token color match, and the controls off a surface token', () => {
			const fixture = render(
				'<div id="paint" style="color:rgb(1, 2, 3);background-color:rgb(4, 5, 6);border:1px solid rgb(7, 8, 9);box-shadow:none;--c:rgb(1, 2, 3);--d:rgb(9, 9, 9)"></div><div style="--surface:rgb(1, 2, 3)"><input id="on" style="background-color:rgb(1, 2, 3)"><input id="off" style="background-color:rgb(9, 9, 9)"></div>',
			)
			proofs.add(() => fixture.remove())
			const paint = requireValue(fixture.querySelector('#paint'))
			expect(readPaintStates(paint)).toEqual([
				'rgb(1, 2, 3)',
				'rgb(4, 5, 6)',
				'rgb(7, 8, 9)',
				'none',
			])
			expect(matchesTokenColor(paint, 'color', '--c')).toBe(true)
			expect(matchesTokenColor(paint, 'color', '--d')).toBe(false)
			const inputs = Array.from(fixture.querySelectorAll('input'))
			expect(collectOffSurface(inputs, '--surface').map((input) => input.id)).toEqual(['off'])
		})

		it('keeps a pristine field out of the fields marked invalid', () => {
			const fixture = render('<input id="field" required>')
			proofs.add(() => fixture.remove())
			const field = requireValue(fixture.querySelector<HTMLInputElement>('#field'))
			expect(collectMarkedInvalid([field], 'rgb(220, 53, 69)')).toEqual([])
		})

		it('reads the shadow darkening as stronger for a stronger shadow', () => {
			const fixture = render(
				'<div style="background-color:rgb(255, 255, 255)"><i id="weak" style="display:block;box-shadow:rgba(0, 0, 0, 0.2) 0 0 0 1px"></i></div><div style="background-color:rgb(255, 255, 255)"><i id="strong" style="display:block;box-shadow:rgba(0, 0, 0, 0.8) 0 0 0 1px"></i></div>',
			)
			proofs.add(() => fixture.remove())
			const weak = readShadowDarkening(requireValue(fixture.querySelector('#weak')))
			const strong = readShadowDarkening(requireValue(fixture.querySelector('#strong')))
			expect(weak).toBeGreaterThan(1)
			expect(strong).toBeGreaterThan(weak)
		})

		it('reads the icon color a background image draws and refuses an image that names none', () => {
			const fixture = render('<div id="icon"></div><div id="bare"></div>')
			proofs.add(() => fixture.remove())
			const icon = requireValue(fixture.querySelector<HTMLElement>('#icon'))
			icon.style.backgroundImage =
				"url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'%3E%3Cpath fill='%23112233' stroke='%23aabbcc'/%3E%3C/svg%3E\")"
			expect(readIconColor(icon)).toBe('aabbcc')
			expect(() => readIconColor(requireValue(fixture.querySelector('#bare')))).toThrow(
				'Value is required',
			)
		})

		it('computes the channel of a color tinted halfway to white', () => {
			expect(computeTint(0)).toBe(128)
			expect(computeTint(100)).toBe(178)
			expect(computeTint(255)).toBe(255)
		})

		it('lists the elements a theme scope owns and the state input and inks it owns', () => {
			const fixture = render(
				'<div id="outer" data-vn-theme="a"><i data-ink style="--ink-a:1"></i><i data-ink style="--ink-b:2"></i><input data-state="rest" id="own"><div id="inner" data-bs-theme="dark"><i data-ink style="--ink-a:3"></i><input data-state="rest" id="nested"><input data-state="only-nested" id="nested-only"></div></div>',
			)
			proofs.add(() => fixture.remove())
			const outer = requireValue(fixture.querySelector('#outer'))
			const inner = requireValue(fixture.querySelector('#inner'))
			expect(collectOwnedElements(outer, '[data-ink]')).toHaveLength(2)
			expect(collectOwnedElements(inner, '[data-ink]')).toHaveLength(1)
			expect(readOwnedState(outer, 'rest').id).toBe('own')
			expect(readOwnedState(inner, 'rest').id).toBe('nested')
			expect(() => readOwnedState(outer, 'only-nested')).toThrow('Value is required')
			expect(readOwnedInks([outer, inner], ['--ink-a', '--ink-b'])).toEqual(['1', '2', '3'])
		})

		it('lists the literal declarations a theme sheet writes where its law asks for a reference', () => {
			expect(
				collectLiteralTokens(
					[
						{
							selector: '.a',
							declarations: [
								{ property: '--x', value: '#fff', important: false },
								{ property: '--y', value: 'var(--x)', important: false },
								{ property: '--z', value: 'red', important: true },
								{ property: '--w', value: 'blue', important: false },
								{ property: '--m', value: 'color-mix(in srgb, red, blue)', important: false },
							],
						},
						{
							selector: '.other',
							declarations: [{ property: '--x', value: '#fff', important: false }],
						},
					],
					['.a'],
					new Set(['--x', '--y', '--z', '--m']),
				),
			).toEqual(['.a --y', '.a --z', '.a --w', '.a --m', '.other --x'])
		})

		it('walks the Tab order and reads the ring of each stop', async () => {
			const adopted = adoptSheet(
				'button:focus { outline: none; box-shadow: 0 0 0 3px rgb(1, 2, 3) }',
			)
			proofs.add(() => adopted.release())
			const fixture = render(
				'<button type="button">One</button><button type="button">Two</button><button type="button">Three</button>',
			)
			proofs.add(() => fixture.remove())
			const first = requireValue(fixture.querySelector('button'))
			expect(await walkTabRings(first, 2)).toEqual(['Two 3px', 'Three 3px'])
			first.focus()
			expect(await readTabRings(1)).toEqual(['Two 3px'])
			expect(await readTabRings(0)).toEqual([])
		})

		it('reads the active class and pressed state of a button', () => {
			const fixture = render(
				'<button type="button" class="active" aria-pressed="true">On</button><button type="button">Off</button>',
			)
			proofs.add(() => fixture.remove())
			const [on, off] = Array.from(fixture.querySelectorAll('button'))
			expect(readButtonReadings(requireValue(on))).toEqual([
				{ path: '$', property: 'active', value: 'true' },
				{ path: '$', property: 'aria-pressed', value: 'true' },
			])
			expect(readButtonReadings(requireValue(off))).toEqual([
				{ path: '$', property: 'active', value: 'false' },
				{ path: '$', property: 'aria-pressed', value: undefined },
			])
		})

		it('mirrors the disclosure marker, the closed chevron, and the link order of a frame', () => {
			const adopted = adoptSheet(
				"summary::before { content: ''; display: block; width: 4px; height: 4px; transform: scaleX(-1) } [role='treeitem']::before { content: ''; display: block; width: 4px; height: 4px; transform: none }",
			)
			proofs.add(() => adopted.release())
			const fixture = render(
				'<div id="forward"><details><summary>S</summary></details><div role="treeitem" aria-expanded="false">T</div><div style="display:flex"><a class="nav-link">1</a><a class="nav-link">2</a></div></div><div id="reversed"><details><summary>S</summary></details><div role="treeitem" aria-expanded="false">T</div><div style="display:flex;flex-direction:row-reverse"><a class="nav-link">1</a><a class="nav-link">2</a></div></div>',
			)
			proofs.add(() => fixture.remove())
			expect(readFrameMirror(requireValue(fixture.querySelector('#forward')))).toEqual([
				'matrix(-1, 0, 0, 1, 0, 0)',
				'none',
				false,
			])
			expect(readFrameMirror(requireValue(fixture.querySelector('#reversed')))[2]).toBe(true)
		})
	})

	describe('component fixture builders', () => {
		const proofs = createTeardown()
		afterEach(() => proofs.destroy())

		it('builds an overlay whose commands do nothing and whose toggle reports the related trigger', () => {
			const host = document.createElement('div')
			const related = document.createElement('button')
			const toggles = createRecorder<readonly [Element | undefined]>()
			const overlay = buildOverlay(
				host,
				{ backdrop: 'backdrop', trap: 'trap', lock: 'lock' },
				toggles,
			)
			expect(overlay).toMatchObject({
				element: host,
				backdrop: 'backdrop',
				trap: 'trap',
				lock: 'lock',
				destroyed: false,
				returning: false,
				visible: false,
				phase: 'hidden',
			})
			expect(overlay.show()).toBeUndefined()
			expect(overlay.hide()).toBeUndefined()
			expect(overlay.update()).toBeUndefined()
			expect(overlay.destroy()).toBeUndefined()
			expect(toggles.count).toBe(0)
			overlay.toggle(related)
			overlay.toggle()
			expect(toggles.calls).toEqual([[related], [undefined]])
		})

		it('builds the overlay a new one replaces with its own host and a recorded hide', () => {
			const host = document.createElement('div')
			const other = document.createElement('div')
			const toggles = createRecorder<readonly [Element | undefined]>()
			const hides = createRecorder<readonly []>()
			const overlay = buildOverlay(host, { backdrop: 1, trap: 2, lock: 3 }, toggles)
			const previous = buildPreviousOverlay(overlay, other, hides)
			expect(previous.element).toBe(other)
			expect(previous.backdrop).toBe(1)
			previous.hide()
			expect(hides.count).toBe(1)
			overlay.hide()
			expect(hides.count).toBe(1)
			expect(overlay.element).toBe(host)
		})

		it('builds a placement offset whose distance read throws before its skid read does', () => {
			const offset = buildThrowingOffset()
			expect(() => offset.distance).toThrow(TypeError)
			expect(() => offset.skid).toThrow(RangeError)
		})

		it('builds a Popper record with a serializable placement and function-valued callbacks', () => {
			const first = buildPopperInput()
			expect(first.placement).toBe('bottom-end')
			expect(first.onFirstUpdate).toBeTypeOf('function')
			const modifier = requireValue(first.modifiers[0])
			expect(modifier.name).toBe('offset')
			expect(modifier.fn).toBeTypeOf('function')
			expect(modifier.effect).toBeTypeOf('function')
			expect(modifier.options.offset).toEqual([0, 12])
			expect(modifier.options.callback).toBeTypeOf('function')
			expect(buildPopperInput()).not.toBe(first)
		})

		it('builds a live component whose teardown records itself and then fails', () => {
			const host = document.createElement('div')
			const releases = createRecorder<readonly []>()
			const failure = new Error('release failed')
			const component = buildFailingComponent(host, releases, failure)
			expect(component.element).toBe(host)
			expect(component.destroyed).toBe(false)
			expect(() => component.destroy()).toThrow(failure)
			expect(releases.count).toBe(1)
			expect(component.destroyed).toBe(false)
		})

		it('builds the one click route that hands the scope registry to a recorder', () => {
			const captured = createRecorder<readonly [unknown]>()
			const routes = buildCaptureRoutes(captured)
			expect(routes).toHaveLength(1)
			expect(routes[0]).toMatchObject({ event: 'click', selector: 'button' })
			expect(routes[0]?.execute).toBeTypeOf('function')
		})

		it('builds a virtual reference at a point and the tip html a transform scenario passes or replaces', () => {
			const rect = buildVirtualReference(12, 34).getBoundingClientRect()
			expect([rect.x, rect.y, rect.width, rect.height]).toEqual([12, 34, 0, 0])
			expect(replaceTipHtml('<div class="tooltip-arrow"></div>')).toBe(
				'<div class="tooltip-arrow"></div>',
			)
			expect(replaceTipHtml('<b>Body</b>')).toBe('<em>Replacement</em>')
		})

		it('reads where a placed panel begins as a rounded point', () => {
			const fixture = render(
				'<div id="panel" style="position:fixed;left:13px;top:7px;width:5px;height:5px"></div>',
			)
			proofs.add(() => fixture.remove())
			expect(readPlacementPoint(requireValue(fixture.querySelector<HTMLElement>('#panel')))).toBe(
				'13,7',
			)
		})

		it('reads what a resizer shows after a gesture ended and lists each way a resizer fixture breaks', () => {
			const fixture = render(
				'<table id="grid" data-vn-resizer data-vn-resizing><thead><tr><th>A</th><th>B</th><th>C</th><th>D</th></tr></thead></table>',
			)
			proofs.add(() => fixture.remove())
			const table = requireValue(fixture.querySelector<HTMLTableElement>('#grid'))
			const column = requireValue(table.tHead?.rows[0]?.cells[0])
			const ended = createRecorder<readonly [{ readonly detail: unknown }]>()
			expect(readResizerRollback('first', { resizing: false }, table, column, ended)).toEqual({
				name: 'first',
				resizing: false,
				marked: true,
				width: readBoxWidth(column),
				ended: 0,
				last: undefined,
			})
			ended.handler({ detail: 'rolled back' })
			expect(readResizerRollback('second', { resizing: true }, table, column, ended)).toMatchObject(
				{
					resizing: true,
					ended: 1,
					last: 'rolled back',
				},
			)
			expect(RESIZER_REFUSALS).toHaveLength(9)
			expect(RESIZER_REFUSALS.slice(-3).map(([, options]) => options)).toEqual([
				{ min: -1 },
				{ step: 0 },
				{ step: Number.NaN },
			])
			const [removeAttribute, removeHead, addSeparator, spanColumn] = RESIZER_REFUSALS
			requireValue(removeAttribute)[0](table)
			expect(table.hasAttribute('data-vn-resizer')).toBe(false)
			requireValue(spanColumn)[0](table)
			expect(table.tHead?.rows[0]?.cells[1]?.getAttribute('colspan')).toBe('2')
			requireValue(addSeparator)[0](table)
			expect(table.querySelectorAll('[data-vn-separator]')).toHaveLength(1)
			requireValue(removeHead)[0](table)
			expect(table.tHead).toBeNull()
		})
	})

	describe('interaction drivers', () => {
		const proofs = createTeardown()
		afterEach(() => proofs.destroy())

		it('waits for the next primary pointer press on an element', async () => {
			const fixture = render('<button type="button">Press</button>')
			proofs.add(() => fixture.remove())
			const button = requireValue(fixture.querySelector('button'))
			const pending = waitForPointerDown(button, 'the press')
			button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
			const [event] = await pending
			expect(event.type).toBe('pointerdown')
			expect(event.target).toBe(button)
		})

		it('opens the Views drawer only where the sidebar is drawn as one', async () => {
			const fixture = render(
				'<button type="button">Views</button><aside id="sidebar" style="display:block">Sidebar</aside>',
			)
			proofs.add(() => fixture.remove())
			const clicks = createRecorder<readonly [Event]>()
			requireValue(fixture.querySelector('button')).addEventListener('click', clicks.handler)
			const sidebar = requireValue(fixture.querySelector<HTMLElement>('#sidebar'))
			await openViewsDrawer(false, sidebar)
			expect(clicks.count).toBe(0)
			await openViewsDrawer(true, sidebar)
			expect(clicks.count).toBe(1)
		})

		it('reads a frame height and a status sentence with the pane place after animations settle', async () => {
			const fixture = render(
				'<div id="frame" style="margin:0;height:30px"><div style="height:20px"></div><div id="panes"></div></div><div role="region" aria-label="Dispatch status">Ready</div>',
			)
			proofs.add(() => fixture.remove())
			const frame = requireValue(fixture.querySelector<HTMLElement>('#frame'))
			const panes = requireValue(fixture.querySelector<HTMLElement>('#panes'))
			const names: string[] = []
			const heights: number[] = []
			await recordFrameStep(frame, names, heights, 'settled')
			expect(names).toEqual(['settled'])
			expect(heights).toEqual([30])
			const sentences: string[] = []
			const tops: number[] = []
			await recordPaneStep(panes, frame, sentences, tops)
			expect(sentences).toEqual(['Ready'])
			expect(tops).toEqual([20])
		})

		it('writes halving runs of text under numbered keys until the storage refuses one more', () => {
			const storage = createStorage({ quota: 3 })
			expect(fillStorageFrom(storage, 8, 0)).toEqual([
				'veneer-fill-0',
				'veneer-fill-1',
				'veneer-fill-2',
			])
			expect(storage.getItem('veneer-fill-0')).toBe('x'.repeat(8))
			expect(fillStorageFrom(createStorage(), 0, 0)).toEqual([])
		})

		it('holds the mounted showcase, reports it, and releases it once', async () => {
			const { Showcase } = await import('@app/browser')
			const mount = new ShowcaseMount()
			expect(mount.mounted).toBe(false)
			mount.release()
			const showcase = new Showcase(document)
			showcase.start()
			mount.hold(showcase)
			expect(mount.mounted).toBe(true)
			expect(document.title).toBe(`Overview · ${TITLE}`)
			mount.release()
			expect(mount.mounted).toBe(false)
			expect(document.title).not.toBe(`Overview · ${TITLE}`)
			mount.release()
		})

		it('plants the moved sheet and the exemption guide of the important-layer proof', () => {
			const guide = '| Selector | Property | Context | Why |\n| --- | --- | --- | --- |\n'
			const planted = plantLayerSheets('.probe { color: red !important; margin: 0 }', guide)
			expect(planted.moved.endsWith('@layer bootstrap { .probe { color: red !important } }')).toBe(
				true,
			)
			expect(planted.moved.split('color: red !important')).toHaveLength(2)
			expect(planted.exemption).toContain('| .probe | color | all | scratch placement proof |')
			expect(() => plantLayerSheets('.probe { color: red }', guide)).toThrow('Value is required')
		})
	})

	describe('showcase page readers', () => {
		const proofs = createTeardown()
		afterEach(() => proofs.destroy())

		it('reads the cell of an accounts table row for the account a button opens', () => {
			const fixture = render(
				'<table><tbody><tr><td><button type="button" aria-label="Open Northwind">Open</button></td><td data-accounts-cell="region">EU</td></tr><tr><td><button type="button" aria-label="Open Harbor">Open</button></td><td data-accounts-cell="region">US</td></tr></tbody></table>',
			)
			proofs.add(() => fixture.remove())
			expect(readAccountCell('Northwind', 'region')).toBe('EU')
			expect(readAccountCell('Harbor', 'region')).toBe('US')
			expect(() => readAccountCell('Harbor', 'absent')).toThrow('Value is required')
		})

		it('reads the pack the One Half button announces as applied and Bootstrap otherwise', () => {
			destroyShowcase()
			const fixture = render('<button type="button" aria-pressed="true">One Half</button>')
			proofs.add(() => fixture.remove())
			expect(readPackName()).toBe('one-half')
			requireValue(fixture.querySelector('button')).setAttribute('aria-pressed', 'false')
			expect(readPackName()).toBe('bootstrap')
		})
	})

	describe('relative time resolution', () => {
		const clock = new Date(2026, 9, 28, 12, 0, 0)

		it.each([
			{ instant: new Date(2026, 9, 28, 9, 0, 0), unit: 'hour', value: -3 },
			{ instant: new Date(2026, 9, 30, 12, 0, 0), unit: 'day', value: 2 },
			{ instant: new Date(2026, 9, 20, 12, 0, 0), unit: 'week', value: -1 },
			{ instant: new Date(2026, 9, 28, 11, 55, 0), unit: 'minute', value: -5 },
			{ instant: new Date(2026, 8, 28, 12, 0, 0), unit: 'month', value: -1 },
			{ instant: new Date(2025, 8, 28, 12, 0, 0), unit: 'year', value: -1 },
			{ instant: new Date(2026, 9, 28, 12, 0, 10), unit: 'second', value: 0 },
		])(
			'resolves $unit $value from the gap between an instant and the clock',
			({ instant, unit, value }) => {
				expect(resolveRelativeTime(instant, clock)).toEqual({ unit, value })
			},
		)
	})

	it('restores native page focus for an outline reading and a subsequent provider fullscreen click', async () => {
		const sheet = adoptSheet(bootstrap)
		const host = document.createElement('div')
		const measured = document.createElement('button')
		measured.className = 'btn btn-outline-secondary'
		measured.textContent = 'Measured outline'
		const trigger = document.createElement('button')
		trigger.textContent = 'Native fullscreen probe'
		host.append(measured, trigger)
		document.body.append(host)
		const requests: Array<Promise<string>> = []
		const activation: boolean[] = []
		trigger.addEventListener('click', () => {
			activation.push(navigator.userActivation.isActive)
			requests.push(
				host.requestFullscreen().then(
					() => 'granted',
					(error: unknown) => String(error),
				),
			)
		})
		measured.focus()
		const current = await sendProtocol('Target.getTargetInfo')
		const browserContextId = readCDPField(current, ['targetInfo', 'browserContextId'])
		if (typeof browserContextId !== 'string') throw new Error('Missing browser context')
		const other = await sendProtocol('Target.createTarget', {
			url: 'about:blank',
			newWindow: false,
			browserContextId,
		})
		const targetId = readCDPField(other, ['targetId'])
		if (typeof targetId !== 'string') throw new Error('Missing background target')
		try {
			await sendProtocol('Target.activateTarget', { targetId })
			await page.getByRole('button', { name: 'Native fullscreen probe', exact: true }).click()
			expect(await requireValue(requests[0])).toBe('TypeError: not granted')
			await readOutlineColors(measured)
			await page.getByRole('button', { name: 'Native fullscreen probe', exact: true }).click()
			const results = await Promise.all(requests)
			expect(results).toEqual(['TypeError: not granted', 'granted'])
			expect(activation).toEqual([true, true])
		} finally {
			await document.fullscreenElement?.ownerDocument.exitFullscreen()
			await sendProtocol('Target.closeTarget', { targetId })
			await sendProtocol('Page.bringToFront')
			host.remove()
			sheet.release()
		}
	})
})

import type { MatrixCase } from '@orkestrel/test'
import { createScreen, createSection } from '../app/browser/factories.js'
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
import derived from './fixtures/styles/onehalf.json'
import highcontrastDerived from './fixtures/styles/highcontrast.json'
import bootstrap from '../dist/src/bootstrap/index.css?raw'
import styles from '../dist/src/styles/index.css?raw'
import onehalf from '../dist/src/onehalf/index.css?raw'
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
	createBootstrapButton,
	createBootstrapModal,
	createVeneerDrag,
	BootstrapButton,
	BootstrapLock,
	VeneerRegistry,
	createBootstrapButtonPlugin,
	createVeneerDragPlugin,
	createBootstrapPopover,
	createBootstrapToast,
	createBootstrapTooltip,
	createVeneer,
	createVeneerFloater,
	createVeneerIntake,
	createVeneerWizard,
	createVeneerPlayer,
	VENEER_EDITOR_EVENTS,
	destroyComponent,
} from '@src/browser'
import {
	VUE_WALK_ACTS,
	buildVueEngine,
	buildVueNodes,
	buildVueOrders,
	describeVueErrors,
	driveVueAlert,
	driveVueBinding,
	driveVueCombobox,
	driveVueDrag,
	driveVueEditor,
	driveVueEngine,
	driveVueForm,
	driveVueMeter,
	driveVueModal,
	driveVueScope,
	driveVueTableRows,
	mountVue,
	pressCommand,
	pressDrag,
	readResidue,
	readVuePage,
	takeMarkup,
	walkVueHost,
	buildButton,
	BROWSER_PROOFS,
	DragReaction,
	FROZEN_CONTROLS,
	PACK_SCREENS,
	REFUSAL_ATTRIBUTES,
	REFUSED_CONTROLS,
	REQUIRED_MARKER,
	buildConflict,
	buildComponentLifetime,
	buildEnginePlugin,
	buildOverlayHolds,
	buildScrollspy,
	computeIntervalX,
	dragIntervalMouse,
	driveIntervalSettlement,
	pressIntervalMouse,
	pressIntervalTouch,
	probeIntervalReload,
	renderIntervalFixture,
	clickContents,
	collectAbsentShowcaseClasses,
	collectRepeatedNames,
	collectRequiredControls,
	collectSpills,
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
	isPageLocked,
	observeShowcaseStability,
	openContents,
	openGoTo,
	openPreferenceFixture,
	readAnchorStylesheet,
	readCDPField,
	readDestinations,
	readOpenGroups,
	readOutlineColors,
	readLayoutCount,
	readOverlayHolds,
	readReferenceIsolation,
	readShellSheets,
	readShowcasePointer,
	readShowcaseWindow,
	readStageOverflow,
	readTouchListeners,
	readEventListeners,
	LABEL_GLYPHS,
	readLabelFindings,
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
	SIDEBAR_FIGURES,
	SIDEBAR_WIDTHS,
	readSidebar,
	restSidebar,
	sendSidebar,
	startSidebar,
	isolateElement,
} from './setupBrowser.js'
import {
	createRecorder,
	createTeardown,
	requireValue,
	waitForCondition,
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
	createJournal,
	createKeyboardEvent,
	createPointerEvent,
	createPortfolio,
	createStorage,
	hoverAccessible,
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
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { h, nextTick, shallowRef, useTemplateRef } from 'vue'
import { CAPTURE_GROUPS, resolveCapturePart } from './setupBrowser.js'
import * as capture from './setupBrowser.js'
import type { Section } from '../app/browser/types.js'
import {
	collectOpenTips,
	collectShownClasses,
	collectTipDepartures,
	readInstanceAnswer,
	readInstanceCalls,
	readTipFit,
	recordOwnerAct,
	recordTeardownCall,
	waitForNoTip,
	waitForTip,
} from './setupBrowser.js'
import {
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
} from './setupBrowser.js'
import {
	RESIZER_REFUSALS,
	ShowcaseMount,
	appendImageSpecimen,
	buildCaptureRoutes,
	buildCommandRow,
	buildFaultyComponent,
	buildOverlay,
	buildPopperInput,
	buildPreviousOverlay,
	buildVirtualReference,
	collectAncestors,
	collectBareNavigationIndexes,
	collectLiteralTokens,
	collectOffSurface,
	collectOwnedElements,
	collectStatusLines,
	collectTablistLines,
	collectTextNodes,
	collectTokenMisses,
	collectVisibleFigureIds,
	countLineRows,
	fillStorageFrom,
	matchesTokenColor,
	plantLayerSheets,
	readBoardRegions,
	readBoxWidth,
	readButtonResults,
	readCardReach,
	readCellWidths,
	readColumnLefts,
	readCornerElement,
	readDisabledStates,
	readFocusStops,
	readFrameLabels,
	readHintedLabels,
	readIconColor,
	readLabelledButton,
	readListTexts,
	readLogEntries,
	readMiddle,
	readModeBackgrounds,
	readMoveEdges,
	readOffsetBoxes,
	readOwnedInks,
	readOwnedState,
	readPaintStates,
	readPlacementPoint,
	readRecordCells,
	readResizerRollback,
	readSelectorText,
	readShadowContrast,
	readShownRows,
	readSideRoom,
	readTabRings,
	readTableCells,
	readTokenCatalog,
	readTokenRows,
	readTokens,
	readTopOffset,
	readTreeLines,
	driveFormat,
	DRAFT_LINES,
	EDITOR_PROMPT,
	EDIT_ADDRESSES,
	EDIT_FORMS,
	EDIT_MODES,
	EDIT_PROMPTS,
	LAW_NODES,
	LAW_PARENTS,
	buildDraft,
	buildLaw,
	computePick,
	driveCommand,
	driveKeys,
	driveWalk,
	driveDraft,
	driveEdit,
	driveRange,
	parseDraft,
	openPrompt,
	pasteMarkup,
	pasteText,
	readFormat,
	readHolds,
	readLaw,
	readMarks,
	renderEditor,
	resolveEditContext,
	selectText,
	readTrend,
	readWrapResult,
	replaceTipHtml,
	resolveColor,
	waitForPointerDown,
	walkTabRings,
} from './setupBrowser.js'
import {
	BOUNDARY_CONTROLS,
	COMPONENT_WAIT,
	CONTENDED_TEXT,
	CONTRAST_LOOKS,
	DARK_SPECIMENS,
	DEMONSTRATION_FILLS,
	DepartureLedger,
	CONTRAST_FIELDS,
	FOCUS_CONTROLS,
	JOURNEY_PLACEMENTS,
	LEAKED_VALUES,
	LISTBOX_PORTS,
	ORACLE_EVENTS,
	OVERLAID_CONTROLS,
	PACK_BACKGROUNDS,
	PAGE_BACKGROUNDS,
	PACK_LABEL,
	PALETTE_ACTIONS,
	TIP_TRANSCRIPT_SAMPLE,
	VIEWPORT_FRAMES,
	applyPack,
	applyTheme,
	buildAlert,
	buildContendedWorkspace,
	buildDisabledControls,
	buildJourney,
	buildModal,
	buildShowcase,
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
	collectVisibleCopy,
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
	dispatchFolderDrop,
	dispatchIntakeSelection,
	dropTipPlacement,
	fillStorage,
	isDimension,
	matchesRingShadow,
	matchesTipAnchors,
	normalizeTipTranscript,
	parseTheme,
	placeShowcaseCapture,
	placeViewportCapture,
	plantBrowserOutline,
	plantHeavyRing,
	buildWideImage,
	readPaintedContrast,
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
	readOpacityChain,
	readPack,
	readPlacementGeometry,
	readPressed,
	readRowKeys,
	findCalendarDay,
	readCalendarDays,
	nameCalendarValue,
	findBookingParts,
	findWizardButton,
	findWizardField,
	findWizardStep,
	observeWizard,
	readBlockGaps,
	readWizard,
	readRove,
	readOverflow,
	resizeOverflow,
	scanCardSpecimen,
	walkWizard,
	buildSilence,
	buildReaction,
	observePlayer,
	recordClip,
	renderAlone,
	readScrollOffsets,
	readShowcaseRings,
	readPickerOutline,
	readRingWidth,
	readShowcaseTargets,
	readTheme,
	readTipTranscript,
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
	renderFloaterFixture,
	dragFloaterPointer,
	readFloaterState,
	observeScriptBlobs,
	isBlobRevoked,
	probeOpaqueBlobScript,
	collectSpecimenGlobals,
	readAccessPasswords,
	readFieldDescription,
	readPasswordRoom,
	driveConfirmPaint,
	driveConfirmOutput,
	driveConfirmGuard,
	driveConfirmPress,
	renderSplitterLook,
	renderSurfaceLook,
	renderTagsFixture,
	renderTranscriptResult,
	renderTreeFixture,
	resetShowcase,
	resolveSpecimen,
	resolveThemeButton,
	runSteps,
	traverseFocus,
	holdScrollAnimations,
	settlePlacement,
	waitForPaint,
	collectContentsRows,
	driveContents,
	driveContentsSearch,
	readContents,
	readContentsLook,
	readContentsSearch,
	stageContents,
	typeContents,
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
		it('reads a section and refuses a missing section', () => {
			const FAMILIES = collectFamilies(collectNames(CLASS_NAMES), OWNERSHIP)
			expect(capture.renderCatalogSection('badge', createSection, SECTIONS, FAMILIES).id).toBe(
				'badge',
			)
			expect(() =>
				capture.renderCatalogSection('absent-section', createSection, SECTIONS, FAMILIES),
			).toThrow('Value is required')
		})
		it('fills the empty screens of the sections alone, leaves a filled one, and refuses an absent one', () => {
			const families = collectFamilies(collectNames(CLASS_NAMES), OWNERSHIP)
			const sections = SECTIONS.filter(({ id }) => id === 'badge' || id === 'tree')
			const root = document.createElement('div')
			root.innerHTML = ['badge', 'tree', 'syntax']
				.map((id) => `<div data-workbench-screen="${id}"></div>`)
				.join('')
			const filled = requireValue(root.children[1])
			filled.textContent = 'Visited'
			expect(capture.fillScreens(root, createScreen, sections, families)).toBe(root)
			expect(root.querySelector('#badge-title')?.textContent).toBe('Badge')
			expect([filled.innerHTML, root.children[2]?.innerHTML]).toStrictEqual(['Visited', ''])
			filled.remove()
			expect(() => capture.fillScreens(root, createScreen, sections, families)).toThrow(
				'Value is required',
			)
		})
		it('reads price feedback without asserting in setup', () => {
			const root = render(
				'<input aria-label="Helper price" aria-describedby="helper-feedback"><span id="helper-feedback">Required price</span>',
			)
			try {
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
				[{ label: 'helper-alert', results: [{ path: '$', property: 'errors', value: '0' }] }],
				[{ label: 'helper-alert', results: [{ path: '$', property: 'errors', value: '2' }] }],
				ledger.rows,
			)
			expect(result.rows).toEqual([row])
			expect(result.comparison).toEqual({ differences: [], unused: [] })
			expect(result.absent.differences).toHaveLength(1)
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
				['sign-in', 'Sign in', 'sign-in-screen'],
				['files', 'Files', 'files-empty'],
				['workspace', 'Workspace', 'workspace-clean'],
				['article', 'Article', 'article-screen'],
			])
			expect(
				capture.GEOMETRY_ARRIVALS.map(({ id }) => capture.resolveRegistryOwner(GROUPS, id)),
			).toEqual(['pages:sign-in', 'examples:files', 'examples:workspace', 'pages:article'])
		})
	})

	describe('journey placements', () => {
		it('partitions every destination between the light and the dark phone variant', () => {
			const { reachability, ...other } = JOURNEY_PLACEMENTS
			expect(other).toEqual({
				theme: ['light-390'],
				pack: ['light-390'],
				shared: ['light-390'],
				touch: ['light-390'],
			})
			expect(reachability.map(({ variants }) => variants)).toEqual([['light-390'], ['dark-390']])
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
						capture.CAPTURE_PARK_CASES.map((entry) => ({
							...entry,
							meta: { ...entry.meta, variant },
						})),
						rules,
						{ selector: 'pages:mail' },
					),
				).toThrow(/Fixture parked.*shell:overview.*mail-screen/u)
			}
			expect(() => requireCaptureCases(capture.CAPTURE_PARK_CASES, rules)).not.toThrow()
			expect(() =>
				requireCaptureCases(capture.CAPTURE_PARK_CASES, rules, { selector: 'all' }),
			).not.toThrow()
		})
		it('checks the exact requested full name alone', () => {
			expect(() =>
				requireCaptureCases(capture.CAPTURE_PARK_CASES, rules, {
					selector: 'pages:mail',
					case: 'Fixture mail',
				}),
			).not.toThrow()
			expect(() =>
				requireCaptureCases(capture.CAPTURE_PARK_CASES, rules, {
					selector: 'pages:mail',
					case: 'Fixture parked',
				}),
			).toThrow('Fixture parked')
		})
		it('collects nested filtered declarations without losing their metadata', ({ task }) => {
			const cases = collectCaptureCases(task.file)
			expect(
				cases.find(
					(entry) =>
						entry.name === 'browser setup capture assignment assigns the overlay frame to Tooltips',
				),
			).toBeDefined()
			expect(
				cases.find(
					(entry) =>
						entry.name ===
						'browser setup capture parking collects nested filtered declarations without losing their metadata',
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
					'app/browser/Portrait.ts',
					'app/browser/Keychain.ts',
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
				['app/browser/pages/yard.html', 'app/browser/Yard.ts'],
				['app/browser/pages/shipment.html', 'app/browser/Shipment.ts'],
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
				'dist/src/onehalf/index.css',
				'dist/src/highcontrast/index.css',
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
			expect(capture.LIVE_EXAMPLES.map(({ id, name }) => [id, name])).toEqual([
				[
					'settings',
					'showcase transport rejects invalid Settings preferences and restores its saved device values',
				],
			])
			expect(capture.LIVE_EXAMPLES.flatMap(({ steps }) => steps)).toEqual([
				['refuse', 'Save invalid workspace preferences'],
				['observe', 'Settings invalid accessibility'],
				['observe', 'Settings invalid focus order'],
				['save', 'Workspace preferences'],
				['observe', 'Settings accessibility'],
				['observe', 'Settings focus order'],
				['restore', 'Workspace preferences after remount'],
			])
			for (const entry of capture.LIVE_EXAMPLES) expect(entry.steps).not.toHaveLength(0)
		})

		it('keeps the declared picks and resolves their titles from the registry', () => {
			expect(capture).toHaveProperty('buildPackedScreens')
			expect(capture.buildPackedScreens(GROUPS).map(({ id }) => id)).toEqual([
				'overview',
				'settings',
				'themes',
				'splitter',
				'keycaps',
				'flush-controls',
				'details',
			])
			expect(capture.buildPackedScreens(GROUPS).map(({ title }) => title)).toEqual([
				'Overview',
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
				state: 'splitter-onehalf',
			})
			expect(resolveCapturePart(moved, 'splitter-onehalf')).toBe('reference:structure:splitter')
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
			expect(item.hasAttribute('data-vn-grabbed')).toBe(true)
			expect(ends.count).toBe(0)
			await releaseTouchDrag()
			await waitForCondition('touch cleanup ends the drag', () => ends.count === 1)
			expect(root.querySelector('[data-vn-grabbed], [data-vn-over], [data-vn-insert]')).toBeNull()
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
		it('writes native records that a later connection reads', async () => {
			const name = `preference-fixture-${crypto.randomUUID()}`
			await writePreferenceFixture(name, { id: 'workspace', value: 7 })
			const connection = await openPreferenceFixture(name)
			try {
				const pending = new Promise<unknown>((resolve, reject) => {
					const transaction = connection.transaction('preferences')
					const request = transaction.objectStore('preferences').get('workspace')
					// A connection closes after its last transaction, so the delete waits for that end.
					transaction.addEventListener('complete', () => resolve(request.result))
					request.addEventListener('error', () => reject(request.error))
				})
				expect(await pending).toEqual({ id: 'workspace', value: 7 })
			} finally {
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
			for (const name of ['data-vn-grabbed', 'data-vn-over', 'data-vn-insert']) {
				first.setAttribute(name, '')
				first.setAttribute(name, 'active')
				first.removeAttribute(name)
				first.removeAttribute(name)
			}
			expect(
				events.calls.map(([event]) => (event instanceof CustomEvent ? event.detail : undefined)),
			).toEqual(['data-vn-grabbed', 'data-vn-over', 'data-vn-insert'])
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
				destroyComponent(component)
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
		it('runs the end of a component lifetime one time', () => {
			const ends = createRecorder<readonly []>()
			const lifetime = buildComponentLifetime(build('button'), ends.handler)
			lifetime.destroy()
			lifetime.destroy()
			expect(lifetime.destroyed).toBe(true)
			expect(ends.count).toBe(1)
		})
		it('names the answers of instance statics, and refuses a class without them', () => {
			const host = build('button')
			expect(Object.values(readInstanceCalls(BootstrapButton, host, host))).not.toContain(false)
			expect(readInstanceAnswer(BootstrapButton, 'getInstance', host)).toBe('null')
			expect(readInstanceAnswer(BootstrapButton, 'getOrCreateInstance', host)).toBe('component')
			expect(readInstanceAnswer(BootstrapButton, 'getOrCreateInstance', null)).toBe('error')
			expect(BootstrapButton.getInstance(host)).toBeNull()
			expect(() => readInstanceCalls(Map, host, host)).toThrow('Missing static getInstance')
			expect(() => readInstanceAnswer(Map, 'getInstance', host)).toThrow(
				'Missing static getInstance',
			)
		})
		it('refuses an owner, an act, a teardown, and a call outside the scope lists', () => {
			expect(() => recordOwnerAct('stranger', 'press', false)).toThrow('Unknown owner stranger')
			expect(() => recordOwnerAct('own', 'sail', false)).toThrow('Unknown act sail')
			expect(() => recordTeardownCall('sail', 'stop')).toThrow('Unknown teardown sail')
			expect(() => recordTeardownCall('stop', 'sail')).toThrow(
				expect.objectContaining({ code: 'VENEER_DESTROY' }),
			)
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
				fixture.plugin.dismiss?.execute(event, registry)
				expect(fixture.clears.calls[0]?.[0]).toBe(event)
				expect(fixture.clears.calls[0]?.[1].component(host)).toBe(component)
			} finally {
				component.destroy()
			}
			expect(registry.component(fixture.plugin, host)).toBeUndefined()
		})
	})

	describe('showcase mount', () => {
		it('follows hinted Contents links with unchanged titles and enters Files by region name', async () => {
			await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, false)
			await clickContents('Files')
			expect(location.hash).toBe('#files')
			expect(document.title).toBe('Files · Veneer showcase')
			expect(isRendered(page.getByRole('region', { name: 'Files', exact: true }).element())).toBe(
				true,
			)
			expect(readPerception('Files')).toContain('ADD FILES')
			await clickContents('Form controls')
			expect(location.hash).toBe('#form-controls')
			expect(document.title).toBe('Form controls · Veneer showcase')
			expect(
				isRendered(page.getByRole('region', { name: 'Form controls', exact: true }).element()),
			).toBe(true)
			await enterShowcaseRegion('Files')
			expect(location.hash).toBe('#files')
			expect(document.title).toBe('Files · Veneer showcase')
			expect(readPerception('Files')).toContain('ADD FILES')
			const region = page.getByRole('region', { name: 'Files', exact: true }).element()
			await enterShowcaseRegion('Files')
			expect(page.getByRole('region', { name: 'Files', exact: true }).element()).toBe(region)
		})

		it('enters a specimen by its address and leaves an active region mounted', async () => {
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
				expect(panel.classList.contains('show')).toBe(true)
				expect(isRendered(requireValue(panel.querySelector('nav')))).toBe(true)
				await openContents()
				expect(panel.classList.contains('show')).toBe(true)
				await clickContents('Accordion')
				expect(location.hash).toBe('#accordion')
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
					expect(panel.classList.contains('show')).toBe(false)
				}
				await page.viewport(1280, 800)
				await openContents()
				expect(isRendered(summary)).toBe(false)
				expect(panel.classList.contains('show')).toBe(false)
				expect(isRendered(requireValue(panel.querySelector('nav')))).toBe(true)
			} finally {
				await parkPointer()
				history.replaceState(null, '', href)
				await page.viewport(original.width, original.height)
			}
		}, 60_000)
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
					document.querySelector<HTMLElement>('#contents-panel nav a[href="#accordion"]'),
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

		it('prepares a journey mount at its declared viewport and color mode, and presses the mode again only when told to', async () => {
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
					await applyTheme('dark-390', false)
					expect(clicks.calls).toEqual([['Dark']])
					await applyTheme('dark-390', false)
					expect(clicks.calls).toEqual([['Dark']])
					await buildJourney({ name: 'dark-390', width: 390, height: 844 }, true, {}, true)
					expect([innerWidth, innerHeight, readTheme()]).toEqual([390, 844, 'dark'])
					expect(clicks.calls).toEqual([['Dark'], ['Dark']])
				} finally {
					await page.viewport(original.width, original.height)
				}
			} finally {
				controller.abort()
				localStorage.removeItem('veneer.workbench.theme')
				await parkPointer()
			}
		})

		it('resizes a mounted page to a wider variant and returns it to light', async () => {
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
					await buildJourney({ name: 'dark-390', width: 390, height: 844 }, true)
					expect([innerWidth, innerHeight, readTheme()]).toEqual([390, 844, 'dark'])
					await page.viewport(800, 600)
					await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, true)
					expect([innerWidth, innerHeight, readTheme()]).toEqual([1280, 800, 'light'])
					expect(clicks.calls).toEqual([['Dark'], ['Light']])
				} finally {
					await page.viewport(original.width, original.height)
				}
			} finally {
				controller.abort()
				localStorage.removeItem('veneer.workbench.theme')
				await parkPointer()
			}
		}, 60_000)

		it.each([false, true])('declares motion %s before mounting the engine page', async (motion) => {
			// The suite hook destroys the showcase, releases the media stage, and parks the pointer.
			await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, motion)
			expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(!motion)
			createVeneer(requireValue(document.querySelector<HTMLElement>('[data-workbench]')))
			await clickContents('Collapse')
			const button = page.getByRole('button', { name: 'Hours', exact: true }).element()
			const panel = requireValue(
				document.getElementById(requireValue(button.getAttribute('aria-controls'))),
			)
			await clickAccessible('button', 'Hours')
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
				expect(readPressed('System')).toBe(true)
				expect(readPressed('Light')).toBe(false)
				expect(readPressed('Dark')).toBe(false)
				expect(readTheme()).toBe('light')
				await clickAccessible('button', 'Light')
				expect(readPressed('Light')).toBe(true)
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

	describe('holdScrollAnimations', () => {
		it('lets the page settle beside an animation that the scroll drives, which follows the scroll again after', async () => {
			const style = document.createElement('style')
			style.textContent =
				'@keyframes grow-line { from { width: 0 } to { width: 100px } } .grow-line { height: 4px; animation: grow-line linear both; animation-timeline: scroll(nearest) }'
			document.head.append(style)
			teardown.add(() => style.remove())
			const root = render(
				'<div style="height: 100px; overflow: auto"><div style="height: 300px"><div class="grow-line"></div></div></div>',
			)
			teardown.add(() => root.remove())
			const line = requireValue(root.querySelector('.grow-line'))
			const box = requireValue(line.parentElement?.parentElement)
			box.scrollTop = 100
			await waitForFrame()
			await waitForFrame()
			await waitForPaint()
			const settled = await settlePlacement({ pointer: false })
			settled()
			expect(line.getBoundingClientRect().width).toBeCloseTo(50, 0)
			const release = holdScrollAnimations()
			box.scrollTop = 200
			await waitForFrame()
			await waitForFrame()
			expect(line.getBoundingClientRect().width).toBeCloseTo(50, 0)
			release()
			await waitForFrame()
			await waitForFrame()
			expect(line.getBoundingClientRect().width).toBeCloseTo(100, 0)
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
					matchesColor(readStyle(document.body, 'background-color'), PAGE_BACKGROUNDS.default.dark),
				).toBe(true)
				await applyTheme('light')
				expect(readTheme()).toBe('light')
				expect(
					matchesColor(
						readStyle(document.body, 'background-color'),
						PAGE_BACKGROUNDS.default.light,
					),
				).toBe(true)
			} finally {
				await parkPointer()
			}
		})

		it('selects the header button on Buttons, whose variants show the same names', async () => {
			try {
				await buildShowcase()
				await clickContents('Buttons')
				// Control: the bare name reaches the header's button and both Dark variants.
				expect(readRefusal('button', 'Dark')).toBe(
					'Interactive target "Dark" is ambiguous across 3 elements',
				)
				for (const theme of ['dark', 'light'] as const) {
					expect(resolveThemeButton(theme).closest('header')).not.toBeNull()
					await applyTheme(theme)
					expect(readTheme()).toBe(theme)
					expect(document.documentElement.getAttribute('data-bs-theme')).toBe(theme)
				}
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
		it('applies and reads each theme pack through the Theme menu and paints the declared body in each mode', async () => {
			try {
				expect(PACK_LABEL).toBe('One Half')
				expect(PACK_BACKGROUNDS).toStrictEqual({
					light: derived.light['--bs-body-bg'],
					dark: derived.dark['--bs-body-bg'],
				})
				expect(PAGE_BACKGROUNDS.pack).toStrictEqual({
					light: derived.light['--vn-page-bg'],
					dark: derived.dark['--vn-page-bg'],
				})
				await buildShowcase()
				await applyTheme('light')
				// Excluded control: Bootstrap's own look reads no pack and paints none of the pack's bodies.
				expect(readPack()).toBeUndefined()
				expect(
					matchesColor(readStyle(document.body, 'background-color'), PAGE_BACKGROUNDS.pack.light),
				).toBe(false)
				await applyPack(true)
				expect(readPack()).toBe('onehalf')
				expect(document.documentElement.getAttribute('data-vn-theme')).toBe('onehalf')
				expect(
					matchesColor(readStyle(document.body, 'background-color'), PAGE_BACKGROUNDS.pack.light),
				).toBe(true)
				// A request that matches the applied theme opens nothing.
				await applyPack('onehalf')
				expect(readPack()).toBe('onehalf')
				await applyPack('highcontrast')
				expect(readPack()).toBe('highcontrast')
				expect(document.documentElement.getAttribute('data-vn-theme')).toBe('highcontrast')
				expect(
					matchesColor(
						readStyle(document.body, 'background-color'),
						highcontrastDerived.light['--vn-page-bg'],
					),
				).toBe(true)
				await applyTheme('dark')
				expect(readPack()).toBe('highcontrast')
				expect(
					matchesColor(
						readStyle(document.body, 'background-color'),
						highcontrastDerived.dark['--vn-page-bg'],
					),
				).toBe(true)
				await applyPack('onehalf')
				expect(readPack()).toBe('onehalf')
				expect(
					matchesColor(readStyle(document.body, 'background-color'), PAGE_BACKGROUNDS.pack.dark),
				).toBe(true)
				await applyPack(false)
				expect(readPack()).toBeUndefined()
				expect(document.documentElement.hasAttribute('data-vn-theme')).toBe(false)
				expect(
					matchesColor(readStyle(document.body, 'background-color'), PAGE_BACKGROUNDS.default.dark),
				).toBe(true)
				await applyPack(undefined)
				expect(readPack()).toBeUndefined()
			} finally {
				localStorage.removeItem('veneer.workbench.pack')
				localStorage.removeItem('veneer.workbench.theme')
				await parkPointer()
			}
		})

		it('refuses to read or apply a pack on a page that renders no Theme menu', async () => {
			try {
				expect(() => readPack()).toThrow('No interactive element opens the Theme menu')
				await expect(applyPack(true)).rejects.toThrow('No interactive element opens the Theme menu')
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
					'.max-svh-25',
					'.max-svh-50',
					'.max-svh-75',
					'.max-svh-100',
					'.max-svh-offset',
					'.max-svh-sm-25',
					'.max-svh-sm-50',
					'.max-svh-sm-75',
					'.max-svh-sm-100',
					'.max-svh-md-25',
					'.max-svh-md-50',
					'.max-svh-md-75',
					'.max-svh-md-100',
					'.max-svh-lg-25',
					'.max-svh-lg-50',
					'.max-svh-lg-75',
					'.max-svh-lg-100',
					'.max-svh-xl-25',
					'.max-svh-xl-50',
					'.max-svh-xl-75',
					'.max-svh-xl-100',
					'.max-svh-xxl-25',
					'.max-svh-xxl-50',
					'.max-svh-xxl-75',
					'.max-svh-xxl-100',
				])
			} finally {
				await page.viewport(original.width, original.height)
			}
		})

		it.each([
			[390, [null, 'height: 600px !important;', null]],
			[991, [null, 'height: 600px !important;', 'height: 400px !important;']],
			[
				992,
				['height: 600px !important;', 'height: 600px !important;', 'height: 400px !important;'],
			],
		] as const)(
			'holds a breakpoint height at %i px only where that width applies its class, beside a base height',
			async (width, held) => {
				const original = { width: innerWidth, height: innerHeight }
				try {
					await page.viewport(width, 800)
					const base = adoptSheet(bootstrap)
					teardown.add(() => base.release())
					const veneer = adoptSheet(styles)
					teardown.add(() => veneer.release())
					const root = render(
						[
							'<div class="svh-lg-75"><p>Attached files</p></div>',
							'<div class="svh-75"></div>',
							'<div class="svh-md-50 svh-xl-25"></div>',
						].join(''),
					)
					teardown.add(() => root.remove())
					const boxes = Array.from(root.querySelectorAll<HTMLElement>(VIEWPORT_FRAMES))
					expect(boxes).toHaveLength(3)
					const inside = createRecorder<[styles: ReadonlyArray<string | null>]>()
					const portfolio = createCapturePortfolio(async () => {
						inside.handler(boxes.map((box) => box.getAttribute('style')))
						return undefined
					})
					await placeShowcaseCapture(portfolio, 'any-state', true)
					expect(inside.calls).toStrictEqual([[held]])
					expect(boxes.map((box) => box.getAttribute('style'))).toStrictEqual([null, null, null])
				} finally {
					await page.viewport(original.width, original.height)
				}
			},
		)

		it('holds a capped region at its measured height through the shot and lifts its cap, only where the width applies its class, beside a short region', async () => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await page.viewport(390, 800)
				const base = adoptSheet(bootstrap)
				teardown.add(() => base.release())
				const veneer = adoptSheet(styles)
				teardown.add(() => veneer.release())
				const root = render(
					[
						'<div class="max-svh-50 overflow-auto"><div style="height: 2000px"></div></div>',
						'<div class="max-svh-50"><div style="height: 100px"></div></div>',
						'<div class="max-svh-lg-50 overflow-auto"><div style="height: 2000px"></div></div>',
					].join(''),
				)
				teardown.add(() => root.remove())
				const boxes = Array.from(root.querySelectorAll<HTMLElement>(VIEWPORT_FRAMES))
				expect(boxes).toHaveLength(3)
				const inside = createRecorder<[styles: ReadonlyArray<string | null>]>()
				const portfolio = createCapturePortfolio(async () => {
					inside.handler(boxes.map((box) => box.getAttribute('style')))
					return undefined
				})
				await placeShowcaseCapture(portfolio, 'any-state', true)
				expect(inside.calls).toStrictEqual([
					[
						[
							'height: 400px !important; max-height: none !important;',
							'height: 100px !important; max-height: none !important;',
							null,
						],
					],
				])
				expect(boxes.map((box) => box.getAttribute('style'))).toStrictEqual([null, null, null])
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

		it('finds the button of a day, reads the days of a grid in order, and names a choice by the day pressed', () => {
			const root = render(
				'<time datetime="2027-03-01">1</time><table><tbody><tr><td><button><time datetime="2027-03-01">1</time></button></td><td><button class="active"><time datetime="2027-03-02">2</time></button></td></tr></tbody></table>',
			)
			teardown.add(() => root.remove())
			expect(readCalendarDays(root)).toEqual(['2027-03-01', '2027-03-02'])
			expect(readCalendarDays(root, '.active')).toEqual(['2027-03-02'])
			expect(findCalendarDay(root, '2027-03-02')).toBe(root.querySelector('.active'))
			expect(() => findCalendarDay(root, '2027-03-03')).toThrow(Error)
			expect(
				[
					undefined,
					{ start: '2027-03-08', end: '2027-03-08' },
					{ start: '2027-03-10', end: '2027-03-10' },
					{ start: '2027-03-08', end: '2027-03-10' },
					{ start: '2027-03-08', end: '2027-03-12' },
				].map((value) => nameCalendarValue(value, '2027-03-08')),
			).toEqual(['nothing', 'the day', 'the former day', 'the range', '2027-03-08 to 2027-03-12'])
		})

		it('finds the parts of a form in steps, reads what it shows, and records a move and a refusal', async () => {
			const root = render(
				'<form><ol data-vn-wizard-markers><li><button>Parcel</button></li><li><button>Pickup</button></li><li><button>Terms</button></li></ol><p role="status" data-vn-wizard-status></p><fieldset name="parcel" data-vn-wizard-step><legend>Parcel</legend><input name="weight" aria-label="Weight" value="120" required><button type="button">Next</button></fieldset><fieldset name="pickup" data-vn-wizard-step><legend>Pickup</legend><input type="radio" name="slot" value="morning" aria-label="Morning" required><button type="button" aria-label="Edit parcel">Edit</button></fieldset><fieldset name="terms" data-vn-wizard-step><legend>Terms</legend><input type="checkbox" name="accepted" aria-label="Accepted"></fieldset></form>',
			)
			teardown.add(() => root.remove())
			const { form, parcel, pickup, terms, weight, morning, accepted } = findBookingParts(root)
			const wizard = createVeneerWizard(form)
			teardown.add(() => wizard.destroy())
			expect([parcel, pickup, terms]).toEqual([...form.querySelectorAll('fieldset')])
			expect([weight, morning, accepted]).toEqual([...form.querySelectorAll('input')])
			expect([findWizardStep(form), findWizardField(form, 'weight')]).toEqual([parcel, weight])
			expect(findWizardButton(form, 'Next').parentElement).toBe(parcel)
			expect(() => findWizardButton(form, 'Edit parcel')).toThrow(Error)
			expect(() => findWizardStep(form, 'customs')).toThrow(Error)
			expect(await observeWizard(wizard, () => wizard.show(pickup))).toEqual({
				to: 'pickup',
				emits: 'show change',
			})
			expect(readWizard(form)).toEqual({
				shown: ['pickup'],
				line: 'Step 2 of 3: Pickup',
				current: 1,
				open: ['Parcel Completed'],
			})
			expect(findWizardButton(form, 'Edit parcel').parentElement).toBe(pickup)
			expect(await observeWizard(wizard, () => wizard.show(terms))).toEqual({
				to: 'pickup',
				emits: 'nothing',
			})
			expect(await observeWizard(wizard, () => wizard.destroy())).toEqual({
				to: 'destroyed',
				emits: 'nothing',
			})
			const later = createVeneerWizard(form)
			teardown.add(() => later.destroy())
			later.show(pickup)
			const reading = observeWizard(later, () => {
				form.reset()
				return waitForDelay(5)
			})
			expect(later.step).toBe(pickup)
			expect(await reading).toEqual({ to: 'parcel', emits: 'show change' })
		})

		it('reads the focus, the Tab stop, and the open menu of a group, and the row, the menu, and the button of a row that folds', async () => {
			const root = render(
				'<div role="menubar"><button tabindex="-1" class="dropdown-toggle">File</button><button tabindex="0" class="dropdown-toggle show">Edit\n view</button></div><ul style="width: 80px"><li>Parcels <b>12</b></li><li data-vn-overflow-more hidden><button data-bs-toggle="dropdown" aria-expanded="false">More</button><ul class="dropdown-menu"><li>Claims</li></ul></li></ul>',
			)
			teardown.add(() => root.remove())
			const bar = requireValue(root.querySelector('div'))
			const row = requireValue(root.querySelector('ul'))
			const more = requireValue(row.querySelector('button'))
			requireValue(bar.querySelector('button')).focus()
			expect(readRove(bar)).toEqual({ focus: 'File', stops: ['Edit view'], open: ['Edit view'] })
			expect(readOverflow(row)).toEqual({
				row: ['Parcels 12'],
				menu: ['Claims'],
				more: 'gone',
				open: false,
			})
			requireValue(more.parentElement).hidden = false
			more.ariaExpanded = 'true'
			expect([readOverflow(row).more, readOverflow(row).open]).toEqual(['plain', true])
			more.classList.add('active')
			expect(readOverflow(row).more).toBe('current')
			await resizeOverflow(row, 120)
			expect(row.style.width).toBe('120px')
			// Control: a row without a More part reads as an error, never as an empty row.
			expect(() => readOverflow(bar)).toThrow(Error)
		})

		it('reads the gaps of a block, and names each part of a card specimen that a planted fault spoils', () => {
			const root = render(
				'<figure><div class="card-body" style="width: 300px; background: rgb(255 255 255)"><div class="vstack" style="display: flex; flex-direction: column; gap: 8px"><p style="margin: 0; color: rgb(0 0 0)">Parcel</p><button style="width: 60px; height: 60px; color: rgb(0 0 0); background: rgb(255 255 255)">Next</button></div></div></figure>',
			)
			teardown.add(() => root.remove())
			const figure = requireValue(root.querySelector('figure'))
			const stack = requireValue(root.querySelector<HTMLElement>('.vstack'))
			const words = requireValue(root.querySelector<HTMLElement>('p'))
			const button = requireValue(root.querySelector<HTMLElement>('button'))
			expect(readBlockGaps(stack)).toEqual([8])
			expect(scanCardSpecimen(figure)).toEqual([])
			stack.style.gap = '2px'
			words.style.color = 'rgb(200 200 200)'
			button.style.width = '320px'
			expect(scanCardSpecimen(figure).map((finding) => finding.split(' ')[0])).toEqual([
				'gaps',
				'text',
				'outside:',
			])
		})

		it('builds a sound and a clip the browser reads, renders in the page over the test page, and records what a player does', async () => {
			const root = render(
				`<section><audio src="${buildSilence(2)}"></audio><div data-vn-player-tracks><a href="${buildSilence(2)}" data-name="first">First</a><a href="${buildSilence(3)}" data-name="last">Last</a></div></section>`,
			)
			teardown.add(() => root.remove())
			const player = createVeneerPlayer(requireValue(root.querySelector('section')))
			teardown.add(() => player.destroy())
			const [, last] = root.querySelectorAll('a')
			expect(
				await observePlayer(player, () => (player.media.src = requireValue(last).href)),
			).toEqual({ plays: 'no', loads: 'last', emits: 'track' })
			expect(player.media.duration).toBe(3)
			expect(await observePlayer(player, () => undefined)).toMatchObject({ emits: 'nothing' })
			const video = document.createElement('video')
			video.src = await recordClip()
			teardown.add(() => URL.revokeObjectURL(video.src))
			await waitForCondition('the clip loads', () => video.readyState > 0, { budget: 5000 })
			expect([video.videoWidth, video.videoHeight]).toEqual([160, 90])
			const alone = renderAlone('<p>Northline Freight</p>')
			teardown.add(() => alone.root.remove())
			expect(alone.root.ownerDocument).toBe(alone.view.document)
			expect(alone.view).toBe(window.top)
			expect(alone.root.isConnected).toBe(true)
		})

		it('runs the callback of a reaction inside a later write of its attribute and inside its removal, never at its build', () => {
			const runs = createRecorder<readonly []>()
			const root = render('<div></div>')
			teardown.add(() => root.remove())
			const reaction = buildReaction('input', { type: 'range', max: '4' }, 'max', runs.handler)
			root.append(reaction)
			reaction.setAttribute('min', '1')
			expect([reaction.matches('input[type="range"][max="4"]'), runs.count]).toStrictEqual([
				true,
				0,
			])
			reaction.setAttribute('max', '8')
			expect(runs.count).toBe(1)
			reaction.remove()
			expect(runs.count).toBe(2)
		})

		it('walks a form in steps through a refusal to its result and back, and names a refusal that moves a part', async () => {
			const root = render(
				'<figure><div class="card-body" style="background: rgb(255 255 255); color: rgb(0 0 0)"><form><div data-vn-tone="secondary"><span role="status" data-vn-wizard-status></span></div><fieldset name="parcel" data-vn-wizard-step><legend>Parcel</legend><input name="weight" aria-label="Weight" required><button type="button" class="ms-auto">Next</button></fieldset><fieldset name="pickup" data-vn-wizard-step><legend>Pickup</legend><button class="ms-auto">Book</button></fieldset></form><button type="button" data-wizard-restart>Restart</button></div></figure>',
			)
			teardown.add(() => root.remove())
			const figure = requireValue(root.querySelector('figure'))
			const form = requireValue(root.querySelector('form'))
			const wizard = createVeneerWizard(form)
			teardown.add(() => wizard.destroy())
			const [parcel, pickup] = form.querySelectorAll('fieldset')
			form.addEventListener('submit', (event) => event.preventDefault())
			requireValue(parcel?.querySelector('button')).addEventListener('click', () =>
				wizard.show(requireValue(pickup)),
			)
			requireValue(root.querySelector('[data-wizard-restart]')).addEventListener('click', () => {
				form.reset()
				wizard.show(requireValue(parcel))
			})
			const steady = await walkWizard(figure, new Map([['weight', '120']]))
			expect(steady.lines).toEqual([
				'Step 1 of 2: Parcel (secondary)',
				'Parcel: 1 field needs attention. (danger)',
				'Step 2 of 2: Pickup (secondary)',
			])
			expect(steady.findings.filter((finding) => finding.includes('moves'))).toEqual([])
			// Control: a refusal that pads its step moves the field.
			form.addEventListener(
				'invalid',
				() => {
					requireValue(parcel).style.paddingTop = '10px'
				},
				true,
			)
			const moved = await walkWizard(figure, new Map([['weight', '120']]))
			expect(moved.findings).toContain('the refusal of the step parcel moves a part')
			await expect(walkWizard(figure, new Map())).rejects.toThrow(Error)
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

		it('reads a status mark by its sign over its shape, and one with no shape by its fill over the page', () => {
			const root = render(
				[
					"<style>.sign::before { content: ''; background-color: var(--sign) }</style>",
					'<div style="background: #ffffff">',
					'<span class="status-dot sign" style="--vn-status-shape: circle; --sign: #000000; background: #ffc107"></span>',
					'<span class="status-dot sign" style="--vn-status-shape: circle; --sign: #ffffff; background: #ffc107"></span>',
					'<span class="status-dot" style="background: #0d6efd"></span>',
					'<span class="status-dot" style="background: #ffc107"></span>',
					'</div>',
				].join(''),
			)
			teardown.add(() => root.remove())
			// Controls: a white sign on yellow, and a yellow mark with no sign on white, read under the bar.
			expect(
				[...root.querySelectorAll('.status-dot')].map((mark) =>
					Number(readMarkContrast(mark).toFixed(2)),
				),
			).toStrictEqual([12.88, 1.63, 4.5, 1.63])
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
				expect(root.getAttribute('data-vn-theme')).toBe(look.pack ? 'onehalf' : null)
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
					look.pack ? 'onehalf' : null,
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
					look.pack ? 'onehalf' : null,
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
			for (const text of [bootstrap, styles, onehalf]) {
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
			for (const text of [bootstrap, styles, onehalf]) {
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
				expect(labels).toContain('Contact')
				for (const label of ['Quote 1', 'Quote 2', 'Quote 3', 'Previous', 'Next'])
					expect(labels).not.toContain(label)
				expect(document.querySelectorAll(OVERLAID_CONTROLS)).toHaveLength(5)
				const everything = await readShowcaseRings('[data-none]')
				expect(everything.map(({ label }) => label)).toEqual(
					expect.arrayContaining(['Quote 1', 'Previous', 'Next']),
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

		it('reads the contrast of a text at the opacity of the text and of each ancestor, on each side of 4.5:1, where the package reads the ink in full', () => {
			const root = render(
				[
					'<div style="background: white; color: black">',
					'<p>Full</p>',
					'<p style="opacity: 0.56">Clear</p>',
					'<p style="opacity: 0.52">Faint</p>',
					'<div style="opacity: 0.8"><p style="opacity: 0.7">Clear, nested</p></div>',
					'<div style="opacity: 0.8"><p style="opacity: 0.65">Faint, nested</p></div>',
					'<p style="background: black; color: white; opacity: 0.6">Filled</p>',
					'</div>',
				].join(''),
			)
			teardown.add(() => root.remove())
			const texts = [...root.querySelectorAll('p')]
			// The shown inks are the grays 112 and 122, and a filled text dims with its own fill.
			expect(texts.map((text) => Number(readPaintedContrast(text).toFixed(1)))).toStrictEqual([
				21, 4.9, 4.3, 4.9, 4.3, 5.7,
			])
			expect(texts.map((text) => Number(readContrast(text).toFixed(1)))).toStrictEqual([
				21, 21, 21, 21, 21, 21,
			])
			expect(() => readPaintedContrast(document.createElement('p'))).toThrow(
				'Computed foreground color is unavailable',
			)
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
				readPaintedContrast(requireValue(floating)),
			)
			expect(readDisabledContrast(requireValue(scoped))).toBe(
				readPaintedContrast(requireValue(scoped)),
			)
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
				await enterShowcaseRegion('Containers')
				capture.fillScreens(
					document.body,
					createScreen,
					SECTIONS,
					collectFamilies(collectNames(CLASS_NAMES), OWNERSHIP),
				)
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
				// The heading, the lead, the Related line, the label of the jump links, the two breadcrumb
				// links, the caption spans and code tokens of the two figures, the Contents link, and the
				// footer's secondary line.
				expect(subjects.map(({ localName }) => localName)).toEqual([
					'h1',
					'p',
					'p',
					'span',
					'a',
					'a',
					...Array.from({ length: 5 }, () => 'span'),
					...Array.from({ length: 12 }, () => 'code'),
					'a',
					'span',
				])
				expect(subjects.at(3)?.textContent).toBe('On this page')
				expect(subjects.at(4)?.textContent).toBe('Reference')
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
		}, 60_000)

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

	describe('`collectVisibleCopy`', () => {
		it('lists text, naming attributes, and template text one time each outside code', () => {
			const container = render(
				'<p>  Berth\n  plan  </p><p>x</p><code>Hidden token</code><p><pre><span>Hidden block</span></pre></p><button type="button" aria-label="Close panel" title="Dismiss" aria-description="Removes the panel" data-bs-title="Tip heading" data-bs-content="Tip body">Berth plan</button><input placeholder="Port name" title=""><img alt="Harbor map"><template><p>Customs hold</p></template>',
			)
			teardown.add(() => container.remove())
			expect(collectVisibleCopy(container)).toStrictEqual([
				'Berth plan',
				'Close panel',
				'Dismiss',
				'Removes the panel',
				'Tip heading',
				'Tip body',
				'Port name',
				'Harbor map',
				'Customs hold',
			])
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
				autohide: false,
			})
			const outside = createBootstrapToast(sibling, {
				animation: false,
				autohide: false,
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
				inside.dispose()
				outside.dispose()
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
				lock.dispose()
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

		it('detects missing leaves, global duplicate ids, and dangling inserted-tip references', async () => {
			try {
				await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, true)
				capture.fillScreens(
					document.body,
					createScreen,
					SECTIONS,
					collectFamilies(collectNames(CLASS_NAMES), OWNERSHIP),
				)
				createVeneer(requireValue(document.querySelector<HTMLElement>('[data-workbench]')))
				expect(await collectAbsentShowcaseClasses()).toEqual([])
				expect(collectShowcaseReferences()).toEqual([])
				for (const element of [...document.getElementsByClassName('alert-dismissible')])
					element.classList.remove('alert-dismissible')
				expect(await collectAbsentShowcaseClasses()).toContain('alert-dismissible')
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
	})

	it('counts each forced layout of the page', async () => {
		const host = render('<div>Box</div>')
		document.body.append(host)
		try {
			const before = await readLayoutCount()
			for (const width of Array.from({ length: 30 }, (_, index) => 100 + index)) {
				host.style.width = `${width}px`
				expect(host.offsetWidth).toBe(width)
			}
			expect((await readLayoutCount()) - before).toBeGreaterThanOrEqual(30)
		} finally {
			host.remove()
		}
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
				expect(transcript[0]?.results).toContainEqual({
					path: '$',
					property: 'trap',
					value: 'hold-opener',
				})
				expect(transcript[1]?.results).toContainEqual({
					path: 'body',
					property: 'saved',
					value: 'hidden',
				})
				expect(transcript[3]?.results).toContainEqual({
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
			expect(raw[0]?.results.map((reading) => reading.value)).toEqual([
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
				normalized[0]?.results
					.filter(
						(reading) =>
							reading.path === 'hint' && reading.property.endsWith('.data-popper-placement.after'),
					)
					.map((reading) => reading.value),
			).toEqual(['top', 'bottom', 'top'])
			expect(normalized[0]?.results).toEqual([
				{ path: 'hint', property: 'writes[0].data-popper-placement.after', value: 'top' },
				{ path: 'hint', property: 'writes[1].class.after', value: '["tooltip","show"]' },
				{ path: 'detail', property: 'writes[2].data-popper-placement.after', value: 'right' },
				{ path: 'detail', property: 'writes[3].class.after', value: '["popover","show"]' },
				{ path: 'hint', property: 'writes[4].data-popper-placement.after', value: 'bottom' },
				{ path: 'hint', property: 'writes[5].data-popper-placement.after', value: 'top' },
				{ path: 'hint', property: 'data-popper-placement', value: 'top' },
				{ path: '$', property: 'events[0].name', value: 'shown.bs.tooltip' },
			])
			expect(dropTipPlacement(readTipTranscript(TIP_TRANSCRIPT_SAMPLE))[0]?.results).toEqual([
				{ path: 'hint', property: 'writes[0].class.after', value: '["tooltip","show"]' },
				{ path: 'detail', property: 'writes[1].class.after', value: '["popover","show"]' },
				{ path: 'hint', property: 'data-popper-placement', value: 'top' },
				{ path: '$', property: 'events[0].name', value: 'shown.bs.tooltip' },
			])
			expect(readTipTranscript(TIP_TRANSCRIPT_SAMPLE)).toEqual(raw)
			expect(TIP_TRANSCRIPT_SAMPLE[0]?.results[0]?.property).toBe('writes[3].style.after')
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
				proof: 'bootstrap/BootstrapTooltip.test.ts: ledger control',
			}
			const foreign = { ...row, proof: 'Veneer.test.ts: foreign control' }
			const cited = { ...row, proof: `bootstrap/BootstrapTooltip.test.ts: ${task.name}` }
			const ledger = new DepartureLedger([row, cited, foreign], 'BootstrapTooltip')
			const separate = new DepartureLedger([row], 'BootstrapTooltip')
			const expected = [
				{ label: 'ledger', results: [{ path: '$', property: 'title', value: 'Before' }] },
			]
			const actual = [
				{ label: 'ledger', results: [{ path: '$', property: 'title', value: 'After' }] },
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
		it('distinguishes a null node from an omitted result when matching departures', async () => {
			const root = render('<button>Host</button>')
			try {
				const transcript = await recordTranscript(root, (checkpoint) => {
					root.dispatchEvent(new MouseEvent('show.bs.tab', { relatedTarget: null }))
					checkpoint('node')
				})
				const result = requireValue(
					transcript[0]?.results.find((entry) => entry.property === 'events[0].relatedTarget'),
				)
				expect(result.value).toBe('<none>')
				const expected = [{ label: 'node', results: [result] }]
				const absent = [{ label: 'node', results: [] }]
				const actual = [{ label: 'node', results: [{ ...result, value: '$/button[1]' }] }]
				const row = {
					scenario: 'node',
					path: `${result.path}::${result.property}`,
					bootstrap: '<none>',
					engine: '$/button[1]',
					reason: 'Null node control',
					proof: 'setupBrowser.test.ts: distinguishes a null node',
				}
				expect(compareTranscripts(expected, actual, [row])).toEqual({ differences: [], unused: [] })
				expect(compareTranscripts(absent, actual, [row]).differences).toHaveLength(2)
				expect(compareTranscripts(absent, actual, [row]).unused).toEqual([row])
			} finally {
				root.remove()
			}
		})
		it('distinguishes an omitted result from a recorded valueless result in either direction', () => {
			const result = { path: '$', property: 'writes[0].title.before', value: undefined }
			expect(renderTranscriptResult(undefined)).toBe('<absent>')
			expect(renderTranscriptResult(result)).toBe('<unset>')
			expect(renderTranscriptResult({ ...result, value: 'Title' })).toBe('Title')
			const expected = [{ label: 'presence', results: [] }]
			const actual = [{ label: 'presence', results: [result] }]
			const row = {
				scenario: 'presence',
				path: '$::writes[0].title.before',
				bootstrap: '<absent>',
				engine: '<unset>',
				reason: 'Presence control',
				proof: 'recorded valueless result',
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
					results: [
						{ path: '$/div[2]', property: 'style', value: 'position:fixed' },
						{ path: '$/div[2]', property: 'writes[5].data-popper-placement.after', value: 'right' },
						{ path: '$', property: 'events[0].name', value: 'shown.bs.popover' },
					],
				},
			]
			const normalized = readTipTranscript(expected)
			expect(normalized[0]?.results).toEqual([
				{ path: '$/div[2]', property: 'writes[0].data-popper-placement.after', value: 'right' },
				{ path: '$', property: 'events[0].name', value: 'shown.bs.popover' },
			])
			const control = readTipTranscript([
				{
					label: 'both',
					results: [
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
					expect(expected[0]?.results).toEqual(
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
					expect(expected[0]?.results).toEqual(
						expect.arrayContaining([
							expect.objectContaining({ property: 'events[1].name', value: 'shown.bs.modal' }),
							expect.objectContaining({ property: 'focus', value: '$/div[1]' }),
						]),
					)
					expect(expected[1]?.results).toEqual(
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
			expect(actual[0]?.results).toContainEqual({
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
				transcript[0]?.results
					.filter((reading) => reading.property.endsWith('.name'))
					.map((reading) => reading.value),
			).toEqual(ORACLE_EVENTS)
			expect(transcript[0]?.results).toEqual(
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
			expect(expected[0]?.results).toContainEqual({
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
				expect(transcript[0]?.results).toContainEqual({
					path: '$/div[1]',
					property: 'events[0].relatedTarget',
					value: '$',
				})
				expect(transcript[1]?.results).toContainEqual({
					path: '$',
					property: 'focus',
					value: '$/div[1]/div[1]/div[1]/button[1]',
				})
				expect(transcript[5]?.results).toEqual(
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
				expect(transcript[0]?.results).toContainEqual({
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
				expect(transcript[0]?.results).toContainEqual({
					path: '$',
					property: 'prevented',
					value: 'true',
				})
				expect(transcript[1]?.results).toContainEqual({
					path: '$/div[1]',
					property: 'scroll',
					value: '120,0',
				})
				expect(transcript[2]?.results).toContainEqual({
					path: '$',
					property: 'focus',
					value: '$/button[1]',
				})
				expect(transcript[3]?.results).toContainEqual({
					path: '$',
					property: 'prevented',
					value: 'false',
				})
				field.style.display = 'none'
				const settled = await recordTranscript(root, (checkpoint) => checkpoint('hidden'))
				const focus = settled[0]?.results.find((reading) => reading.property === 'focus')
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
			expect(transcript[0]?.results.some((reading) => reading.property.startsWith('writes'))).toBe(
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
		it('dispatches a drop whose one entry is a folder that the intake reads to the nested files', async () => {
			const { host, input } = renderIntakeFixture()
			const record = createRecorder<readonly [readonly string[]]>()
			input.webkitdirectory = true
			const intake = createVeneerIntake(host, {
				on: { accept: ({ detail }) => record.handler(detail.files.map(({ name }) => name)) },
			})
			try {
				expect(dispatchFolderDrop(host, 2).defaultPrevented).toBe(true)
				await waitForCondition('the folder is read', () => record.count === 1)
				expect(record.calls).toStrictEqual([[['manifest.txt', 'manifest.txt']]])
			} finally {
				intake.destroy()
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
				requireValue(fixture.options[1]).setAttribute('data-vn-current', '')
				expect(readListboxOptions(fixture.listbox)).toHaveLength(LISTBOX_PORTS.length - 1)
				expect(readListboxOptions(fixture.listbox, '[data-vn-current]')).toEqual(['Gdynia'])
				expect(readListboxState(fixture)).toEqual([false, null, false])
				fixture.frame.showPopover()
				fixture.input.setAttribute('aria-expanded', 'true')
				fixture.host.setAttribute('data-vn-shown', '')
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
		it('reads the Veneer sheets the head holds in order and a planted named sheet beside them', async () => {
			// Control: the runner's own head sheets carry no id, so an unmounted page reads none.
			expect(document.head.querySelector('style:not([id])')).not.toBeNull()
			expect(readShellSheets()).toStrictEqual([])
			await buildShowcase()
			const sheets = readShellSheets()
			expect(Object.isFrozen(sheets)).toBe(true)
			expect(sheets).toStrictEqual([
				'veneer-bootstrap',
				'veneer-styles',
				'veneer-themes',
				'veneer-onehalf',
				'veneer-highcontrast',
			])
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
					'veneer-onehalf',
					'veneer-highcontrast',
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
				const summaries = Array.from(mounted.querySelectorAll('[data-vn-summary]'))
				expect(summaries.length).toBeGreaterThan(3)
				expect(summaries.filter((summary) => summary.getAttribute('role') !== 'region')).toEqual([])
			} finally {
				await parkPointer()
			}
		})

		it('visits every One Half destination through the navigation a person sees at 1280 and 390', async () => {
			try {
				expect(Object.isFrozen(PACK_SCREENS)).toBe(true)
				expect(PACK_SCREENS.map(({ id }) => id)).toEqual(['overview', 'settings'])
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
					PACK_SCREENS.every(({ state, id }) => state === `onehalf-${id}` || id === 'overview'),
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
						state: 'onehalf-harbor',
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
			expect(describeSubject(paragraph, readPaintedContrast(paragraph))).toBe(
				'p.lead.small "Harbor manifest for the north berth and " rgb(255, 255, 255) on 0,0,0,1 reads 21.00',
			)
			// Control: a subject without classes reads its tag alone, and the ratio prints as given.
			const span = requireValue(root.querySelector('span'))
			expect(describeSubject(span, 4.499)).toBe(
				'span "Berth" rgb(255, 255, 255) on 0,0,0,1 reads 4.50',
			)
		})

		it('pins the frozen and refused controls to the landed markup and names', async () => {
			try {
				await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, false)
				for (const [region, name, states] of FROZEN_CONTROLS) {
					await enterShowcaseRegion(region)
					expect(readStates(resolveAccessibleWithin(region, 'button', name))).toEqual(states)
				}
				await enterShowcaseRegion('State classes')
				const previews = [
					...requireValue(document.getElementById('state-classes')).querySelectorAll(
						'button[aria-expanded]:not(figcaption *)',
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
					['Notes', 'true', false],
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
							: ['Submit', 'Invoice'].includes(name)
								? 'Buttons'
								: 'Form layout',
					)
					expect(readRefusal(role, name)).toBe(
						`Interactive target "${name}" is not visible and focus-reachable`,
					)
				}
				// Control: a live control is not refused.
				expect(readRefusal('button', 'Light')).toBeUndefined()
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

		it('reads how far a wrapping specimen runs past its frame and how many lines it lays out', () => {
			const fixture = render(
				`<figure id="held"><div style="width:60px;${STYLE}"><p class="text-nowrap" style="margin:0;white-space:nowrap">aaaa bbbb cccc dddd</p></div></figure><figure id="wrapped"><div style="width:60px;${STYLE}"><p class="text-wrap" style="margin:0">aaaa bbbb cccc dddd</p></div></figure>`,
			)
			proofs.add(() => fixture.remove())
			const held = readWrapResult(requireValue(fixture.querySelector('#held')), 'nowrap')
			expect(held.lines).toBe(1)
			expect(held.over).toBeGreaterThan(50)
			const wrapped = readWrapResult(requireValue(fixture.querySelector('#wrapped')), 'wrap')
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

		it('reads the boxes of elements from one origin, and the first cells of the rows the layout shows', () => {
			const fixture = render(
				'<div id="origin" style="width:200px;margin:0"><div style="height:17px"></div><div id="inner" style="width:150px;height:30px;margin:0 0 0 10px"></div></div><table><thead><tr><th>Load</th></tr></thead><tbody><tr><td> LF-1 </td><td>A</td></tr><tr style="display:none"><td>LF-2</td></tr></tbody><tbody><tr><th>LF-3</th></tr></tbody></table>',
			)
			proofs.add(() => fixture.remove())
			const origin = requireValue(fixture.querySelector('#origin'))
			const inner = requireValue(fixture.querySelector('#inner'))
			expect(readOffsetBoxes([origin, inner], origin)).toEqual([
				'0.0 0.0 200.0 47.0',
				'10.0 17.0 150.0 30.0',
			])
			expect(readShownRows(requireValue(fixture.querySelector('table')))).toEqual(['LF-1', 'LF-3'])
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
	})

	describe('document and list readers', () => {
		const proofs = createTeardown()
		afterEach(() => proofs.destroy())

		it('lists the figures a host shows', () => {
			const fixture = render(
				'<div id="host"><figure id="f1"></figure><figure id="f2" style="display:none"></figure></div>',
			)
			proofs.add(() => fixture.remove())
			expect(collectVisibleFigureIds(requireValue(fixture.querySelector('#host')))).toEqual(['f1'])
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

		it('reads the shadow darkening as stronger for a stronger shadow', () => {
			const fixture = render(
				'<div style="background-color:rgb(255, 255, 255)"><i id="weak" style="display:block;box-shadow:rgba(0, 0, 0, 0.2) 0 0 0 1px"></i></div><div style="background-color:rgb(255, 255, 255)"><i id="strong" style="display:block;box-shadow:rgba(0, 0, 0, 0.8) 0 0 0 1px"></i></div>',
			)
			proofs.add(() => fixture.remove())
			const weak = readShadowContrast(requireValue(fixture.querySelector('#weak')))
			const strong = readShadowContrast(requireValue(fixture.querySelector('#strong')))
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
			expect(readButtonResults(requireValue(on))).toEqual([
				{ path: '$', property: 'active', value: 'true' },
				{ path: '$', property: 'aria-pressed', value: 'true' },
			])
			expect(readButtonResults(requireValue(off))).toEqual([
				{ path: '$', property: 'active', value: 'false' },
				{ path: '$', property: 'aria-pressed', value: undefined },
			])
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
				phase: 'hidden',
			})
			expect(overlay.isDisposed()).toBe(false)
			expect(overlay.returnsFocus()).toBe(false)
			expect(overlay.isShown()).toBe(false)
			expect(overlay.show()).toBeUndefined()
			expect(overlay.hide()).toBeUndefined()
			expect(overlay.handleUpdate()).toBeUndefined()
			expect(overlay.dispose()).toBeUndefined()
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
			const component = buildFaultyComponent(host, releases, failure)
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
				'<table id="grid" data-vn-resizer data-vn-captured><thead><tr><th>A</th><th>B</th><th>C</th><th>D</th></tr></thead></table>',
			)
			proofs.add(() => fixture.remove())
			const table = requireValue(fixture.querySelector<HTMLTableElement>('#grid'))
			const column = requireValue(table.tHead?.rows[0]?.cells[0])
			const ended = createRecorder<readonly [{ readonly detail: unknown }]>()
			expect(readResizerRollback('first', { captured: false }, table, column, ended)).toEqual({
				name: 'first',
				captured: false,
				marked: true,
				width: readBoxWidth(column),
				ended: 0,
				last: undefined,
			})
			ended.handler({ detail: 'rolled back' })
			expect(readResizerRollback('second', { captured: true }, table, column, ended)).toMatchObject(
				{
					captured: true,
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

	it('reports a wordless control whose title is absent or differs from its accessible name, and passes one whose title equals it', () => {
		const host = render(
			[
				'<section id="buttons">',
				'<button type="button" aria-label="Settings"><svg></svg></button>',
				'<button type="button" aria-label="Refresh" title="Reload"><svg></svg></button>',
				'<button type="button"><svg></svg><span class="visually-hidden">Download</span></button>',
				'<button type="button"><svg></svg></button>',
				'<button type="button" title="Copy"><svg></svg></button>',
				'<button type="button">Save this draft</button>',
				'</section>',
				'<section id="controls">',
				'<button type="button" aria-label="Settings" title="Settings"><svg class="bi bi-gear"></svg></button>',
				'<button type="button" aria-label="About" data-bs-original-title="About"><svg class="bi bi-info-circle"></svg></button>',
				'<button type="button" title="Download"><svg class="bi bi-download"></svg>',
				'<span class="visually-hidden"> Download </span></button>',
				'<button type="button">Save</button>',
				'<button type="button"><span class="avatar" aria-hidden="true">A</span>Ana</button>',
				'<button type="button" class="form-select">Any open status</button>',
				'<button type="button" class="btn-close" aria-label="Close"></button>',
				'</section>',
			].join(''),
		)
		try {
			expect(readLabelFindings(host)).toStrictEqual([
				'buttons: Settings',
				'buttons: Refresh',
				'buttons: Download',
				'buttons: ',
				'buttons: Copy',
				'buttons: Save this draft',
			])
		} finally {
			host.remove()
		}
	})

	it('reports an icon alone outside the glyph set, a name of three words on one, a name that starts with another word, and three words shown at one width, and passes each control the rule allows', () => {
		const host = render(
			[
				'<section id="planted">',
				'<button type="button" aria-label="Flag" title="Flag"><svg class="bi bi-flag"></svg></button>',
				'<button type="button" aria-label="Copy" title="Copy"><svg class="bi"></svg></button>',
				'<button type="button" aria-label="Copy consignment number" title="Copy consignment number">',
				'<svg class="bi bi-copy"></svg></button>',
				'<button type="button" aria-label="Delete manifest.pdf">Remove</button>',
				'<button type="button" aria-label="Savings">Save</button>',
				'<button type="button"><span class="visually-hidden">Now </span>Save</button>',
				'<button type="button">Open<span class="d-none d-lg-inline"> shipment plans</span></button>',
				'<button type="button" aria-label="Pin"><svg class="bi bi-copy"></svg>',
				'<span class="d-none d-sm-inline">Pin</span></button>',
				'<ul><li>Review orders<button type="button" aria-label="Move Review orders to the next list"',
				' title="Move Review orders to the next list"><svg class="bi bi-arrow-up"></svg></button></li></ul>',
				'<a class="btn btn-body" href="#" aria-label="Mark" title="Mark"><svg class="bi bi-flag"></svg></a>',
				'<button type="button" draggable="true" aria-label="Star" title="Star"><svg class="bi bi-flag"></svg></button>',
				'<button type="button" aria-label="Forgot password">Forgot?</button>',
				'<button type="button" aria-busy="false"><span class="tab-content level"><span class="tab-pane">Save this draft</span><span class="tab-pane active">Saving</span></span></button>',
				'<button type="button" aria-busy="true"><span class="tab-content level"><span class="tab-pane active">Save</span><span class="tab-pane">Saving this draft</span></span></button>',
				'<div class="dropdown"><button type="button" class="dropdown-toggle" aria-label="Theme: Wrong" title="Theme: Wrong"><svg class="bi bi-palette"></svg><span class="d-none d-sm-inline">Default</span></button><div class="dropdown-menu"><button type="button" class="dropdown-item" aria-pressed="true">Default</button></div></div>',
				'</section>',
				'<section id="allowed">',
				'<div class="dropdown"><button type="button" class="dropdown-toggle" aria-label="Theme: High contrast" title="Theme: High contrast"><svg class="bi bi-palette"></svg><span class="d-none d-sm-inline">High contrast</span></button><div class="dropdown-menu"><button type="button" class="dropdown-item" aria-pressed="true">High contrast</button></div></div>',
				'<ul><li>Review orders<button type="button" aria-label="Move Review orders up"',
				' title="Move Review orders up"><svg class="bi bi-arrow-up"></svg></button>',
				'<button type="button" draggable="true" aria-label="Move Review orders" title="Move Review orders">',
				'<svg class="bi bi-grip-vertical"></svg></button></li></ul>',
				'<button type="button" class="navbar-toggler" aria-label="Menu" title="Menu"><span></span></button>',
				'<button type="button" aria-hidden="true" tabindex="-1">Grid</button>',
				'<button type="button"><span class="tab-pane active">Run</span><span class="tab-pane">Stop now</span></button>',
				'<button type="button" aria-busy="false"><span class="tab-content level"><span class="tab-pane">Save</span><span class="tab-pane active">Saving all rows</span></span></button>',
				'<button type="button" aria-busy="true"><span class="tab-content level"><span class="tab-pane active">Save all rows</span><span class="tab-pane">Saving</span></span></button>',
				'<button type="button" aria-pressed="false"><span><span class="tab-content level"><span class="tab-pane active">Like</span><span class="tab-pane">Liked all rows</span></span></span></button>',
				...LABEL_GLYPHS.map(
					(glyph) =>
						`<button type="button" aria-label="Sample" title="Sample"><svg class="bi bi-${glyph}"></svg></button>`,
				),
				'<button type="button" aria-label="Remove manifest.pdf">Remove</button>',
				'<button type="button" aria-label="Forgot password?">Forgot?</button>',
				'<button type="button">Save<span class="visually-hidden"> the whole draft</span></button>',
				'<button type="button">Save<span class="d-none"> the whole draft</span></button>',
				'<button type="button"><span class="d-lg-none">Plans</span>',
				'<span class="d-none d-lg-inline">Sign in</span></button>',
				'<button type="button" aria-label="Pin" title="Pin"><svg class="bi bi-copy"></svg>',
				'<span class="d-none d-sm-inline">Pin</span></button>',
				'<button type="button" class="d-none d-sm-inline-block"><svg class="bi bi-flag"></svg>',
				'<span class="d-none d-sm-inline">Flag</span></button>',
				'</section>',
			].join(''),
		)
		try {
			expect(readLabelFindings(host)).toStrictEqual([
				'planted: Flag',
				'planted: Copy',
				'planted: Copy consignment number',
				'planted: Remove',
				'planted: Save',
				'planted: Save',
				'planted: Open shipment plans',
				'planted: Pin',
				'planted: Move Review orders to the next list',
				'planted: Mark',
				'planted: Star',
				'planted: Forgot?',
				'planted: Save this draft',
				'planted: Saving this draft',
				'planted: Default',
			])
		} finally {
			host.remove()
		}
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
		// A page session cannot name a browser context, so the background target opens in the default one.
		const other = await sendProtocol('Target.createTarget', {
			url: 'about:blank',
			newWindow: false,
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

describe('section standard readers', () => {
	const section: Section = {
		id: 'planted',
		title: 'Planted',
		group: 'samples',
		lead: 'A panel that shows its parts, such as a list and a chart.',
		kind: 'bootstrap-class',
	}
	const targets = ['alpha', 'beta', 'gamma'].map((id) => ({ ...section, id }))
	const held = [
		'<svg class="d-none"><symbol id="glyph"></symbol></svg>',
		'<div class="row row-cols-1 row-cols-lg-2 g-4" data-planted>',
		'<div class="col d-flex"><figure class="card flex-fill mb-0" aria-labelledby="parts-title">',
		'<div class="card-body vstack gap-3"><p class="small text-uppercase fw-semibold font-monospace text-body-secondary mb-2">Dock notes</p>',
		'<figure class="mb-0"><p>Signed on 2026-10-14 in October.</p><figcaption>Ines Duarte</figcaption></figure>',
		'<button type="button" class="btn btn-primary" data-bs-toggle="modal">Book</button><template><i class="chip"></i></template></div>',
		'<figcaption class="card-footer bg-transparent small"><span id="parts-title" class="d-block fw-semibold">Dock parts</span>',
		'<span class="badge text-bg-secondary">Veneer</span>',
		'<code class="text-body-secondary">btn btn-{color} data-bs-toggle="modal" type chip</code>',
		'<span class="d-block text-body-secondary">The <code class="text-body-secondary">btn</code> books. It holds one word.</span>',
		'</figcaption></figure></div>',
		'<div class="col-lg-12 d-flex"><figure class="flex-fill min-w-0 mb-0" aria-labelledby="wide-title">',
		'<div class="card"><div class="table-responsive"><table><tr><td>HB-2041</td></tr></table></div></div>',
		'<figcaption class="small mt-3 px-1"><span id="wide-title" class="d-block fw-semibold">Wide card</span>',
		'<span class="d-block text-body-secondary">The card scrolls.</span></figcaption></figure></div>',
		'<div class="col d-flex"><figure class="card flex-fill mb-0" aria-labelledby="options-title">',
		'<div class="card-body"><dl class="row small mb-0">',
		'<dt class="col-12 col-md-4 font-monospace text-break">edges <span class="badge text-bg-secondary">Veneer</span></dt>',
		'<dd class="col-12 col-md-8 text-body-secondary">Marks the <code>last</code> link.</dd>',
		'<dt class="col-12 col-md-4 font-monospace text-break">target</dt>',
		'<dd class="col-12 col-md-8 text-body-secondary mb-0">Names the list.</dd></dl></div>',
		'<figcaption class="card-footer bg-transparent small"><span id="options-title" class="d-block fw-semibold">Options and events</span>',
		'<span class="d-block text-body-secondary">Each row names one option.</span></figcaption></figure></div></div>',
		'<p class="small text-body-secondary mt-4 mb-0">Related: <a class="link-body-emphasis" href="#alpha">Alpha</a>, <a class="link-body-emphasis" href="#beta">Beta</a>, and <a class="link-body-emphasis" href="#gamma">Gamma</a>.</p>',
	].join('')

	it('reads each section with a file outside the areas, parses its markup without running it, and names every destination', () => {
		const readings = readSectionMarkup(
			[
				{ area: true, sections: [{ ...section, id: 'screen' }] },
				{ sections: [section, { ...section, id: 'matrix' }] },
			],
			{
				screen: '<p>Screen</p>',
				planted:
					'<script>document.documentElement.dataset.planted = "ran"</script><img src="absent.png" onerror="document.documentElement.dataset.planted = \'ran\'" />',
			},
		)
		expect(readings.map((reading) => reading.section.id)).toStrictEqual(['planted'])
		expect(readings.map((reading) => [...reading.hashes])).toStrictEqual([
			['#screen', '#planted', '#matrix'],
		])
		expect(readings[0]?.root.childElementCount).toBe(2)
		expect(readings[0]?.root.ownerDocument.defaultView).toBeNull()
		expect(document.documentElement.dataset['planted']).toBeUndefined()
	})

	it.each([
		[
			'scanSectionLayout',
			scanSectionLayout,
			[
				'<figure aria-labelledby="loose-title"></figure><svg class="d-none"></svg>',
				'<div class="row"></div><div class="row g-3" id="second"></div>',
				'<p>Related: Alpha.</p><p>Closing note</p>',
			].join(''),
			[
				'figure loose-title: figure stands at the top level, which holds an optional sprite, one root row, and one Related line alone',
				'svg.d-none: svg.d-none stands at the top level, which holds an optional sprite, one root row, and one Related line alone',
				'div#second: div.row.g-3 stands at the top level, which holds an optional sprite, one root row, and one Related line alone',
				'p "Related: Alpha.": p stands at the top level, which holds an optional sprite, one root row, and one Related line alone',
				'p "Closing note": p stands at the top level, which holds an optional sprite, one root row, and one Related line alone',
				'section file: no Related line closes the top level, one Related line stands last',
			],
		],
		[
			'scanSectionLayout without a root row',
			scanSectionLayout,
			'<p>Related: Alpha.</p>',
			['section file: no root row stands, one root row stands'],
		],
		[
			'scanSectionRow',
			scanSectionRow,
			'<div class="row row-cols-1 row-cols-lg-2 g-4 mt-1"></div><div class="row row-cols-1 g-3"></div>',
			[
				'root row: div.row.row-cols-1.row-cols-lg-2.g-4.mt-1, the root row is div.row.row-cols-1.row-cols-lg-2.g-4',
				'root row: div.row.row-cols-1.g-3, the root row is div.row.row-cols-1.row-cols-lg-2.g-4',
			],
		],
		[
			'scanSectionRow without a root row',
			scanSectionRow,
			'<figure></figure>',
			['section file: no root row stands, the root row is div.row.row-cols-1.row-cols-lg-2.g-4'],
		],
		[
			'scanSectionColumns',
			scanSectionColumns,
			[
				'<figure aria-labelledby="loose-title"></figure><div class="row">',
				'<div class="col"><figure aria-labelledby="thin-title"></figure></div>',
				'<div class="col d-flex"><figure aria-labelledby="first-title"></figure><figure></figure></div>',
				'<div class="col-lg-12 d-flex"></div></div>',
			].join(''),
			[
				'figure loose-title: stands at the top level, a column of the root row holds each figure',
				'figure thin-title: div.col stands as a child of the root row, a column is div.col.d-flex or div.col-lg-12.d-flex',
				'figure first-title: the column holds figure and figure, a column holds one figure',
				'div.col-lg-12.d-flex: the column holds nothing, a column holds one figure',
			],
		],
		[
			'scanRelatedLine',
			scanRelatedLine,
			'<p class="small mb-0">Related: <a class="link-body-emphasis" href="#alpha">Alpha</a>, <a class="link-body-emphasis" href="#delta">Delta</a>, <a>Beta</a>.</p>',
			[
				'Related line: p.small.mb-0, the line is p.small.text-body-secondary.mt-4.mb-0',
				'Related line: "Related: Alpha, Delta, Beta.", the line reads "Related: Alpha, Delta, and Beta."',
				'Related line a "Beta": a, each link is a.link-body-emphasis',
				'Related line a "Delta": href #delta, each link names the hash of a destination the registry holds',
				'Related line a "Beta": href absent, each link names the hash of a destination the registry holds',
			],
		],
		[
			'scanRelatedLine with six links',
			scanRelatedLine,
			'<p class="small text-body-secondary mt-4 mb-0">Related: <a class="link-body-emphasis" href="#alpha">A</a>, <a class="link-body-emphasis" href="#alpha">B</a>, <a class="link-body-emphasis" href="#alpha">C</a>, <a class="link-body-emphasis" href="#alpha">D</a>, <a class="link-body-emphasis" href="#alpha">E</a>, and <a class="link-body-emphasis" href="#alpha">F</a>.</p>',
			['Related line: 6 links, the line holds one to five'],
		],
		[
			'scanRelatedLine without a line',
			scanRelatedLine,
			'<figure><p>Related: Alpha.</p></figure>',
			[
				'section file: no Related line stands, every section has one as p.small.text-body-secondary.mt-4.mb-0',
			],
		],
		[
			'scanFigureForms',
			scanFigureForms,
			[
				'<figure class="card min-w-0 flex-fill mb-0" aria-labelledby="still-title"><div class="card-body"><p>Still</p></div><figcaption class="card-footer bg-transparent small"></figcaption></figure>',
				'<figure class="card flex-fill mb-0" aria-labelledby="form-title"><form class="card-body"></form><figcaption class="card-footer small"></figcaption></figure>',
				'<figure class="card flex-fill mb-0" aria-labelledby="nested-title"><div class="card-body"><div class="card"></div></div><figcaption class="card-footer bg-transparent small"></figcaption></figure>',
				'<figure class="mb-0" aria-labelledby="bare-title"><div class="p-3"></div><p></p><figcaption class="small mt-3 px-1"></figcaption></figure>',
				'<figure class="flex-fill mb-0" aria-labelledby="open-title"><div class="card"></div></figure>',
				'<figure class="flex-fill mb-0 min-w-0" aria-labelledby="line-title"><div class="card"><p class="text-truncate">One line</p></div><figcaption class="small mt-3 px-1"></figcaption></figure>',
				'<figure class="flex-fill mb-0 min-w-0" aria-labelledby="loose-title"><div class="card"><p>One line</p></div><figcaption class="small mt-3 px-1"></figcaption></figure>',
			].join(''),
			[
				'figure still-title: figure.card.min-w-0.flex-fill.mb-0, the figure is figure.card.flex-fill.mb-0',
				'figure form-title: form.card-body holds the specimen, the card form holds it in div.card-body',
				'figure form-title: figcaption.card-footer.small, the caption of this form is figcaption.card-footer.bg-transparent.small',
				'figure nested-title: the card form holds div.card, the bare form holds a specimen that is itself a card, a navbar, or a page frame',
				'figure bare-title: figure.mb-0, the figure is figure.flex-fill.mb-0',
				'figure bare-title: the figure holds div.p-3 and p and figcaption.small.mt-3.px-1, a figure holds one specimen and then its caption',
				'figure bare-title: the bare form holds div.p-3 and p, the card form holds a specimen that is no card, navbar, or page frame',
				'figure open-title: the figure holds div.card, a figure holds one specimen and then its caption',
				'figure loose-title: figure.flex-fill.mb-0.min-w-0, the figure is figure.flex-fill.mb-0',
			],
		],
		[
			'scanFigureLabels',
			scanFigureLabels,
			[
				'<figure><figcaption><span id="bare-title" class="fw-semibold">Bare</span></figcaption></figure>',
				'<figure aria-labelledby="other"><figcaption><span class="fw-semibold">Other</span></figcaption></figure>',
				'<figure aria-labelledby="whole"><figcaption id="whole">Whole</figcaption></figure>',
			].join(''),
			[
				'figure figure: aria-labelledby is absent, it names the id of the title "Bare", bare-title',
				'figure other: aria-labelledby names other, it names the id of the title "Other", which has none',
				'figure whole: aria-labelledby names whole and the caption holds no title, it names the title',
			],
		],
		[
			'scanCaptions over the order of the parts',
			scanCaptions,
			[
				'<figure aria-labelledby="order"><figcaption><span id="order-title" class="d-block fw-semibold">Order parts</span>',
				'<span class="d-block text-body-secondary">First.</span><code class="text-body-secondary">fw-semibold</code>',
				'<span class="d-block text-body-secondary">Second.</span><output></output> loose </figcaption></figure>',
				'<figure aria-labelledby="empty"><figcaption></figcaption></figure><figure aria-labelledby="none"></figure>',
			].join(''),
			[
				'figure order: bare text "loose", a caption holds its title, badge, class list, and description alone',
				'figure order: the list stands after the description, the order is title, badge, list, description',
				'figure order: a second description "Second.", a caption holds one description',
				'figure order: output stands in the caption, a caption holds its title, badge, class list, and description alone',
				"figure order: the class list names fw-semibold, which the specimen does not hold, each name stands in the specimen's markup",
				'figure empty: the caption holds no title, a caption opens with one',
				'figure empty: the caption holds no description, every caption has one',
				'figure none: the figure holds no caption, a caption holds a title and a description',
			],
		],
		[
			'scanCaptions over the form of each part',
			scanCaptions,
			[
				'<figure aria-labelledby="form"><div class="btn-close" data-bs-target="#here"></div><figcaption>',
				'<span class="d-block"><span id="form-caption" class="fw-semibold">parts</span></span>',
				'<span class="badge text-bg-primary">Added</span>',
				'<code>btn-close btn-{color} btn-close-{color} data-bs-target="#there" data-bs-target="#here" data-bs-toggle</code>',
				'<span class="text-body-secondary">One <code>btn</code>. Two. Three. Four.</span></figcaption></figure>',
				'<figure aria-labelledby="long"><figcaption><span id="long-title" class="d-block fw-semibold">One two three four five six seven</span>',
				'<span class="d-block text-body-secondary">Long.</span></figcaption></figure>',
			].join(''),
			[
				'figure form: the title "parts" stands as span.d-block around span.fw-semibold, a title is span.d-block.fw-semibold',
				'figure form: the title "parts" has the id form-caption, its id ends in -title',
				'figure form: the title "parts" opens in lowercase, a title is in sentence case',
				'figure form: the badge stands as span.badge.text-bg-primary, a badge is span.badge.text-bg-secondary',
				'figure form: the badge reads "Added", a badge reads Veneer',
				'figure form: the class list "btn-close btn-{color} btn-close-{color} data-bs-target="#there" data-bs-target="#here" data-bs-toggle" stands as code, a class list is code.text-body-secondary',
				"figure form: the class list names btn-close-{color}, which the specimen does not hold, each name stands in the specimen's markup",
				'figure form: the class list names data-bs-target="#there", which the specimen does not hold, each name stands in the specimen\'s markup',
				"figure form: the class list names data-bs-toggle, which the specimen does not hold, each name stands in the specimen's markup",
				'figure form: the description stands as span.text-body-secondary, a description is span.d-block.text-body-secondary',
				'figure form: the description holds 4 sentences, a description holds one to three',
				'figure form: code "btn" stands as code, each code element carries text-body-secondary',
				'figure long: the title "One two three four five six seven" holds 7 words, a title holds one to six',
			],
		],
		[
			'scanReferenceTables',
			scanReferenceTables,
			[
				'<figure class="mb-0" aria-labelledby="events-title"><div><p>Scroll</p><div class="table-responsive"><table></table></div></div>',
				'<figcaption><span class="fw-semibold">Event names</span></figcaption></figure>',
				'<figure class="card" aria-labelledby="names-title"><div class="card-body"><dl class="row small mb-0">',
				'<dt class="col-sm-4 font-monospace"><code>edges</code></dt><dd class="col-12 col-md-8 text-body-secondary mb-0">Marks a link.</dd>',
				'<dt class="col-12 col-md-4 font-monospace text-break">target</dt><dd class="col-sm-8">Names a list.</dd></dl></div>',
				'<figcaption><span class="fw-semibold">Names in use</span></figcaption></figure>',
				'<figure class="card" aria-labelledby="ports-title"><div class="card-body"><table></table></div>',
				'<figcaption><span class="fw-semibold">Port arrivals</span></figcaption></figure>',
				'<figure class="card min-w-0" aria-labelledby="index-title"><div class="card-body">',
				'<p class="d-flex d-lg-none align-items-center gap-2 small text-body-secondary mb-2">Scroll</p>',
				'<div class="table-responsive"><table class="table table-sm align-middle mb-0"><tr><th>A</th><th>B</th><th>C</th></tr></table></div></div>',
				'<figcaption><span class="fw-semibold">Option index</span></figcaption></figure>',
				'<figure class="card" aria-labelledby="wide-title"><div class="card-body"><p>Scroll</p><p>Twice</p>',
				'<div class="table-responsive mb-2"><table class="table"><tr><th>A</th><th>B</th><th>C</th></tr></table></div></div>',
				'<figcaption><span class="fw-semibold">Event index</span></figcaption></figure>',
			].join(''),
			[
				'figure events-title: figure.mb-0 holds a reference table, a reference table takes the card form',
				'figure events-title: p stands in the body, the body is dl.row.small.mb-0 alone',
				'figure events-title: div.table-responsive stands in the body, the body is dl.row.small.mb-0 alone',
				'figure names-title: "edges" stands as dt.col-sm-4.font-monospace, the row is dt.col-12.col-md-4.font-monospace.text-break',
				'figure names-title: the name "edges" stands in code, a name stands as text with a Veneer badge after it at most',
				'figure names-title: "Marks a link." stands as dd.col-12.col-md-8.text-body-secondary.mb-0, the row is dd.col-12.col-md-8.text-body-secondary',
				'figure names-title: "Names a list." stands as dd.col-sm-8, the row is dd.col-12.col-md-8.text-body-secondary',
				'figure wide-title: figure.card holds a comparison table, the figure takes the card form with min-w-0',
				'figure wide-title: p stands before the table, one hint p.d-flex.d-lg-none.align-items-center.gap-2.small.text-body-secondary.mb-2 can stand there',
				'figure wide-title: p stands before the table, one hint p.d-flex.d-lg-none.align-items-center.gap-2.small.text-body-secondary.mb-2 can stand there',
				'figure wide-title: the table stands in div.table-responsive.mb-2, it stands in div.table-responsive',
				'figure wide-title: the table stands as table.table, a comparison table is table.table.table-sm.align-middle.mb-0',
			],
		],
		[
			'scanStructuralLabels',
			scanStructuralLabels,
			[
				'<p class="text-uppercase">istanbul</p>',
				'<p class="small fw-semibold text-uppercase font-monospace text-body-secondary mb-2">Order</p>',
				'<p class="small text-uppercase fw-semibold font-monospace text-body-secondary mb-3">Margin</p>',
				'<p class="small text-uppercase fw-semibold font-monospace text-body-secondary mb-2 mt-1">Pair</p>',
				'<template><div class="small text-uppercase fw-semibold font-monospace text-body-secondary px-2 mb-2">Tag</div></template>',
				'<table><tr><th class="small text-uppercase fw-semibold font-monospace text-body-secondary">Cell</th><th class="small text-uppercase fw-semibold font-monospace text-body-secondary mb-2">Wide</th></tr></table>',
				'<time><span class="small text-uppercase">Jan</span></time>',
			].join(''),
			[
				'p "Order": the classes stand as "small fw-semibold text-uppercase font-monospace text-body-secondary", the order is "small text-uppercase fw-semibold font-monospace text-body-secondary"',
				'p "Margin": mb-3 stands on the label and mb-3 follows its run, mb-2 or mb-0 follows it as the one margin class',
				'p "Pair": mb-2 and mt-1 stands on the label and mb-2 follows its run, mb-2 or mb-0 follows it as the one margin class',
				'div "Tag": div carries the label, a label is a p, a legend, a heading, a th, or a dt',
				'div "Tag": mb-2 stands on the label and px-2 follows its run, mb-2 or mb-0 follows it as the one margin class',
				'th "Wide": mb-2 stands on the label, a th or a dt takes no margin class',
			],
		],
		[
			'scanStyleAttributes',
			scanStyleAttributes,
			'<p style="color: red">Red</p><template><i style=""></i></template>',
			[
				'p "Red": style="color: red", no element carries a style attribute',
				'i: style="", no element carries a style attribute',
			],
		],
		[
			'scanMonthDates',
			scanMonthDates,
			[
				'<p>Booked on Oct 9, 2026, and in May 2027.</p><p>It may close in January at 2 marks.</p>',
				'<time><span>Jan</span> <span>14</span></time><div>On 8 October 2026 <b>14th of March</b></div>',
				'<button title="Due 3 Sept 2026">Pay</button>',
				'<time datetime="2027-01-14"><span>Jan</span> <span>14</span></time><time datetime="2027-01">January 2027</time>',
			].join(''),
			[
				'p "Booked on Oct 9, 2026, and in May 2027.": "Oct 9, 2026" in its text, a date reads YYYY-MM-DD',
				'p "Booked on Oct 9, 2026, and in May 2027.": "May 2027" in its text, a date reads YYYY-MM-DD',
				'time "Jan 14": "Jan 14" in its text, a date reads YYYY-MM-DD',
				'div "On 8 October 2026 14th of March": "8 October 2026" in its text, a date reads YYYY-MM-DD',
				'b "14th of March": "14th of March" in its text, a date reads YYYY-MM-DD',
				'button "Pay": "3 Sept 2026" in its title, a date reads YYYY-MM-DD',
			],
		],
		[
			'scanFieldHints',
			scanFieldHints,
			[
				'<select><option value="">Choose a port</option><option value="riga">Riga LV</option></select>',
				'<input placeholder="Choose a port"><input placeholder="Riga"><input placeholder="">',
				'<template><input placeholder="For example, Kiel"></template><textarea placeholder="Oslo"></textarea>',
				'<div role="option">Oslo</div>',
			].join(''),
			[
				'input: the hint "Riga" reads as a value, a hint of a list or a search names the act',
				'input: the hint "For example, Kiel" reads as a value, a hint of a list or a search names the act',
				'textarea: the hint "Oslo" reads as a value, a hint of a list or a search names the act',
			],
		],
		[
			'scanFieldLegends',
			scanFieldLegends,
			[
				'<fieldset><legend>Parcel</legend><div class="row g-3"></div></fieldset>',
				'<template><fieldset><legend>Pickup</legend><div class="row gx-3 gy-2"></div></fieldset></template>',
				'<fieldset><legend class="float-none">Delivery</legend><p></p></fieldset>',
				'<fieldset><legend class="mb-0">Route</legend><div class="row g-3"></div></fieldset>',
				'<fieldset><legend class="visually-hidden">Review</legend><div class="row g-3"></div></fieldset>',
				'<fieldset><legend>Company</legend><div class="row gx-3"></div></fieldset>',
				'<fieldset><legend>Booth</legend><div class="row g-0"></div></fieldset>',
				'<fieldset><legend>Arrival</legend><p></p></fieldset>',
			].join(''),
			[
				'legend "Parcel": adds its margin to the gutter of a row, write mb-0 on it',
				'legend "Pickup": adds its margin to the gutter of a row, write mb-0 on it',
				'legend "Delivery": carries float-none, leave its float',
			],
		],
	] as const)(
		'passes a fragment that holds the rule and names each planted departure through %s',
		(_name, scan, markup, findings) => {
			const groups = [{ sections: [section, ...targets] }]
			expect(collectDepartures(readSectionMarkup(groups, { planted: held }), scan)).toStrictEqual(
				[],
			)
			expect(collectDepartures(readSectionMarkup(groups, { planted: markup }), scan)).toStrictEqual(
				findings.map((finding) => `planted: ${finding}`),
			)
		},
	)

	it('names a lead of two sentences and a lead with no closing period, and passes a lead of one sentence', () => {
		const leads = [section.lead, 'A panel. It holds a list.', 'A panel that shows its parts']
		expect(
			leads.map((lead) =>
				collectDepartures(
					readSectionMarkup([{ sections: [{ ...section, lead }] }], { planted: held }),
					scanSectionLead,
				),
			),
		).toStrictEqual([
			[],
			['planted: lead "A panel. It holds a list.": 2 sentences, a lead is one sentence'],
			[
				'planted: lead "A panel that shows its parts": no closing period, a lead ends with a period',
			],
		])
	})

	it('names a badge in a section of each Veneer kind and passes it in each Bootstrap kind', () => {
		const kinds = ['bootstrap-class', 'veneer-engine', 'veneer-class', 'native'] as const
		expect(
			kinds.map((kind) =>
				collectDepartures(
					readSectionMarkup([{ sections: [{ ...section, kind }] }], { planted: held }),
					scanCaptions,
				),
			),
		).toStrictEqual([
			[],
			[],
			[
				'planted: figure parts-title: a badge stands in a section of the veneer-class kind, a section of a Veneer kind carries none',
			],
			[
				'planted: figure parts-title: a badge stands in a section of the native kind, a section of a Veneer kind carries none',
			],
		])
	})
})

describe('tip readers', () => {
	const stage = document.createElement('main')

	beforeEach(() => {
		document.body.append(stage)
	})

	afterEach(() => {
		stage.replaceChildren()
		stage.remove()
	})

	it('collects each panel with an id, an arriving one among them, and leaves out a panel shown at rest', () => {
		stage.innerHTML = '<div class="popover show" role="tooltip">A panel at rest</div>'
		expect(collectOpenTips()).toStrictEqual([])
		stage.innerHTML =
			'<div class="tooltip" id="tip-first">Arriving</div><div class="popover show" id="tip-second">Open</div>'
		expect(collectOpenTips()).toStrictEqual([...stage.children])
	})

	it('returns the panel that holds the words after it shows, and throws while a second panel stands', async () => {
		stage.innerHTML =
			'<div class="tooltip show" id="tip-berth">Berth 4 is free</div><div class="popover" id="tip-second">Leaving</div>'
		const [panel, second] = stage.children
		await expect(waitForTip('Berth 4')).rejects.toThrow('one tip shows Berth 4')
		second?.remove()
		panel?.classList.remove('show')
		setTimeout(() => panel?.classList.add('show'), 50)
		expect(await waitForTip('Berth 4')).toBe(panel)
		expect(panel?.classList.contains('show')).toBe(true)
	}, 30_000)

	it('resolves after the last panel leaves, and throws while one stands', async () => {
		stage.innerHTML = '<div class="tooltip" id="tip-standing">Standing</div>'
		await expect(waitForNoTip()).rejects.toThrow('no tip stands')
		setTimeout(() => stage.replaceChildren(), 50)
		await waitForNoTip()
		expect(stage.childElementCount).toBe(0)
	}, 30_000)

	it('passes a panel in the view and off its trigger, and reports an edge at the view, a covered trigger, and a page that scrolls sideways', () => {
		stage.innerHTML =
			'<button style="position: fixed; left: 100px; top: 100px; width: 80px; height: 40px">Berth</button><div style="position: fixed; left: 100px; top: 148px; width: 80px; height: 40px">Panel</div>'
		const trigger = requireValue(stage.querySelector('button'))
		const panel = requireValue(stage.querySelector('div'))
		expect(readTipFit(trigger, panel)).toStrictEqual({ inside: true, clear: true, still: true })
		panel.style.top = '120px'
		expect(readTipFit(trigger, panel)).toStrictEqual({ inside: true, clear: false, still: true })
		panel.style.top = '148px'
		panel.style.left = '4px'
		expect(readTipFit(trigger, panel)).toStrictEqual({ inside: false, clear: true, still: true })
		panel.style.left = '100px'
		stage.append(build('p', { text: 'Wide', attributes: { style: 'width: 300vw' } }))
		expect(readTipFit(trigger, panel)).toStrictEqual({ inside: true, clear: true, still: false })
	})

	it('opens a hovered and a pressed trigger, passes the panels that stand clear, and names the one that covers its trigger', async () => {
		const base = adoptSheet(bootstrap)
		stage.innerHTML = [
			['Hovered', 'tooltip'],
			['Pressed', 'popover'],
			['Covered', 'tooltip'],
		]
			.map(
				([name, toggle]) =>
					`<figure class="text-center py-5 m-5"><button type="button" class="btn btn-secondary" data-bs-toggle="${toggle}" data-bs-title="Berth 4 is free">${name}</button></figure>`,
			)
			.join('')
		const [hovered, pressed, covered] = stage.querySelectorAll('button')
		const tips = [
			createBootstrapTooltip(requireValue(hovered)),
			createBootstrapPopover(requireValue(pressed)),
			createBootstrapTooltip(requireValue(covered), {
				offset: [0, -20],
			}),
		]
		try {
			expect(
				await collectTipDepartures([requireValue(hovered), requireValue(pressed)]),
			).toStrictEqual([])
			expect(await collectTipDepartures([requireValue(covered)])).toStrictEqual([
				'Covered: {"inside":true,"clear":false,"still":true}',
			])
		} finally {
			for (const tip of tips) tip.dispose()
			base.release()
		}
	})

	it('collects the classes of the elements, of a template, and of data-bs-custom-class, and names no class that markup only mentions', () => {
		stage.innerHTML =
			'<button class="btn" data-bs-custom-class="popover-lg  text-center" data-bs-content="alert">Open</button><template><i class="chip"></i></template><code>badge</code>'
		expect([...collectShownClasses(stage)]).toStrictEqual([
			'btn',
			'popover-lg',
			'text-center',
			'chip',
		])
		// Control: a class one element drops leaves the reading.
		stage.querySelector('button')?.removeAttribute('data-bs-custom-class')
		expect([...collectShownClasses(stage)]).toStrictEqual(['btn', 'chip'])
	})
})

describe('contents drivers', () => {
	const viewport = { width: innerWidth, height: innerHeight }

	beforeEach(async () => {
		await stageMedia({ motion: false })
		await page.viewport(1280, 860)
		await buildShowcase()
	})

	afterEach(async () => {
		await parkPointer()
		await releaseMedia()
		await resetShowcase(viewport)
	})

	it('stages a closed drawer, an open drawer, and a standing panel, and answers no where no control reaches', async () => {
		await stageContents('phone', false)
		expect(readContents()).toMatchObject({ to: 'closed', focus: 'heading', backdrop: 'hidden' })
		expect(await driveContents('close-button')).toBe('no')
		expect(await driveContents('open')).toBe('yes')
		expect(readContents()).toMatchObject({ to: 'open', focus: 'panel', backdrop: 'shown' })
		await stageContents('rail', false)
		expect(readContents()).toMatchObject({ to: 'standing', focus: 'heading' })
		expect(await driveContents('open')).toBe('no')
		await expect(driveContents('paste')).rejects.toThrow('Value is required')
		await expect(stageContents('tablet', false)).rejects.toThrow('Value is required')
	}, 60_000)

	it('reads the rows a query leaves, a ring that a fill covers, and words out of their column', async () => {
		await stageContents('rail', false)
		const before = collectContentsRows()
		await typeContents('matched')
		expect(collectContentsRows()).not.toStrictEqual(before)
		expect(readContentsSearch(before)).toMatchObject({ rows: 'matches', view: 'first' })
		await driveContentsSearch('clear')
		expect(readContentsSearch(before)).toMatchObject({ rows: 'restored', after: 'empty' })
		await expect(driveContentsSearch('paste')).rejects.toThrow('Value is required')
		expect(await readContentsLook('current', 'focus')).toStrictEqual({
			surface: 'primary',
			ink: 'pill',
			ring: 'shown',
			place: 'indented',
		})
		// Control: a stock focus ring over the primary fill falls under 3:1, and an inline padding utility moves its words.
		const link = requireValue(document.querySelector('#contents-panel a[aria-current]'))
		const planted = adoptSheet(
			'[data-vn-tree] > [role="treeitem"]:focus-visible { box-shadow: inset 0 0 0 var(--bs-focus-ring-width) var(--bs-focus-ring-color); }',
		)
		link.classList.add('ps-5')
		try {
			expect(await readContentsLook('current', 'focus')).toMatchObject({
				ring: 'covered',
				place: 'off',
			})
		} finally {
			planted.release()
			link.classList.remove('ps-5')
		}
	}, 60_000)

	it.each([
		['0.75rem', 'centered'],
		['0.5rem', 'off'],
	])(
		'reads the caret of a closed and an open group with a gap of %s as %s',
		async (gap, place) => {
			await stageContents('rail', false)
			const planted = adoptSheet(`[data-vn-tree] { --vn-caret-gap: ${gap}; }`)
			try {
				expect(await readContentsLook('group', 'rest')).toMatchObject({ place })
				expect(await readContentsLook('opened', 'rest')).toMatchObject({ place })
			} finally {
				planted.release()
			}
		},
		60_000,
	)
})

describe('readSidebar', () => {
	it('names the state, the panel, the current link, the focus, and the open groups that the attributes of a figure tell', () => {
		const base = adoptSheet(bootstrap)
		const stage = render(`<div>${requireValue(FRAGMENTS.sidebars)}</div>`)
		try {
			const [application, settings, rail] = Object.values(SIDEBAR_FIGURES).map((id) =>
				requireValue(document.getElementById(id)),
			)
			const figure = requireValue(application)
			const account = requireValue(figure.querySelector('.dropup > button'))
			const panel = requireValue(figure.querySelector('.offcanvas-lg'))
			expect(readSidebar(figure)).toMatchObject({
				to: 'rest',
				focus: 'page',
				line: '',
				groups: 1,
			})
			expect(readSidebar(figure).current).toContain('Parcels')
			panel.classList.add('show')
			expect(readSidebar(figure)).toMatchObject({ to: 'open', panel: 'open' })
			account.setAttribute('aria-expanded', 'true')
			expect(readSidebar(figure).to).toBe('account')
			expect(readSidebar(requireValue(settings))).toMatchObject({ to: 'rest', current: 'Profile' })
			const toggle = requireValue(rail?.querySelector('button'))
			toggle.setAttribute('aria-expanded', 'false')
			toggle.focus()
			expect(readSidebar(requireValue(rail))).toMatchObject({
				to: 'folded',
				panel: 'standing',
				focus: 'toggle',
			})
		} finally {
			stage.remove()
			base.release()
		}
	})
})

describe('sendSidebar', () => {
	it('presses a control that the pointer reaches, reports a covered or an absent one, and restSidebar presses the fold back', async () => {
		const stage = render(
			'<div><figure><ul class="nav"></ul><button type="button" data-navbar-rail-toggle aria-expanded="true">Fold</button><div style="position:relative"><button type="button" class="btn-close">Close</button><p style="position:absolute;inset:0;margin:0">Cover</p></div></figure></div>',
		)
		const figure = requireValue(stage.querySelector('figure'))
		const toggle = requireValue(figure.querySelector('[data-navbar-rail-toggle]'))
		toggle.addEventListener('click', () =>
			toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true')),
		)
		const width = innerWidth
		const height = innerHeight
		try {
			expect(await sendSidebar(figure, 'toggle')).toBe(true)
			expect(readSidebar(figure).to).toBe('folded')
			expect(await sendSidebar(figure, 'close')).toBe(false)
			expect(await sendSidebar(figure, 'account')).toBe(false)
			await restSidebar(figure, 'phone')
			expect(await startSidebar(figure, ['toggle', 'close'])).toBe(false)
			expect(readSidebar(figure)).toMatchObject({ to: 'folded', focus: 'toggle' })
			await restSidebar(figure, 'phone')
			expect(readSidebar(figure).to).toBe('rest')
			expect(innerWidth).toBe(SIDEBAR_WIDTHS.phone)
			expect(await sendSidebar(figure, 'narrow')).toBe(false)
		} finally {
			stage.remove()
			await page.viewport(width, height)
		}
	})
})

describe('isolateElement', () => {
	it('removes each hidden part apart from the element and keeps the parts that hold it or stand inside it', () => {
		const stage = render(
			'<div><section hidden id="apart"></section><section hidden id="around"><p id="shown"><span hidden id="inside"></span></p></section><p id="beside"></p></div>',
		)
		try {
			isolateElement(requireValue(stage.querySelector('#shown')))
			expect([...stage.querySelectorAll('[id]')].map(({ id }) => id)).toStrictEqual([
				'around',
				'shown',
				'inside',
				'beside',
			])
		} finally {
			stage.remove()
		}
	})
})

describe('host option readers', () => {
	it('reads the options of a host beside the elements a probe names, and leaves the page as it was', () => {
		const before = document.body.childElementCount
		expect(
			capture.readHostOptions(
				(host) => ({
					part: document.getElementById(host.getAttribute('data-part') ?? '')?.tagName,
				}),
				{ 'data-part': 'probe-part' },
			),
		).toStrictEqual({ part: 'P' })
		expect(capture.readHostOptions(undefined, { 'data-part': 'probe-part' })).toStrictEqual({})
		expect(document.body.childElementCount).toBe(before)
		const intake = [{}, { 'data-vn-limit-count': '2' }].map((attributes) =>
			capture.readHostOptions(capture.readIntakeOptions, attributes),
		)
		expect(intake).toStrictEqual([{}, { limit: { count: 2 } }])
	})
})

describe('page readers', () => {
	it('names a shared role and name once, skips the cells of a table, and names a control past the edge unless its region scrolls', () => {
		const root = render(
			[
				'<div style="width: 400px">',
				'<a href="#a">Intake</a><a href="#b">Intake</a><a href="#c">Intake</a><a href="#d">Lessons</a>',
				'<table><tbody><tr><td>Baltic</td><td>Baltic</td></tr></tbody></table>',
				'<button type="button" style="margin-left: 390px">Compose</button>',
				'<div style="overflow-x: auto"><button type="button" style="margin-left: 390px">Open</button></div>',
				'</div>',
			].join(''),
		)
		try {
			expect(collectRepeatedNames(root)).toStrictEqual(['link "Intake"'])
			expect(collectSpills(requireValue(root.firstElementChild))).toStrictEqual(['Compose'])
		} finally {
			root.remove()
		}
	})

	it('reads the word, the icon, and the role of a badge, and refuses a badge with no hidden icon', () => {
		const icon = '<svg class="bi bi-dash" aria-hidden="true"></svg>'
		const root = render(
			[
				'<p style="background: white; color: black">',
				`<span class="badge text-secondary-emphasis">${icon}No change</span>`,
				`<span class="badge text-danger-emphasis" style="color: #ddd">${icon}Up 3</span>`,
				'<span class="badge text-success-emphasis">Up 4%</span>',
				'</p>',
			].join(''),
		)
		try {
			const [held, rose, bare] = [...root.querySelectorAll('.badge')]
			expect(readTrend(requireValue(held))).toStrictEqual({
				word: 'No change',
				icon: 'dash',
				role: 'secondary',
				readable: 'yes',
			})
			expect(readTrend(requireValue(rose))).toMatchObject({
				word: 'Up',
				role: 'danger',
				readable: 'no',
			})
			expect(() => readTrend(requireValue(bare))).toThrow('Value is required')
		} finally {
			root.remove()
		}
	})
})

describe('editing helpers', () => {
	it('selects a stretch across the nodes of a text, a caret at one place, and the line of an empty block, and refuses a place past the text', () => {
		const root = render('<p>Late <b>load</b></p><p><br></p>')
		try {
			selectText(root, 3, 7)
			expect(String(document.getSelection())).toBe('e lo')
			selectText(root, 5, 9)
			expect(document.getSelection()?.anchorNode?.parentElement?.localName).toBe('b')
			selectText(root, 9, 9)
			expect([
				document.getSelection()?.isCollapsed,
				document.getSelection()?.focusOffset,
			]).toStrictEqual([true, 4])
			selectText(requireValue(root.lastElementChild), 0, 0)
			expect(document.getSelection()?.anchorNode).toBe(root.lastElementChild)
			expect(() => selectText(root, 3, 40)).toThrow('Value is required')
		} finally {
			root.remove()
		}
	})

	it('reads the marks of a text and the state of each block, a nested one counted', () => {
		const root = render('<p>Late <b>load</b></p><blockquote><p>Seal</p></blockquote>')
		try {
			expect(readMarks(root, 'b')).toBe('.....####....')
			expect(readFormat(root, 'bold')).toBe('.....####....')
			expect(readFormat(root, 'quote')).toBe('. Late load\n# Seal\n1')
		} finally {
			root.remove()
		}
	})

	it('reports an applied format, a refusal, and the markup that no rule accounts for', async () => {
		const root = render(
			'<div role="toolbar"><button command="--quote" commandfor="note" aria-pressed="false">Quote</button><button command="--undo" commandfor="note">Undo</button></div><div contenteditable="true"></div>',
		)
		const subject = { command: 'quote', selection: 'word', context: 'plain', lines: 'one' }
		const undo = ['undo', ''] as const
		const presses: ReadonlyArray<Readonly<Record<string, readonly [string, string]>>> = [
			{ Quote: ['formatBlock', 'blockquote'], Undo: undo },
			{ Quote: ['copy', ''] },
			{ Quote: ['insertText', 'Late'], Undo: undo },
		]
		try {
			const cases: MatrixCase[] = []
			for (const press of presses)
				cases.push(
					await driveFormat(root, subject, (button) => {
						const [name, value] = requireValue(press[button.textContent ?? ''])
						document.execCommand(name, false, value)
					}),
				)
			expect(cases.map(({ observed }) => observed)).toStrictEqual([
				{ does: 'apply', undo: 'exact', button: 'off' },
				{ does: 'refuse', undo: 'nothing', button: 'off' },
				{ does: '<p>Before</p><p>Seal theLate</p><p>After</p>', undo: 'exact', button: 'off' },
			])
			expect(cases[0]?.subject).toBe(subject)
		} finally {
			root.remove()
		}
	})

	it('builds a node of the law in each parent, and names each result of a law by what stands around its word', () => {
		expect([
			buildLaw('heading', 'paragraph').innerHTML,
			buildLaw('same', 'mark').innerHTML,
			buildLaw('same', 'link').querySelectorAll('a[href] > a[href]').length,
		]).toStrictEqual([
			'<p>Tug <h3>Seal</h3> out</p>',
			'<p><strong>Tug <strong>Seal</strong> out</strong></p>',
			1,
		])
		expect(() => buildLaw('paragraph', 'aside')).toThrow('Value is required')
		expect(() => buildLaw('aside', 'paragraph')).toThrow('Value is required')
		for (const [node, parent, markup, becomes] of [
			['heading', 'paragraph', '<p>Tug <h3>Seal</h3> out</p>', 'keep'],
			['heading', 'paragraph', '<p>Tug</p><h3>Seal</h3><p>out</p>', 'lift'],
			['heading', 'paragraph', '<p>Tug Seal out</p>', 'unwrap'],
			['heading', 'paragraph', '<p>Tug</p><p>Seal</p><p>out</p>', 'wrap'],
			['heading', 'paragraph', '<p>Tug out</p>', 'drop'],
			['synonym', 'paragraph', '<p>Tug <em>Seal</em> out</p>', 'rename'],
			['same', 'mark', '<p><strong>Tug Seal out</strong></p>', 'unwrap'],
		] as const) {
			const root = parseDraft('')
			// A parser moves a block out of a paragraph, so a document builds the case that keeps one there.
			root.append(...(becomes === 'keep' ? buildLaw(node, parent) : parseDraft(markup)).childNodes)
			expect(readLaw(root, node, parent)).toBe(becomes)
		}
		expect(Object.keys(LAW_NODES)).toContain('same')
		expect(Object.keys(LAW_PARENTS)).toContain('region')
	})

	it('returns the block of each context of a list, a code, and a link command', () => {
		expect([
			resolveEditContext('ordered', 'same').join(''),
			resolveEditContext('ordered', 'other').join(''),
			resolveEditContext('list', 'part').join(''),
			resolveEditContext('code', 'same').join(''),
			resolveEditContext('link', 'coded').join(''),
			resolveEditContext('unlink', 'same').join(''),
			resolveEditContext('link', 'heading').join(''),
			resolveEditContext('ordered', 'mixed').join(''),
			resolveEditContext('list', 'blocked').join(''),
			resolveEditContext('link', 'split').join(''),
		]).toStrictEqual([
			'<ol><li></li></ol>',
			'<ul><li></li></ul>',
			'<ul><li></li></ul>',
			'<p><code></code></p>',
			'<p><code></code></p>',
			'<p><a href="https://example.org/"></a></p>',
			'<h4></h4>',
			'<ul><li></li></ul>',
			'<p></p>',
			'<p></p>',
		])
		expect(() => resolveEditContext('link', 'aside')).toThrow('Value is required')
	})

	it('draws the same document from the same seed, below its limit and of every block', () => {
		const draws = [...Array(400).keys()].map((seed) => computePick(seed, 8))
		expect(new Set(draws).size).toBe(8)
		expect(Math.max(...draws)).toBe(7)
		expect(buildDraft(4)).toBe(buildDraft(4))
		const text = [...Array(80).keys()].map((seed) => buildDraft(seed)).join('')
		for (const part of ['<p>', '<h2>', '<ul>', '<ol>', '<blockquote>', '<pre>', ...DRAFT_LINES])
			expect(text).toContain(part)
		const others = [...Array(80).keys()].map((seed) => buildDraft(seed, 11)).join('')
		for (const part of ['<ol start="3">', 'class="language-ts"', '</p><p>'])
			expect([text, others].map((entry) => entry.includes(part))).toStrictEqual([
				part === '</p><p>',
				true,
			])
	})

	it('changes a range of a parsed document, and reads what holds a text or an empty region', () => {
		expect(driveRange('<p>Late <b>load</b></p>', 5, 7, (range) => range.deleteContents())).toBe(
			'<p>Late <b>ad</b></p>',
		)
		expect([
			readHolds(parseDraft('<p>Late <b>load</b></p>'), 'b'),
			readHolds(parseDraft('<ul><li><br></li></ul>'), 'ul > li'),
			readHolds(parseDraft('<p><br></p>'), 'ul > li'),
		]).toStrictEqual(['.....####', '#', '.'])
	})

	it('renders an editor with its parts, and drives a command, its refusal, and a document whose Undo another writer took', async () => {
		const { root, editor, region, control, form, press } = renderEditor('<p>Seal</p>')
		try {
			expect([region.innerHTML, control.form === form, press('--list').value]).toStrictEqual([
				'<p>Seal</p>',
				true,
				'',
			])
			expect(() => press('--aside')).toThrow('Value is required')
			const subject = { command: 'list', selection: 'two', context: 'plain' }
			const cases = [
				await driveEdit(editor.element, subject),
				await driveEdit(editor.element, { ...subject, context: 'fence' }),
			]
			expect(cases).toStrictEqual([
				{ subject, observed: { does: 'apply', undo: 'exact', button: 'off' } },
				{
					subject: { ...subject, context: 'fence' },
					observed: { does: 'refuse', undo: 'nothing', button: 'rests' },
				},
			])
			expect(await driveCommand(editor, '--ordered', '<p>Seal</p>', 2)).toStrictEqual({
				button: 'off',
				after: '<ol><li>Seal</li></ol>',
				undo: 'exact',
			})
			expect(await driveCommand(editor, '--unlink', '<p>Seal</p>', 0, 4)).toStrictEqual({
				button: 'rests',
				after: '<p>Seal</p>',
				undo: 'nothing',
			})
			const seed = [...Array(40).keys()].find((entry) => driveDraft(editor, entry).ran) ?? 0
			expect(driveDraft(editor, seed).faults).toStrictEqual([])
			// Control: a listener that changes the text after the command breaks a promise of the walk.
			editor.element.addEventListener(VENEER_EDITOR_EVENTS.change, () => region.append('Late'), {
				once: true,
			})
			expect(driveDraft(editor, seed).faults.join()).toContain(' text ')
			expect(await driveKeys(editor, '<ul><li>Seal</li></ul>', [0, 0, 2], '{Enter}')).toStrictEqual(
				{ after: '<ul><li>Se</li><li>al</li></ul>', undo: 'exact' },
			)
			expect(
				await driveKeys(editor, '<p>Seal</p>', [0, undefined, 0], '{ArrowRight}'),
			).toStrictEqual({ after: '<p>Seal</p>', undo: 'exact' })
			expect(await driveWalk(editor, 27, 12)).toStrictEqual([])
			// Control: a listener that puts a box into the text breaks two promises of the walk.
			editor.element.addEventListener(
				VENEER_EDITOR_EVENTS.change,
				() => region.append(document.createElement('input')),
				{ once: true },
			)
			expect((await driveWalk(editor, 27, 12))[0]).toContain('27 box')
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('opens the prompt of an editor over a word and in a link, and names each form and prompt that a table rules on', async () => {
		for (const [linked, address] of [
			[false, ''],
			[true, 'https://example.org/'],
		] as const) {
			const { root, scope, region, opener, field, read } = await openPrompt(linked)
			try {
				expect([field().value, read(), region.textContent, opener.id]).toStrictEqual([
					address,
					'clean',
					'Read the plan now',
					'edit-prompt',
				])
			} finally {
				scope.destroy()
				root.remove()
				document.querySelector('.popover')?.remove()
			}
		}
		expect(Object.keys(EDIT_FORMS)).toStrictEqual([
			'required',
			'free',
			'failed',
			'marked',
			'repaired',
			'reset',
			'locked',
		])
		expect(Object.keys(EDIT_PROMPTS)).toStrictEqual([
			'selection',
			'caret',
			'closed',
			'command',
			'link',
			'destroyed',
		])
	})

	it('hands the text of a clipboard to a paste listener, and reports a paste that no listener took', () => {
		const region = render('<p>Seal</p>')
		const texts: string[] = []
		try {
			expect(pasteText(region, 'Late\nload')).toBe(true)
			region.addEventListener('paste', (event) => {
				event.preventDefault()
				texts.push(event.clipboardData?.getData('text/plain') ?? '')
			})
			expect(pasteText(region, 'Late\nload')).toBe(false)
			expect(pasteMarkup(region, '<p>Late</p>', 'Late')).toBe(false)
			expect(texts).toStrictEqual(['Late\nload', 'Late'])
		} finally {
			region.remove()
		}
	})

	it('brings an editor into each mode, and opens the prompt of its Link button', () => {
		for (const enter of Object.values(EDIT_MODES)) {
			const { root, editor, region, press } = renderEditor('<p>Seal</p>')
			try {
				region.focus()
				selectText(region, 0, 4)
				enter(editor)
				expect(editor.apply('--bold', press('--bold'))).toBe(enter === EDIT_MODES['open'])
			} finally {
				editor.destroy()
				root.remove()
			}
		}
		const prompt = parseDraft(EDITOR_PROMPT)
		const names = [...prompt.querySelectorAll('[data-vn-popover]')].map((part) =>
			part.getAttribute('data-vn-popover'),
		)
		expect(names).toStrictEqual(['edit-prompt', 'edit-prompt'])
		expect(Object.keys(EDIT_ADDRESSES)).toStrictEqual([
			'web',
			'mail',
			'phone',
			'place',
			'path',
			'script',
			'document',
			'split',
			'other',
			'blank',
			'absent',
		])
	})
})

describe('Vue fixtures', () => {
	it('mounts a component, records the errors of Vue and of the page, and stops both at the unmount', async () => {
		const failed = shallowRef(false)
		const before = readResidue()
		const { root, composed, errors, unmount } = mountVue(
			() => 'Berth 7',
			(name) => {
				if (failed.value) throw new Error('No berth is free')
				return h('p', name)
			},
		)
		try {
			expect([root.innerHTML, composed, root.isConnected]).toStrictEqual([
				'<p>Berth 7</p>',
				'Berth 7',
				true,
			])
			expect(readResidue()).toStrictEqual([...before, 'main'])
			reportError(new Error('The crane stops'))
			failed.value = true
			await nextTick()
			expect(describeVueErrors(errors).split('\n')).toStrictEqual([
				'Error: The crane stops',
				'Error: No berth is free',
			])
		} finally {
			unmount()
		}
		expect(readResidue()).toStrictEqual(before)
		expect(() =>
			mountVue(
				() => {
					throw new Error('No crane is free')
				},
				() => null,
			),
		).toThrow('No crane is free')
		expect(readResidue()).toStrictEqual(before)
	})

	it('shows and hides a component in a KeepAlive without another setup', async () => {
		const shown = shallowRef(true)
		const setups = createRecorder<readonly []>()
		const { root, unmount } = mountVue(
			() => setups.handler(),
			() => h('p', 'Berth 7'),
			() => shown.value,
		)
		try {
			for (const count of [0, 1]) {
				shown.value = count === 1
				await nextTick()
				expect(root.querySelectorAll('p')).toHaveLength(count)
			}
			expect(setups.count).toBe(1)
		} finally {
			unmount()
		}
	})

	it('reads each attribute, child, and style that an open modal leaves on the document', () => {
		const before = readResidue()
		const { element } = buildModal()
		document.body.append(element)
		const modal = createBootstrapModal(element)
		try {
			modal.show()
			const added = readResidue().filter((line) => !before.includes(line))
			expect(added).toStrictEqual([
				'body class="modal-open"',
				expect.stringMatching(/^body style="overflow: hidden;/u),
				'div.modal.show',
				'div.modal-backdrop.show',
			])
		} finally {
			modal.dispose()
			element.remove()
		}
		expect(readResidue()).toStrictEqual(before)
	})

	it('builds every order of a walk one time, applies each event, and walks one with no fault', async () => {
		const orders = buildVueOrders(2)
		expect(orders).toHaveLength(49)
		expect(new Set(orders.map((order) => order.join())).size).toBe(49)
		const state = { present: false, key: 0, shown: false, count: 0 }
		for (const event of ['appear', 'activate', 'replace', 'render', 'flush'] as const)
			VUE_WALK_ACTS[event](state)
		expect(state).toStrictEqual({ present: true, key: 1, shown: true, count: 1 })
		VUE_WALK_ACTS.leave(state)
		VUE_WALK_ACTS.deactivate(state)
		expect(state).toStrictEqual({ present: false, key: 1, shown: false, count: 1 })
		expect(await walkVueHost(['leave', 'appear', 'replace', 'flush'])).toStrictEqual([])
	})

	it('builds the nodes of a markup with its host, its changing text, and the content of a template', () => {
		const source = document.createElement('template')
		source.innerHTML =
			'<div class="alert" hidden><p>Berth</p><template><b>Seal</b></template><input value="7"></div>'
		const marks = { host: '.alert', text: 'p' }
		const { root, composed, errors, unmount } = mountVue(
			() => useTemplateRef<HTMLElement>('host'),
			() => buildVueNodes(source.content, marks, 3),
		)
		try {
			expect(composed.value).toBe(root.firstElementChild)
			expect(root.innerHTML).toBe(source.innerHTML.replace('Berth', 'Berth 3'))
			expect(root.querySelector('template')?.content.textContent).toBe('Seal')
			const lines = readVuePage(root, 'p')
			expect(lines.slice(0, 3)).toStrictEqual(['<div class="alert" hidden="">', '<p>', '</p>'])
			expect(lines).toContain('7')
			expect(errors.calls).toStrictEqual([])
		} finally {
			unmount()
		}
	})

	it('reads the page before the engine, after its act, and after a render, and rejects with the error of a failed construction', async () => {
		const reading = await driveVueEngine({
			name: 'createBootstrapButton',
			markup: () => takeMarkup(document.body.appendChild(buildButton().element)),
			host: '#button',
			text: '#button span',
			create: (element: HTMLElement) => createBootstrapButton(element),
			act: (button) => button.toggle(),
			settled: (button) => button.isActive(),
		})
		expect(reading.kept).toStrictEqual(reading.written)
		expect(reading.siblings).toStrictEqual([])
		expect(reading.written.join()).toContain('aria-pressed="true"')
		expect(reading.authored.join()).toContain('aria-pressed="false"')
		expect([reading.same, reading.ended, reading.text]).toStrictEqual([
			true,
			true,
			'Render 1 Toggle 1',
		])
		expect([reading.residue, reading.errors]).toStrictEqual([[], []])
		const failing = buildVueEngine({
			name: 'createBootstrapButton',
			markup: () => buildButton().markup,
			host: '#button',
			text: '#button span',
			create: (element: HTMLElement) => {
				if (element.id === 'button') throw new Error('No berth is free')
				return createBootstrapButton(element)
			},
			settled: (button) => button.isActive(),
		})
		expect(failing.name).toBe('createBootstrapButton')
		await expect(failing.execute()).rejects.toThrow('No berth is free')
	})

	it('reads the markup around the teardown of an engine, the values, and the events that the teardown fires', async () => {
		const release = await buildVueEngine({
			name: 'a teardown that writes and fires',
			markup: () => '<input value="Kiel">',
			host: 'input',
			text: 'input',
			settled: (engine) => !engine.destroyed,
			create: (element: HTMLInputElement) =>
				buildComponentLifetime(element, () => {
					element.value = 'Tallinn'
					element.className = 'left'
					element.dispatchEvent(new Event('change.vn.mode'))
				}),
			act: ({ element }) => element.classList.add('written'),
		}).release()
		expect(release).toStrictEqual({
			authored: '<input value="Kiel">',
			written: '<input value="Kiel" class="written">',
			left: '<input value="Kiel" class="left">',
			values: [['Kiel'], ['Tallinn']],
			heard: ['change.vn.mode'],
		})
	})

	it('hands a press of a command and of a key to the engine that owns it', async () => {
		const root = render(
			'<ol><li draggable="true" tabindex="0">Kiel</li><li>Tallinn</li></ol><button command="--next">Next</button>',
		)
		const presses = createRecorder<readonly [Event]>()
		root.querySelector('button')?.addEventListener('click', presses.handler)
		const drag = createVeneerDrag(requireValue(root.querySelector('ol')))
		try {
			await pressCommand(drag, '--next')
			expect(presses.count).toBe(1)
			pressDrag(drag)
			expect(drag.element.textContent).toBe('TallinnKiel')
		} finally {
			drag.destroy()
			root.remove()
		}
	})

	it('names whose write each driver leaves, and refuses an engine that writes nothing', async () => {
		const modal = await driveVueModal(
			(count) => h('div', { ref: 'host', class: count > 0 ? 'modal wide' : 'modal' }),
			(element) => String(element.classList.contains('show')),
		)
		const wrapper = await driveVueModal(
			() => h('div', [h('div', { ref: 'host', class: 'modal' })]),
			(element) => element.className,
			'.absent',
		)
		expect([modal, wrapper]).toStrictEqual(['vue', 'engine'])
		expect([
			await driveVueMeter(() => h('meter', { 'data-vn-password-meter': '' })),
			await driveVueCombobox((count) => ({ children: `Ports ${count}` })),
			await driveVueEditor(() => ({})),
			await driveVueForm(() => h('input', { name: 'title' })),
			await driveVueForm(
				(count) => h('input', { name: 'title', value: `Draft ${count}` }),
				'Draft 1',
			),
			await driveVueDrag('prevented'),
			await driveVueDrag('default'),
			await driveVueAlert('prevented'),
			await driveVueAlert('default'),
			await driveVueScope((count) => ({ class: { wide: count > 0 } }), '.wide'),
			await driveVueScope(() => ({ class: 'narrow' }), '.wide'),
			await driveVueTableRows('insert', true),
		]).toStrictEqual([
			...['both', 'vue', 'both', 'both', 'vue'],
			...['both', 'engine', 'both', 'engine', 'both'],
			...['vue', 'both'],
		])
		await expect(
			driveVueBinding({
				view: () => h('button', { ref: 'host' }),
				create: (element: HTMLElement) => createBootstrapButton(element),
				read: () => 'nothing',
			}),
		).rejects.toThrow('the engine writes')
	})

	it('renders a floater fixture, drives mouse, pen, and touch drags, and reads its live state', async () => {
		const fixture = renderFloaterFixture({ place: 'bottom-end', free: true })
		const grip = requireValue(fixture.grip)
		const floater = createVeneerFloater(fixture.host)
		try {
			expect(readFloaterState(floater, 'bottom-end')).toBe('authored')
			const moved = await dragFloaterPointer(grip, 'mouse', -80, -40, { release: false })
			expect(moved.pointerId).toBeGreaterThanOrEqual(0)
			expect(readFloaterState(floater, 'bottom-end')).toBe('captured')
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				x: moved.end.x,
				y: moved.end.y,
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			expect(readFloaterState(floater, 'bottom-end')).toBe('placed')
			await dragFloaterPointer(grip, 'pen', -20, 0)
			await dragFloaterPointer(grip, 'touch', 20, 0)
			floater.destroy()
			expect(readFloaterState(floater, 'bottom-end')).toBe('destroyed')
		} finally {
			floater.destroy()
			fixture.cleanup()
		}
	})

	it('builds interval fixtures, computes logical coordinates, dispatches real mouse and touch input, and probes a return to an iframe page', async () => {
		expect(computeIntervalX(400, 0, 'ltr')).toBe(8)
		expect(computeIntervalX(400, 100, 'ltr')).toBe(392)
		expect(computeIntervalX(400, 0, 'rtl')).toBe(392)
		expect(computeIntervalX(400, 100, 'rtl')).toBe(8)
		const { root, form, low, high } = renderIntervalFixture({
			min: 0,
			max: 100,
			low: 20,
			high: 80,
			gap: 10,
			form: true,
		})
		try {
			expect(form).not.toBeUndefined()
			expect([low.value, high.value]).toStrictEqual(['20', '80'])
			const box = high.getBoundingClientRect()
			const y = box.height / 2
			await pressIntervalMouse(high, { x: computeIntervalX(box.width, 70, 'ltr'), y })
			expect(Number(high.value)).toBeGreaterThanOrEqual(65)
			expect(Number(high.value)).toBeLessThanOrEqual(75)
			await dragIntervalMouse(
				high,
				{ x: computeIntervalX(box.width, 70, 'ltr'), y },
				{ x: computeIntervalX(box.width, 90, 'ltr'), y },
				4,
			)
			expect(Number(high.value)).toBeGreaterThanOrEqual(85)
			await pressIntervalTouch(high, { x: computeIntervalX(box.width, 60, 'ltr'), y })
			expect(Number(high.value)).toBeGreaterThanOrEqual(55)
			expect(Number(high.value)).toBeLessThanOrEqual(65)
			const probe = await probeIntervalReload()
			expect(probe.events).toContain('pageshow')
			expect(await driveIntervalSettlement('boot')).toStrictEqual({
				held: 'high-holds',
				event: 'nothing',
			})
		} finally {
			root.remove()
		}
	})

	it('observes script blob URLs, checks revocation, probes opaque-origin blobs, and lists specimen globals', async () => {
		const watch = observeScriptBlobs(document.head)
		const url = URL.createObjectURL(new Blob([''], { type: 'text/javascript' }))
		const script = document.createElement('script')
		script.type = 'module'
		script.src = url
		try {
			document.head.append(script)
			await waitForFrame()
			expect(watch.urls).toContain(url)
			expect(await isBlobRevoked(url)).toBe(false)
			URL.revokeObjectURL(url)
			expect(await isBlobRevoked(url)).toBe(true)
		} finally {
			watch.destroy()
			script.remove()
			URL.revokeObjectURL(url)
		}
		const clean = await probeOpaqueBlobScript('const port = 1')
		expect([clean.origin, clean.settled]).toStrictEqual(['null', 'error'])
		const broken = await probeOpaqueBlobScript('const port = 1\nconst port = 2')
		expect([broken.origin, broken.settled, broken.line]).toStrictEqual(['null', 'syntax', 2])
		expect(
			collectSpecimenGlobals({
				imports: {},
				parts: {
					sample: {
						text: 'function sample() { return window.innerWidth + location.protocol }',
						uses: [],
					},
				},
				classes: {},
			}),
		).toStrictEqual(['location', 'window'])
	})

	it('reads Sign in password hosts, accessible descriptions, and input room beside the reveal button', () => {
		const root = render(`
			<div>
				<div id="host-one" data-vn-password>
					<input id="pw-one" name="password" type="password" aria-describedby="desc-one missing-id" value="1234">
					<button type="button" commandfor="host-one" command="--reveal" aria-label="Show password">Show</button>
					<span id="caps-one" data-vn-password-caps hidden>Caps Lock is on</span>
				</div>
				<input id="pw-two" name="confirm" type="password">
				<span id="desc-one">Enter a value.</span>
			</div>
		`)
		try {
			const first = requireValue(root.querySelector<HTMLInputElement>('#pw-one'))
			expect(readAccessPasswords(root)).toStrictEqual([
				{ id: 'pw-one', type: 'password', host: true, reveal: true, caps: true },
				{ id: 'pw-two', type: 'password', host: false, reveal: false, caps: false },
			])
			expect(readFieldDescription(first)).toStrictEqual({
				ids: ['desc-one', 'missing-id'],
				texts: ['Enter a value.'],
			})
			const room = readPasswordRoom(first)
			expect(room.width).toBeGreaterThan(0)
			expect(room.buttonWidth).toBeGreaterThan(0)
			expect(room.fits).toBe(true)
			expect(room.pageOverflow).toBeLessThanOrEqual(0)
		} finally {
			root.remove()
		}
	})

	it('drives Confirm matrix subjects for kept paint, kept output, guarded close, and guarded host press', async () => {
		expect(
			await driveConfirmPaint({ kept: 'off', variant: 'body', edited: false, ending: 'escape' }),
		).toStrictEqual({ 'armed-paint': 'untouched', 'after-paint': 'untouched' })
		expect(
			await driveConfirmOutput({
				kept: 'off',
				output: 'one',
				toned: 'ancestor',
				wording: 'sentence',
				written: false,
				ending: 'press',
			}),
		).toStrictEqual({
			'output-armed': 'untouched',
			'tone-armed': 'untouched',
			'output-after': 'untouched',
			'tone-after': 'untouched',
		})
		expect(
			await driveConfirmGuard({
				guarded: 'off',
				surface: 'modal',
				route: 'hide',
				host: 'resting',
				verdict: 'accepts',
			}),
		).toStrictEqual({ closes: 'yes', 'host-after': 'resting' })
		expect(
			await driveConfirmPress({
				from: 'resting',
				surface: 'offcanvas',
				'press-kind': 'script',
				peers: 'one',
				verdict: 'declines',
			}),
		).toStrictEqual({ 'press-closes': 'yes', 'press-host': 'resting' })
	})
})

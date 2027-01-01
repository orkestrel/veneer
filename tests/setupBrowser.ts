import type {
	CaptureCase,
	CaptureMeta,
	CaptureProvided,
	CaptureRules,
	CaptureSources,
} from '@orkestrel/capture'
import type { FormInterface } from '@orkestrel/form'
import type { Owner, Section, SpecimenModule } from '../app/browser/types.js'
import type { createScreen, createSection } from '../app/browser/factories.js'
import type {
	VeneerCalendarRange,
	VeneerEditorCommand,
	VeneerEditorInterface,
	VeneerEditorOptions,
	VeneerFloaterInterface,
	VeneerFloaterPlace,
} from '@src/browser'
import floaterBootstrapSheet from '../dist/src/bootstrap/index.css?raw'
import floaterStylesSheet from '../dist/src/styles/index.css?raw'
import inputsMatrixSource from '../node_modules/@orkestrel/scaffold/dist/host/agents/skills/enterprise-bootstrap/references/inputs.md?raw'
import fieldsMatrixSource from '../skills/enterprise-veneer/references/fields.md?raw'
import selectionMatrixSource from '../skills/enterprise-veneer/references/selection.md?raw'
import {
	VENEER_EDITOR_COMMANDS,
	VENEER_EDITOR_EVENTS,
	createVeneerEditor,
	createVeneerEditorPlugin,
	createBootstrapButton,
	createBootstrapCarousel,
	createBootstrapCollapse,
	createBootstrapOffcanvas,
	createBootstrapToast,
	createVeneerTable,
	VENEER_TABLE_EVENTS,
	VENEER_TIME_EVENTS,
	destroyComponent,
	matchesDestroyedComponent,
	createBootstrapScrollspy,
	createBootstrapTab,
	createBootstrapModal,
	createVeneerCopier,
	createVeneerConfirm,
	createVeneerFollow,
	createVeneerSticky,
	createVeneerDrag,
	createVeneerTree,
	createVeneerFullscreen,
	createVeneerMode,
	createVeneerForm,
	createVeneerTime,
	createVeneerClock,
	createVeneerTimer,
	createVeneerPassword,
	createVeneerCalendar,
	createVeneerWizard,
	createVeneerPlayer,
	createVeneerPopout,
	createVeneerWake,
	createVeneerIntake,
	createVeneerAttach,
	createVeneerSplitter,
	createVeneerFloater,
	createVeneerInterval,
	createVeneerResizer,
	createVeneerAutocomplete,
	createVeneerPalette,
	createVeneerCombobox,
	createVeneerOverflow,
	createVeneerToaster,
	createVeneerTagger,
} from '@src/browser'
import type { GridInterface } from '@orkestrel/table'

import type {
	BootstrapButtonInterface,
	BootstrapButtonOptions,
	BootstrapCarouselInterface,
	BootstrapCollapseInterface,
	BootstrapDropdownInterface,
	BootstrapDropdownOptions,
	BootstrapOffsetInput,
	BootstrapPopoverOptions,
	PopperInput,
	ComponentContract,
	VeneerComponentInterface,
	VeneerRegistryInterface,
	PluginInput,
	PluginInterface,
	PluginInteraction,
	ComponentContext,
	PopperPlacement,
	BootstrapPlacementOptions,
	VeneerMenuInterface,
	VeneerTaggerOptions,
	VeneerWizardInterface,
	VeneerPlayerInterface,
} from '../src/browser/types.js'
import type {
	JourneyVariant,
	Matrix,
	MatrixCase,
	MatrixSubject,
	MatrixTrace,
	MatrixValue,
	RecorderInterface,
	WaitOptions,
} from '@orkestrel/test'
import type { PortfolioInterface, ProtocolPoint, RGBA, ScopeHandler } from '@orkestrel/test/browser'
import type { WorkspaceInterface } from '@orkestrel/workspace'
import type {
	Pack,
	Showcase,
	ShowcaseOptions,
	Template,
	Theme,
	Yard,
	YardOptions,
} from '@app/browser'
import type { EngineDeparture } from './setup.js'
import type {
	VeneerDragInterface,
	VeneerDragOptions,
	VeneerDragProposal,
} from '../src/browser/types.js'
import type { VeneerDragSlotInput, VeneerDragSlotResult } from '../src/browser/types.js'
import type { VNodeArrayChildren, VNodeChild } from 'vue'
import { createForm } from '@orkestrel/form'
import { promisifyRequest, promisifyTransaction } from '@orkestrel/indexeddb'
import { createGrid } from '@orkestrel/table'
import { readTable } from '@orkestrel/table/browser'
import {
	collectLeaves,
	createDepartureFamilies,
	matchesDepartureProof,
	readMatrixDefaults,
	readSkillTables,
	SKILL_PROBE_MARKUP,
} from './setup.js'
import {
	attempt,
	isArray,
	isFunction,
	isInteger,
	isObject,
	isRecord,
	isString,
	resolveField,
} from '@orkestrel/contract'
import {
	createRecorder,
	createTeardown,
	parseMatrix,
	requireValue,
	resolveMatrix,
	traceMatrix,
	waitForCondition,
	waitForAbort,
	waitForDelay,
	waitForEvent,
} from '@orkestrel/test'
import {
	CANVAS_COLOR,
	FOCUSABLE_SELECTOR,
	POINTER_HOLD,
	adoptSheet,
	blendColor,
	build,
	clickAccessible,
	collectScrollRegions,
	createKeyboardEvent,
	createPointerEvent,
	describeFocus,
	describeScrollRegions,
	describeTree,
	driveHold,
	driveTraversal,
	isReachable,
	isRendered,
	matchesColor,
	measureContrast,
	measureLuminance,
	paintImage,
	parkPointer,
	parseCSSColor,
	parseColor,
	pressKeys,
	readBackdrop,
	readClasses,
	readColorContrast,
	readContrast,
	readHit,
	readName,
	readPixels,
	readProtocolNode,
	readProtocolPoint,
	readRing,
	readRole,
	readStates,
	readStyle,
	readText,
	readToken,
	releasePointer,
	releaseTouch,
	render,
	resolveRendered,
	sendProtocol,
	sendTouch,
	settleCapture,
	stageMedia,
	stepFocus,
	waitForAnimations,
	waitForFrame,
	waitForStability,
	walkFocus,
} from '@orkestrel/test/browser'
import { page, userEvent } from 'vitest/browser'
import { useEngine, useEngineValue } from '@src/vue'
import {
	KeepAlive,
	Teleport,
	Transition,
	TransitionGroup,
	createApp,
	createElementBlock,
	defineComponent,
	h,
	nextTick,
	openBlock,
	setBlockTracking,
	shallowReactive,
	shallowRef,
	useTemplateRef,
	vModelCheckbox,
	vModelSelect,
	vModelText,
	vShow,
	withDirectives,
	withMemo,
} from 'vue'
import { TestRunner } from 'vitest'
import bundleURL from 'bootstrap/dist/js/bootstrap.bundle.js?url'
import sheetURL from 'bootstrap/dist/css/bootstrap.css?url'
import selectorURL from 'bootstrap/js/src/dom/selector-engine.js?url'
import manipulatorURL from 'bootstrap/js/src/dom/manipulator.js?url'
import templateURL from 'bootstrap/js/src/util/template-factory.js?url'
import {
	buildEditorRange,
	buildPlugin,
	fillEditorMarkup,
	readEditorSeat,
	readIntakeMarkup,
	renderEditorMarkup,
	resolveDropdownOptions,
	resolveTipOptions,
} from '../src/browser/helpers.js'
import { parseBootstrapInput, parsePopper, parseTipInput } from '../src/browser/parsers.js'
import { isRealmElement } from '../src/browser/validators.js'
import { BootstrapPlacement } from '../src/browser/bootstrap/BootstrapPlacement.js'
import * as engines from '../src/browser/index.js'
import {
	BootstrapAlert,
	BootstrapButton,
	BootstrapCarousel,
	BootstrapCollapse,
	BootstrapDropdown,
	BootstrapModal,
	BootstrapOffcanvas,
	BootstrapScrollspy,
	BootstrapTab,
	BootstrapToast,
	BootstrapTooltip,
	BootstrapPopover,
	Veneer,
	VENEER_WIZARD_EVENTS,
	VENEER_PLAYER_EVENTS,
	VeneerRegistry,
	createBootstrapAlertPlugin,
	createBootstrapAlert,
	createBootstrapButtonPlugin,
	createBootstrapCarouselPlugin,
	createBootstrapCollapsePlugin,
	createBootstrapDropdown,
	createBootstrapDropdownPlugin,
	createBootstrapModalPlugin,
	createBootstrapOffcanvasPlugin,
	createBootstrapScrollspyPlugin,
	createBootstrapTabPlugin,
	createBootstrapToastPlugin,
	createBootstrapTooltip,
	createBootstrapTooltipPlugin,
	createBootstrapPopover,
	createBootstrapPopoverPlugin,
	createVeneer,
	createVeneerWakePlugin,
	createBootstrapPlugins,
} from '../src/browser/index.js'
import { CLASS_NAMES } from '../src/core/constants.js'
import { isVeneerError } from '../src/core/errors.js'
import { scanSheetRules } from './setupStyles.js'

/** Carries the registry fields used to derive capture ownership. */
export interface CaptureGroup {
	readonly id: string
	readonly title: string
	readonly area?: boolean
	readonly sections: ReadonlyArray<{
		readonly id: string
		readonly title: string
		readonly group: string
	}>
}

/** Carries a settled destination's intro and window reading. */
export interface GeometryResult {
	readonly name: string
	readonly variant: string
	readonly top: number
	readonly height: number
}

/** Records an accepted placement or view with its portfolio identity and output variant. */
export interface CapturePlacement {
	readonly state: string
	readonly portfolio: PortfolioInterface
	readonly variant: string
}

/** Supplies registry fragment keys and declared attribution tables without loading app values. */
export interface CaptureSourceOptions {
	readonly fragments: readonly string[]
	readonly pages: readonly string[]
	readonly examples: Readonly<Record<string, readonly string[]>>
	readonly shared: readonly string[]
	readonly tests: readonly string[]
}

/** Configures a detail-table fixture. */
export interface DetailTableOptions {
	readonly motion?: boolean
	// Panels each detail row places.
	readonly panels?: number
	// The row whose detail renders no panel.
	readonly bare?: string
	// Registers each panel with an app-owned Collapse before the table adopts it.
	readonly owned?: boolean
}

/** Declares the destination-owned arrivals contributing shell geometry readings. */
export const GEOMETRY_ARRIVALS = Object.freeze([
	Object.freeze({ name: 'Sign in', id: 'sign-in', state: 'sign-in-screen' }),
	Object.freeze({ name: 'Files', id: 'files', state: 'files-empty' }),
	Object.freeze({ name: 'Workspace', id: 'workspace', state: 'workspace-clean' }),
	Object.freeze({ name: 'Article', id: 'article', state: 'article-screen' }),
])

/** Lists shell chrome destinations absent from the section registry. */
export const SHELL_PARTS: readonly string[] = Object.freeze([
	'contents',
	'go-to',
	'footer',
	'header',
])

/** Assigns frames whose names differ from their destination identities. */
export const CAPTURE_EXCEPTIONS: Readonly<Record<string, string>> = Object.freeze({
	arrival: 'overview',
	'page-footer': 'footer',
	'modal-entry-closed': 'javascript',
	'editor-entry-closed': 'board',
	'card-editor-screen': 'board',
	'overlay-screen': 'tooltips',
	'reference-anchor': 'buttons',
})

/** Attributes each example to the controllers constructed by the showcase and its own markup. */
export const EXAMPLE_SOURCES: Readonly<Record<string, readonly string[]>> = Object.freeze({
	board: Object.freeze(['app/browser/Board.ts']),
	settings: Object.freeze([
		'app/browser/Settings.ts',
		'app/browser/Portrait.ts',
		'app/browser/Keychain.ts',
		'app/browser/Preferences.ts',
		'app/browser/sections/settings.html',
	]),
	records: Object.freeze(['app/browser/Records.ts']),
	prices: Object.freeze(['app/browser/Prices.ts']),
	files: Object.freeze(['app/browser/Files.ts']),
	workspace: Object.freeze(['app/browser/Documents.ts', 'app/browser/sections/workspace.html']),
})

/** Attributes pages to the controllers constructed by the page factory. */
export const PAGE_SOURCES: Readonly<Record<string, string>> = Object.freeze({
	dispatch: 'app/browser/Dispatch.ts',
	yard: 'app/browser/Yard.ts',
	shipment: 'app/browser/Shipment.ts',
	mail: 'app/browser/Mail.ts',
	accounts: 'app/browser/Accounts.ts',
	launch: 'app/browser/Launch.ts',
	'sign-in': 'app/browser/Access.ts',
	article: 'app/browser/Article.ts',
})

/** Declares shared product patterns whose membership and bytes invalidate every browser frame. */
export const CAPTURE_SHARED: readonly string[] = Object.freeze([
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

/** Declares conservative behavioral inputs used by registry, lookup, and test warnings. */
export const CAPTURE_TESTS: readonly string[] = Object.freeze([
	'tests/app/browser/integration.test.ts',
	'tests/setup.ts',
	'tests/setupBrowser.ts',
])

/** Supplies passed, filtered, and ineligible declarations for record protocol proofs. */
export const CAPTURE_RECORD_CASES: readonly CaptureCase[] = Object.freeze([
	{
		name: 'Fixture Mail',
		mode: 'run',
		tags: [],
		meta: { owner: 'pages:mail', states: ['mail-screen', 'mail-reader'], variant: 'light-390' },
		result: { state: 'pass', duration: 12 },
	},
	{
		name: 'Fixture Buttons',
		mode: 'skip',
		tags: [],
		meta: { owner: 'reference:components:buttons', states: ['buttons-rest'], variant: 'light-390' },
	},
	{
		name: 'Fixture Files',
		mode: 'skip',
		tags: [],
		meta: {
			owner: 'examples:files',
			states: ['files-empty'],
			variant: 'light-390',
			eligible: false,
		},
	},
])

/** Supplies isolated destination identities for capture helper proofs. */
export const CAPTURE_GROUPS: readonly CaptureGroup[] = Object.freeze(
	[
		{ id: 'showcase', title: 'Showcase', area: true, sections: ['overview', 'reference'] },
		{ id: 'examples', title: 'Examples', area: true, sections: ['board', 'settings', 'files'] },
		{ id: 'pages', title: 'Pages', area: true, sections: ['mail', 'dispatch'] },
		{ id: 'getting-started', title: 'Getting started', sections: ['javascript'] },
		{
			id: 'components',
			title: 'Components',
			sections: ['modal', 'tooltips', 'buttons', 'details'],
		},
		{
			id: 'search-selection',
			title: 'Search and selection',
			sections: ['remote', 'remote-suggestions'],
		},
		{ id: 'customize', title: 'Customize', sections: ['themes'] },
		{ id: 'layout', title: 'Layout', sections: ['splitter'] },
		{ id: 'content', title: 'Content', sections: ['keycaps'] },
		{ id: 'forms', title: 'Forms', sections: ['flush-controls', 'file-drop'] },
	].map((group) =>
		Object.freeze({
			...group,
			sections: Object.freeze(
				group.sections.map((id) => Object.freeze({ id, title: id, group: group.id })),
			),
		}),
	),
)

/** Supplies the attribution tables `CAPTURE_GROUPS` reads in capture rule proofs. */
export const CAPTURE_SOURCES: CaptureSourceOptions = Object.freeze({
	fragments: Object.freeze(['buttons']),
	pages: Object.freeze(['mail']),
	examples: Object.freeze({
		board: Object.freeze(['Board.ts']),
		settings: Object.freeze(['Settings.ts']),
		files: Object.freeze(['Files.ts']),
	}),
	shared: CAPTURE_SHARED,
	tests: CAPTURE_TESTS,
})

/** Supplies foreign state names for unconditional owner rejection proofs. */
export const CAPTURE_FOREIGN_STATES: readonly string[] = Object.freeze([
	'buttons-rest',
	'mail-screen',
	'page-footer',
	'contents-panel',
])

/** Supplies project variants for unconditional owner rejection proofs. */
export const CAPTURE_CASE_VARIANTS: readonly string[] = Object.freeze(['light-390', 'dark-390'])

/** Supplies a malformed foreign-state declaration to exercise defensive selector parking. */
export const CAPTURE_PARK_CASES = Object.freeze([
	Object.freeze({
		name: 'Fixture parked',
		mode: 'skip',
		tags: ['owner:shell:overview', 'pages:mail'],
		meta: {
			owner: 'shell:overview',
			states: ['arrival', 'mail-screen'],
			variant: 'light-390',
		},
	}),
	Object.freeze({
		name: 'Fixture mail',
		mode: 'run',
		tags: ['owner:pages:mail', 'pages:mail'],
		meta: {
			owner: 'pages:mail',
			states: ['mail-reader'],
			variant: 'light-390',
		},
	}),
])

/**
 * Projects destination ids into their canonical owner paths.
 * @param groups - The caller's registry, including area groups.
 * @returns Every registered destination and shell chrome part.
 */
export function collectCaptureDestinations(
	groups: readonly CaptureGroup[],
): ReadonlyArray<{ readonly id: string; readonly owner: string }> {
	return [
		...groups.flatMap((group) =>
			group.sections.map((section) => ({
				id: section.id,
				owner:
					group.id === 'showcase'
						? `shell:${section.id}`
						: group.area
							? `${group.id}:${section.id}`
							: `reference:${section.group}:${section.id}`,
			})),
		),
		...SHELL_PARTS.map((id) => ({ id, owner: `shell:${id}` })),
	]
}

/**
 * Derives the leaf owner paths mirrored by the journey wrapper.
 * @param groups - The caller's registry.
 * @returns Unique canonical owner paths.
 */
export function deriveCaptureOwners(groups: readonly CaptureGroup[]): readonly string[] {
	return [...new Set(collectCaptureDestinations(groups).map(({ owner }) => owner))]
}

/**
 * Builds the capture rules the installed case, parking, and destination builders read from the
 * showcase registry and its attribution tables.
 * @param groups - The caller's destination registry.
 * @param sources - The fragment keys and source tables supplied by the caller.
 * @returns The registry's owners, its state-to-part resolver, and its owner-to-sources resolver.
 * @example
 * ```ts
 * const rules = buildCaptureRules(CAPTURE_GROUPS, CAPTURE_SOURCES)
 * buildCaptureTest({ owner: 'pages:mail', variant: 'light-390' }, rules).tags
 * // ['owner:pages', 'owner:pages:mail']
 * ```
 */
export function buildCaptureRules(
	groups: readonly CaptureGroup[],
	sources: CaptureSourceOptions,
): CaptureRules {
	return {
		owners: deriveCaptureOwners(groups),
		part: (state) => resolveCapturePart(groups, state),
		sources: (owner) => resolveCaptureSources(groups, owner, sources),
	}
}

/**
 * Builds the scope handler a portfolio and `expandCaptures` write each state's frame under.
 * @param groups - The caller's destination registry.
 * @returns A handler naming the scope segment of each state's owner.
 * @throws The handler throws, as `resolveCapturePart` does, for a state no destination owns.
 * @example
 * ```ts
 * buildCaptureScope(CAPTURE_GROUPS)('mail-screen') // 'pages'
 * ```
 */
export function buildCaptureScope(groups: readonly CaptureGroup[]): ScopeHandler {
	return (state) => requireValue(resolveCapturePart(groups, state).split(':')[0])
}

/**
 * Resolves an exact registry destination or shell part to its owner path.
 * @param groups - The caller's registry.
 * @param id - A section or shell part id, without group paths.
 * @returns The destination's current canonical owner.
 * @throws Thrown when the id is absent.
 */
export function resolveRegistryOwner(groups: readonly CaptureGroup[], id: string): string {
	const destination = collectCaptureDestinations(groups).find((entry) => entry.id === id)
	if (!destination) throw new Error(`Unknown capture owner id: ${id}`)
	return destination.owner
}

/**
 * Records accepted placements and views while forwarding the installed portfolio's live readings.
 * @param portfolio - The real portfolio, whose placement refusals remain authoritative.
 * @param log - The owning journey's append-only observation log, shared across its portfolios.
 * @returns A portfolio whose accepted `place` and `view` calls identify the returned wrapper.
 * @remarks The installed portfolio's own `observed` lists the states it accepted; the log adds the
 * portfolio each state went through and its output variant, in the order across every portfolio a
 * journey records into. A refused call logs nothing.
 * @example
 * ```ts
 * const log: CapturePlacement[] = []
 * const portfolio = createRecordedPortfolio(createPortfolio(options), log)
 * await portfolio.view('article-handover')
 * log.map(({ state }) => state) // ['article-handover']
 * ```
 */
export function createRecordedPortfolio(
	portfolio: PortfolioInterface,
	log: CapturePlacement[],
): PortfolioInterface {
	return {
		get variant() {
			return portfolio.variant
		},
		get observed() {
			return portfolio.observed
		},
		get placements() {
			return portfolio.placements
		},
		get paths() {
			return portfolio.paths
		},
		get files() {
			return portfolio.files
		},
		async place(state, element) {
			const path = await portfolio.place(state, element)
			log.push({ state, portfolio: this, variant: portfolio.variant })
			return path
		},
		async view(state) {
			const path = await portfolio.view(state)
			log.push({ state, portfolio: this, variant: portfolio.variant })
			return path
		},
	}
}

/**
 * Pairs each logged state a portfolio wrote with the path it wrote, for a run record's `emitted`.
 * @param log - The journey's observation log, across every portfolio it records into.
 * @returns The written state-to-path pairs in log order; a state accepted unwritten has none.
 * @throws Thrown when a portfolio's written states and paths differ in length.
 * @example
 * ```ts
 * buildCaptureRun({ ...options, emitted: collectCaptureEmissions(log) }).entries
 * ```
 */
export function collectCaptureEmissions(
	log: readonly CapturePlacement[],
): ReadonlyArray<readonly [state: string, path: string]> {
	return log.flatMap<readonly [state: string, path: string]>(({ state, portfolio }) => {
		const { placements, paths } = portfolio
		if (placements.length !== paths.length)
			throw new Error('Capture placements differ from written paths')
		const index = placements.indexOf(state)
		return index < 0 ? [] : [[state, requireValue(paths[index])]]
	})
}

/**
 * Resolves a capture state's canonical registry path.
 * @param groups - The caller's destination registry.
 * @param state - The declared capture state.
 * @returns The canonical owner path.
 * @throws Thrown when no destination owns the state.
 */
export function resolveCapturePart(groups: readonly CaptureGroup[], state: string): string {
	const destinations = collectCaptureDestinations(groups)
	const assigned = Object.hasOwn(CAPTURE_EXCEPTIONS, state)
		? CAPTURE_EXCEPTIONS[state]
		: PACK_SCREENS.find((screen) => screen.state === state)?.id
	const destination = destinations
		.filter(({ id }) =>
			assigned === undefined ? state === id || state.startsWith(`${id}-`) : id === assigned,
		)
		.sort((left, right) => right.id.length - left.id.length)[0]
	if (!destination) throw new Error(`Unknown capture state: ${state}`)
	return destination.owner
}

/**
 * Resolves destination-owned product paths separately from shared product and behavioral inputs.
 * @param groups - The caller's destination registry.
 * @param part - The exact canonical destination owner.
 * @param sources - Fragment keys and source tables supplied by the caller.
 * @returns Owned snapshots of the destination's attribution paths and patterns.
 * @throws Thrown for an unknown destination, missing mapping, or incomplete example table.
 * @remarks Registered Reference sections without a fragment use shared rendering sources.
 */
export function resolveCaptureSources(
	groups: readonly CaptureGroup[],
	part: string,
	sources: CaptureSourceOptions,
): CaptureSources {
	if (!deriveCaptureOwners(groups).includes(part))
		throw new Error(`Unknown capture source owner: ${part}`)
	const examples = groups
		.filter((group) => group.id === 'examples')
		.flatMap((group) => group.sections.map(({ id }) => id))
	const absent = examples.filter(
		(id) => !Object.hasOwn(sources.examples, id) || !sources.examples[id]?.length,
	)
	const stray = Object.keys(sources.examples).filter((id) => !examples.includes(id))
	if (absent.length || stray.length)
		throw new Error(
			`Capture example sources disagree with registry: missing ${absent.join(', ')}; stray ${stray.join(', ')}`,
		)
	const [scope] = part.split(':')
	const id = part.split(':').at(-1)
	const own =
		scope === 'shell'
			? []
			: scope === 'examples' && id !== undefined
				? sources.examples[id]
				: scope === 'pages' && id !== undefined && sources.pages.includes(id)
					? Object.hasOwn(PAGE_SOURCES, id)
						? [`app/browser/pages/${id}.html`, requireValue(PAGE_SOURCES[id])]
						: undefined
					: scope === 'reference' && id !== undefined
						? sources.fragments.includes(id)
							? [`app/browser/sections/${id}.html`]
							: []
						: undefined
	if (own === undefined) throw new Error(`Missing capture sources for ${part}`)
	return { own: [...own], shared: [...sources.shared], tests: [...sources.tests] }
}

/**
 * Reads a written capture path relative to the supplied physical portfolio root.
 * @param path - The actual written path.
 * @param directory - The physical root supplied to the portfolio.
 * @returns The scope-relative filename, retaining its directory membership.
 * @throws Thrown when a written path does not belong to the supplied root.
 */
export function readCaptureName(path: string, directory: string): string {
	const root = `${directory.replaceAll('\\', '/').replace(/\/$/u, '')}/`
	const normalized = path.replaceAll('\\', '/')
	if (!normalized.startsWith(root))
		throw new Error(`Capture path is outside its portfolio: ${path}`)
	return normalized.slice(root.length)
}

/** Lists ordinary release and a release that throws after unregistering. */
export const CONSTRUCTION_CLEANUP_CASES = Object.freeze([false, true])

/**
 * Exercises a real engine's failed construction and a fresh construction on the same host.
 * @param element - Valid host whose authored markup is compared after the failure.
 * @param plugin - The engine's real registry guard.
 * @param construct - Real constructor; an error argument asks its hook getter to throw.
 * @param throws - If true, throws from release after unregistering; if false, releases normally.
 * @returns Observable failure, release, restoration, and recovery results.
 */
export function exerciseConstructionRollback<T extends ComponentContract>(
	element: HTMLElement,
	plugin: PluginInterface<T>,
	construct: (context: ComponentContext<T>, failure?: Error) => T,
	throws: boolean,
) {
	const registry = new VeneerRegistry(element.ownerDocument)
	const context = registry.context(plugin)
	const owned = createRecorder<readonly [T]>()
	const released = createRecorder<readonly [boolean]>()
	const failure = new Error('Hook getter failed')
	const cleanup = new Error('Release failed')
	const markup = element.outerHTML
	try {
		const result = attempt(() =>
			construct(
				{
					...context,
					own: (component) => {
						context.own(component)
						owned.handler(component)
					},
					release: (component) => {
						context.release(component)
						released.handler(matchesDestroyedComponent(component))
						if (throws) throw cleanup
					},
				},
				failure,
			),
		)
		const retained = registry.component(plugin, element)
		const restored = element.outerHTML === markup
		const recovered = attempt(() => construct(context))
		if (recovered.success) destroyComponent(recovered.value)
		return Object.freeze({
			original: !result.success && result.error === failure,
			destroyed: Object.freeze(
				owned.calls.map(([component]) => matchesDestroyedComponent(component)),
			),
			released: released.calls,
			retained,
			restored,
			recovered: recovered.success,
		})
	} finally {
		for (const [component] of owned.calls) {
			attempt(() => destroyComponent(component))
			context.release(component)
		}
	}
}

/** Supplies DOM destinations for each sortable command. */
export const DRAG_COMMAND_CASES = Object.freeze([
	{ command: '--previous', from: 2, to: 1, order: ['First', 'Third', 'Second', 'Fourth'] },
	{ command: '--next', from: 1, to: 2, order: ['First', 'Third', 'Second', 'Fourth'] },
	{ command: '--first', from: 2, to: 0, order: ['Third', 'First', 'Second', 'Fourth'] },
	{ command: '--last', from: 1, to: 3, order: ['First', 'Third', 'Fourth', 'Second'] },
])

/** Supplies command refusals with an admitted move after each refusal. */
export const DRAG_COMMAND_REFUSALS = Object.freeze([
	'first previous',
	'first first',
	'last next',
	'last last',
	'disabled item',
	'unknown command',
	'outside item',
	'non-host',
	'missing host',
])

/** Supplies cancelable stages of a sortable command. */
export const DRAG_COMMAND_STAGES = Object.freeze(['start', 'move'] as const)

/**
 * Renders sortable command buttons inside nested row content.
 * @returns The detached fixture root.
 */
export function renderDragCommands(): HTMLElement {
	return render(
		`<ul id="command-priorities" data-vn-drag>${['First', 'Second', 'Third', 'Fourth']
			.map(
				(name) =>
					`<li aria-label="${name}"><div>${name}${['--previous', '--next', '--first', '--last']
						.map(
							(command) =>
								`<button type="button" command="${command}" commandfor="command-priorities"><span>${command}</span></button>`,
						)
						.join('')}</div></li>`,
			)
			.join('')}</ul>`,
	)
}

/** Supplies the two lists of a sortable group fixture, in document order. */
export const DRAG_GROUP_LISTS = Object.freeze([
	{ id: 'packing-queue', label: 'Packing queue', items: ['Desk lamp', 'Trail boots', 'Gift wrap'] },
	{ id: 'loading-dock', label: 'Loading dock', items: ['Garden hose', 'Book bundle'] },
])

/** Maps each sortable command a group fixture item carries to its visible arrow. */
export const DRAG_GROUP_COMMANDS: Readonly<Record<string, string>> = Object.freeze({
	'--previous': '↑',
	'--next': '↓',
	'--first': '⇈',
	'--last': '⇊',
	'--backward': '←',
	'--forward': '→',
})

/** Exposes the browser's synchronous custom-element movement reaction to fixture observers. */
export class DragReaction extends HTMLElement {
	/** Lists the paint attributes whose removal the browser reports synchronously. */
	static get observedAttributes(): readonly string[] {
		return ['data-vn-grabbed', 'data-vn-over', 'data-vn-insert']
	}

	/** Reports the removal of an existing drag paint attribute. */
	attributeChangedCallback(name: string, previous: string | null, value: string | null): void {
		if (previous !== null && value === null)
			this.dispatchEvent(new CustomEvent('cleanup', { detail: name }))
	}

	/** Reports ordinary connection after a fallback DOM insertion. */
	connectedCallback(): void {
		this.dispatchEvent(new Event('reaction'))
	}

	/** Reports a state-preserving DOM move. */
	connectedMoveCallback(): void {
		this.dispatchEvent(new Event('reaction'))
	}
}

/**
 * Renders sortable hosts and items with real synchronous paint-removal reactions.
 * @param keyed - If true, supplies stable keys; if false, leaves DOM ownership keyless.
 * @returns The detached group root.
 */
export function renderDragReactions(keyed = false): HTMLElement {
	if (!customElements.get('vn-drag-reaction'))
		customElements.define('vn-drag-reaction', DragReaction)
	const root = renderDragGroup(undefined, '', keyed)
	for (const original of root.querySelectorAll('[data-vn-drag], [data-vn-drag] > li')) {
		const replacement = document.createElement('vn-drag-reaction')
		for (const attribute of original.attributes)
			replacement.setAttribute(attribute.name, attribute.value)
		replacement.append(...original.childNodes)
		replacement.style.display = 'block'
		original.replaceWith(replacement)
	}
	return root
}

/** Supplies cleanup reactions that preserve, invalidate, or restore a participating order. */
export const DRAG_CLEANUP_CASES = Object.freeze([
	'inert',
	'source order',
	'target order',
	'original orders',
	'end source',
	'end target',
	'destroy source',
	'destroy target',
])

/**
 * Reads the item labels of a sortable host in DOM order.
 * @param host - Sortable host.
 * @returns Each child's `aria-label` value.
 */
export function readDragNames(host: Element): ReadonlyArray<string | null> {
	return Array.from(host.children, (child) => child.getAttribute('aria-label'))
}

/** Supplies host value pairs that form no group between two sortable hosts. */
export const DRAG_GROUP_REFUSALS = Object.freeze([
	{ name: 'different values', values: ['parcels', 'returns'] },
	{ name: 'empty values', values: ['', ''] },
])

/** Supplies host layouts with the keys that cross their list axis. */
export const DRAG_TRANSFER_AXES = Object.freeze([
	{ name: 'column', style: '', backward: 'ArrowLeft', forward: 'ArrowRight', previous: 'ArrowUp' },
	{
		name: 'row',
		style: 'display:flex;flex-direction:row',
		backward: 'ArrowUp',
		forward: 'ArrowDown',
		previous: 'ArrowLeft',
	},
])

/**
 * Renders two labeled sortable hosts, one above the other, each item with a grip and command buttons.
 * @param values - The `data-vn-drag` value of each host, in document order.
 * @param style - Extra inline style for both hosts.
 * @param keyed - If true, supplies stable keys from the fixture labels. Default: false.
 * @returns The detached fixture root.
 */
export function renderDragGroup(
	values: readonly string[] = ['parcels', 'parcels'],
	style = '',
	keyed = false,
): HTMLElement {
	return render(
		DRAG_GROUP_LISTS.map(
			({ id, label, items }, index) =>
				`<ul id="${id}" data-vn-drag="${values[index] ?? ''}" aria-label="${label}" style="position:fixed;top:${20 + index * 180}px;left:20px;width:300px;min-height:80px;margin:0;padding:0;list-style:none;${style}">${items
					.map(
						(name) =>
							`<li ${keyed ? `data-vn-key="${name}"` : ''} aria-label="${name}" style="height:40px;flex:0 1 auto"><button type="button" draggable="true" aria-label="Move ${name}">Grip</button>${Object.entries(
								DRAG_GROUP_COMMANDS,
							)
								.map(
									([command, arrow]) =>
										`<button type="button" command="${command}" commandfor="${id}" aria-label="${name} ${command}">${arrow}</button>`,
								)
								.join('')}</li>`,
					)
					.join('')}</ul>`,
		).join(''),
	)
}

/**
 * Accepts a model-owned move of the keyed items {@link renderDragGroup} renders, and places them.
 * @param proposal - Keys, hosts, and slot of the move.
 * @returns True, because the model accepts every move.
 */
export function commitDragGroup({ keys, source, target, before }: VeneerDragProposal): boolean {
	const reference = Array.from(target.children).find(
		(child) => child.getAttribute('data-vn-key') === before && before !== undefined,
	)
	const members = Array.from(source.children).filter((child) =>
		keys.includes(child.getAttribute('data-vn-key') ?? ''),
	)
	for (const member of members) target.insertBefore(member, reference ?? null)
	return true
}

/**
 * Builds drag options that admit every move and report each handler's call as an event of its name.
 * @param root - Element that receives the `refuse`, `commit`, and `describe` events, with `name` for the output's name.
 * @returns The handlers, whose commit is {@link commitDragGroup}; leave it out for a DOM-owned group.
 */
export function buildDragHandlers(
	root: HTMLElement,
): Required<Pick<VeneerDragOptions, 'refuse' | 'commit' | 'describe'>> {
	return {
		refuse: () => {
			root.dispatchEvent(new Event('refuse'))
			return undefined
		},
		describe: (move) => {
			root.dispatchEvent(new Event(move ? 'describe' : 'name'))
			return 'Moved'
		},
		commit: (proposal) => {
			const accepted = commitDragGroup(proposal)
			root.dispatchEvent(new Event('commit'))
			return accepted
		},
	}
}

/** Renders grouped lists whose grips admit touch input.
 * @param values - Group values in host order.
 * @returns The detached fixture and its crossing elements.
 */
export function renderTouchGroup(values: readonly string[] = ['parcels', 'parcels']) {
	const root = renderDragGroup(values)
	for (const grip of root.querySelectorAll<HTMLElement>('[draggable]'))
		grip.style.touchAction = 'none'
	const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
	const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
	const item = requireValue(source.firstElementChild)
	const grip = requireValue(item.querySelector<HTMLElement>('[draggable]'))
	return { root, source, target, item, grip }
}

/** Starts a touch session past the grip's slop boundary.
 * @param grip - Handle whose item starts the session.
 * @returns Completion after the item carries its grabbed state.
 */
export async function startTouchDrag(grip: HTMLElement): Promise<void> {
	await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
	await sendTouch('touchStart', grip, { x: 10, y: 10 })
	await sendTouch('touchMove', grip, { x: 10, y: 30 })
	await waitForCondition('the touch session starts', () => !!grip.closest('[data-vn-grabbed]'))
}

/** Moves the touch and waits for page-side input delivery before the caller reads its effects.
 * @param element - Connected element that locates the touch point.
 * @param point - Physical offsets from the element's top-left corner.
 * @returns Completion after a touch pointer move reaches the document.
 */
export async function moveTouchDrag(element: Element, point: ProtocolPoint): Promise<void> {
	const document = element.ownerDocument
	const moves = createRecorder<readonly [PointerEvent]>()
	document.addEventListener('pointermove', moves.handler)
	try {
		await sendTouch('touchMove', element, point)
		await waitForCondition('the touch move reaches the document', () =>
			moves.calls.some(([event]) => event.pointerType === 'touch'),
		)
	} finally {
		document.removeEventListener('pointermove', moves.handler)
	}
}

/** Supplies the ways a crossing releases its source capture. */
export const DRAG_CROSS_ENDS = Object.freeze([
	'touchCancel',
	'Escape',
	'capture',
	'destroy',
] as const)

/** Supplies the item names of the touch-sortable fixture in their initial order. */
export const DRAG_TOUCH_ITEMS = Object.freeze([
	'Review orders',
	'Prepare labels',
	'Pack boxes',
	'Book courier',
	'Print invoices',
	'Notify buyers',
])

/** Supplies grip styles with the page scroll, the item order, and the ends that a vertical touch drag on the fourth grip produces. */
export const DRAG_TOUCH_ACTIONS = Object.freeze([
	{
		name: 'a grip with touch-action none',
		grip: 'touch-action:none',
		scrolled: false,
		names: [
			'Review orders',
			'Prepare labels',
			'Book courier',
			'Pack boxes',
			'Print invoices',
			'Notify buyers',
		],
		moved: [true],
	},
	{
		name: 'a grip that leaves touch-action to the page',
		grip: '',
		scrolled: true,
		names: DRAG_TOUCH_ITEMS,
		moved: [false],
	},
])

/**
 * Renders a sortable list whose items each carry a grip button, followed by a spacer that lets the page scroll.
 * @param grip - Inline style for every grip. Default: `touch-action:none`.
 * @param style - Extra inline style for the host.
 * @returns The detached fixture root.
 */
export function renderTouchList(grip = 'touch-action:none', style = ''): HTMLElement {
	const items = DRAG_TOUCH_ITEMS.map(
		(name) =>
			`<li aria-label="${name}" style="height:48px;margin:0"><button type="button" draggable="true" aria-label="Move ${name}" style="width:64px;height:40px;${grip}">Grip</button></li>`,
	)
	return render(
		`<ul data-vn-drag aria-label="Dispatch steps" style="position:absolute;top:120px;left:40px;width:260px;margin:0;padding:0;list-style:none;${style}">${items.join('')}</ul><p style="position:absolute;top:120px;left:320px;width:80px;height:200px;margin:0">Beside the list</p><div style="height:3000px"></div>`,
	)
}

/** Supplies scroll layouts and the element whose vertical movement each proof observes. */
export const DRAG_SCROLL_CASES = Object.freeze([
	{
		title:
			'scrolls the page during a vertical touch drag when the host sits in a horizontally scrolling wrapper',
		layout: 'wrapper',
	},
	{ title: 'scrolls a vertical scroller whose bottom edge lies past the viewport', layout: 'host' },
	{
		title: 'scrolls a body that is its own scroll container on a touch move in its edge zone',
		layout: 'body',
	},
	{
		title: 'scrolls the page on each touch move in the viewport edge zone when no ancestor scrolls',
		layout: 'viewport',
	},
])

/** Supplies the document events owned by an armed touch or pen session. */
export const DRAG_POINTER_EVENTS = Object.freeze([
	'pointermove',
	'pointerup',
	'pointercancel',
	'lostpointercapture',
])

/** Supplies the endings whose document listener cleanup the drag proof measures. */
export const DRAG_POINTER_ENDS = Object.freeze(['release', 'Escape', 'destroy'])

/** Reads document pointer listener counts through the browser debugger.
 * @param element - Connected host used to locate its document in the tester frame.
 * @returns Counts in the order of `DRAG_POINTER_EVENTS`.
 */
export async function readDragListeners(element: HTMLElement): Promise<readonly number[]> {
	const resolved = await sendProtocol('DOM.resolveNode', {
		nodeId: await readProtocolNode(element),
	})
	const hostId = readCDPField(resolved, ['object', 'objectId'])
	if (typeof hostId !== 'string') throw new Error('Missing host object')
	try {
		const owner = await sendProtocol('Runtime.callFunctionOn', {
			objectId: hostId,
			functionDeclaration: 'function () { return this.ownerDocument }',
		})
		const objectId = readCDPField(owner, ['result', 'objectId'])
		if (typeof objectId !== 'string') throw new Error('Missing document object')
		try {
			const value = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
			return DRAG_POINTER_EVENTS.map((name) => countCDPListeners(value, name))
		} finally {
			await sendProtocol('Runtime.releaseObject', { objectId })
		}
	} finally {
		await sendProtocol('Runtime.releaseObject', { objectId: hostId })
	}
}

/** Supplies physical keyboard and pointer directions for sortable host layouts. */
export const DRAG_AXIS_CASES = Object.freeze([
	{ name: 'row-reverse', style: 'flex-direction:row-reverse', key: 'ArrowLeft', x: 0.25, y: 0.5 },
	{
		name: 'column-reverse',
		style: 'flex-direction:column-reverse',
		key: 'ArrowUp',
		x: 0.5,
		y: 0.25,
	},
	{ name: 'rtl', style: 'flex-direction:row;direction:rtl', key: 'ArrowLeft', x: 0.25, y: 0.5 },
	{
		name: 'vertical-rl',
		style: 'flex-direction:column;writing-mode:vertical-rl',
		key: 'ArrowLeft',
		x: 0.25,
		y: 0.5,
	},
	{
		name: 'sideways-lr',
		style: 'flex-direction:row;writing-mode:sideways-lr',
		key: 'ArrowUp',
		x: 0.5,
		y: 0.25,
	},
	{
		name: 'sideways-lr rtl',
		style: 'flex-direction:row;writing-mode:sideways-lr;direction:rtl',
		key: 'ArrowDown',
		x: 0.5,
		y: 0.75,
	},
	{
		name: 'sideways-lr row-reverse',
		style: 'flex-direction:row-reverse;writing-mode:sideways-lr',
		key: 'ArrowDown',
		x: 0.5,
		y: 0.75,
	},
])

/** Supplies midpoint, gap, and boundary readings for physical slot resolution. */
export const DRAG_SLOT_CASES: ReadonlyArray<{
	readonly name: string
	readonly horizontal: boolean
	readonly reversed: boolean
	readonly sources: readonly number[]
	readonly coordinate: number
	readonly expected: VeneerDragSlotResult | undefined
}> = Object.freeze([
	{
		name: 'start',
		horizontal: false,
		reversed: false,
		sources: [2],
		coordinate: -10,
		expected: { index: 0, edge: 'top' },
	},
	{
		name: 'end',
		horizontal: false,
		reversed: false,
		sources: [0],
		coordinate: 110,
		expected: { index: 2, edge: 'bottom' },
	},
	{
		name: 'gap',
		horizontal: false,
		reversed: false,
		sources: [0],
		coordinate: 70,
		expected: { index: 1, edge: 'top' },
	},
	{
		name: 'own slot',
		horizontal: false,
		reversed: false,
		sources: [1],
		coordinate: 50,
		expected: { index: 1, edge: 'top' },
	},
	{
		name: 'midpoint',
		horizontal: false,
		reversed: false,
		sources: [0],
		coordinate: 90,
		expected: { index: 2, edge: 'bottom' },
	},
	{
		name: 'horizontal start',
		horizontal: true,
		reversed: false,
		sources: [2],
		coordinate: -10,
		expected: { index: 0, edge: 'left' },
	},
	{
		name: 'horizontal end',
		horizontal: true,
		reversed: false,
		sources: [0],
		coordinate: 110,
		expected: { index: 2, edge: 'right' },
	},
	{
		name: 'horizontal gap',
		horizontal: true,
		reversed: false,
		sources: [0],
		coordinate: 70,
		expected: { index: 1, edge: 'left' },
	},
	{
		name: 'reversed start',
		horizontal: false,
		reversed: true,
		sources: [2],
		coordinate: 110,
		expected: { index: 0, edge: 'bottom' },
	},
	{
		name: 'reversed end',
		horizontal: false,
		reversed: true,
		sources: [0],
		coordinate: -10,
		expected: { index: 2, edge: 'top' },
	},
	{
		name: 'reversed gap',
		horizontal: false,
		reversed: true,
		sources: [0],
		coordinate: 30,
		expected: { index: 1, edge: 'bottom' },
	},
	{
		name: 'reversed horizontal start',
		horizontal: true,
		reversed: true,
		sources: [2],
		coordinate: 110,
		expected: { index: 0, edge: 'right' },
	},
	{
		name: 'reversed horizontal end',
		horizontal: true,
		reversed: true,
		sources: [0],
		coordinate: -10,
		expected: { index: 2, edge: 'left' },
	},
	{
		name: 'reversed horizontal gap',
		horizontal: true,
		reversed: true,
		sources: [0],
		coordinate: 30,
		expected: { index: 1, edge: 'right' },
	},
	{
		name: 'reversed own slot',
		horizontal: true,
		reversed: true,
		sources: [1],
		coordinate: 50,
		expected: { index: 1, edge: 'right' },
	},
	{
		name: 'foreign start',
		horizontal: false,
		reversed: false,
		sources: [],
		coordinate: -10,
		expected: { index: 0, edge: 'top' },
	},
	{
		name: 'foreign gap',
		horizontal: false,
		reversed: false,
		sources: [],
		coordinate: 30,
		expected: { index: 1, edge: 'top' },
	},
	{
		name: 'foreign end',
		horizontal: false,
		reversed: false,
		sources: [],
		coordinate: 110,
		expected: { index: 3, edge: 'bottom' },
	},
	{
		name: 'reversed horizontal foreign start',
		horizontal: true,
		reversed: true,
		sources: [],
		coordinate: 110,
		expected: { index: 0, edge: 'right' },
	},
])

/** Supplies frozen item rectangles with gaps on either physical axis. */
export const DRAG_SLOT_BOXES: VeneerDragSlotInput['boxes'] = Object.freeze(
	[0, 40, 80].map((offset) => Object.freeze({ top: offset, left: offset, width: 20, height: 20 })),
)

/** Supplies host-only drop coordinates and the resulting item orders. */
export const DRAG_HOST_CASES = Object.freeze([
	{
		name: 'padding after the last item',
		y: 250,
		disabled: false,
		order: ['Second', 'Third', 'First'],
		edge: 'bottom',
		neighbor: 2,
	},
	{
		name: 'gap between items',
		y: 170,
		disabled: false,
		order: ['Second', 'First', 'Third'],
		edge: 'top',
		neighbor: 2,
	},
	{
		name: 'disabled Bootstrap neighbor',
		// Target the lower half, away from native drag coordinate rounding at the midpoint.
		y: 140,
		disabled: true,
		order: ['Second', 'First', 'Third'],
		edge: 'top',
		neighbor: 2,
	},
])

/** Supplies authored family proof text, including the composition proof itself. */
export const BROWSER_PROOFS = Object.freeze(
	import.meta.glob('./src/browser/**/*.test.ts', { eager: true, query: '?raw', import: 'default' }),
)

/** Records update requests while executing the real placement lifetime. */
export class PlacementRecorder extends BootstrapPlacement {
	readonly requests = createRecorder<readonly []>()
	/** Records each trigger, including callbacks reaching an already destroyed lifetime. */
	override update(): void {
		// The base constructor requests its first frame before this recorder initializes.
		this.requests?.handler()
		super.update()
	}
}

declare module 'vitest' {
	interface TaskMeta extends CaptureMeta {}
	interface ProvidedContext extends CaptureProvided {
		/** Lists every tag the journey wrapper declares, which the closing case carries. */
		readonly tags: readonly string[]
	}
}

declare module 'vitest/browser' {
	interface BrowserCommands {
		readCaptureFrames(): Promise<readonly string[]>
	}
}

/**
 * Holds the visible label of the Color mode button that selects each color mode.
 *
 * @example
 * ```ts
 * THEME_LABELS.dark // 'Dark'
 * ```
 */
export const THEME_LABELS: Readonly<Record<Theme, string>> = Object.freeze({
	light: 'Light',
	dark: 'Dark',
})

/**
 * Holds the body background Bootstrap 5.3.8 paints in each color mode.
 *
 * @example
 * ```ts
 * matchesColor(readStyle(document.body, 'background-color'), BODY_BACKGROUNDS.dark)
 * ```
 */
export const BODY_BACKGROUNDS: Readonly<Record<Theme, string>> = Object.freeze({
	light: '#fff',
	dark: '#212529',
})

/**
 * Holds the page color `bg-page` paints on the showcase's body in each color mode, under Bootstrap's
 * look and under One Half.
 *
 * @remarks
 * The `default` values are the `--vn-page-bg` declarations of `src/styles`, and the `pack` values are
 * those of `tests/fixtures/styles/onehalf.json`.
 *
 * @example
 * ```ts
 * matchesColor(readStyle(document.body, 'background-color'), PAGE_BACKGROUNDS.default.dark)
 * ```
 */
export const PAGE_BACKGROUNDS: Readonly<
	Record<'default' | 'pack', Readonly<Record<Theme, string>>>
> = Object.freeze({
	default: Object.freeze({ light: '#f8f9fa', dark: '#1c1f23' }),
	pack: Object.freeze({ light: '#f0f0f0', dark: '#22252c' }),
})

/**
 * Holds the visible label of the Theme button that toggles the One Half pack.
 *
 * @example
 * ```ts
 * await clickAccessible('button', PACK_LABEL)
 * ```
 */
export const PACK_LABEL = 'One Half'

/**
 * Holds the body background the One Half pack paints in each color mode.
 *
 * @remarks
 * The values are the light and dark `--bs-body-bg` declarations of
 * `tests/fixtures/styles/onehalf.json`, One Half Light's and One Half Dark's background.
 *
 * @example
 * ```ts
 * matchesColor(readStyle(document.body, 'background-color'), PACK_BACKGROUNDS.dark)
 * ```
 */
export const PACK_BACKGROUNDS: Readonly<Record<Theme, string>> = Object.freeze({
	light: '#fafafa',
	dark: '#282c34',
})

/**
 * Matches every element whose subtree the text and state-mark sweeps leave out.
 *
 * @remarks
 * The members are hidden and presentational subtrees, visually hidden text, disabled and
 * aria-disabled controls with Bootstrap's `.disabled` state, loading placeholders, the options a
 * closed select draws in its own popup, and the interior of each reference specimen card, the
 * exclusions of the showcase's contrast population.
 *
 * @example
 * ```ts
 * element.closest(SWEEP_EXCLUSIONS) === null // the element is in the sweep population
 * ```
 */
export const SWEEP_EXCLUSIONS = [
	'[hidden]',
	'[aria-hidden="true"]',
	'.visually-hidden',
	'.visually-hidden-focusable:not(:focus):not(:focus-within)',
	':disabled',
	'[aria-disabled="true"]',
	'.disabled',
	'.placeholder',
	'option',
	'section:has(> nav[aria-label="Breadcrumb"]) figure.card > .card-body',
].join(', ')

/** Matches a check box, radio, or switch at rest: neither checked nor, for a check box, indeterminate. */
const UNCHECKED_BOX = '.form-check-input:not(:checked, [type="checkbox"]:indeterminate)'

// Match a text control, select, or input group addon at rest: the selector the `contrast-field` scope
// paints, so the rest boundary is read where that scope draws it and nowhere a state paints its own.
const FIELD_BOUNDARY =
	':is(.form-control, .form-select, .input-group-text):not(.form-control-flush, :focus-within, :disabled, :has(:is(input, select, textarea, button):disabled), .is-valid, .is-invalid, .was-validated :where(:valid, :invalid))'

// Match the active option the listbox partial paints with the solid fill of its dropdown or list.
const ACTIVE_OPTION =
	':is([data-vn-autocomplete], [data-vn-combobox], [data-vn-palette], [data-vn-tagger]) [role="option"][aria-selected="true"]'

// Match a pressed selector inside an active list row, whose row carries the selection's fill.
const ROW_SELECTOR = '.list-group-item.active .btn[aria-pressed="true"]'

/**
 * Matches the non-text state marks the primary fill or a validation border paints.
 *
 * @remarks
 * Each mark carries its state by color against the surface behind it: a checked or indeterminate
 * check input, an active pill, an active page, an active list item, an active listbox option, and a
 * pressed or active button by their fill, a valid or invalid field by its border, and an unchecked
 * check box, radio, or switch by its rest boundary, and a text control, select, or input group
 * addon at rest by its own. Bootstrap's `--bs-border-color` draws those boundaries under 3:1 in
 * every look, so an unchecked box reads at the bar only inside a page that opts in to the
 * `contrast-check` class (library gap 41a, closed), and a field only inside one that opts in to the
 * `contrast-field` class (library gap 41b). A flush, focused, disabled, and validated field draws
 * its own border and is no mark.
 *
 * @example
 * ```ts
 * root.querySelectorAll(STATE_MARKS)
 * ```
 */
export const STATE_MARKS = [
	'.form-check-input:checked',
	'.form-check-input:indeterminate',
	'.nav-pills .nav-link.active',
	'.page-item.active > .page-link',
	'.list-group-item.active',
	'.btn[aria-pressed="true"]',
	'.btn.active',
	'.is-valid',
	'.is-invalid',
	UNCHECKED_BOX,
	FIELD_BOUNDARY,
	ACTIVE_OPTION,
].join(', ')

/** Matches the controls whose own `color` paints a rendered value or a selected label. */
const VALUE_CONTROLS =
	'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="range"]):not([type="color"]):not([type="submit"]):not([type="reset"]):not([type="button"]):not([type="image"]), textarea, select'

// A text control's value and a select's chosen label are text its own `color` paints, with no
// text node of their own, so the sweep reads the control itself.
function carriesRenderedValue(element: Element): boolean {
	if (!element.matches(VALUE_CONTROLS)) return false
	if (element instanceof HTMLSelectElement)
		return element.selectedOptions.length > 0 && element.selectedOptions[0]?.label.trim() !== ''
	return (
		(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) &&
		element.value.trim() !== ''
	)
}

/**
 * Collects every rendered element under a root that carries its own visible text.
 *
 * @param root - The element whose subtree, itself included, is read.
 * @returns Each element in document order that renders, sits outside `SWEEP_EXCLUSIONS`, and holds a
 * direct text node with a non-blank character, or is a text control with a non-blank value or a
 * select with a selected label.
 *
 * @remarks
 * An element with its own text node is the element whose `color` paints that text, so each member
 * is one `readPaintedContrast` reading. Text set only through descendants is read on those descendants.
 * A field's placeholder is painted by its `::placeholder` pseudo-element, which
 * `collectPlaceholderSubjects` collects and `readColorContrast` measures.
 *
 * @example
 * ```ts
 * collectTextSubjects(document.body).filter((element) => readPaintedContrast(element) < 4.5)
 * ```
 */
export function collectTextSubjects(root: Element): readonly Element[] {
	return Object.freeze(
		[root, ...root.querySelectorAll('*')].filter(
			(element) =>
				isRendered(element) &&
				element.closest(SWEEP_EXCLUSIONS) === null &&
				([...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== '') ||
					carriesRenderedValue(element)),
		),
	)
}

/**
 * Collects every rendered field under a root that shows its placeholder.
 *
 * @param root - The element whose subtree, itself included, is read.
 * @returns Each `input` or `textarea` in document order that renders, sits outside
 * `SWEEP_EXCLUSIONS`, declares a non-blank placeholder, and holds an empty value, so the
 * placeholder is the text a person sees.
 *
 * @example
 * ```ts
 * collectPlaceholderSubjects(document.body).filter(
 * 	(field) => readColorContrast(field, readStyle(field, 'color', '::placeholder')) < 4.5,
 * )
 * ```
 */
export function collectPlaceholderSubjects(root: Element): readonly Element[] {
	return Object.freeze(
		[root, ...root.querySelectorAll('input[placeholder], textarea[placeholder]')].filter(
			(element) =>
				(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) &&
				element.matches(VALUE_CONTROLS) &&
				element.placeholder.trim() !== '' &&
				element.value === '' &&
				isRendered(element) &&
				element.closest(SWEEP_EXCLUSIONS) === null,
		),
	)
}

/**
 * Collects every rendered state mark under a root.
 *
 * @param root - The element whose subtree, itself included, is read.
 * @returns Each element in document order that matches `STATE_MARKS`, renders, and sits outside
 * `SWEEP_EXCLUSIONS`.
 *
 * @example
 * ```ts
 * collectStateMarks(document.body).map((mark) => readMarkContrast(mark))
 * ```
 */
export function collectStateMarks(root: Element): readonly Element[] {
	return Object.freeze(
		[root, ...root.querySelectorAll(STATE_MARKS)].filter(
			(element) =>
				element.matches(STATE_MARKS) &&
				isRendered(element) &&
				element.closest(SWEEP_EXCLUSIONS) === null,
		),
	)
}

/**
 * Reads a state mark's paint against the surface behind it.
 *
 * @param mark - A rendered element that `STATE_MARKS` matches.
 * @returns The contrast ratio of the mark's top border color for a valid or invalid field, and of
 * its background color otherwise, composited over its parent's backdrop, against that backdrop. An
 * unchecked box and a field at rest read their top border color composited over their own fill,
 * because the border paints over that fill. A `status-dot` whose sign stands on a solid shape reads
 * the sign against the shape, which hold on any surface. A pressed selector inside an active list row reads that row's fill, which
 * carries the selection, against the row's own surface.
 * @throws Thrown when the mark has no parent or paints an unreadable color.
 *
 * @remarks
 * The backdrop walk ends on the canvas a browser paints behind an unstyled document, so a mark on a
 * page whose surfaces paint nothing still reads against the color a person sees.
 *
 * @example
 * ```ts
 * readMarkContrast(resolveRendered('link', 'Board')) >= 3
 * ```
 */
export function readMarkContrast(mark: Element): number {
	if (mark.matches(ROW_SELECTOR))
		return readMarkContrast(requireValue(mark.closest('.list-group-item.active')))
	if (mark.matches('.status-dot') && readToken(mark, '--vn-status-shape') !== '')
		return readColorContrast(mark, getComputedStyle(mark, '::before').backgroundColor, {
			floor: CANVAS_COLOR,
		})
	const parent = requireValue(mark.parentElement)
	if (mark.matches('.is-valid, .is-invalid'))
		return readColorContrast(parent, readStyle(mark, 'border-top-color'), { floor: CANVAS_COLOR })
	if (mark.matches(UNCHECKED_BOX) || mark.matches(FIELD_BOUNDARY)) {
		const edge = requireValue(parseCSSColor(readStyle(mark, 'border-top-color')))
		return measureContrast(
			blendColor(edge, readBackdrop(mark, CANVAS_COLOR)),
			readBackdrop(parent, CANVAS_COLOR),
		)
	}
	return readColorContrast(parent, readStyle(mark, 'background-color'), { floor: CANVAS_COLOR })
}

/**
 * Lists specimen controls, by role and accessible name, that the showcase renders and refuses.
 *
 * @remarks
 * Each row names a refusal the markup itself declares: a `disabled` button; a field, a select, and
 * a submit button inside a `fieldset[disabled]`; a link button carrying `aria-disabled="true"`; and
 * a link carrying `aria-disabled="true"` and `tabindex="-1"`. A person sees each one and reaches
 * none.
 *
 * @example
 * ```ts
 * REFUSED_CONTROLS[0] // ['button', 'Submit']
 * ```
 */
export const REFUSED_CONTROLS: ReadonlyArray<readonly [string, string]> = Object.freeze([
	Object.freeze<readonly [string, string]>(['button', 'Submit']),
	Object.freeze<readonly [string, string]>(['textbox', 'Ship name']),
	Object.freeze<readonly [string, string]>(['combobox', 'Berth']),
	Object.freeze<readonly [string, string]>(['button', 'Request']),
	Object.freeze<readonly [string, string]>(['button', 'Invoice']),
	Object.freeze<readonly [string, string]>(['link', 'Manifest LF-0412']),
])

/**
 * Lists the frozen-state specimen buttons, by section and accessible name, with the states each one
 * announces at rest.
 *
 * @remarks
 * Each button draws an engine state into its markup and carries no `data-bs-*` attribute, so a
 * press leaves its announced states where they were. A button inside a dialog drawn open in flow
 * announces none.
 *
 * @example
 * ```ts
 * FROZEN_CONTROLS[0] // ['Modal', 'Archive', []]
 * ```
 */
export const FROZEN_CONTROLS: ReadonlyArray<readonly [string, string, readonly string[]]> =
	Object.freeze([
		Object.freeze<readonly [string, string, readonly string[]]>([
			'Modal',
			'Archive',
			Object.freeze([]),
		]),
		Object.freeze<readonly [string, string, readonly string[]]>([
			'Modal',
			'Save',
			Object.freeze([]),
		]),
	])

/**
 * Counts the dialogs the accessibility tree presents, optionally only those one name names.
 *
 * @param name - The dialog's exact accessible name; every rendered dialog counts when it is
 * omitted.
 * @returns The number of rendered elements whose role is `dialog`, a hidden one left out.
 *
 * @example
 * ```ts
 * await clickAccessible('button', 'Default')
 * countDialogs('Archive the harbor project?') // 1 once the dialog shows
 * ```
 */
export function countDialogs(name?: string): number {
	const dialogs = page.getByRole('dialog', name === undefined ? {} : { name, exact: true })
	return dialogs.elements().length
}

/**
 * Collects the backdrops that cover the whole window rather than a specimen frame.
 *
 * @returns Every `.modal-backdrop` and `.offcanvas-backdrop` in the document that does not carry
 * `position-absolute`, in document order.
 *
 * @remarks
 * A backdrop carries no role, so it is selected by class. A frozen specimen holds its backdrop
 * inside its frame with `position-absolute`; the engine appends an open dialog's or panel's
 * backdrop to the body without it.
 *
 * @example
 * ```ts
 * collectOverlays() // [] on arrival
 * ```
 */
export function collectOverlays(): readonly Element[] {
	return Object.freeze([
		...document.querySelectorAll(
			'.modal-backdrop:not(.position-absolute), .offcanvas-backdrop:not(.position-absolute)',
		),
	])
}

/**
 * Collects one text element of each kind the showcase sets in secondary or emphasized color.
 *
 * @returns From each rendered named section: its heading, its lead, its On this page label, its
 * breadcrumb links, and each specimen's caption title and caption code tokens; an example stage's
 * eyebrow and scope pill; a reference group row's lead; then the Containers link of the rendered
 * contents copy and the footer's secondary line.
 * @throws Thrown when the main region, the Contents region, or the footer line does not render.
 *
 * @remarks
 * A section lead and a caption title carry no role a person reaches, so each is selected inside the
 * section region and the figure that the role engine resolves.
 *
 * @example
 * ```ts
 * collectContrastSubjects().map((element) => readPaintedContrast(element))
 * ```
 */
export function collectContrastSubjects(): readonly Element[] {
	const main = page.getByRole('main').element()
	const subjects: Element[] = []
	for (const region of main.querySelectorAll('section[aria-labelledby]')) {
		if (!isRendered(region)) continue
		for (const selector of [
			':scope > h1',
			':scope > p',
			':scope > nav[aria-labelledby] > span',
			':scope > nav[aria-label="Breadcrumb"] a',
			'figure > figcaption span:not(.visually-hidden)',
			'figure > figcaption code',
		])
			subjects.push(...region.querySelectorAll(selector))
		if (region.hasAttribute('data-workbench-stage')) {
			const intro = requireValue(
				region.querySelector(`#${CSS.escape(region.id)}-title`)?.parentElement,
			)
			subjects.push(
				...intro.querySelectorAll(
					':scope > p, :scope > h1, :scope > h2, :scope > div > p, :scope > div > div > span',
				),
			)
		}
		if (region.id.startsWith('reference-'))
			subjects.push(requireValue(region.querySelector('h2 + p')))
	}
	const contents = page.getByRole('region', { name: 'Contents', exact: true }).element()
	subjects.push(...contents.querySelectorAll('a[href="#containers"]'))
	subjects.push(
		requireValue(page.getByRole('contentinfo').element().querySelector('span.text-body-secondary')),
	)
	return Object.freeze([...new Set(subjects)].filter(isRendered))
}

/**
 * Opens the mounted showcase's Contents drawer when its disclosure renders and is folded.
 * @returns A promise that resolves after the drawer settles open, or immediately for an open
 * disclosure or the wide sidebar.
 * @throws Thrown when the mounted drawer is missing or does not settle within `COMPONENT_WAIT`.
 * @remarks
 * From `lg` the Contents rail shows only in the Reference area, so on an example, a page, or the
 * missing destination the banner's Reference link is followed first.
 * @example
 * ```ts
 * await openContents()
 * collectContrastSubjects()
 * ```
 */
export async function openContents(): Promise<void> {
	const area = document.querySelector('[data-workbench]')?.getAttribute('data-workbench-area')
	if (innerWidth >= 992 && area !== undefined && area !== 'reference') {
		await page.getByRole('banner').getByRole('link', { name: 'Reference', exact: true }).click()
		await waitForCondition(
			'Reference navigation becomes visible',
			() =>
				document.querySelector('[data-workbench]')?.getAttribute('data-workbench-area') ===
				'reference',
			COMPONENT_WAIT,
		)
	}
	const summary = document.querySelector('button[aria-controls="contents-panel"]')
	const panel = document.getElementById('contents-panel')
	if (
		summary === null ||
		panel === null ||
		!isRendered(summary) ||
		panel.classList.contains('show')
	)
		return
	// The Article page names its own opener Contents too, so the press goes to the control of this panel.
	await page.elementLocator(summary).click()
	await waitForCondition(
		'the Contents drawer settles open',
		() =>
			readStyle(panel, 'visibility') === 'visible' &&
			panel.classList.contains('show') &&
			!panel.classList.contains('showing') &&
			!panel.classList.contains('hiding'),
		COMPONENT_WAIT,
	)
}

/**
 * Follows a reference link through Contents or an area destination through Go to.
 * @remarks
 * A reference link inside a collapsed Contents group is reached as a person reaches it: the
 * helper first clicks the group's row by its name, which opens the group.
 * @param name - The section link's exact accessible name.
 * @returns A promise that resolves after the drawer folds, or after the sidebar link is clicked.
 * @throws Thrown when the link is unreachable or the drawer does not settle within `COMPONENT_WAIT`.
 * @example
 * ```ts
 * await clickContents('Accordion')
 * location.hash // '#accordion'
 * ```
 */
export async function clickContents(name: string): Promise<void> {
	const { GROUPS } = await import('@app/browser')
	const destination = GROUPS.filter((group) => group.area)
		.flatMap((group) => group.sections)
		.find((section) => section.title === name)
	if (destination !== undefined) {
		await openGoTo()
		await page.getByRole('combobox', { name: 'Find a section', exact: true }).fill(name)
		await page.getByRole('option', { name, exact: true }).first().click()
		await waitForCondition(
			'the area destination is active',
			() =>
				location.hash === `#${destination.id}` &&
				document.activeElement?.id === `${destination.id}-title` &&
				!document.getElementById('go-to')?.classList.contains('show'),
			COMPONENT_WAIT,
		)
		return
	}
	await openContents()
	const region = page.getByRole('region', { name: 'Contents', exact: true })
	// A collapsed group hides its rows, so a person opens the group by its name before following a
	// row inside it.
	const owner = GROUPS.filter((group) => !group.area).find((group) =>
		group.sections.some((section) => section.title === name),
	)
	const row = document
		.querySelector(
			`#contents-panel a[href="#${CSS.escape(owner?.sections.find((section) => section.title === name)?.id ?? '')}"]`,
		)
		?.closest('[role="treeitem"]')
	if (owner !== undefined && row instanceof HTMLElement && row.hidden)
		await region.getByRole('treeitem', { name: owner.title, exact: true }).click()
	// The shared scoped helper uses substring matching (Background also matches Color and background).
	const link = region.getByRole('treeitem', { name, exact: true })
	const href = requireValue(link.element().getAttribute('href'))
	await link.click({ timeout: COMPONENT_WAIT.budget })
	await waitForCondition(
		'the destination is active',
		() =>
			document.querySelector('#contents-panel a[aria-current="location"]')?.getAttribute('href') ===
			href,
		COMPONENT_WAIT,
	)
	const summary = requireValue(document.querySelector('button[aria-controls="contents-panel"]'))
	if (!isRendered(summary)) return
	const panel = requireValue(document.getElementById('contents-panel'))
	await waitForCondition(
		'the Contents drawer settles folded',
		() =>
			readStyle(panel, 'visibility') === 'hidden' &&
			!['show', 'showing', 'hiding'].some((token) => panel.classList.contains(token)),
		COMPONENT_WAIT,
	)
}

/** Carries the destinations a query leaves visible in the showcase's two lists of sections. */
export interface DestinationResult {
	/** Carries the `href` of each visible contents link, in document order. */
	readonly contents: readonly string[]
	/** Carries the `href` of each visible Go to option outside the Recent group, in document order. */
	readonly palette: readonly string[]
}

/**
 * Reads the destinations the mounted showcase's contents and Go to lists leave visible.
 * @returns The `href` of every contents link and of every Go to option outside the Recent group
 * that no `hidden` element withholds, each list in document order.
 * @example
 * ```ts
 * readDestinations().contents // ['#form-controls'] after a contents search for form controls
 * ```
 */
export function readDestinations(): DestinationResult {
	return Object.freeze({
		contents: Object.freeze(
			Array.from(document.querySelectorAll('#contents-panel nav a'))
				.filter((link) => link.closest('[hidden]') === null)
				.map((link) => String(link.getAttribute('href'))),
		),
		palette: Object.freeze(
			Array.from(document.querySelectorAll('#go-to [role="option"]'))
				.filter(
					(option) =>
						option.closest('[hidden]') === null && option.closest('[data-vn-recent]') === null,
				)
				.map((option) => String(option.getAttribute('href'))),
		),
	})
}

/**
 * Reads the Contents groups of the mounted showcase that stand open.
 * @returns The group id of each Contents group row whose `aria-expanded` reads true, in Contents
 * order.
 * @example
 * ```ts
 * readOpenGroups() // ['components'] after an arrival at Buttons
 * ```
 */
export function readOpenGroups(): readonly string[] {
	return Object.freeze(
		Array.from(
			document.querySelectorAll('#contents-panel [role="treeitem"][aria-level="1"]'),
		).flatMap((row) =>
			row.getAttribute('aria-expanded') === 'true'
				? [row.getAttribute('data-contents-group') ?? '']
				: [],
		),
	)
}

/**
 * Opens the mounted showcase's Go to palette and waits until its field holds focus.
 * @param shortcut - If `true`, presses Control+K; if `false`, clicks the header's Go to button,
 * which renders from `md`. Default: `true`.
 * @returns A promise that resolves after the palette shows with its field focused.
 * @throws Thrown when the palette is missing, the button is not rendered, or the palette does not
 * open within `COMPONENT_WAIT`.
 * @example
 * ```ts
 * await openGoTo()
 * document.activeElement?.id // 'go-to-input'
 * ```
 */
export async function openGoTo(shortcut = true): Promise<void> {
	const modal = requireValue(document.getElementById('go-to'))
	if (shortcut) {
		if (document.activeElement === null || document.activeElement === document.body) {
			const control = page
				.getByRole('banner')
				.getByRole('button', { name: 'Light', exact: true })
				.element()
			if (!(control instanceof HTMLElement))
				throw new TypeError('The Light control is not an HTML element')
			await driveTraversal(() => control, 'Light')
		}
		await pressKeys('{Control>}k{/Control}')
	} else await clickAccessible('button', 'Go to')
	await waitForCondition(
		'Go to shows with its field focused',
		() =>
			modal.classList.contains('show') &&
			document.activeElement === modal.querySelector('input') &&
			readStyle(modal, 'display') === 'block',
		COMPONENT_WAIT,
	)
}

/**
 * Enters a reference region by its address when its destination is inactive.
 * @param name - The section's title, such as `Buttons`.
 * @returns A promise resolving after the section's title holds focus.
 * @throws Thrown when the name selects no section, or the destination does not become active within `COMPONENT_WAIT`.
 * @remarks
 * The address is the route a link to the section takes, so the entry walks no navigation.
 * `clickContents` and `enterPage` walk the visible navigation for a case that reads it.
 * @example
 * ```ts
 * await enterShowcaseRegion('Buttons')
 * location.hash // '#buttons'
 * ```
 */
export async function enterShowcaseRegion(name: string): Promise<void> {
	const { GROUPS, TITLE } = await import('@app/browser')
	if (document.title === `${name} · ${TITLE}`) return
	const destination = GROUPS.flatMap((group) => group.sections).find(
		(section) => section.title === name,
	)
	if (destination === undefined) throw new Error(`The name ${name} selects no section`)
	location.hash = `#${destination.id}`
	await waitForCondition(
		`the ${name} destination is active`,
		() =>
			document.title === `${name} · ${TITLE}` &&
			document.activeElement?.id === `${destination.id}-title`,
		COMPONENT_WAIT,
	)
}

/**
 * Reads the ids of the named sheets the document head holds, in document order.
 * @returns The id of every `style` element and stylesheet `link` in the head that carries an id.
 * @remarks
 * The test runner's own head elements carry no id, so a mounted showcase reads exactly its
 * `veneer-bootstrap`, `veneer-styles`, `veneer-themes`, `veneer-onehalf`, and `veneer-highcontrast` sheets, and any other named sheet, an app
 * sheet among them, joins the reading where the head holds it.
 * @example
 * ```ts
 * await buildShowcase()
 * readShellSheets() // ['veneer-bootstrap', 'veneer-styles', 'veneer-themes', 'veneer-onehalf', 'veneer-highcontrast']
 * ```
 */
export function readShellSheets(): readonly string[] {
	return Object.freeze(
		Array.from(
			document.head.querySelectorAll('style[id], link[rel~="stylesheet"][id]'),
			(sheet) => sheet.id,
		),
	)
}

/**
 * Enters a page through the Pages switcher and waits until its task heading holds focus.
 * @param title - The page's title, the exact name of its Pages switcher link, such as `Mail`.
 * @returns The focused task heading, after the arrival's scroll settles.
 * @throws Thrown when the title names no page, a link is unreachable, or the arrival does not settle
 * within `COMPONENT_WAIT`.
 * @remarks
 * The switcher shows only inside the Pages area. Outside it, the area is reached first through the
 * banner's Pages link from `md`, or through the Contents link of the first page below it, and the
 * switcher link is pressed after that, so a page the area already opened is entered again.
 * @example
 * ```ts
 * await enterPage('Sign in')
 * document.title // 'Sign in · Veneer showcase'
 * ```
 */
export async function enterPage(title: string): Promise<HTMLElement> {
	const { PAGE_SECTIONS, TITLE } = await import('@app/browser')
	const first = requireValue(PAGE_SECTIONS[0])
	if (!PAGE_SECTIONS.some((section) => section.title === title))
		throw new Error(`No page is titled "${title}"`)
	const switcher = page.getByRole('navigation', { name: 'Pages', exact: true })
	if (switcher.elements().length === 0) {
		if (innerWidth >= 768)
			await page
				.getByRole('navigation', { name: 'Primary', exact: true })
				.getByRole('link', { name: 'Pages', exact: true })
				.click({ timeout: COMPONENT_WAIT.budget })
		else await clickContents(first.title)
		await waitForCondition(
			'the Pages area shows its switcher',
			() => switcher.elements().length === 1,
			COMPONENT_WAIT,
		)
	}
	await switcher
		.getByRole('link', { name: title, exact: true })
		.click({ timeout: COMPONENT_WAIT.budget })
	await waitForCondition(
		`the ${title} page focuses its task heading`,
		() =>
			document.title === `${title} · ${TITLE}` &&
			document.activeElement instanceof HTMLElement &&
			readRole(document.activeElement) === 'heading' &&
			document.activeElement.closest<HTMLElement>('[data-workbench-screen]')?.dataset
				.workbenchTitle === title,
		COMPONENT_WAIT,
	)
	await settleShowcaseScroll()
	return requireValue(
		document.activeElement instanceof HTMLElement ? document.activeElement : undefined,
	)
}

/**
 * Enters an example through the Examples switcher and waits until its task heading holds focus.
 * @param title - The example's title, the exact name of its Examples switcher link, such as `Records`.
 * @returns The focused task heading, after the arrival's scroll settles.
 * @throws Thrown when the title names no example, the link is unreachable, or the arrival does not
 * settle within `COMPONENT_WAIT`.
 * @remarks
 * The switcher shows on the opening and on every example, which is where a mounted showcase starts.
 * @example
 * ```ts
 * await enterExample('Records')
 * document.title // 'Records · Veneer showcase'
 * ```
 */
export async function enterExample(title: string): Promise<HTMLElement> {
	const { EXAMPLE_SECTIONS, TITLE } = await import('@app/browser')
	if (!EXAMPLE_SECTIONS.some((section) => section.title === title))
		throw new Error(`No example is titled "${title}"`)
	await page
		.getByRole('navigation', { name: 'Examples', exact: true })
		.getByRole('link', { name: title, exact: true })
		.click({ timeout: COMPONENT_WAIT.budget })
	await waitForCondition(
		`the ${title} example focuses its task heading`,
		() =>
			document.title === `${title} · ${TITLE}` &&
			document.activeElement instanceof HTMLElement &&
			readRole(document.activeElement) === 'heading' &&
			document.activeElement.closest<HTMLElement>('[data-workbench-screen]')?.dataset
				.workbenchTitle === title,
		COMPONENT_WAIT,
	)
	await settleShowcaseScroll()
	return requireValue(
		document.activeElement instanceof HTMLElement ? document.activeElement : undefined,
	)
}

/**
 * Reads how far the main column's content runs past its sides.
 * @param main - The main region or the main column that holds the example stage.
 * @returns The overflow in CSS pixels, `scrollWidth` less `clientWidth`; zero when nothing runs
 * past the column's padding box.
 * @throws Thrown when the element is not rendered.
 * @remarks
 * The example stage's intro row extends past its own `section` by its gutter margins while staying
 * inside the main column's padding, so the stage section reads an overflow nobody can scroll; the
 * main column is where sideways overflow is read.
 * @example
 * ```ts
 * readStageOverflow(page.getByRole('main').element()) // 0
 * ```
 */
export function readStageOverflow(main: Element): number {
	if (!isRendered(main)) throw new Error('The main column is not rendered')
	return main.scrollWidth - main.clientWidth
}

/**
 * Holds the text a required field's label carries, the one convention of every form.
 * @example
 * ```ts
 * `Name ${REQUIRED_MARKER}` // 'Name (required)'
 * ```
 */
export const REQUIRED_MARKER = '(required)'

/** Carries one required field of the required census. */
export interface RequiredResult {
	readonly element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
	/**
	 * Holds the text of the field's labels and of the elements its `aria-labelledby` names, with its
	 * whitespace collapsed, or the empty string with neither.
	 */
	readonly label: string
	/** Reports whether the label text carries `REQUIRED_MARKER`. */
	readonly marked: boolean
}

/**
 * Collects every field that declares itself required under a root with its label reading.
 * @param root - The subtree to census. Default: the document.
 * @returns One reading per `required` or `aria-required="true"` field in document order, rendered or not.
 * @example
 * ```ts
 * collectRequiredControls().filter(({ marked }) => !marked) // []
 * ```
 */
export function collectRequiredControls(root: ParentNode = document): readonly RequiredResult[] {
	return Object.freeze(
		Array.from(
			root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
				'input[required], textarea[required], select[required], input[aria-required="true"], textarea[aria-required="true"], select[aria-required="true"]',
			),
			(element) => {
				const named = (element.getAttribute('aria-labelledby') ?? '').split(/\s+/u)
				const label = [
					...Array.from(element.labels ?? []),
					...named.flatMap((id) => element.ownerDocument.getElementById(id) ?? []),
				]
					.map((entry) => entry.textContent.replaceAll(/\s+/gu, ' ').trim())
					.join(' ')
				return Object.freeze({ element, label, marked: label.includes(REQUIRED_MARKER) })
			},
		),
	)
}

/** Carries one destination the One Half journey reads and the banner area whose link reaches it. */
export interface PackScreen {
	readonly id: string
	/** Holds the destination's title, the name of its Contents link and of its switcher link. */
	readonly title: string
	/** Holds the Primary navigation link that reaches the destination's area from 992. */
	readonly area: 'Overview' | 'Examples' | 'Pages' | 'Reference'
	/** Holds the capture state the destination's reading earns. */
	readonly state: string
}

/**
 * Lists the area destinations the One Half journey reads, in visiting order.
 * @example
 * ```ts
 * PACK_SCREENS[0] // { id: 'overview', title: 'Overview', area: 'Overview', state: 'onehalf-arrival' }
 * ```
 */
export const PACK_SCREENS: readonly PackScreen[] = Object.freeze([
	Object.freeze({ id: 'overview', title: 'Overview', area: 'Overview', state: 'onehalf-arrival' }),
	Object.freeze({
		id: 'settings',
		title: 'Settings',
		area: 'Examples',
		state: 'onehalf-settings',
	}),
])

/** Declares canonical workflow names and their exact contiguous journal subsequences. */
export const LIVE_EXAMPLES = Object.freeze([
	Object.freeze({
		id: 'settings',
		name: 'showcase transport rejects invalid Settings preferences and restores its saved device values',
		steps: Object.freeze([
			Object.freeze(['refuse', 'Save invalid workspace preferences']),
			Object.freeze(['observe', 'Settings invalid accessibility']),
			Object.freeze(['observe', 'Settings invalid focus order']),
			Object.freeze(['save', 'Workspace preferences']),
			Object.freeze(['observe', 'Settings accessibility']),
			Object.freeze(['observe', 'Settings focus order']),
			Object.freeze(['restore', 'Workspace preferences after remount']),
		]),
	}),
])

/** Names the explicit reference picks independently of their registry groups. */
export const PACK_REFERENCE_IDS: readonly string[] = Object.freeze([
	'themes',
	'splitter',
	'keycaps',
	'flush-controls',
	'details',
])

/**
 * Resolves the unchanged One Half population against the current destination registry.
 * @param groups - The caller's registry, which supplies current destination titles.
 * @returns The `PACK_SCREENS` destinations followed by the `PACK_REFERENCE_IDS` picks.
 * @throws Thrown when a picked destination is missing.
 */
export function buildPackedScreens(groups: readonly CaptureGroup[]): readonly PackScreen[] {
	const sections = groups.flatMap((group) => group.sections)
	return [
		...PACK_SCREENS,
		...PACK_REFERENCE_IDS.map((id): PackScreen => ({
			id,
			title: id,
			area: 'Reference',
			state: `${id}-onehalf`,
		})),
	].map((screen) => {
		const section = sections.find(({ id }) => id === screen.id)
		if (!section) throw new Error(`Unknown packed destination: ${screen.id}`)
		return { ...screen, title: section.title }
	})
}

/**
 * Reaches one One Half journey destination through the navigation a person sees at the width.
 * @param screen - The destination to reach.
 * @returns A promise that resolves once the document title names the destination and the scroll
 * and paint settle.
 * @throws Thrown when a link is unreachable or the destination does not arrive within
 * `COMPONENT_WAIT`.
 * @remarks
 * Below 992 the Contents drawer reaches every destination. From 992 the banner's area link is
 * followed, then the reference rail for a reference destination or the Examples pill for an example
 * other than Board, which the Examples link itself opens.
 * @example
 * ```ts
 * await visitPackScreen(requireValue(PACK_SCREENS[1]))
 * document.title // 'Settings · Veneer showcase'
 * ```
 */
export async function visitPackScreen(screen: PackScreen): Promise<void> {
	const { TITLE } = await import('@app/browser')
	if (innerWidth < 992) await clickContents(screen.title)
	else {
		await page
			.getByRole('navigation', { name: 'Primary', exact: true })
			.getByRole('link', { name: screen.area, exact: true })
			.click({ timeout: COMPONENT_WAIT.budget })
		if (screen.area === 'Reference') await clickContents(screen.title)
		else if (screen.area === 'Examples' && screen.title !== 'Board')
			await page
				.getByRole('navigation', { name: 'Examples', exact: true })
				.getByRole('link', { name: screen.title, exact: true })
				.click({ timeout: COMPONENT_WAIT.budget })
	}
	await waitForCondition(
		`${screen.title} becomes the current destination`,
		() => document.title === `${screen.title} · ${TITLE}`,
		COMPONENT_WAIT,
	)
	await settleShowcaseScroll()
	await waitForPaint()
}

/**
 * Describes a text subject by its tag, classes, and leading text, with the colors it resolved and
 * the ratio they read, so a failing reading names the element a person would point at.
 * @param element - The text subject.
 * @param ratio - The contrast ratio the subject read.
 * @returns `TAG.CLASSES "TEXT" COLOR on BACKDROP reads RATIO`, the text collapsed and cut at 40
 * characters, the backdrop composited over the canvas, and the ratio at two decimals.
 * @example
 * ```ts
 * describeSubject(link, readPaintedContrast(link)) // 'a.nav-link "Features" rgba(56, 58, 66, 0.65) on 240,240,240,1 reads 3.78'
 * ```
 */
export function describeSubject(element: Element, ratio: number): string {
	const classes = (element.getAttribute('class') ?? '').trim().replaceAll(/\s+/gu, '.')
	const text = (element.textContent ?? '').trim().replaceAll(/\s+/gu, ' ').slice(0, 40)
	return `${element.localName}${classes === '' ? '' : `.${classes}`} "${text}" ${readStyle(element, 'color')} on ${readBackdrop(element, CANVAS_COLOR).join(',')} reads ${ratio.toFixed(2)}`
}

/** Compares a mounted specimen with its published-sheet counterpart in an isolated document.
 * @param element - The mounted reference control, cell, or live overlay.
 * @returns Differing inherited paint and intrinsic geometry properties.
 */
export async function readReferenceIsolation(element: Element): Promise<readonly string[]> {
	const frame = document.createElement('iframe')
	frame.title = 'Published sheet isolation'
	frame.width = String(innerWidth)
	frame.height = String(innerHeight)
	document.body.append(frame)
	try {
		const isolated = requireValue(frame.contentDocument)
		isolated.open()
		isolated.write('<!doctype html><html><head></head><body></body></html>')
		isolated.close()
		if (isolated.compatMode !== 'CSS1Compat')
			throw new Error('Isolation document is not in standards mode')
		isolated.documentElement.setAttribute(
			'data-bs-theme',
			requireValue(document.documentElement.getAttribute('data-bs-theme')),
		)
		// The reference follows the mounted look: the pack attribute and the themes sheet travel
		// with the mode, so a One Half reading compares against One Half's published values.
		const pack = document.documentElement.getAttribute('data-vn-theme')
		if (pack !== null) isolated.documentElement.setAttribute('data-vn-theme', pack)
		// Published contrast scopes travel with the specimen; application selectors do not.
		for (const name of Object.values(CLASS_NAMES.veneer.modifiers.contrast))
			if (element.closest(`.${name}`) !== null) isolated.body.classList.add(name)
		for (const id of [
			'veneer-bootstrap',
			'veneer-styles',
			'veneer-themes',
			'veneer-onehalf',
			'veneer-highcontrast',
		]) {
			const sheet = document.getElementById(id)
			if (sheet !== null) isolated.head.append(sheet.cloneNode(true))
		}
		const root = element.closest('section') ?? element
		const clone = root.cloneNode(true)
		if (!(clone instanceof Element)) throw new Error('Reference clone is not an element')
		isolated.body.append(clone)
		const originals = [root, ...root.querySelectorAll('*')]
		const copies = [clone, ...clone.querySelectorAll('*')]
		const specimen = requireValue(copies[originals.indexOf(element)])
		await waitForFrame()
		const actual = getComputedStyle(element)
		const expected = requireValue(frame.contentWindow).getComputedStyle(specimen)
		return REFERENCE_PROPERTIES.filter(
			(property) => actual.getPropertyValue(property) !== expected.getPropertyValue(property),
		).map(
			(property) =>
				`${property}: ${actual.getPropertyValue(property)} != ${expected.getPropertyValue(property)}`,
		)
	} finally {
		frame.remove()
	}
}

/** Properties whose inherited paint and intrinsic geometry app CSS must leave to published sheets. */
export const REFERENCE_PROPERTIES = Object.freeze([
	'font-family',
	'font-size',
	'font-weight',
	'line-height',
	'letter-spacing',
	'color',
	'background-color',
	'padding-top',
	'padding-right',
	'padding-bottom',
	'padding-left',
	'border-top-width',
	'border-right-width',
	'border-bottom-width',
	'border-left-width',
	'border-top-left-radius',
	'min-height',
	'box-shadow',
])

/** Holds the showcase the last build mounted; a second mount would put every control on the page twice, so each build takes the last one out. */
export class ShowcaseMount {
	#showcase: Showcase | undefined

	/** Reports whether a showcase is mounted. */
	get mounted(): boolean {
		return this.#showcase !== undefined
	}

	/**
	 * Holds a started showcase as the mounted one.
	 * @param showcase - The showcase the build started.
	 */
	hold(showcase: Showcase): void {
		this.#showcase = showcase
	}

	/** Destroys the mounted showcase and does nothing when none is mounted. */
	release(): void {
		this.#showcase?.destroy()
		this.#showcase = undefined
	}
}

/** Holds the one showcase the page carries. */
const SHOWCASE_MOUNT = new ShowcaseMount()

/**
 * Mounts a fresh showcase page through the application's own entity, replacing an earlier mount.
 *
 * @param options - The stores handed to the showcase's screens; a screen handed none creates its own.
 * @returns The started showcase, under the light color mode.
 *
 * @remarks
 * The application is imported dynamically, so a project that loads this module as a setup file and
 * never builds the showcase never loads the application either.
 *
 * @example
 * ```ts
 * const showcase = await buildShowcase()
 * document.title // 'Veneer showcase'
 * showcase.destroy()
 * ```
 */
export async function buildShowcase(options: ShowcaseOptions = {}): Promise<Showcase> {
	const { Showcase } = await import('@app/browser')
	destroyShowcase()
	const showcase = new Showcase(document, options)
	showcase.start()
	SHOWCASE_MOUNT.hold(showcase)
	await showcase.ready
	return showcase
}

/**
 * Mounts the showcase at a journey's viewport and selects its theme through the header.
 * @param variant - The project's declared theme and viewport.
 * @param motion - If `true`, requires default motion; if `false`, stages reduced motion.
 * @param options - The stores handed to the showcase's screens; a screen handed none creates its own.
 * @param activate - If `true`, presses the theme button even when selected; if `false`, keeps a matching mounted theme.
 * @returns The mounted showcase after its theme and paint settle.
 * @example
 * ```ts
 * await buildJourney({ name: 'dark-390', width: 390, height: 844 }, true)
 * ```
 */
export async function buildJourney(
	variant: JourneyVariant,
	motion: boolean,
	options: ShowcaseOptions = {},
	activate = false,
): Promise<Showcase> {
	if (!motion) await stageMedia({ motion: false })
	else if (matchMedia('(prefers-reduced-motion: reduce)').matches)
		throw new Error('Default-motion journey found reduced motion')
	if (innerWidth !== variant.width || innerHeight !== variant.height)
		await page.viewport(variant.width, variant.height)
	const showcase = await buildShowcase(options)
	await applyTheme(variant.name, activate)
	return showcase
}

/**
 * Reaches a role and name by reading each focused Tab stop without searching the document's roles.
 * @param role - The destination's accessible role.
 * @param name - The destination's exact accessible name.
 * @returns The reachable destination after forward Tab traversal.
 * @throws Thrown when focus is absent, a stop is hidden, or the Tab order ends or cycles without the destination.
 * @remarks
 * Unlike the published resolver-driven traversal, this walk reads only the element Tab reached.
 * It requires an already focused control and refuses every hidden stop along the route. The refusal
 * is this verb's own: the published `walkFocus` returns every stop and refuses none.
 * @example
 * ```ts
 * await traverseFocus('textbox', 'Email address')
 * ```
 */
export async function traverseFocus(role: string, name: string): Promise<HTMLElement> {
	await pressKeys('{Tab}')
	const reached = await walkFocus((focused) => {
		if (!isReachable(focused) || !isRendered(focused))
			throw new Error('Tab reached a hidden or disabled stop')
		return readRole(focused) === role && readName(focused) === name
	})
	const destination = reached.at(-1)
	if (destination && readRole(destination) === role && readName(destination) === name)
		return destination
	throw new Error(
		`Tab never reached ${role} "${name}": ${reached.map((element) => `${readRole(element)}:${readName(element)}`).join(' > ')}`,
	)
}

/**
 * Destroys the showcase the last `buildShowcase` call mounted, and does nothing when none is mounted.
 *
 * @example
 * ```ts
 * afterEach(destroyShowcase)
 * ```
 */
export function destroyShowcase(): void {
	componentRegions.clear()
	SHOWCASE_MOUNT.release()
}

/**
 * Resets the page a showcase case leaves behind: destroys the mounted showcase, clears the hash, and
 * restores the tester's viewport.
 *
 * @param viewport - The width and height the test file started with.
 * @returns A promise that settles after the viewport change.
 *
 * @example
 * ```ts
 * afterEach(() => resetShowcase({ width: innerWidth, height: innerHeight }))
 * ```
 */
export async function resetShowcase(viewport: {
	readonly width: number
	readonly height: number
}): Promise<void> {
	destroyShowcase()
	history.replaceState(null, '', `${location.pathname}${location.search}`)
	if (innerWidth !== viewport.width || innerHeight !== viewport.height)
		await page.viewport(viewport.width, viewport.height)
}

/**
 * Reads whether the one reachable button carrying a label announces itself pressed.
 *
 * @param label - The button's exact accessible name.
 * @returns True if the button announces `aria-pressed="true"`; false otherwise.
 * @throws Thrown when no reachable button, or more than one, carries the label.
 *
 * @example
 * ```ts
 * readPressed('Light') // true
 * ```
 */
export function readPressed(label: string): boolean {
	return readStates(resolveRendered('button', label)).includes('pressed=true')
}

/**
 * Resolves the header's button for a color mode, apart from a specimen that shows the same name.
 *
 * @param theme - The color mode the button selects.
 * @returns The banner's button, or the page's one button of that name where no banner holds it.
 * @throws Thrown when the page renders no such button, or renders more than one outside a banner.
 *
 * @example
 * ```ts
 * readName(resolveThemeButton('dark')) // 'Dark'
 * ```
 */
export function resolveThemeButton(theme: Theme): HTMLElement {
	const button = page
		.getByRole('banner')
		.getByRole('button', { name: THEME_LABELS[theme], exact: true })
		.elements()
		.find((element) => element instanceof HTMLElement)
	return button ?? resolveRendered('button', THEME_LABELS[theme])
}

/**
 * Reads the color mode the Color mode buttons announce as selected.
 *
 * @returns The theme whose button announces itself pressed, or the root's mode while System does.
 * @throws Thrown when Light and Dark both announce themselves pressed, or no button of the group does.
 *
 * @example
 * ```ts
 * readTheme() // 'light'
 * ```
 */
export function readTheme(): Theme {
	const [light, dark] = (['light', 'dark'] as const).map((theme) =>
		readStates(resolveThemeButton(theme)).includes('pressed=true'),
	)
	if (light !== dark) return light ? 'light' : 'dark'
	const followed = document.querySelector(
		'[data-workbench-banner] button[value="system"][aria-pressed="true"]',
	)
	const theme = parseTheme(document.documentElement.getAttribute('data-bs-theme') ?? '')
	if (light || followed === null || theme === undefined)
		throw new Error(`The Color mode buttons announce ${light ? 'both' : 'neither'} as pressed`)
	return theme
}

/**
 * Parses the color mode a theme or a journey variant name selects.
 *
 * @param name - A theme, or a variant name whose first hyphen-separated segment is a theme.
 * @returns The theme, or `undefined` when the first segment names none.
 *
 * @example
 * ```ts
 * parseTheme('dark-390') // 'dark'
 * parseTheme('desktop') // undefined
 * ```
 */
export function parseTheme(name: string): Theme | undefined {
	const [segment] = name.split('-')
	return segment === 'light' || segment === 'dark' ? segment : undefined
}

/**
 * Holds each running animation that a scroll position drives at the value it shows.
 *
 * @returns A function that lets the held animations follow the scroll position again.
 *
 * @remarks Such an animation finishes at the end of its range and never by time, so a wait for the
 * animations of the whole page would never return while one runs.
 *
 * @example
 * ```ts
 * const release = holdScrollAnimations()
 * await waitForAnimations(document.body)
 * release()
 * ```
 */
export function holdScrollAnimations(): () => void {
	const held = document
		.getAnimations()
		.filter(
			(animation) =>
				animation.playState === 'running' && !(animation.timeline instanceof DocumentTimeline),
		)
	for (const animation of held) animation.pause()
	return () => {
		for (const animation of held) animation.play()
	}
}

/**
 * Settles the page for a placed capture while each scroll-driven animation holds its value.
 *
 * @param options - The wait and pointer options of `settleCapture`.
 * @returns A function that releases what `settleCapture` holds.
 *
 * @example
 * ```ts
 * const release = await settlePlacement(COMPONENT_WAIT)
 * release()
 * ```
 */
export async function settlePlacement(
	options: Parameters<typeof settleCapture>[0],
): Promise<() => void> {
	const release = holdScrollAnimations()
	try {
		return await settleCapture(options)
	} finally {
		release()
	}
}

/**
 * Waits until no finite animation or transition runs anywhere in the document body.
 *
 * @returns A promise resolving after one frame and the settled paint.
 *
 * @remarks An animation that a scroll position drives holds its value during the wait.
 *
 * @example
 * ```ts
 * await clickAccessible('button', 'Dark')
 * await waitForPaint()
 * ```
 */
export async function waitForPaint(): Promise<void> {
	await waitForFrame()
	const release = holdScrollAnimations()
	try {
		await waitForAnimations(document.body, COMPONENT_WAIT)
	} finally {
		release()
	}
}

/**
 * Selects a color mode through its Color mode button and waits for the settled paint.
 *
 * @param name - A theme, or a journey variant name such as `dark-390` that opens with one.
 * @param activate - If `true`, presses even a selected button; if `false`, keeps a matching mounted theme. Default: `true`.
 * @returns A promise resolving after the button announces itself pressed and the paint settles.
 * @throws Thrown when the name selects no theme, or the button is unreachable or never pressed.
 *
 * @example
 * ```ts
 * await applyTheme(inject('variant'))
 * ```
 */
export async function applyTheme(name: string, activate = true): Promise<void> {
	const theme = parseTheme(name)
	if (theme === undefined) throw new Error(`The name ${name} selects no color mode`)
	if (activate || readTheme() !== theme) {
		await page.elementLocator(resolveThemeButton(theme)).click()
		await waitForCondition(
			`the ${THEME_LABELS[theme]} button announces itself pressed`,
			() => readStates(resolveThemeButton(theme)).includes('pressed=true'),
			COMPONENT_WAIT,
		)
	}
	await waitForPaint()
}

/**
 * Resolves the one specimen figure a caption title names.
 *
 * @param title - The specimen's exact caption title, which is the figure's accessible name.
 * @returns The `figure` element.
 * @throws Thrown when no figure, or more than one, carries the title.
 *
 * @example
 * ```ts
 * resolveSpecimen('Index over source order').localName // 'figure'
 * ```
 */
export function resolveSpecimen(title: string): HTMLElement {
	const figures = page.getByRole('figure', { name: title, exact: true }).elements()
	if (figures.length !== 1) {
		throw new Error(`Specimen "${title}" names ${figures.length} figures`)
	}
	const [figure] = figures
	if (!(figure instanceof HTMLElement)) throw new Error(`Specimen "${title}" is not an HTML figure`)
	return figure
}

/**
 * Reads the list a suggestion field opens: the words of its shown rows and the room it stands in.
 *
 * @param field - The input or text area of an Autocomplete, Combobox, or Tags input host.
 * @returns Whether the list is open, the label of each shown option, the words of each shown row beside
 * the options, the least height of a shown option, whether the list stands inside the view, and
 * whether it covers any part of the field.
 *
 * @example
 * ```ts
 * readSuggestionList(input).options // ['Gdańsk', 'Gdynia']
 * ```
 */
export function readSuggestionList(field: Element): {
	readonly open: boolean
	readonly options: readonly string[]
	readonly rows: readonly string[]
	readonly least: number
	readonly inside: boolean
	readonly covers: boolean
} {
	const host = field.closest('[data-vn-autocomplete], [data-vn-combobox], [data-vn-tagger]')
	const frame = requireValue(host?.querySelector('[popover]'))
	const shown = [...frame.querySelectorAll('[role="option"]')].filter((option) =>
		option.checkVisibility(),
	)
	const box = field.getBoundingClientRect()
	const list = frame.getBoundingClientRect()
	return Object.freeze({
		open: frame.matches(':popover-open'),
		options: shown.map(
			(option) =>
				option.getAttribute('data-vn-label') ?? option.textContent.replace(/\s+/gu, ' ').trim(),
		),
		rows: [
			...frame.querySelectorAll(
				'[data-vn-empty], [data-vn-slow], [data-vn-short], [data-vn-failed]',
			),
		]
			.filter((row) => row.checkVisibility())
			.map((row) => row.textContent.replace(/\s+/gu, ' ').trim()),
		least: Math.min(...shown.map((option) => option.getBoundingClientRect().height)),
		inside:
			list.top >= -0.5 &&
			list.bottom <= innerHeight + 0.5 &&
			list.left >= -0.5 &&
			list.right <= innerWidth + 0.5,
		covers: list.top < box.bottom - 0.5 && list.bottom > box.top + 0.5,
	})
}

/**
 * Reads what a command palette shows a person: its rows, the row a press of Enter runs, the sentence
 * it speaks, and the room it takes.
 *
 * @param host - The `data-vn-palette` modal.
 * @returns The label of each shown option in document order, the label of the active option, the
 * words of each shown row beside the options, the sentence of the status output, the box of the
 * dialog and of the list as left, top, width, and height in whole pixels, the shown options that
 * stand whole in the list's view, and the shown options of less than 44 px.
 *
 * @example
 * ```ts
 * readPalette(host).active // 'Tern Haulage'
 * ```
 */
export function readPalette(host: Element): {
	readonly options: readonly string[]
	readonly active: string
	readonly rows: readonly string[]
	readonly spoken: string
	readonly dialog: readonly number[]
	readonly list: readonly number[]
	readonly whole: readonly string[]
	readonly narrow: readonly string[]
} {
	const body = requireValue(host.querySelector('.modal-body'))
	const view = body.getBoundingClientRect()
	const shown = [...host.querySelectorAll('[role="option"]')]
		.filter((option) => option.checkVisibility())
		.map((option) => ({
			label:
				option.getAttribute('data-vn-label') ?? option.textContent.replace(/\s+/gu, ' ').trim(),
			active: option.hasAttribute('data-vn-current'),
			box: option.getBoundingClientRect(),
		}))
	const [dialog = [], list = []] = [
		requireValue(host.querySelector('.modal-content')).getBoundingClientRect(),
		view,
	].map((box) => [box.left, box.top, box.width, box.height].map((length) => Math.round(length)))
	return Object.freeze({
		options: shown.map(({ label }) => label),
		active: shown.find(({ active }) => active)?.label ?? '',
		rows: [
			...host.querySelectorAll('[data-vn-empty], .dropdown-menu [data-vn-slow], [data-vn-failed]'),
		]
			.filter((row) => row.checkVisibility())
			.map((row) => row.textContent.replace(/\s+/gu, ' ').trim()),
		spoken: host.querySelector('output')?.textContent ?? '',
		dialog,
		list,
		whole: shown
			.filter(
				({ box }) =>
					box.top >= view.top - 0.5 && box.bottom <= Math.min(view.bottom, innerHeight) + 0.5,
			)
			.map(({ label }) => label),
		narrow: shown.filter(({ box }) => box.height < 43.5).map(({ label }) => label),
	})
}

/**
 * Presses the button that opens a command palette and waits until its field and its list are ready.
 *
 * @param id - The id of the `data-vn-palette` modal, which a `data-bs-target` button opens.
 * @returns The palette, its field, the button, the figure around them, and the status line of the
 * figure, which is absent in a figure without one.
 * @throws Thrown when the page holds no such palette, field, button, or figure, and when the palette
 * does not open in time.
 *
 * @example
 * ```ts
 * const { host, input } = await openPalette('command-palette-bar-dialog')
 * ```
 */
export async function openPalette(id: string): Promise<{
	readonly host: HTMLElement
	readonly input: HTMLInputElement
	readonly button: HTMLElement
	readonly figure: HTMLElement
	readonly line: Element | null
}> {
	const host = requireValue(document.getElementById(id))
	const input = requireValue(host.querySelector('input'))
	const button = requireValue(
		document.querySelector<HTMLElement>(`[data-bs-toggle="modal"][data-bs-target="#${id}"]`),
	)
	const figure = requireValue(button.closest('figure'))
	await page.elementLocator(button).click()
	await waitForCondition(
		`the palette ${id} opens`,
		() => document.activeElement === input && host.hasAttribute('data-vn-shown'),
		COMPONENT_WAIT,
	)
	return Object.freeze({
		host,
		input,
		button,
		figure,
		line: figure.querySelector('[data-palette-state] [role="status"]'),
	})
}

/** Holds a receipt longer than five lines at 320 px, with a word wider than the toast. */
export const LONG_RECEIPT =
	'Shipment NWF-20418 waits for its papers. The archive holds NWF-20418-commercial-invoice-packing-list-certificate-of-origin.pdf as a draft. Send the stamped copy to the customs desk by 16:00, or the shipment waits for the next sailing.'

/**
 * Collects the toasts a stack shows and has finished showing, in document order.
 *
 * @param stack - The `data-vn-toaster` host.
 * @returns Each settled toast; a waiting, an arriving, and a leaving toast are left out.
 *
 * @example
 * ```ts
 * collectShownToasts(stack).map((toast) => toast.innerText) // ['Receipt saved.']
 * ```
 */
export function collectShownToasts(stack: Element): readonly HTMLElement[] {
	return [...stack.querySelectorAll<HTMLElement>(':scope > .toast.show:not(.showing)')]
}

/**
 * Collects the popovers and tooltips the engine holds in the page, in document order.
 *
 * @returns Each panel with the id the engine gives it, an arriving and a leaving one among them; a
 * panel that a page shows at rest carries no id and is left out.
 *
 * @example
 * ```ts
 * collectOpenTips().length // 0
 * ```
 */
export function collectOpenTips(): readonly HTMLElement[] {
	return [...document.querySelectorAll<HTMLElement>('.popover[id], .tooltip[id]')]
}

/**
 * Waits until the page holds one popover or tooltip, that panel shows the text, and its fade ends.
 *
 * @param text - The text the panel's words include.
 * @returns A promise resolving to the panel.
 * @throws Thrown when the budget passes first.
 *
 * @example
 * ```ts
 * const panel = await waitForTip('Out for delivery')
 * ```
 */
export async function waitForTip(text: string): Promise<HTMLElement> {
	await waitForCondition(
		`one tip shows ${text}`,
		() => {
			const [panel, ...rest] = collectOpenTips()
			return rest.length === 0 && panel?.matches('.show') === true && panel.innerText.includes(text)
		},
		COMPONENT_WAIT,
	)
	await waitForPaint()
	return requireValue(collectOpenTips()[0])
}

/**
 * Waits until the page holds no popover and no tooltip.
 *
 * @returns A promise resolving after the last panel leaves.
 * @throws Thrown when the budget passes first.
 *
 * @example
 * ```ts
 * await pressKeys('{Escape}')
 * await waitForNoTip()
 * ```
 */
export async function waitForNoTip(): Promise<void> {
	await waitForCondition('no tip stands', () => collectOpenTips().length === 0, COMPONENT_WAIT)
}

/**
 * Reads whether an open popover or tooltip stands inside the view and off its trigger.
 *
 * @param trigger - The element that opened the panel.
 * @param panel - The open panel.
 * @returns Whether every edge of the panel keeps the engine's 8 pixels to the view, whether the panel
 * covers no part of the trigger, and whether the page itself gained no sideways scroll.
 *
 * @example
 * ```ts
 * readTipFit(trigger, panel) // { inside: true, clear: true, still: true }
 * ```
 */
export function readTipFit(
	trigger: Element,
	panel: Element,
): { readonly inside: boolean; readonly clear: boolean; readonly still: boolean } {
	const box = panel.getBoundingClientRect()
	const host = trigger.getBoundingClientRect()
	const root = document.documentElement
	return Object.freeze({
		inside:
			box.left >= 7.5 &&
			box.top >= 7.5 &&
			box.right <= root.clientWidth - 7.5 &&
			box.bottom <= root.clientHeight - 7.5,
		clear:
			box.right <= host.left + 0.5 ||
			box.left >= host.right - 0.5 ||
			box.bottom <= host.top + 0.5 ||
			box.top >= host.bottom - 0.5,
		still: root.scrollWidth === root.clientWidth,
	})
}

/**
 * Opens each trigger in turn as a person does, and collects the panels that miss the view or cover
 * their trigger.
 *
 * @param triggers - The triggers in document order; a popover's trigger and a `click` one are pressed,
 * and every other one is hovered.
 * @returns One line for each panel that departs, with its trigger's words and the reading.
 * @throws Thrown when a trigger opens no panel, or when the panel its neighbor in the same figure left
 * open covers it.
 * @remarks A panel stays open until the next trigger of its figure opens, so a row whose panels cover
 * its own triggers fails. The last panel of a figure closes before the next figure's trigger.
 *
 * @example
 * ```ts
 * expect(await collectTipDepartures(triggers)).toStrictEqual([])
 * ```
 */
export async function collectTipDepartures(
	triggers: readonly HTMLElement[],
): Promise<readonly string[]> {
	const departures: string[] = []
	for (const [index, trigger] of triggers.entries()) {
		const popover = trigger.dataset.bsToggle === 'popover'
		const presses = (trigger.dataset.bsTrigger ?? (popover ? 'click' : 'hover')) === 'click'
		// The runner waits on an aria-disabled button until it is enabled, unless forced.
		const force = trigger.ariaDisabled === 'true'
		trigger.scrollIntoView({ block: 'center', behavior: 'instant' })
		await (presses ? userEvent.click(trigger, { force }) : userEvent.hover(trigger))
		await waitForCondition(
			`one panel shows for ${trigger.innerText.trim()}`,
			() => collectOpenTips().length === 1 && collectOpenTips()[0]?.matches('.show') === true,
			COMPONENT_WAIT,
		)
		await waitForPaint()
		const fit = readTipFit(trigger, requireValue(collectOpenTips()[0]))
		if (!fit.inside || !fit.clear || !fit.still)
			departures.push(`${trigger.innerText.trim()}: ${JSON.stringify(fit)}`)
		if (triggers[index + 1]?.closest('figure') === trigger.closest('figure')) continue
		if (presses) await userEvent.click(trigger, { force })
		trigger.blur()
		await parkPointer()
		await waitForNoTip()
	}
	return departures
}

/** Collects every element under a root in document order, with the content of each `template` element after it. */
export function collectElements(root: ParentNode): readonly Element[] {
	return [...root.querySelectorAll('*')].flatMap((element) =>
		element instanceof HTMLTemplateElement
			? [element, ...collectElements(element.content)]
			: [element],
	)
}

/**
 * Collects the classes a section shows: those of its elements, of its templates' content, and those a
 * trigger names in `data-bs-custom-class`.
 *
 * @param root - The section element.
 * @returns The class tokens, each one time.
 *
 * @example
 * ```ts
 * collectShownClasses(section).has('popover-lg') // true where a trigger names it
 * ```
 */
export function collectShownClasses(root: ParentNode): ReadonlySet<string> {
	return new Set(
		collectElements(root).flatMap((element) => [
			...element.classList,
			...(element.getAttribute('data-bs-custom-class') ?? '').split(/\s+/u).filter(Boolean),
		]),
	)
}

/**
 * Reads how a toast holds its text: the box of its close button, the lines of text in view, and
 * whether the rest scrolls.
 *
 * @param toast - A shown toast with a `btn-close` and a `data-vn-toast-text` slot.
 * @returns The width and height of the close button in pixels, whether the toast and the view hold
 * the button whole, the whole lines the text shows, and whether more text stands past them.
 * @throws Thrown when the toast holds no close button or no text slot.
 *
 * @example
 * ```ts
 * readToastFit(toast) // { close: [21, 21], whole: true, lines: 5, scrolls: true }
 * ```
 */
export function readToastFit(toast: Element): {
	readonly close: readonly number[]
	readonly whole: boolean
	readonly lines: number
	readonly scrolls: boolean
} {
	const close = requireValue(toast.querySelector<HTMLElement>('.btn-close'))
	const slot = requireValue(toast.querySelector<HTMLElement>('[data-vn-toast-text]'))
	const body = slot.closest('.toast-body') ?? slot
	const text = body.querySelector('button') === null ? body : slot
	const button = close.getBoundingClientRect()
	const frame = toast.getBoundingClientRect()
	const room =
		text.clientHeight - readPixels(text, 'padding-top') - readPixels(text, 'padding-bottom')
	return {
		close: [button.width, button.height].map(Math.round),
		whole:
			button.left >= frame.left &&
			button.right <= frame.right &&
			button.top >= frame.top &&
			button.bottom <= frame.bottom &&
			frame.left >= 0 &&
			frame.right <= innerWidth &&
			frame.top >= 0 &&
			frame.bottom <= innerHeight,
		lines: Math.round(room / readPixels(text, 'line-height')),
		scrolls: text.scrollHeight > text.clientHeight,
	}
}

/**
 * Lists words the interface never prints: the leaked JavaScript values a template can render.
 *
 * @example
 * ```ts
 * LEAKED_VALUES.test('Rotterdam, undefined') // true
 * ```
 */
export const LEAKED_VALUES = /\bundefined\b|\bNaN\b|\[object |\bnull\b/u

/**
 * Collects the blocks of the main region: each group's heading and sections.
 *
 * @returns The group headings and sections in page order.
 * @throws Thrown when the page renders no main region.
 *
 * @remarks
 * The population is the children of each group block the main region holds, a population that
 * carries no single role, so it is walked through the platform's child lists.
 *
 * @example
 * ```ts
 * collectBootstrapGroups()[0]?.id // 'group-layout'
 * ```
 */
export function collectBootstrapGroups(): readonly Element[] {
	const main = page.getByRole('main').element()
	return Object.freeze([...main.querySelectorAll('[data-workbench-screen] > section')])
}

/**
 * Writes `x` runs of halving length under numbered keys until a one-character run throws.
 * @param storage - The storage area to fill.
 * @param size - Length of the run to try next.
 * @param index - Number of the next `veneer-fill` key.
 * @returns Every key written, in write order.
 * @example
 * fillStorageFrom(localStorage, 1 << 20, 0)
 */
export function fillStorageFrom(storage: Storage, size: number, index: number): readonly string[] {
	if (size < 1) return []
	const key = `veneer-fill-${index}`
	try {
		storage.setItem(key, 'x'.repeat(size))
	} catch {
		return fillStorageFrom(storage, Math.floor(size / 2), index)
	}
	return [key, ...fillStorageFrom(storage, size, index + 1)]
}

/**
 * Fills a storage area until a write of one more character throws, and returns the keys it wrote.
 *
 * @param storage - The storage area to fill, such as `localStorage`.
 * @returns Every key the fill wrote, in write order, for the caller to remove in its `finally`.
 *
 * @remarks
 * The fill writes halving runs of `x` under `veneer-fill-N` keys until a one-character value
 * throws, then writes empty values under one-character keys until that throws too. After it, the
 * area refuses a new key holding one character, so every remembered choice the caller attempts
 * throws as the browser's quota refusal, not as a replaced method.
 *
 * @example
 * ```ts
 * const keys = fillStorage(localStorage)
 * try {
 * 	localStorage.setItem('k', 'x') // throws QuotaExceededError
 * } finally {
 * 	for (const key of keys) localStorage.removeItem(key)
 * }
 * ```
 */
export function fillStorage(storage: Storage): readonly string[] {
	const keys: string[] = [...fillStorageFrom(storage, 1 << 20, 0)]
	for (const key of 'abcdefghijklmnopqrstuvwxyz') {
		if (storage.getItem(key) !== null) continue
		try {
			storage.setItem(key, '')
			keys.push(key)
		} catch {
			break
		}
	}
	return Object.freeze(keys)
}

// Resolves the banner's Theme menu toggle button.
function resolveThemeToggle(): HTMLElement {
	const toggle = document.querySelector<HTMLElement>(
		'[data-workbench-banner] button.dropdown-toggle',
	)
	if (toggle === null || !isRendered(toggle))
		throw new Error('No interactive element opens the Theme menu')
	return toggle
}

/**
 * Reads the theme pack the Theme menu announces as applied.
 *
 * @returns `'onehalf'` or `'highcontrast'` when that menu item announces itself pressed, and
 * `undefined` when `Default` does, which is Bootstrap's own look.
 * @throws Thrown when no Theme menu renders, or its items do not announce one valid choice.
 *
 * @example
 * ```ts
 * readPack() // undefined on a fresh mount with nothing remembered
 * ```
 */
export function readPack(): Pack | undefined {
	const toggle = resolveThemeToggle()
	const menu = toggle.parentElement?.querySelector('.dropdown-menu')
	const pressed = menu?.querySelectorAll<HTMLButtonElement>(
		'button.dropdown-item[aria-pressed="true"]',
	)
	if (pressed === undefined || pressed.length !== 1)
		throw new Error(`The Theme menu announces ${pressed?.length ?? 0} items as pressed`)
	const value = pressed[0]?.value
	if (value === '') return undefined
	if (value === 'onehalf' || value === 'highcontrast') return value
	throw new Error(`The Theme menu announces an unknown pack "${String(value)}"`)
}

/**
 * Applies a theme pack, or restores Bootstrap's own look, through the Theme menu and waits for the
 * settled paint.
 *
 * @param selected - A pack name (`'onehalf'` or `'highcontrast'`), `undefined` for Default, or a
 * boolean (`true` for `'onehalf'`, `false` for Default).
 * @returns A promise resolving after the menu closes with the requested theme applied and the paint
 * settles. The menu opens only when the applied theme differs from the request.
 * @throws Thrown when no Theme menu renders or the requested item never applies.
 *
 * @example
 * ```ts
 * await applyPack('highcontrast')
 * readPack() // 'highcontrast'
 * ```
 */
export async function applyPack(selected: boolean | Pack | undefined): Promise<void> {
	const target: Pack | undefined =
		selected === true ? 'onehalf' : selected === false ? undefined : selected
	if (readPack() !== target) {
		const toggle = resolveThemeToggle()
		await page.elementLocator(toggle).click()
		await waitForCondition(
			'the Theme menu opens',
			() => toggle.getAttribute('aria-expanded') === 'true',
			COMPONENT_WAIT,
		)
		const label =
			target === 'onehalf' ? PACK_LABEL : target === 'highcontrast' ? 'High contrast' : 'Default'
		await page.getByRole('banner').getByRole('button', { name: label, exact: true }).click()
		await waitForCondition(
			`the Theme menu applies ${label} and closes`,
			() => toggle.getAttribute('aria-expanded') === 'false' && readPack() === target,
			COMPONENT_WAIT,
		)
	}
	await waitForPaint()
}

/** Describes the named control and rendered reading a component row drives. */
export interface ComponentSpecimen {
	readonly region: string
	readonly control: string
	readonly text?: string
	readonly siblings?: readonly string[]
	readonly buttons?: ReadonlyMap<string, HTMLElement>
	readonly tabs?: ReadonlyMap<string, HTMLElement>
	readonly content?: Readonly<Record<string, string>>
	readonly options?: readonly string[]
	readonly focused?: boolean
	readonly opener?: string
	readonly indicators?: readonly string[]
	readonly dialog?: string
	readonly role?: string
	readonly clicks?: number
	readonly navigation?: string
	readonly widths?: readonly number[]
}

/** Budgets component statechart conditions under concurrent journey load. */
// Rule R3 reads 1,600 ms over task75-u7-probe-1, -2, task75-u7b-header-1, and
// -2: the slowest settle is the showcase scroll settle, 888.3 ms (scrollspy-390,
// motion true, task75-u7-probe-2), times the 1.6915 shared margin. The budget
// keeps 5,000 ms, 5.6 times that settle: a measured figure raises a bound and
// never lowers one that passes, because the suites also run on hosts no reading
// covers.
export const COMPONENT_WAIT = Object.freeze({ budget: 5_000 }) satisfies WaitOptions

/** Names the shipped disabled routes, their sections, targets, and optional opener. */
export const DISABLED_SPECIMENS = Object.freeze([
	{ id: 'alerts-disabled-dismiss', region: 'Alerts', target: 'alerts-refusal-alert' },
	{ id: 'toasts-disabled-dismiss', region: 'Toasts', target: 'toasts-refusal-toast' },
	{
		id: 'modal-disabled-dismiss',
		region: 'Modal',
		target: 'modal-live-archive',
		opener: 'Default',
	},
	{
		id: 'offcanvas-disabled-dismiss',
		region: 'Offcanvas',
		target: 'offcanvas-live-start',
		opener: 'Start',
	},
	{ id: 'offcanvas-disabled-toggle', region: 'Offcanvas', target: 'offcanvas-live-start' },
	{
		id: 'navs-tabs-disabled-tab',
		region: 'Navs and tabs',
		target: 'navs-tabs-tab-refusal-unavailable',
	},
	{
		id: 'navs-tabs-disabled-pill',
		region: 'Navs and tabs',
		target: 'navs-tabs-pill-refusal-unavailable',
	},
	{
		id: 'list-group-disabled-list',
		region: 'List group',
		target: 'list-group-list-refusal-unavailable',
	},
	{ id: 'dropdowns-disabled-toggle', region: 'Dropdowns', target: 'dropdowns-refusal-menu' },
])

/** Reads a disabled route's target and trigger without relying on component getters.
 * @param specimen - The shipped route being observed.
 * @returns Connection, classes, and ARIA values on both nodes.
 */
export function readDisabledSpecimen(specimen: (typeof DISABLED_SPECIMENS)[number]): string {
	return [specimen.id, specimen.target]
		.map((id) => {
			const element = document.getElementById(id)
			return element === null
				? `${id}: detached`
				: `${id}: ${[...element.attributes]
						.filter(({ name }) => name === 'class' || name.startsWith('aria-'))
						.map(({ name, value }) => `${name}=${value}`)
						.join(';')}`
		})
		.join('\n')
}

/**
 * Reads whether the body carries an inline `overflow`, which the scroll lock an open dialog or
 * drawer holds sets.
 * @returns True if the body's inline overflow is non-empty; false otherwise.
 * @remarks
 * A closing modal or offcanvas hides its panel first, fades its backdrop, and only then releases
 * the lock and returns focus to its opener, which can scroll the page. A case that measures the page
 * after closing an overlay waits for this to read false, not only for the panel to hide.
 * @example
 * ```ts
 * const lock = new BootstrapLock(document)
 * lock.acquire()
 * isPageLocked() // true
 * ```
 */
export function isPageLocked(): boolean {
	return document.body.style.getPropertyValue('overflow') !== ''
}

// Names an element by its tag and its collapsed text, cut at 40 characters, so a pointer refusal
// names an unnamed or hidden specimen and whatever covers it alike.
function describePointerTarget(element: Element | undefined): string {
	return element === undefined
		? 'nothing'
		: `${element.localName} "${(element.textContent ?? '').trim().replaceAll(/\s+/gu, ' ').slice(0, 40)}"`
}

/** Reads an outline button's foreground at rest, hover, pointer press, and with the active class.
 * @param button - A rendered, enabled outline button in the mounted showcase.
 * @returns The state colors and the solid counterpart's rest foreground.
 * @remarks Temporarily removes an existing active class and restores it after the reading, and
 * returns focus the press moved onto the button to the element that held it.
 * @throws Thrown when the button has no outline variant or an interaction cannot reach it.
 */
export async function readOutlineColors(button: HTMLElement): Promise<{
	readonly rest: string
	readonly hover: string
	readonly press: string
	readonly active: string
	readonly solid: string
	readonly contrast: { readonly hover: number; readonly press: number }
}> {
	const variant = requireValue(
		[...button.classList].find((name) => name.startsWith('btn-outline-')),
	)
	const selected = button.classList.contains('active')
	const focused = document.activeElement
	const counterpart = document.createElement('button')
	counterpart.className = `btn ${variant.replace('btn-outline-', 'btn-')}`
	button.after(counterpart)
	const solid = readStyle(counterpart, 'color')
	counterpart.remove()
	try {
		// Fullscreen requires native page focus even when Playwright reports document focus.
		await sendProtocol('Page.bringToFront')
		button.classList.remove('active')
		await parkPointer()
		// A transition outside the button can still move or cover it: a dialog or drawer the case has
		// closed releases its scroll lock and returns focus to its opener after its backdrop fades, and
		// that focus can scroll the page; a smooth scroll or a disclosure above can move the button; a
		// closing drawer can cover it. So the pointer waits for any overlay outside the button to let go
		// of the page, lets the box settle before the button is centred and again after, and lands once
		// the centre reaches the button, where the trusted pointer moves to the button's centre.
		const subject = describePointerTarget(button)
		await waitForCondition(
			`no overlay outside ${subject} holds the page`,
			() => button.closest('[aria-modal="true"]') !== null || !isPageLocked(),
			COMPONENT_WAIT,
		)
		await waitForStability(
			`${subject} holds its box before centring`,
			() => JSON.stringify(button.getBoundingClientRect().toJSON()),
			COMPONENT_WAIT,
		)
		button.scrollIntoView({ behavior: 'instant', block: 'center' })
		await waitForAnimations(button, COMPONENT_WAIT)
		await waitForStability(
			`${subject} holds its centred box`,
			() => JSON.stringify(button.getBoundingClientRect().toJSON()),
			COMPONENT_WAIT,
		)
		const rest = readStyle(button, 'color')
		try {
			await waitForCondition(
				`the pointer reaches ${subject} at its centre`,
				() => {
					const hit = readHit(button)
					return hit !== undefined && button.contains(hit)
				},
				COMPONENT_WAIT,
			)
		} catch (cause) {
			throw new Error(
				`The outline hover cannot reach ${subject}: its centre reaches ${describePointerTarget(readHit(button))}`,
				{ cause },
			)
		}
		const box = button.getBoundingClientRect()
		await sendProtocol('Input.dispatchMouseEvent', {
			type: 'mouseMoved',
			...readProtocolPoint(button),
		})
		await waitForAnimations(button, COMPONENT_WAIT)
		if (!button.matches(':hover'))
			throw new Error(
				`The outline hover missed ${subject}: its centre reaches ${describePointerTarget(readHit(button))}, and its box read ${JSON.stringify(box.toJSON())} at the move and ${JSON.stringify(button.getBoundingClientRect().toJSON())} after it`,
			)
		const hover = readStyle(button, 'color')
		const hovered = readPaintedContrast(button)
		await driveHold(() => button, readName(button))
		await waitForAnimations(button, COMPONENT_WAIT)
		if (!button.matches(':active')) throw new Error('The outline press missed its button')
		const press = readStyle(button, 'color')
		const pressed = readPaintedContrast(button)
		// Release outside the page so the color probe does not activate a header choice or opener. The
		// button-up clears the hold marker, so the cleanup below parks the pointer without releasing
		// again at the hold point, which would carry the pointer back over the button.
		await sendProtocol('Input.dispatchMouseEvent', {
			type: 'mouseReleased',
			x: -1,
			y: -1,
			button: 'left',
			buttons: 0,
			clickCount: 1,
		})
		document.documentElement.removeAttribute(POINTER_HOLD)
		await parkPointer()
		await releasePointer()
		button.classList.add('active')
		await waitForAnimations(button, COMPONENT_WAIT)
		return {
			rest,
			hover,
			press,
			active: readStyle(button, 'color'),
			solid,
			contrast: { hover: hovered, press: pressed },
		}
	} finally {
		await releasePointer()
		button.classList.toggle('active', selected)
		// The press focuses the button, and a tip that opens on focus would stay over the next
		// specimen, so focus returns where the reading found it.
		if (document.activeElement === button && focused !== button) {
			if (focused instanceof HTMLElement && focused !== document.body)
				focused.focus({ preventScroll: true })
			else button.blur()
		}
	}
}

/** Collects rendered controls across the showcase's mixed native and ARIA roles.
 * @returns The mounted controls, including withheld controls and roving siblings.
 */
export function collectShowcaseControls(): readonly HTMLElement[] {
	return [...document.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(isRendered)
}

/** Collects the native sequential focus population, accounting for radio-group selection.
 * @returns The controls that a forward Tab walk must reach.
 */
export function collectShowcaseTabStops(): readonly HTMLElement[] {
	const controls = collectShowcaseControls()
	return controls.filter(
		(control) =>
			control.tabIndex >= 0 &&
			!control.matches(':disabled') &&
			!(
				control instanceof HTMLInputElement &&
				control.type === 'radio' &&
				control.name !== '' &&
				!control.checked &&
				controls.some(
					(sibling) =>
						sibling instanceof HTMLInputElement &&
						sibling.type === 'radio' &&
						sibling.name === control.name &&
						sibling.checked,
				)
			),
	)
}

/** Carries one look a contrast scope is proven in: a color mode, and whether One Half applies. */
export interface ContrastLook {
	/** Names the look in a case title and a failure. */
	readonly name: string
	/** Holds the `data-bs-theme` value. */
	readonly mode: 'light' | 'dark'
	/** If `true`, the look applies the One Half pack; if `false`, Bootstrap's own look. */
	readonly pack: boolean
}

/**
 * Lists the four looks a contrast scope is proven in: each color mode under Bootstrap's look and
 * under One Half.
 *
 * @example
 * ```ts
 * CONTRAST_LOOKS.map(({ name }) => name) // ['light', 'dark', 'One Half light', 'One Half dark']
 * ```
 */
export const CONTRAST_LOOKS: readonly ContrastLook[] = Object.freeze([
	Object.freeze<ContrastLook>({ name: 'light', mode: 'light', pack: false }),
	Object.freeze<ContrastLook>({ name: 'dark', mode: 'dark', pack: false }),
	Object.freeze<ContrastLook>({ name: 'One Half light', mode: 'light', pack: true }),
	Object.freeze<ContrastLook>({ name: 'One Half dark', mode: 'dark', pack: true }),
])

/**
 * Supplies the planted controls a focus ring is read on, one of each kind Bootstrap draws a ring
 * for: filled, outline, link, and bare buttons, links, fields, a select, a text area, a check box, a
 * radio, a switch, a range, a nav link, a pill, an accordion button, a page link, a close button, a
 * list row, a menu item, a summary, a scroll stop, a toggle button behind its hidden input, an
 * input group that holds a field beside a button, a link on a solid primary fill, and a button on a
 * solid dark fill that carries its own dark `data-bs-theme` scope.
 *
 * @remarks
 * Each focusable element sits on the page surface or on a tertiary panel, so the ring is read on
 * two surfaces. Every radio is unnamed, so each takes its own Tab stop. A fixed fill that is dark in
 * both color modes carries a `data-bs-theme="dark"` scope, so the tokens the ring paints from
 * resolve in the fill's own mode.
 *
 * @example
 * ```ts
 * renderContrastLook(CONTRAST_LOOKS[0], '', FOCUS_CONTROLS)
 * ```
 */
export const FOCUS_CONTROLS = [
	'<button type="button" class="btn btn-primary">Save</button>',
	'<button type="button" class="btn btn-outline-secondary">Reset</button>',
	'<a href="#delete" class="btn btn-danger">Delete</a>',
	'<button type="button" class="btn btn-link">Retry</button>',
	'<button type="button">Details</button>',
	'<a href="#harbor">Harbor</a>',
	'<input class="form-control" aria-label="Berth">',
	'<input aria-label="Dock">',
	'<select class="form-select" aria-label="Pier"><option>North pier</option></select>',
	'<textarea class="form-control" aria-label="Notes"></textarea>',
	'<input type="checkbox" class="form-check-input" aria-label="Ready">',
	'<input type="radio" class="form-check-input" aria-label="Pier one">',
	'<div class="form-check form-switch"><input type="checkbox" role="switch" class="form-check-input" aria-label="Annual"></div>',
	'<input type="range" class="form-range" aria-label="Volume">',
	'<ul class="nav nav-pills"><li class="nav-item"><a class="nav-link" href="#dock">Dock</a></li><li class="nav-item"><a class="nav-link active" href="#quay" aria-current="page">Quay</a></li></ul>',
	'<button type="button" class="accordion-button">Shipping</button>',
	'<a class="page-link" href="#next">Next</a>',
	'<button type="button" class="btn-close" aria-label="Close"></button>',
	'<div class="list-group"><a class="list-group-item list-group-item-action" href="#row">Row</a></div>',
	'<div class="dropdown-menu show position-static"><a class="dropdown-item" href="#item">Item</a></div>',
	'<details><summary>More</summary>Detail</details>',
	'<div tabindex="0" role="group" aria-label="Scroll">Scroll</div>',
	'<input type="checkbox" class="btn-check" id="focus-toggle"><label class="btn btn-outline-primary" for="focus-toggle">Toggle</label>',
	'<div class="input-group"><input class="form-control" aria-label="Password"><button type="button" class="btn btn-secondary">Show</button></div>',
	'<div class="text-bg-primary rounded-3 p-3"><a class="text-white fw-semibold" href="#plate">Plate</a></div>',
	'<div class="text-bg-dark rounded-3 p-3" data-bs-theme="dark"><button type="button" class="btn btn-sm btn-outline-light">Over dark</button></div>',
]
	.map((control) => `<div class="p-2">${control}</div>`)
	.join('')

/**
 * Supplies the planted check controls a rest boundary is read on: a check box, a radio, and a switch
 * at rest, and each state that keeps its own paint, named by its `data-state` attribute.
 *
 * @remarks
 * The checked, invalid, validated, and disabled controls keep their Bootstrap paint inside a
 * `contrast-check` scope. The `mixed` check box takes its indeterminate state from script.
 *
 * @example
 * ```ts
 * renderContrastLook(CONTRAST_LOOKS[0], 'contrast-check', BOUNDARY_CONTROLS)
 * ```
 */
export const BOUNDARY_CONTROLS = [
	'<input type="checkbox" class="form-check-input" data-state="check" aria-label="Ready">',
	'<input type="radio" class="form-check-input" data-state="radio" aria-label="Pier one">',
	'<div class="form-check form-switch"><input type="checkbox" role="switch" class="form-check-input" data-state="switch" aria-label="Annual"></div>',
	'<input type="checkbox" class="form-check-input" data-state="checked" checked aria-label="Checked">',
	'<input type="checkbox" class="form-check-input" data-state="mixed" aria-label="Mixed">',
	'<input type="checkbox" class="form-check-input is-invalid" data-state="invalid" aria-label="Invalid">',
	'<form class="was-validated"><input type="checkbox" class="form-check-input" data-state="valid" aria-label="Valid"></form>',
	'<input type="checkbox" class="form-check-input" data-state="disabled" disabled aria-label="Disabled">',
]
	.map((control) => `<div class="p-2">${control}</div>`)
	.join('')

/**
 * Collects the planted check controls of one state from a fixture.
 *
 * @param root - The fixture `renderContrastLook` returned, or any element that holds
 * `BOUNDARY_CONTROLS`.
 * @param state - A `data-state` value of `BOUNDARY_CONTROLS`, such as `check`.
 * @returns Each control of the state in document order, one per surface.
 *
 * @example
 * ```ts
 * collectBoundaryBoxes(fixture, 'radio').map((box) => readMarkContrast(box))
 * ```
 */
export function collectBoundaryBoxes(root: Element, state: string): readonly HTMLInputElement[] {
	return Object.freeze(
		Array.from(root.querySelectorAll<HTMLInputElement>(`[data-state="${state}"]`)),
	)
}

/**
 * Renders the planted controls under a look, once on the page surface and once on a tertiary panel.
 *
 * @param look - The color mode and pack the fixture applies on its root.
 * @param scopes - The classes the root carries, such as `contrast-check`.
 * @param markup - The controls the fixture holds, each rendered on both surfaces.
 * @returns The mounted fixture wrapper; its first element child is the look's root, which holds a
 * start button that a Tab walk begins from and an end button that stops it.
 *
 * @example
 * ```ts
 * const fixture = renderContrastLook(CONTRAST_LOOKS[1], 'contrast-check', BOUNDARY_CONTROLS)
 * ```
 */
export function renderContrastLook(
	look: ContrastLook,
	scopes: string,
	markup: string,
): HTMLDivElement {
	const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
	return render(
		`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-3 ${scopes}"><button type="button" data-start>Start</button><div data-surface="body">${markup.replaceAll('focus-toggle', 'focus-toggle-body')}</div><div data-surface="tertiary" class="bg-body-tertiary">${markup.replaceAll('focus-toggle', 'focus-toggle-tertiary')}</div><button type="button" data-end>End</button></div>`,
	)
}

/**
 * Renders the planted controls under a look on four surfaces: the page, a card body, a tertiary
 * panel, and a secondary panel.
 *
 * @param look - The color mode and pack the fixture applies on its root.
 * @param scopes - The classes the root carries, such as `contrast-field`.
 * @param markup - The controls the fixture holds, each rendered on every surface.
 * @returns The mounted fixture wrapper; its first element child is the look's root, which holds a
 * start button that a Tab walk begins from and an end button that stops it.
 *
 * @example
 * ```ts
 * const fixture = renderSurfaceLook(CONTRAST_LOOKS[1], 'contrast-field', CONTRAST_FIELDS)
 * ```
 */
export function renderSurfaceLook(
	look: ContrastLook,
	scopes: string,
	markup: string,
): HTMLDivElement {
	const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
	return render(
		`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-3 ${scopes}"><button type="button" data-start>Start</button><div data-surface="body">${markup}</div><div class="card" data-surface="card"><div class="card-body">${markup}</div></div><div data-surface="tertiary" class="bg-body-tertiary">${markup}</div><div data-surface="secondary" class="bg-body-secondary">${markup}</div><button type="button" data-end>End</button></div>`,
	)
}

/**
 * Supplies the planted fields a rest boundary is read on, named by their `data-state` attribute: an
 * input, a select, a text area, a file input, an input group's addon and its input, a read-only
 * input, a select whose first option is disabled, and a Tagger host at rest, then each field that
 * keeps its own border: a flush input, a
 * disabled input, select, and Tagger host, a valid and an invalid field, and a validated form's valid
 * and invalid inputs.
 *
 * @example
 * ```ts
 * renderSurfaceLook(CONTRAST_LOOKS[0], 'contrast-field', CONTRAST_FIELDS)
 * ```
 */
export const CONTRAST_FIELDS = [
	'<input class="form-control" data-state="input" value="North pier" aria-label="Berth">',
	'<select class="form-select" data-state="select" aria-label="Pier"><option>North pier</option></select>',
	'<textarea class="form-control" data-state="textarea" aria-label="Notes">Note</textarea>',
	'<input type="file" class="form-control" data-state="file" aria-label="Manifest">',
	'<div class="input-group"><span class="input-group-text" data-state="addon">@</span><input class="form-control" data-state="grouped" value="dock" aria-label="Handle"></div>',
	'<input class="form-control" data-state="readonly" value="Locked" readonly aria-label="Reference">',
	'<select class="form-select" data-state="placeholder-select" aria-label="Pier choice"><option value="" disabled selected>Choose a pier</option><option>North pier</option></select>',
	'<div class="form-control tags" data-state="tagger"><input class="tags-input" aria-label="Recipients"></div>',
	'<input class="form-control form-control-flush" data-state="flush" value="Flush" aria-label="Price">',
	'<input class="form-control" data-state="disabled" value="Held" disabled aria-label="Held berth">',
	'<select class="form-select" data-state="disabled-select" disabled aria-label="Held pier"><option>North pier</option></select>',
	'<div class="form-control tags" data-state="tagger-disabled"><input class="tags-input" disabled aria-label="Held recipients"></div>',
	'<input class="form-control is-valid" data-state="valid" value="Accepted" aria-label="Accepted">',
	'<input class="form-control is-invalid" data-state="invalid" value="Refused" aria-label="Refused">',
	'<form class="was-validated"><input class="form-control" data-state="validated-valid" value="Checked" required aria-label="Checked"><input class="form-control" data-state="validated-invalid" required aria-label="Required"></form>',
]
	.map((control) => `<div class="p-2">${control}</div>`)
	.join('')

/**
 * Collects the planted controls of one state from a fixture.
 *
 * @param root - The fixture a render function returned, or any element that holds planted controls.
 * @param state - A `data-state` value, such as `input`.
 * @returns Each control of the state in document order, one per surface.
 *
 * @example
 * ```ts
 * collectPlanted(fixture, 'select').map((field) => readMarkContrast(field))
 * ```
 */
export function collectPlanted(root: Element, state: string): readonly HTMLElement[] {
	return Object.freeze(Array.from(root.querySelectorAll<HTMLElement>(`[data-state="${state}"]`)))
}

/**
 * Walks the Tab order from a fixture's start button and reads the border and ring each stop paints.
 *
 * @param root - The element whose focusable descendants are read, which holds a `data-start` and a
 * `data-end` button.
 * @returns One record per stop in Tab order: the planted state, then the stop's top border color,
 * box shadow, outline style, and outline width. A stop inside a planted host reads the host.
 * @throws Thrown when the root holds no start button, and whatever `walkFocus` throws.
 *
 * @example
 * ```ts
 * const stops = await readFieldWalk(renderSurfaceLook(CONTRAST_LOOKS[0], '', CONTRAST_FIELDS))
 * ```
 */
export async function readFieldWalk(root: Element): Promise<ReadonlyArray<readonly string[]>> {
	const start = root.querySelector<HTMLElement>('[data-start]')
	if (start === null) throw new Error('The root holds no start element')
	start.focus()
	// The walk lists the start button first and the end button last, and the fields between them.
	const stops = (await walkFocus((stop) => stop.hasAttribute('data-end'))).filter(
		(stop) =>
			root.contains(stop) && !stop.hasAttribute('data-start') && !stop.hasAttribute('data-end'),
	)
	const records: Array<readonly string[]> = []
	for (const stop of stops) {
		const host = stop.closest<HTMLElement>('[data-state]') ?? stop
		// The walk has moved on, so a stop takes focus again, and its border and ring ease in before a reading.
		stop.focus()
		await waitForAnimations(host)
		records.push(
			Object.freeze([
				host.getAttribute('data-state') ?? host.localName,
				readStyle(host, 'border-top-color'),
				readStyle(host, 'box-shadow'),
				readStyle(host, 'outline-style'),
				readStyle(host, 'outline-width'),
			]),
		)
	}
	return Object.freeze(records)
}

/**
 * Builds the planted disabled controls a disabled ink is read on, named by their `data-state`
 * attribute: a disabled solid and outline button of each theme color, a disabled link button, an
 * anchor button disabled by its class, by `aria-disabled`, and by a disabled fieldset around it, an
 * outline button disabled by `aria-disabled` and one pending, a button in a disabled fieldset, a
 * pending button, an unchecked, a checked, and a
 * solid toggle button behind a disabled input, a check label, a floating label, and a menu item of
 * each element, then the families the disabled scope leaves to Bootstrap: a text control, a select,
 * a nav link, a page link, a list item, and a check input.
 *
 * @param disabled - If `true`, each control is disabled or pending; if `false`, its enabled twin.
 * @returns The markup, one control in each `div`.
 *
 * @remarks
 * Each id carries the `disabled` flag, so a disabled fixture and its twin can share a document.
 *
 * @example
 * ```ts
 * renderSurfaceLook(CONTRAST_LOOKS[0], 'contrast-disabled', buildDisabledControls(true))
 * ```
 */
export function buildDisabledControls(disabled: boolean): string {
	const state = disabled ? 'disabled' : ''
	const aria = disabled ? 'aria-disabled="true"' : ''
	const tag = disabled ? 'off' : 'on'
	const keys = ['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'light', 'dark']
	return [
		...keys.map(
			(key) =>
				`<button type="button" class="btn btn-${key}" data-state="btn-${key}" ${state}>Save</button>`,
		),
		...keys.map(
			(key) =>
				`<button type="button" class="btn btn-outline-${key}" data-state="btn-outline-${key}" ${state}>Save</button>`,
		),
		`<button type="button" class="btn btn-link" data-state="btn-link" ${state}>Save</button>`,
		`<a class="btn btn-primary ${state}" href="#" data-state="anchor-class">Open</a>`,
		`<a class="btn btn-primary" href="#" data-state="anchor-aria" ${aria}>Open</a>`,
		`<button type="button" class="btn btn-outline-secondary" data-state="outline-aria" ${aria}>Export</button>`,
		`<button type="button" class="btn btn-outline-secondary" data-state="outline-busy" ${disabled ? 'aria-busy="true"' : ''}>Wait</button>`,
		`<fieldset ${state}><button type="button" class="btn btn-primary" data-state="fieldset">Send</button></fieldset>`,
		`<fieldset ${state}><a class="btn btn-primary" href="#" data-state="anchor-fieldset">Open</a></fieldset>`,
		`<button type="button" class="btn btn-primary" data-state="pending" ${disabled ? 'aria-busy="true"' : ''}>Wait</button>`,
		`<input type="checkbox" class="btn-check" id="toggle-${tag}" ${state}><label class="btn btn-outline-primary" for="toggle-${tag}" data-state="toggle">Hold</label>`,
		`<input type="checkbox" class="btn-check" id="toggle-checked-${tag}" checked ${state}><label class="btn btn-outline-primary" for="toggle-checked-${tag}" data-state="toggle-checked">Held</label>`,
		`<input type="checkbox" class="btn-check" id="toggle-solid-${tag}" ${state}><label class="btn btn-primary" for="toggle-solid-${tag}" data-state="toggle-solid">Solid</label>`,
		`<div class="form-check"><input class="form-check-input" type="checkbox" id="check-${tag}" ${state}><label class="form-check-label" for="check-${tag}" data-state="check-label">Hold at the gate</label></div>`,
		`<div class="form-floating"><input class="form-control" id="floating-${tag}" placeholder="Name" value="Ada" ${state}><label for="floating-${tag}" data-state="floating">Name</label></div>`,
		`<div class="dropdown-menu show position-static"><a class="dropdown-item ${state}" href="#" data-state="item-anchor" ${aria}>Archive</a><button type="button" class="dropdown-item" data-state="item-button" ${state}>Export</button><div class="dropdown-item" role="option" data-state="item-option" ${aria}>Print</div></div>`,
		`<input class="form-control" value="North pier" data-state="control" aria-label="Berth" ${state}>`,
		`<select class="form-select" data-state="select" aria-label="Pier" ${state}><option>North pier</option></select>`,
		`<ul class="nav"><li class="nav-item"><a class="nav-link ${state}" href="#" data-state="nav" ${aria}>Reports</a></li></ul>`,
		`<ul class="pagination mb-0"><li class="page-item ${state}"><a class="page-link" href="#" data-state="page">Next</a></li></ul>`,
		`<ul class="list-group"><li class="list-group-item ${state}" data-state="list">Pier</li></ul>`,
		`<input type="checkbox" class="form-check-input" data-state="check-input" aria-label="Ready" ${state}>`,
	]
		.map((control) => `<div class="p-2">${control}</div>`)
		.join('')
}

/**
 * Reads the product of every opacity from an element up through its ancestors.
 *
 * @param element - The element whose own opacity and its ancestors' are multiplied.
 * @returns The product, `1` when no ancestor dims its subtree.
 *
 * @remarks
 * A group opacity dims the text of an element without changing its computed `color`, so a contrast
 * reading of the element alone cannot see it. A subject whose chain reads `1` has no dimming the
 * reading would miss.
 *
 * @example
 * ```ts
 * readOpacityChain(requireValue(fixture.querySelector('.btn'))) // 1
 * ```
 */
export function readOpacityChain(element: Element): number {
	const own = Number(readStyle(element, 'opacity'))
	return element.parentElement === null ? own : own * readOpacityChain(element.parentElement)
}

/**
 * Reads the contrast of an element's text as the page shows it, with every group opacity applied.
 *
 * @param element - The element whose rendered text contrast to measure.
 * @param floor - The opaque color the backdrop walk ends on. Default: a stack with no opaque layer
 * is refused.
 * @returns The contrast ratio between the shown ink and the shown ground.
 * @throws Thrown where the `readContrast` function of `@orkestrel/test/browser` throws.
 *
 * @remarks
 * The package reads the computed `color`, which a group opacity leaves as it is. An opacity blends
 * everything its element paints with the ground behind that element, so an opacity over the painted
 * ground alone dims the ink by the product, and one on the ground itself dims both.
 *
 * @example
 * ```ts
 * readPaintedContrast(render('<p style="background: white; opacity: 0.5">Faint</p>')) // 3.95
 * ```
 */
export function readPaintedContrast(element: Element, floor?: RGBA): number {
	const full = readContrast(element, floor)
	if (readOpacityChain(element) === 1) return full
	const chain: Element[] = []
	for (let node: Element | null = element; node !== null; node = node.parentElement)
		chain.unshift(node)
	const grounds: RGBA[] = [floor ?? CANVAS_COLOR]
	for (const node of chain)
		grounds.push(
			blendColor(
				requireValue(parseColor(readStyle(node, 'background-color'))),
				requireValue(grounds.at(-1)),
			),
		)
	const painted = requireValue(grounds.at(-1))
	const [ink, ground] = chain.reduceRight<readonly [RGBA, RGBA]>(
		([text, fill], node, index) => {
			const opacity = Number(readStyle(node, 'opacity'))
			const behind = requireValue(grounds[index])
			return [
				blendColor([text[0], text[1], text[2], opacity], behind),
				blendColor([fill[0], fill[1], fill[2], opacity], behind),
			]
		},
		[blendColor(requireValue(parseColor(readStyle(element, 'color'))), painted), painted],
	)
	return measureContrast(ink, ground)
}

/**
 * Reads a disabled subject's text against the surface that paints behind it.
 *
 * @param subject - A rendered element that carries its own text, or a text control's value.
 * @returns The contrast ratio `readPaintedContrast` reports, except that a floating label reads against the
 * field it sits in, because that field's fill, not the page, paints behind the label.
 *
 * @example
 * ```ts
 * readDisabledContrast(requireValue(fixture.querySelector('[data-state="floating"]'))) >= 4.5
 * ```
 */
export function readDisabledContrast(subject: Element): number {
	const field = subject.matches('.form-floating > label') ? subject.previousElementSibling : null
	return field === null
		? readPaintedContrast(subject)
		: readColorContrast(field, readStyle(subject, 'color'))
}

/** Matches the controls and states a disabled subject sits in or beside. */
const DISABLED_STATE = ':disabled, [aria-disabled="true"], .disabled'

// Match a label that a disabled check input or floating field dims without being disabled itself.
const DIMMED_LABEL =
	'.form-check-input:disabled ~ .form-check-label, .form-floating > :disabled ~ label'

/**
 * Collects every rendered disabled text subject under a root that the `contrast-disabled` scope
 * reaches.
 *
 * @param root - The element whose subtree, itself included, is read.
 * @returns Each element in document order that renders, carries its own text or a text control's
 * value, sits in a disabled control or is a label beside one, and has the `contrast-disabled` scope
 * as the nearer of that scope and `contrast-none`.
 *
 * @remarks
 * Hidden, presentational, and visually hidden subtrees, loading placeholders, and the options of a
 * closed select stay out, as they stay out of `collectTextSubjects`. A reference specimen shows its
 * disabled control beside a `contrast-none` twin, so the twin leaves this population by the same
 * nearer-wins reading the scope uses.
 *
 * @example
 * ```ts
 * collectDisabledSubjects(document.body).filter((element) => readDisabledContrast(element) < 4.5)
 * ```
 */
export function collectDisabledSubjects(root: Element): readonly Element[] {
	return Object.freeze(
		[root, ...root.querySelectorAll('*')].filter(
			(element) =>
				isRendered(element) &&
				element.closest(
					'[hidden], [aria-hidden="true"], .visually-hidden, .placeholder, option, template',
				) === null &&
				(element.closest(DISABLED_STATE) !== null || element.matches(DIMMED_LABEL)) &&
				element
					.closest('.contrast-none, .contrast-disabled:not(.contrast-none)')
					?.matches('.contrast-disabled:not(.contrast-none)') === true &&
				([...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== '') ||
					carriesRenderedValue(element)),
		),
	)
}

/**
 * Lists the reference shapes that stand a demonstration fill: the template, one class its shape
 * carries, and the reader of the element that holds the fill.
 *
 * @example
 * ```ts
 * DEMONSTRATION_FILLS.map(([template]) => template) // ['size', 'viewport', ...]
 * ```
 */
export const DEMONSTRATION_FILLS: ReadonlyArray<
	readonly [Template, string, (shape: Element) => Element]
> = Object.freeze([
	['size', 'w-50', (shape) => requireValue(shape.querySelector('.w-50'))],
	['viewport', 'svh-50', (shape) => shape],
	['column', 'col-4', (shape) => requireValue(shape.querySelector('.col-4 > div'))],
	['offset', 'offset-2', (shape) => requireValue(shape.querySelector('.offset-2 > div'))],
	['margin', 'm-3', (shape) => shape],
	['padding', 'p-3', (shape) => shape],
	['item', 'order-last', (shape) => requireValue(shape.querySelector('.order-last'))],
])

/**
 * Lists the reference sections that show a fixed dark fill, each with the selector of the elements
 * that carry it.
 *
 * @example
 * ```ts
 * DARK_SPECIMENS.map(([section]) => section) // ['navbar', 'tables', ...]
 * ```
 */
export const DARK_SPECIMENS: ReadonlyArray<readonly [string, string]> = Object.freeze([
	['navbar', 'nav[aria-label^="Dark navbar"]'],
	['tables', 'tr.table-dark > td'],
	['list-group', '.list-group-item-dark'],
	['close-button', '.bg-dark'],
	['color-background', '.text-bg-dark'],
	['placeholders', '.placeholder.bg-secondary'],
])

/**
 * Reads the contrast a painted color reads against the stage behind it.
 *
 * @param element - The element whose own paint to read.
 * @param stage - The element whose backdrop the paint sits on.
 * @param property - The resolved color property to read.
 * @returns The WCAG contrast ratio between the element's paint, at its alpha and opacity over the
 * stage's backdrop, and that backdrop; 1 when the element paints nothing.
 *
 * @remarks
 * The backdrop walk ends on `CANVAS_COLOR`, because a specimen stage whose surfaces paint nothing
 * shows the canvas a browser paints behind the document.
 *
 * @example
 * ```ts
 * readPaintContrast(bar, bar.parentElement, 'border-top-color') // 4.5
 * ```
 */
export function readPaintContrast(
	element: Element,
	stage: Element,
	property: 'background-color' | 'border-top-color',
): number {
	return readColorContrast(stage, readStyle(element, property), {
		floor: CANVAS_COLOR,
		opacity: Number.parseFloat(readStyle(element, 'opacity')),
	})
}

/**
 * Builds the data-URI image of one solid wide rectangle.
 *
 * @param fill - The rectangle's hex color, without the hash.
 * @returns A `data:` URI of a wide SVG that one rectangle fills.
 *
 * @example
 * ```ts
 * await readImageLuminance(buildWideImage('000000')) // 0
 * ```
 */
export function buildWideImage(fill: string): string {
	return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='80' viewBox='0 0 160 80'%3E%3Crect width='160' height='80' fill='%23${fill}'/%3E%3C/svg%3E`
}

/**
 * Reads the vertical scroll offsets of elements.
 *
 * @param elements - The scrolled elements.
 * @returns Each element's `scrollTop`, in order.
 *
 * @example
 * ```ts
 * readScrollOffsets([pane, rail]) // [120, 80]
 * ```
 */
export function readScrollOffsets(elements: readonly HTMLElement[]): readonly number[] {
	return elements.map((element) => element.scrollTop)
}

/**
 * Lists the visible text and accessible names a root holds, without duplicates.
 *
 * @param root - The element or document fragment to read.
 * @returns The text outside code elements, then the naming attributes, then the template text.
 *
 * @example
 * ```ts
 * collectVisibleCopy(document.body)
 * ```
 */
export function collectVisibleCopy(root: ParentNode): readonly string[] {
	const templates = [...root.querySelectorAll('template')].map((template) => template.content)
	const [text = [], ...templated] = [root, ...templates].map((source) => {
		const walker = document.createTreeWalker(source, NodeFilter.SHOW_TEXT)
		const found: string[] = []
		while (walker.nextNode() !== null) {
			const node = walker.currentNode
			const value = (node.textContent ?? '').replace(/\s+/g, ' ').trim()
			const excluded = node.parentElement?.closest('code, pre, kbd, samp, script, style') ?? null
			if (excluded === null && value.length > 1) found.push(value)
		}
		return found
	})
	const names = [...root.querySelectorAll('*')].flatMap((element) =>
		[
			'aria-label',
			'title',
			'placeholder',
			'alt',
			'aria-description',
			'data-bs-title',
			'data-bs-content',
		]
			.map((name) => element.getAttribute(name) ?? '')
			.filter((value) => value !== ''),
	)
	return [...new Set([...text, ...names, ...templated.flat()])]
}

/**
 * Reads the text of every body cell of the tables a selector names.
 *
 * @param root - The element that holds the tables.
 * @param selector - The selector of the tables, whose `tbody tr` rows are read.
 * @returns One list of whitespace-collapsed cell texts per row.
 *
 * @example
 * ```ts
 * readTableCells(section, '#breakpoints-widths') // [['xs', 'None'], ...]
 * ```
 */
export function readTableCells(
	root: ParentNode,
	selector: string,
): ReadonlyArray<readonly string[]> {
	return [...root.querySelectorAll(`${selector} tbody tr`)].map((row) =>
		[...row.children].map((cell) => cell.textContent.replaceAll(/\s+/gu, ' ').trim()),
	)
}

/**
 * Reads the text of every cell of one record column.
 *
 * @param name - The column's `data-record-cell` value.
 * @returns Each cell's text, in document order.
 *
 * @example
 * ```ts
 * readRecordCells('updated') // ['Oct 9, 2026', ...]
 * ```
 */
export function readRecordCells(name: string): ReadonlyArray<string | null> {
	return [...document.querySelectorAll(`[data-record-cell="${name}"]`)].map(
		(cell) => cell.textContent,
	)
}

/**
 * Reads the left edge of each header cell within a scrolling region.
 *
 * @param head - The table's header row group.
 * @param region - The scrolling element that holds the table.
 * @returns Each cell's offset from the region's left edge, scroll included.
 *
 * @example
 * ```ts
 * readColumnLefts(table.tHead, region) // [0, 120, ...]
 * ```
 */
export function readColumnLefts(head: HTMLTableSectionElement, region: Element): readonly number[] {
	return Array.from(
		requireValue(head.rows[0]).cells,
		(cell) =>
			cell.getBoundingClientRect().left - region.getBoundingClientRect().left + region.scrollLeft,
	)
}

/**
 * Reads the width of each cell of a table row.
 *
 * @param row - The row whose cells to measure.
 * @returns Each cell's width, in order.
 *
 * @example
 * ```ts
 * readCellWidths(table.tHead.rows[0]) // [80, 160, ...]
 * ```
 */
export function readCellWidths(row: HTMLTableRowElement): readonly number[] {
	return Array.from(row.cells, readBoxWidth)
}

/**
 * Reads how far below a region's top edge an element sits, rounded.
 *
 * @param element - The element to measure.
 * @param region - The element whose top edge is the origin.
 * @returns The rounded distance.
 *
 * @example
 * ```ts
 * readTopOffset(pager, region) // 420
 * ```
 */
export function readTopOffset(element: Element, region: Element): number {
	return Math.round(element.getBoundingClientRect().top - region.getBoundingClientRect().top)
}

/**
 * Reads where each element stands inside an origin, and its size, so two readings compare in one step.
 *
 * @param elements - The elements to measure.
 * @param origin - The element whose top left corner is the origin.
 * @returns The left offset, the top offset, the width, and the height of each element, in tenths of a pixel.
 *
 * @example
 * ```ts
 * readOffsetBoxes(row.cells, table) // ['0.0 40.5 81.0 40.5', ...]
 * ```
 */
export function readOffsetBoxes(elements: Iterable<Element>, origin: Element): readonly string[] {
	const { left, top } = origin.getBoundingClientRect()
	return [...elements]
		.map((element) => element.getBoundingClientRect())
		.map((box) =>
			[box.left - left, box.top - top, box.width, box.height]
				// A layout step is 1/64 px, and the scroll offset adds noise under it.
				.map((length) => (Math.round(length * 64) / 64).toFixed(1))
				.join(' '),
		)
}

/**
 * Reads the first cell of every body row that the layout shows.
 *
 * @param table - The table whose bodies to read.
 * @returns The trimmed text of each first cell, in row order; a row out of the layout adds none.
 *
 * @example
 * ```ts
 * readShownRows(table) // ['Baltic', 'LF-2101']
 * ```
 */
export function readShownRows(table: HTMLTableElement): readonly string[] {
	return [...table.tBodies]
		.flatMap((body) => [...body.rows])
		.filter((row) => row.getClientRects().length > 0)
		.map((row) => row.cells[0]?.textContent.trim() ?? '')
}

/**
 * Reads the room an element leaves to its region's left and right edges.
 *
 * @param element - The element inside the region.
 * @param region - The surrounding region.
 * @returns The gap to the region's left edge, then to its right edge.
 *
 * @example
 * ```ts
 * readSideRoom(box, region) // [0, 24]
 * ```
 */
export function readSideRoom(element: Element, region: Element): readonly [number, number] {
	return [
		element.getBoundingClientRect().left - region.getBoundingClientRect().left,
		region.getBoundingClientRect().right - element.getBoundingClientRect().right,
	]
}

/**
 * Reads the vertical middle of an element's box.
 *
 * @param element - The element to measure.
 * @returns The middle of the box between its top and bottom edges.
 *
 * @example
 * ```ts
 * readMiddle(label) // 312.5
 * ```
 */
export function readMiddle(element: Element): number {
	const box = element.getBoundingClientRect()
	return box.top + box.height / 2
}

/**
 * Reads the token catalog of the Tokens section: each token's name against its rule, default, and resolved value.
 *
 * @returns The cell texts of each row, keyed by the token name in the row header.
 *
 * @example
 * ```ts
 * readTokenRows().get('--vn-tree-indent') // ['[data-vn-tree]', '1.25rem', '1.25rem']
 * ```
 */
export function readTokenRows(): ReadonlyMap<string, readonly string[]> {
	return new Map(
		[...document.querySelectorAll('#tokens .card-body > table:last-child > tbody > tr')].map(
			(row) => [
				row.querySelector('th > code')?.textContent ?? '',
				[...row.querySelectorAll('th > span > code, td > code')].map((cell) => cell.textContent),
			],
		),
	)
}

/**
 * Reads the text of the first element a selector matches in the document.
 *
 * @param selector - The selector to match.
 * @returns The element's text.
 * @throws An `Error` when nothing matches.
 *
 * @example
 * ```ts
 * readSelectorText('[data-workbench-read="border-top-color"]') // 'rgb(222, 226, 230)'
 * ```
 */
export function readSelectorText(selector: string): string {
	return requireValue(document.querySelector(selector)).textContent
}

/**
 * Reads the accessibility tree of an element as trimmed lines.
 *
 * @param region - The element whose tree to describe.
 * @returns One trimmed line per tree entry, in order.
 *
 * @example
 * ```ts
 * readTreeLines(region).filter((line) => line.startsWith('button '))
 * ```
 */
export function readTreeLines(region: Element): readonly string[] {
	return describeTree(region)
		.split('\n')
		.map((line) => line.trim())
}

/**
 * Lists the tablist lines of an element's accessibility tree.
 *
 * @param region - The element whose tree to describe.
 * @returns Each tree line that is a tablist, named or bare.
 *
 * @example
 * ```ts
 * collectTablistLines(region) // ['tablist "Pills"']
 * ```
 */
export function collectTablistLines(region: Element): readonly string[] {
	return readTreeLines(region).filter((line) => line === 'tablist' || line.startsWith('tablist '))
}

/**
 * Lists the buttons an element's Tab order reaches.
 *
 * @param region - The element whose focus order to describe.
 * @returns Each reached button as `button "name"`, in order.
 *
 * @example
 * ```ts
 * readFocusStops(region) // ['button "Customs"']
 * ```
 */
export function readFocusStops(region: Element): readonly string[] {
	return describeFocus(region)
		.split('\n')
		.flatMap((line) => /^\d+\. (button ".*")$/u.exec(line)?.slice(1) ?? [])
}

/**
 * Lists the tree positions of navigation landmarks that carry no name.
 *
 * @param region - The element whose tree to describe.
 * @returns The line index of each bare `navigation` entry.
 *
 * @example
 * ```ts
 * collectBareNavigationIndexes(region) // [12]
 * ```
 */
export function collectBareNavigationIndexes(region: Element): readonly number[] {
	return readTreeLines(region).flatMap((line, index) => (line === 'navigation' ? [index] : []))
}

/**
 * Lists the status lines of an element's accessibility tree.
 *
 * @param region - The element whose tree to describe.
 * @returns Each tree line that starts with `status`.
 *
 * @example
 * ```ts
 * collectStatusLines(region) // ['status "Retained notification" [live=polite]']
 * ```
 */
export function collectStatusLines(region: Element): readonly string[] {
	return readTreeLines(region).filter((line) => line.startsWith('status'))
}

/**
 * Reads whether each named button of a section is disabled.
 *
 * @param section - The element that holds the buttons.
 * @param names - The buttons' trimmed texts.
 * @returns The `disabled` state of each button, in order.
 * @throws An `Error` when a name matches no button.
 *
 * @example
 * ```ts
 * readDisabledStates(section, ['Save']) // [true]
 * ```
 */
export function readDisabledStates(
	section: ParentNode,
	names: readonly string[],
): readonly boolean[] {
	return names.map(
		(name) =>
			requireValue(
				[...section.querySelectorAll('button')].find(
					(button) => button.textContent.trim() === name,
				),
			).disabled,
	)
}

/**
 * Reads whether the up and down move buttons of each item are disabled.
 *
 * @param section - The element that holds the buttons.
 * @param items - The items' names, as `Move {item} up` and `Move {item} down` label the buttons.
 * @returns The up and down `disabled` states of each item, in order.
 *
 * @example
 * ```ts
 * readMoveEdges(section, ['Review orders']) // [[true, false]]
 * ```
 */
export function readMoveEdges(
	section: ParentNode,
	items: readonly string[],
): ReadonlyArray<readonly boolean[]> {
	return items.map((item) =>
		[`Move ${item} up`, `Move ${item} down`].map(
			(label) => readLabelledButton(section, label).disabled,
		),
	)
}

/**
 * Reads the text of each entry of a log.
 *
 * @param log - The element whose children are the entries.
 * @returns Each entry's text, in order.
 *
 * @example
 * ```ts
 * readLogEntries(log).at(-1) // 'shown.bs.modal'
 * ```
 */
export function readLogEntries(log: Element): ReadonlyArray<string | null> {
	return [...log.children].map((entry) => entry.textContent)
}

/**
 * Reads the default and resolved cells of one token in the Tokens catalog.
 *
 * @param tokens - The element that holds the catalog.
 * @param name - The token's name in the row header.
 * @returns The texts of the row's `td > code` cells.
 * @throws An `Error` when no row names the token.
 *
 * @example
 * ```ts
 * readTokenCatalog(tokens, '--vn-btn-primary-hover-bg') // ['#0b5ed7', '#0b5ed7']
 * ```
 */
export function readTokenCatalog(tokens: Element, name: string): readonly string[] {
	return [
		...requireValue(
			[...tokens.querySelectorAll('tbody > tr')].find(
				(row) => row.querySelector('th > code')?.textContent === name,
			),
		).querySelectorAll('td > code'),
	].map((cell) => cell.textContent)
}

/**
 * Reads the body background the page, and each of its dark and light subtrees, reports.
 *
 * @param modes - The Color modes section.
 * @returns The page's, the dark subtree's, and the light subtree's reading, in that order.
 *
 * @example
 * ```ts
 * readModeBackgrounds(modes) // ['rgb(255, 255, 255)', 'rgb(33, 37, 41)', 'rgb(255, 255, 255)']
 * ```
 */
export function readModeBackgrounds(modes: Element): readonly string[] {
	return ['#color-modes-page', '#color-modes-subtree-dark', '#color-modes-subtree-light'].map(
		(id) =>
			requireValue(modes.querySelector(`${id} [data-workbench-read="--bs-body-bg"]`)).textContent,
	)
}

/**
 * Lists the controls whose background is not the color of a token.
 *
 * @param controls - The controls to read.
 * @param token - The custom property whose resolved color the background must match.
 * @returns The controls whose background differs from that color, in order.
 *
 * @example
 * ```ts
 * collectOffSurface(disabled, '--bs-secondary-bg') // []
 * ```
 */
export function collectOffSurface(
	controls: readonly HTMLElement[],
	token: string,
): readonly HTMLElement[] {
	return controls.filter(
		(control) => !matchesColor(readStyle(control, 'background-color'), readToken(control, token)),
	)
}

/**
 * Reads the whitespace-collapsed text of each child of the element with an id.
 *
 * @param id - The `id` of the list element.
 * @returns The text of each child, in order.
 * @throws An `Error` when no element has that id.
 *
 * @example
 * ```ts
 * readListTexts('file-drop-accepted') // ['None yet']
 * ```
 */
export function readListTexts(id: string): readonly string[] {
	return [...requireValue(document.getElementById(id)).children].map((item) =>
		item.textContent.replaceAll(/\s+/gu, ' ').trim(),
	)
}

/**
 * Draws a data-URI image into a small canvas and reads its mean relative luminance.
 *
 * @param source - The image's `data:` URI.
 * @returns The mean WCAG relative luminance of its pixels, from 0 for black to 1 for white.
 * @throws Thrown when the browser hands out no 2D canvas.
 *
 * @example
 * ```ts
 * await readImageLuminance(SPECIMEN_IMAGE) // 0.2
 * ```
 */
export async function readImageLuminance(source: string): Promise<number> {
	const image = new Image()
	image.src = source
	await image.decode()
	const canvas = document.createElement('canvas')
	canvas.width = 16
	canvas.height = 16
	const context = canvas.getContext('2d')
	if (context === null) throw new Error('The browser hands out no 2D canvas')
	context.drawImage(image, 0, 0, 16, 16)
	const pixels = context.getImageData(0, 0, 16, 16).data
	const total = Array.from({ length: pixels.length / 4 }, (_, pixel) =>
		measureLuminance([
			pixels[pixel * 4] ?? 0,
			pixels[pixel * 4 + 1] ?? 0,
			pixels[pixel * 4 + 2] ?? 0,
			1,
		]),
	).reduce((sum, luminance) => sum + luminance, 0)
	return total / (pixels.length / 4)
}

/** Carries the elements of one splitter that `renderSplitterLook` rendered. */
export interface SplitterLook {
	/** Holds the mounted wrapper, which the caller removes. */
	readonly fixture: HTMLDivElement
	/** Holds the look's root, which paints the page surface. */
	readonly surface: HTMLElement
	/** Holds the paired-pane host, 400 px wide and 240 px tall. */
	readonly host: HTMLElement
	/** Holds the first pane, hidden where the splitter is collapsed. */
	readonly primary: HTMLElement
	/** Holds the focusable separator. */
	readonly separator: HTMLElement
	/** Holds the second pane. */
	readonly secondary: HTMLElement
	/** Holds the focusable button that precedes the splitter, where a Tab walk begins. */
	readonly start: HTMLElement
}

/** Configures the splitter that `renderSplitterLook` renders. */
export interface SplitterLookOptions {
	/** If `true`, the primary pane is hidden as a collapsed engine projects it; if `false`, both panes show. Default: `false`. */
	readonly collapsed?: boolean
	/** If `true`, the host sits in an Intake window that a file drag tints; if `false`, it sits on the page surface. Default: `false`. */
	readonly over?: boolean
}

/**
 * Renders one paired-pane splitter under a look, with the sheet's own markup contract.
 *
 * @param look - The color mode and pack the root applies.
 * @param options - The collapsed and tinted states. Default: an expanded splitter on the surface.
 * @returns The mounted splitter with its parts.
 * @throws Thrown when a part is missing from the rendered markup.
 *
 * @example
 * ```ts
 * const { separator } = renderSplitterLook(CONTRAST_LOOKS[1], { collapsed: true })
 * ```
 */
export function renderSplitterLook(
	look: ContrastLook,
	options: SplitterLookOptions = {},
): SplitterLook {
	const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
	const hidden = options.collapsed === true ? ' hidden' : ''
	const host = `<div data-vn-splitter><div data-vn-pane="primary"${hidden}>Attachments</div><div data-vn-separator tabindex="0" role="separator" aria-label="Attachment details"></div><div data-vn-pane="secondary">Details</div></div>`
	const fixture = render(
		`<section data-bs-theme="${look.mode}"${pack} class="bg-body text-body"><button type="button" data-start>Start</button>${options.over === true ? `<div data-vn-intake data-vn-over>${host}</div>` : host}</section>`,
	)
	const surface = requireValue(fixture.querySelector<HTMLElement>('section'))
	const splitter = requireValue(surface.querySelector<HTMLElement>('[data-vn-splitter]'))
	splitter.style.width = '400px'
	splitter.style.height = '240px'
	return Object.freeze({
		fixture,
		surface,
		host: splitter,
		primary: requireValue(splitter.querySelector<HTMLElement>('[data-vn-pane="primary"]')),
		separator: requireValue(splitter.querySelector<HTMLElement>('[data-vn-separator]')),
		secondary: requireValue(splitter.querySelector<HTMLElement>('[data-vn-pane="secondary"]')),
		start: requireValue(surface.querySelector<HTMLElement>('[data-start]')),
	})
}

/** Carries the elements of one resizable table that `renderResizerLook` rendered. */
export interface ResizerLook {
	/** Holds the mounted wrapper, which the caller removes. */
	readonly fixture: HTMLDivElement
	/** Holds the look's root, which paints the page surface. */
	readonly surface: HTMLElement
	/** Holds the 480 px Bootstrap table marked for the resizer. */
	readonly table: HTMLTableElement
	/** Holds the header cell whose trailing edge the separator straddles. */
	readonly cell: HTMLTableCellElement
	/** Holds the focusable separator, with the role and tab stop the engine projects. */
	readonly separator: HTMLElement
	/** Holds the focusable button that precedes the table, where a Tab walk begins. */
	readonly start: HTMLElement
}

/**
 * Renders one resizable table under a look, with the sheet's markup contract.
 *
 * @param look - The color mode and pack the root applies.
 * @returns The mounted table with its parts.
 * @throws Thrown when a part is missing from the rendered markup.
 *
 * @example
 * ```ts
 * const { separator } = renderResizerLook(CONTRAST_LOOKS[1])
 * ```
 */
export function renderResizerLook(look: ContrastLook): ResizerLook {
	const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
	const fixture = render(
		`<section data-bs-theme="${look.mode}"${pack} class="bg-body text-body"><button type="button" data-start>Start</button><table class="table" data-vn-resizer><thead><tr><th scope="col">Destination<span data-vn-separator tabindex="0" role="separator" aria-label="Destination column width"></span></th><th scope="col">Carrier</th></tr></thead><tbody><tr><td>Gdańsk</td><td>Baltic Cargo</td></tr></tbody></table></section>`,
	)
	const surface = requireValue(fixture.querySelector<HTMLElement>('section'))
	const table = requireValue(surface.querySelector('table'))
	table.style.width = '480px'
	return Object.freeze({
		fixture,
		surface,
		table,
		cell: requireValue(table.tHead?.rows[0]?.cells[0]),
		separator: requireValue(table.querySelector<HTMLElement>('[data-vn-separator]')),
		start: requireValue(surface.querySelector<HTMLElement>('[data-start]')),
	})
}

// The elements that draw their own focus treatment: Bootstrap's `focus-ring` helper, a modal root,
// every offcanvas root, and a splitter or resizer separator.
const OWN_FOCUS = '.focus-ring, .modal, [class*="offcanvas"], [data-vn-separator]'

/**
 * Matches the controls that overlay a surface none of their ancestors paints: the Launch quote
 * carousel's indicators and arrows, which sit over a `text-bg-dark` slide that is their sibling's.
 *
 * @remarks
 * A ring reading takes its surface from the ancestors' backgrounds, so it reads the page body behind
 * these controls. `Launch.test.ts` reads each of them against the slide's own fill instead.
 *
 * @example
 * ```ts
 * document.querySelectorAll(OVERLAID_CONTROLS)
 * ```
 */
export const OVERLAID_CONTROLS = '#launch-quotes button'

/** Carries what one focused control's ring paints. */
export interface RingResult {
	/** Names the control by tag and classes. */
	readonly name: string
	/** Holds the control's accessible name, empty where it has none. */
	readonly label: string
	/** If `true`, the control draws its own focus treatment, as a `focus-ring` helper, a modal, an offcanvas, and a separator do; if `false`, its component or the browser draws it. */
	readonly owned: boolean
	/** If `true`, the control matches `:focus-visible`; if `false`, the reading is not about a ring. */
	readonly visible: boolean
	/** Holds the contrast the ring reaches on the surface behind the element that wears it, or `undefined` where it paints no chrome. */
	readonly ratio: number | undefined
	/** Holds the resolved `outline-style` of the element that wears the ring. */
	readonly style: string
	/** Holds the resolved `outline-color` of the element that wears the ring. */
	readonly color: string
	/** Holds the control's own resolved `--bs-emphasis-color`, the color the heavy ring paints in the control's color mode. */
	readonly emphasis: string
	/** Holds the resolved `outline-width` in pixels. */
	readonly width: number
	/** Holds the resolved `box-shadow`, which is `none` where no shadow ring paints. */
	readonly shadow: string
}

/**
 * Reads the ring one focused control paints: its contrast against the surface behind it, and the
 * resolved outline and shadow that paint it.
 *
 * @param control - The focused control.
 * @param worn - The element that wears the ring where it is not the control, such as the label of a
 * visually hidden toggle input. Default: `control`.
 * @returns The ring reading.
 *
 * @remarks
 * The reading never moves focus: it asks `:focus-visible` of the control, so a control that took
 * focus without a keyboard reads `visible` as `false` and carries no ring. A splitter separator wears
 * its ring on the `::after` grip, which the reading takes in place of the separator's own box, so the
 * ring of a separator that paints none on its grip reads as none. The grip's ratio ends its backdrop
 * walk on `CANVAS_COLOR`, the floor `readRing` names for every other control, so the two readings
 * in one record share a floor.
 *
 * @example
 * ```ts
 * await pressKeys('{Tab}')
 * readFocusRing(requireValue(document.activeElement)).ratio >= 3
 * ```
 */
export function readFocusRing(control: Element, worn?: Element): RingResult {
	const target = worn ?? control
	const grip = control.matches('[data-vn-separator]')
	const pseudo = grip ? '::after' : undefined
	const outline = readStyle(target, 'outline-style', pseudo)
	const classes = [...control.classList].join('.')
	const painted =
		outline !== 'none' &&
		outline !== 'auto' &&
		(!grip || readPixels(target, 'outline-width', pseudo) > 0)
	const visible = control.matches(':focus-visible')
	const gripRatio =
		grip && visible && painted
			? readColorContrast(control, readStyle(target, 'outline-color', pseudo), {
					floor: CANVAS_COLOR,
				})
			: undefined
	return Object.freeze({
		name: `${control.localName}${classes === '' ? '' : `.${classes}`}`,
		label: readName(control),
		owned: control.matches(OWN_FOCUS),
		visible,
		ratio: grip ? gripRatio : readRing(control, worn),
		style: outline,
		color: readStyle(target, 'outline-color', pseudo),
		emphasis: readStyle(target, '--bs-emphasis-color', pseudo),
		width: readPixels(target, 'outline-width', pseudo),
		shadow: readStyle(target, 'box-shadow', pseudo),
	})
}

/**
 * Walks the Tab order from a start control through a root and reads each stop's ring.
 *
 * @param root - The element whose focusable descendants are read.
 * @param start - The focusable element that takes focus first; it is not a stop. Default: the
 * root's `data-start` element.
 * @returns One reading per stop, in Tab order, ending before the root's `data-end` element or where
 * focus leaves the root.
 * @throws Thrown when `start` is absent or cannot take focus, or the walk does not end.
 *
 * @remarks
 * A stop that is a visually hidden toggle input reads the ring on the label that follows it, which
 * carries every pixel of the toggle's chrome.
 *
 * @example
 * ```ts
 * const results = await readFocusWalk(renderContrastLook(CONTRAST_LOOKS[0], '', FOCUS_CONTROLS))
 * ```
 */
export async function readFocusWalk(
	root: Element,
	start: HTMLElement | null = root.querySelector<HTMLElement>('[data-start]'),
): Promise<readonly RingResult[]> {
	if (start === null) throw new Error('The root holds no start element')
	start.focus()
	if (document.activeElement !== start) throw new Error('The start element cannot take focus')
	const results: RingResult[] = []
	await walkFocus((focused) => {
		if (focused === start) return false
		if (!root.contains(focused) || focused.hasAttribute('data-end')) return true
		const label = focused.matches('.btn-check') ? focused.nextElementSibling : null
		results.push(readFocusRing(focused, label instanceof HTMLElement ? label : undefined))
		return false
	})
	// The walk also returns on a revisit, which leaves focus on a stop inside the root.
	const landed = document.activeElement
	if (landed instanceof HTMLElement && root.contains(landed) && !landed.hasAttribute('data-end'))
		throw new Error('The focus walk did not end')
	return results
}

/**
 * Collects the results that show no focus at all: a control that does not match `:focus-visible`,
 * or one that paints neither an outline nor a shadow.
 *
 * @param results - Ring results taken after a keyboard focus.
 * @returns Each result that is not visible, or whose outline is `none`, `hidden`, or zero wide while
 * its `box-shadow` is `none`. The browser's own `auto` outline counts as shown at any resolved width,
 * and `collectBrowserOutlines` is the check that refuses it.
 *
 * @remarks
 * The pack's ring is a shadow on a component and the floor's outline elsewhere, translucent in the
 * default pack, so this check asks only that focus shows, not that it reaches a contrast bar.
 *
 * @example
 * ```ts
 * collectBareFocus(await readShowcaseRings()).map(({ name, label }) => `${name} ${label}`)
 * ```
 */
export function collectBareFocus(results: readonly RingResult[]): readonly RingResult[] {
	return Object.freeze(
		results.filter(
			(result) =>
				!result.visible ||
				(result.style !== 'auto' &&
					(result.style === 'none' || result.style === 'hidden' || result.width === 0) &&
					result.shadow === 'none'),
		),
	)
}

/**
 * Collects the results that draw the heavy ring: one solid outline, of any width, in the control's
 * own emphasis color, near black on the light body and near white on the dark one.
 *
 * @param results - Ring results taken after a keyboard focus.
 * @returns Each visible result whose outline is
 * solid, wider than 0, and the color of its `--bs-emphasis-color`.
 *
 * @remarks
 * No Veneer sheet draws this ring. `plantHeavyRing` plants it as the control a proof of its absence
 * must be able to fail on.
 *
 * @example
 * ```ts
 * collectHeavyRings(await readShowcaseRings()) // []
 * ```
 */
export function collectHeavyRings(results: readonly RingResult[]): readonly RingResult[] {
	return Object.freeze(
		results.filter(
			(result) =>
				result.visible &&
				result.style === 'solid' &&
				result.width > 0 &&
				result.emphasis !== '' &&
				matchesColor(result.color, result.emphasis),
		),
	)
}

// One ring of a resolved `box-shadow`: a color, no offset, no blur, and a spread.
const RING_SHADOW_PATTERN = /([a-z-]+\([^)]*\)) 0px 0px 0px ([0-9.]+)px/gu

/**
 * Collects the results that draw a near-black ring: an outline, or a shadow of a spread with no
 * offset and no blur, over half opaque and under 3:1 against black.
 *
 * @param results - Ring results taken after a keyboard focus.
 * @returns Each visible result that paints such a ring.
 *
 * @remarks
 * No Veneer sheet draws one in the One Half pack. The default pack keeps Bootstrap's own marks, so a
 * proof reads the One Half looks alone. `plantHeavyRing` plants one in a light mode.
 *
 * @example
 * ```ts
 * collectDarkRings(await readShowcaseRings()) // []
 * ```
 */
export function collectDarkRings(results: readonly RingResult[]): readonly RingResult[] {
	return Object.freeze(
		results.filter((result) => {
			if (!result.visible) return false
			const outlined = result.style !== 'none' && result.style !== 'hidden' && result.width > 0
			const colors = [
				...(outlined ? [result.color] : []),
				...Array.from(result.shadow.matchAll(RING_SHADOW_PATTERN), ([, color, spread]) =>
					Number(spread) > 0 ? color : undefined,
				),
			]
			return colors.some((color) => {
				const parsed = color === undefined ? undefined : parseCSSColor(color)
				return (
					parsed !== undefined && parsed[3] > 0.5 && (measureLuminance(parsed) + 0.05) / 0.05 < 3
				)
			})
		}),
	)
}

/**
 * Counts the near-black pixels an element's screenshot paints.
 *
 * @param element - The rendered element to shoot.
 * @returns The count of opaque pixels whose red, green, and blue channels are each under 24, which is
 * under the darkest surface of either pack.
 * @throws Thrown when the browser hands out no 2D canvas, or the shot is not an image it decodes.
 *
 * @remarks
 * The runner scales a wide tester to fit its window, which blends a thin line into its neighbors, so
 * a proof of absence reads in a frame it does not scale, beside a planted line it must count.
 *
 * @example
 * ```ts
 * await countDarkPixels(select) // 0
 * ```
 */
export async function countDarkPixels(element: Element): Promise<number> {
	const context = requireValue(await paintImage(await page.screenshot({ element, save: false })))
	const { data } = context.getImageData(0, 0, context.canvas.width, context.canvas.height)
	let count = 0
	for (let index = 0; index < data.length; index += 4) {
		const [red = 255, green = 255, blue = 255, alpha = 0] = data.subarray(index, index + 4)
		if (red < 24 && green < 24 && blue < 24 && alpha === 255) count++
	}
	return count
}

// The heavy ring a proof of its absence plants as its control, unlayered so it wins over every
// layered component ring.
const HEAVY_RING =
	'[data-heavy-ring] :focus-visible { outline: var(--bs-focus-ring-width) solid var(--bs-emphasis-color); outline-offset: calc(var(--bs-border-width) * 2); box-shadow: none; }'

/**
 * Plants the heavy ring on every focused descendant of a scope, as the control a proof that the page
 * never draws that ring must be able to fail on.
 *
 * @param scope - The element whose descendants draw the planted ring.
 * @returns The release operation, which removes the planted ring.
 *
 * @example
 * ```ts
 * const release = plantHeavyRing(scope)
 * collectHeavyRings([readFocusRing(button)]) // [the button's reading]
 * release()
 * ```
 */
export function plantHeavyRing(scope: Element): () => void {
	const planted = adoptSheet(HEAVY_RING)
	scope.setAttribute('data-heavy-ring', '')
	return () => {
		scope.removeAttribute('data-heavy-ring')
		planted.release()
	}
}

/** Carries the outline the browser paints on the picker button inside a native date, time, month, or week field. */
export interface PickerOutline {
	/** Holds the resolved `outline-style` of the picker button. */
	readonly style: string
	/** Holds the resolved `outline-width` of the picker button. */
	readonly width: string
	/** Holds the resolved `outline-color` of the picker button. */
	readonly color: string
}

/**
 * Finds the node that wears a pseudo attribute inside a protocol node description, shadow roots
 * included.
 *
 * @param node - A node description from the browser protocol.
 * @param pseudo - The value of the node's `pseudo` attribute.
 * @returns The backend id of the first node that wears the attribute, or `undefined` when none does.
 *
 * @example
 * ```ts
 * findProtocolPseudo({ backendNodeId: 7, attributes: ['pseudo', 'x'] }, 'x') // 7
 * ```
 */
export function findProtocolPseudo(node: unknown, pseudo: string): number | undefined {
	if (!isRecord(node)) return undefined
	const attributes = Array.isArray(node['attributes']) ? node['attributes'] : []
	for (let index = 0; index + 1 < attributes.length; index += 2)
		if (
			attributes[index] === 'pseudo' &&
			attributes[index + 1] === pseudo &&
			typeof node['backendNodeId'] === 'number'
		)
			return node['backendNodeId']
	for (const key of ['shadowRoots', 'children']) {
		const list = node[key]
		if (!Array.isArray(list)) continue
		for (const child of list) {
			const found = findProtocolPseudo(child, pseudo)
			if (found !== undefined) return found
		}
	}
	return undefined
}

/**
 * Reads the outline the picker button paints inside a native date, time, month, or week field.
 *
 * @param field - The `input` whose picker button is read.
 * @returns The picker button's resolved outline, or `undefined` when the field has no picker button.
 * @throws Thrown when the provider exposes no DevTools session, or a command fails.
 *
 * @remarks
 * The button sits in the browser's own shadow tree, so the field's computed style never reaches it.
 * The reading pierces the tree through the browser protocol and asks for the button's computed
 * style, so it reads the paint a page rule on the field cannot change. It reads no pixels, so the
 * runner frame's scale does not enter it. The button's outline is `none` until a Tab press lands
 * focus on it.
 *
 * @example
 * ```ts
 * await pressKeys('{Tab}{Tab}{Tab}')
 * (await readPickerOutline(dateField))?.style // 'solid'
 * ```
 */
export async function readPickerOutline(field: Element): Promise<PickerOutline | undefined> {
	const nodeId = await readProtocolNode(field)
	const described = await sendProtocol('DOM.describeNode', { nodeId, depth: -1, pierce: true })
	const backend = isRecord(described)
		? findProtocolPseudo(described['node'], '-webkit-calendar-picker-indicator')
		: undefined
	if (backend === undefined) return undefined
	await sendProtocol('CSS.enable')
	const pushed = await sendProtocol('DOM.pushNodesByBackendIdsToFrontend', {
		backendNodeIds: [backend],
	})
	const ids = isRecord(pushed) && Array.isArray(pushed['nodeIds']) ? pushed['nodeIds'] : []
	const picker = ids[0]
	if (typeof picker !== 'number') throw new Error('The picker button has no frontend node')
	const computed = await sendProtocol('CSS.getComputedStyleForNode', { nodeId: picker })
	const entries =
		isRecord(computed) && Array.isArray(computed['computedStyle']) ? computed['computedStyle'] : []
	const values = new Map<string, string>()
	for (const entry of entries)
		if (isRecord(entry) && typeof entry['name'] === 'string' && typeof entry['value'] === 'string')
			values.set(entry['name'], entry['value'])
	return Object.freeze({
		style: values.get('outline-style') ?? '',
		width: values.get('outline-width') ?? '',
		color: values.get('outline-color') ?? '',
	})
}

/**
 * Reads the focus ring width a scope resolves, in pixels.
 *
 * @param scope - The element whose `--bs-focus-ring-width` is read.
 * @returns The width of the ring in pixels: 4 in Bootstrap's own look and 2 in the One Half pack.
 *
 * @remarks
 * A probe on the body takes the token's text as its margin, so a token in `rem` resolves against the
 * root font size, and a field, which renders no child, reads as a box does.
 *
 * @example
 * ```ts
 * readRingWidth(button) // 4
 * ```
 */
export function readRingWidth(scope: Element): number {
	const probe = document.createElement('span')
	probe.style.marginLeft = readToken(scope, '--bs-focus-ring-width')
	document.body.append(probe)
	try {
		return readPixels(probe, 'margin-left')
	} finally {
		probe.remove()
	}
}

/**
 * Tests whether a resolved `box-shadow` is the ring a scope draws: a shadow of its ring width, in its
 * ring color.
 *
 * @param shadow - The resolved `box-shadow`, such as one `readFocusRing` reads.
 * @param scope - The element whose ring tokens the shadow must match.
 * @param inset - Whether the shadow must be inset. Default: `false`.
 * @returns `true` when the shadow is one spread of the ring width in the ring color.
 *
 * @example
 * ```ts
 * matchesRingShadow(readStyle(field, 'box-shadow'), field) // true
 * ```
 */
export function matchesRingShadow(shadow: string, scope: Element, inset = false): boolean {
	const found = /^(.+) 0px 0px 0px ([0-9]+(?:[.][0-9]+)?)px( inset)?$/u.exec(shadow)
	return (
		found !== null &&
		Number(found[2]) === readRingWidth(scope) &&
		(found[3] !== undefined) === inset &&
		matchesColor(requireValue(found[1]), readToken(scope, '--bs-focus-ring-color'))
	)
}

/**
 * Collects the readings that draw the browser's own focus outline.
 *
 * @param readings - Ring readings taken after a keyboard focus.
 * @returns Each visible reading whose resolved `outline-style` is `auto`.
 *
 * @remarks
 * The reset floor replaces that outline on every element that matches `:focus-visible`, so no sheet
 * of the package leaves one. `plantBrowserOutline` plants it as the control a proof of its absence
 * must be able to fail on.
 *
 * @example
 * ```ts
 * collectBrowserOutlines(await readShowcaseRings()) // []
 * ```
 */
export function collectBrowserOutlines(results: readonly RingResult[]): readonly RingResult[] {
	return Object.freeze(results.filter((result) => result.visible && result.style === 'auto'))
}

// The browser's own outline a proof of its absence plants as its control, unlayered so it wins over
// every layered ring.
const BROWSER_OUTLINE = '[data-browser-outline] :focus-visible { outline: auto; box-shadow: none; }'

/**
 * Plants the browser's own focus outline on every focused descendant of a scope, as the control a
 * proof that the page never draws it must be able to fail on.
 *
 * @param scope - The element whose descendants draw the planted outline.
 * @returns The release operation, which removes the planted outline.
 *
 * @example
 * ```ts
 * const release = plantBrowserOutline(scope)
 * collectBrowserOutlines([readFocusRing(button)]) // [the button's reading]
 * release()
 * ```
 */
export function plantBrowserOutline(scope: Element): () => void {
	const planted = adoptSheet(BROWSER_OUTLINE)
	scope.setAttribute('data-browser-outline', '')
	return () => {
		scope.removeAttribute('data-browser-outline')
		planted.release()
	}
}

/**
 * Reads the ring of every element with a negative `tabindex` on the mounted page, the places that
 * script focuses and Tab never reaches.
 *
 * @returns One reading per rendered target outside every inert subtree, in document order.
 * @throws Thrown when a target does not take focus.
 *
 * @remarks
 * A key press opens the keyboard modality, so each target that script then focuses matches
 * `:focus-visible` as it would after a keyboard action. The population is collected before the first
 * focus.
 *
 * @example
 * ```ts
 * collectBrowserOutlines(await readShowcaseTargets()) // []
 * ```
 */
export async function readShowcaseTargets(): Promise<readonly RingResult[]> {
	const targets = [...document.querySelectorAll<HTMLElement>('[tabindex^="-"]')].filter(
		(target) => isRendered(target) && target.closest('[inert]') === null,
	)
	const first = document.querySelector<HTMLElement>('button, a[href], input, select, textarea')
	if (first !== null) first.focus({ preventScroll: true })
	await pressKeys('{Tab}')
	const results: RingResult[] = []
	for (const target of targets) {
		target.focus({ preventScroll: true })
		if (document.activeElement !== target)
			throw new Error(`The target ${readName(target)} did not take focus`)
		results.push(readFocusRing(target))
	}
	return Object.freeze(results)
}

/**
 * Reads the ring of every control a person reaches by Tab on the mounted page.
 *
 * @param excluded - A selector for controls the reading leaves out. Default: `OVERLAID_CONTROLS`.
 * @returns One reading per control, in document order, for each rendered control that is reachable
 * (laid out, in the sequential focus order, enabled, and outside every inert subtree).
 * @throws Thrown when the page holds no reachable control, or a control does not take focus.
 *
 * @remarks
 * A key press opens the keyboard modality, so each control that script then focuses matches
 * `:focus-visible` as it would after a Tab. The population is collected before the first focus, so a
 * popup that a focused field opens does not change it. A visually hidden toggle input reads the ring
 * on the label that follows it, and a `tags-input` reads the ring on its `tags` field. The ring reads against the surface that the control's ancestors paint,
 * so a control that overlays a surface no ancestor paints needs its own reading.
 *
 * @example
 * ```ts
 * const results = await readShowcaseRings()
 * results.filter(({ ratio }) => ratio === undefined || ratio < 3)
 * ```
 */
export async function readShowcaseRings(
	excluded = OVERLAID_CONTROLS,
): Promise<readonly RingResult[]> {
	const controls = collectShowcaseControls().filter(
		(control) => isReachable(control) && !control.matches(excluded),
	)
	const first = requireValue(controls[0])
	first.focus({ preventScroll: true })
	await pressKeys('{Tab}')
	const results: RingResult[] = []
	for (const control of controls) {
		control.focus({ preventScroll: true })
		if (document.activeElement !== control)
			throw new Error(`The control ${readName(control)} did not take focus`)
		const worn = control.matches('.btn-check')
			? control.nextElementSibling
			: control.matches('.tags-input')
				? control.closest('.tags')
				: null
		results.push(readFocusRing(control, worn ?? undefined))
	}
	return Object.freeze(results)
}

/** Reads hit testing at each inline fragment after bringing its control into view.
 * @param control - The rendered control whose pointer route is measured.
 * @returns True if a painted fragment receives the pointer; false otherwise.
 */
export async function readShowcasePointer(control: Element): Promise<boolean> {
	const before = control.getBoundingClientRect()
	control.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'center' })
	const after = control.getBoundingClientRect()
	if (
		before.x !== after.x ||
		before.y !== after.y ||
		before.width !== after.width ||
		before.height !== after.height
	)
		await waitForFrame()
	// readHit uses the union-box centre, which can fall between a wrapped link's painted fragments.
	return [...control.getClientRects()].some((rect) => {
		const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
		return hit === control || (hit !== null && control.contains(hit))
	})
}

/** Reads duplicate identifiers and dangling references throughout the mounted document. */
export function collectShowcaseReferences(): readonly string[] {
	const ids = [...document.querySelectorAll('[id]')].map((element) => element.id)
	const findings = ids
		.filter((id, index) => ids.indexOf(id) !== index)
		.map((id) => `duplicate: ${id}`)
	for (const element of document.querySelectorAll('*')) {
		for (const attribute of [
			'aria-controls',
			'aria-labelledby',
			'aria-describedby',
			'data-bs-target',
			'data-bs-parent',
			'href',
		]) {
			const value = element.getAttribute(attribute)
			if (!value || (attribute === 'href' && !value.startsWith('#'))) continue
			const targets = attribute.startsWith('aria-')
				? value.split(/\s+/u)
				: value.split(',').map((target) =>
						target
							.trim()
							.replace(/^#/u, '')
							.replace(/:~:.*$/u, ''),
					)
			for (const target of targets)
				if (target && !ids.includes(target))
					findings.push(`${element.id || element.localName} ${attribute}: ${target}`)
		}
	}
	return findings
}

/** Reads absent registry leaves after a real dismissal or close. */
export async function collectAbsentShowcaseClasses(): Promise<readonly string[]> {
	const tokens = readClasses(document.body)
	return collectLeaves(CLASS_NAMES.bootstrap)
		.map(([, name]) => name)
		.filter((name) => !tokens.has(name))
}

/** Waits for the window's scroll position to remain settled across consecutive painted frames. */
export async function settleShowcaseScroll(): Promise<void> {
	await waitForStability('showcase scroll settles', () => `${scrollX}:${scrollY}`, COMPONENT_WAIT)
}

/** Names the class and ARIA witnesses used by the transient-write controls. */
export const REFUSAL_ATTRIBUTES: readonly string[] = Object.freeze(['class', 'aria-expanded'])

/** Reads the specimen's computed transition bound, including Bootstrap's completion pad.
 * @param roots - The specimen roots whose transition-bearing descendants are measured.
 * @param family - The Bootstrap lifecycle profile.
 * @returns The computed duration and delay in milliseconds plus the engine's 5 ms pad.
 */
export function readShowcaseWindow(roots: readonly Element[], family: string): number {
	if (
		family === 'button' ||
		family === 'dropdown' ||
		matchMedia('(prefers-reduced-motion: reduce)').matches
	)
		return 5
	const durations = roots
		.flatMap((root) => [root, ...root.querySelectorAll('*')])
		.filter((element) =>
			element.matches(
				'.fade, .collapse, .collapsing, .modal-dialog, .offcanvas, [class*="offcanvas-"], .carousel-item',
			),
		)
		.map((element) => {
			// Collapse declares its transition only while collapsing; measure that class on an inert sibling.
			const clone = element.classList.contains('collapse') ? element.cloneNode(false) : undefined
			if (clone instanceof Element) {
				clone.removeAttribute('id')
				clone.classList.replace('collapse', 'collapsing')
				element.after(clone)
			}
			try {
				const style = getComputedStyle(clone instanceof Element ? clone : element)
				return (
					((Number.parseFloat(style.transitionDuration) || 0) +
						(Number.parseFloat(style.transitionDelay) || 0)) *
					1000
				)
			} finally {
				if (clone instanceof Element) clone.remove()
			}
		})
	return Math.ceil(Math.max(0, ...durations) + 5)
}

/** Observes settled specimen attributes and lifecycle events for its computed transition window.
 * @param roots - The specimen roots, retained even if an action detaches them.
 * @param family - The Bootstrap lifecycle profile.
 * @param act - The original trusted-input act, including its own settling contract.
 */
export async function observeShowcaseStability(
	roots: readonly Element[],
	family: string,
	act: () => void | Promise<void>,
): Promise<void> {
	const window = readShowcaseWindow(roots, family)
	const recorder = createRecorder<readonly [Event]>()
	const mutations = createRecorder<readonly [readonly MutationRecord[]]>()
	const controller = new AbortController()
	const observer = new MutationObserver(mutations.handler)
	const names = [
		'show',
		'shown',
		'hide',
		'hidden',
		'close',
		'closed',
		'slide',
		'slid',
		'activate',
		'hidePrevented',
	].map((event) => `${event}.bs.${family}`)
	for (const name of names)
		document.addEventListener(
			name,
			(event) => {
				const target = event.target
				if (target instanceof Node && roots.some((root) => root.contains(target)))
					recorder.handler(event)
			},
			{ capture: true, signal: controller.signal },
		)
	try {
		await act()
		recorder.clear()
		for (const root of roots)
			observer.observe(root, { attributes: true, subtree: true, childList: true })
		await waitForAbort(AbortSignal.timeout(window))
		await waitForFrame()
		mutations.handler(observer.takeRecords())
		if (recorder.count > 0) throw new Error('Refusal emitted a delayed lifecycle event')
		if (
			mutations.calls
				.flatMap(([records]) => records)
				.some(
					(record) =>
						record.type === 'childList' ||
						record.attributeName === 'class' ||
						record.attributeName?.startsWith('aria-'),
				)
		)
			throw new Error('Refusal changed state: delayed class, ARIA, or connection mutation')
	} finally {
		observer.disconnect()
		controller.abort()
	}
}

const componentRegions = new Map<string, Pick<ComponentSpecimen, 'buttons' | 'tabs'>>()

/**
 * Checks whether a modal's refused-action bounce has released its class and inline overflow.
 * @param element - The overlay host to inspect.
 * @returns True if neither bounce marker remains; false otherwise.
 */
export function isModalSettled(element: Element): boolean {
	return (
		!element.classList.contains(CLASS_NAMES.bootstrap.components.modal.static) &&
		element.getAttribute('style')?.includes('overflow-y') !== true
	)
}

/**
 * Clicks one reachable control in a named navigation landmark.
 * @param navigation - The landmark's exact accessible name.
 * @param name - The control's exact accessible name.
 * @param role - The rendered control role. Default: button.
 * @returns Completion of the trusted pointer activation.
 */
export async function clickNavigationControl(
	navigation: string,
	name: string,
	role: 'button' | 'link' = 'button',
): Promise<void> {
	const matches = page
		.getByRole('navigation', { name: navigation, exact: true })
		.getByRole(role, { name, exact: true })
		.elements()
		.filter(isReachable)
	if (matches.length !== 1)
		throw new Error(
			`Navigation "${navigation}" has ${matches.length} reachable ${role === 'button' ? 'buttons' : 'links'} named "${name}"`,
		)
	await userEvent.click(requireValue(matches[0]))
}

/**
 * Reads the active scrollspy navigation link from the rendered navigation landmark.
 * @param context - The accessible name of the navigation, as a specimen or on its own.
 * @returns The selected link name, or none before the observer's first reading.
 * @example
 * ```ts
 * readScrollspySelection({ navigation: 'In this article' }) // 'Handover'
 * ```
 */
export function readScrollspySelection(context: Pick<ComponentSpecimen, 'navigation'>): string {
	const links = page
		.getByRole('navigation', { name: requireValue(context.navigation), exact: true })
		.getByRole('link')
		.elements()
		.filter((link) => link.classList.contains('active'))
	if (links.length > 1) throw new Error('Scrollspy marks more than one link active')
	return links[0] === undefined ? 'none' : readName(links[0])
}

/** Places the header statechart and the interaction claims in their required variants. */
export const JOURNEY_PLACEMENTS = Object.freeze({
	// Theme rows set the theme from a fresh mount and read no width or variant theme, so one variant runs them.
	theme: Object.freeze(['light-390']),
	// Pack rows press One Half and Dark from a fresh mount and read no width, so one variant runs them.
	pack: Object.freeze(['light-390']),
	shared: Object.freeze(['light-390']),
	touch: Object.freeze(['light-390']),
	// Each destination is browsed under one theme; the halves stay static between runs.
	reachability: Object.freeze([
		Object.freeze({
			variants: Object.freeze(['light-390']),
			sections: Object.freeze([
				'accordion',
				'accounts',
				'agenda',
				'alerts',
				'article',
				'avatars',
				'bento-grid',
				'board',
				'borders',
				'breadcrumb',
				'button-group',
				'calendar',
				'card',
				'cart',
				'charts',
				'clear-button',
				'clipboard-copy',
				'clock',
				'close-button',
				'collapse',
				'color-background',
				'color-swatches',
				'colored-links',
				'colors',
				'commands',
				'containers',
				'contrast',
				'data-tables',
				'display',
				'dropdowns',
				'environments',
				'figures',
				'file-drop',
				'files',
				'floater',
				'focus-ring',
				'form-controls',
				'gallery',
				'gantt',
				'heroes',
				'javascript',
				'keycaps',
				'log-tail',
				'map-pins',
				'media-player',
				'modal',
				'notification-center',
				'object-fit',
				'options',
				'page-headers',
				'pagination',
				'position-utilities',
				'prelaunch',
				'pricing',
				'print',
				'progress',
				'ratio',
				'reboot',
				'records',
				'reference',
				'relative-time',
				'rich-text',
				'settings',
				'sign-in',
				'sortable-list',
				'spacing',
				'spinners',
				'splitter',
				'stacks',
				'state-classes',
				'status-dots',
				'steps-timeline',
				'tags-input',
				'text-truncation',
				'toast-queue',
				'tooltips',
				'typography',
				'validation',
				'vertical-rule',
				'visibility',
				'wake-lock',
				'z-index',
			]),
		}),
		Object.freeze({
			variants: Object.freeze(['dark-390']),
			sections: Object.freeze([
				'autocomplete',
				'background',
				'badge',
				'breakpoints',
				'button-states',
				'buttons',
				'carousel',
				'checks-radios',
				'clearfix',
				'code-field',
				'color-modes',
				'columns',
				'combobox',
				'command-palette',
				'conversation',
				'details',
				'dispatch',
				'error-pages',
				'events',
				'flex',
				'float',
				'floating-labels',
				'flush-controls',
				'focus-management',
				'form-layout',
				'form-state',
				'form-wizard',
				'fullscreen',
				'grid',
				'gutters',
				'icon-link',
				'image-compare',
				'images',
				'input-group',
				'interactions',
				'launch',
				'link-utilities',
				'list-group',
				'mail',
				'meters',
				'navbar',
				'navs-tabs',
				'newsletter',
				'offcanvas',
				'opacity',
				'overflow',
				'overview',
				'page-sections',
				'password-fields',
				'placeholders',
				'popovers',
				'position-helpers',
				'prices',
				'questionnaire',
				'range',
				'resize',
				'schedule',
				'scrollspy',
				'search-bar',
				'select',
				'shadows',
				'shipment',
				'sidebars',
				'sizing',
				'star-rating',
				'sticky-offset',
				'stretched-link',
				'stylesheets',
				'suggestion-lists',
				'syntax',
				'tables',
				'testimonials',
				'text',
				'themes',
				'toasts',
				'todo-list',
				'tokens',
				'tree',
				'vertical-align',
				'visually-hidden',
				'workspace',
				'writing-systems',
				'yard',
			]),
		}),
	]),
})

/** Builds an offcanvas opener, a body-level modal, and an outside focus target.
 * @returns Detached overlay fixture and identical oracle markup.
 */
export function buildOverlayHolds() {
	const element = render(
		'<section id="hold-overlays"><button id="hold-outside">Outside</button><div id="hold-offcanvas" class="offcanvas offcanvas-start" tabindex="-1"><button id="hold-opener">Open modal</button></div><div id="hold-modal" class="modal" tabindex="-1"><div class="modal-dialog"><div class="modal-content"><button id="hold-inside">Inside modal</button></div></div><style>.offcanvas,.modal,.modal-dialog,.offcanvas-backdrop,.modal-backdrop { transition: none !important }</style></section>',
	)
	return { element, markup: element.outerHTML }
}

/** Reads settled focus, live trapping, and body lock writes while overlays overlap.
 * @param root - Connected overlay fixture.
 * @param execute - Real overlay method driver.
 * @param reverse - If true, closes the modal first; if false, closes the offcanvas first.
 * @returns Checkpoints for the openings and both releases.
 */
export async function readOverlayHolds(
	root: HTMLElement,
	execute: (family: 'offcanvas' | 'modal', method: 'show' | 'hide') => void,
	reverse: boolean,
): Promise<readonly TranscriptCheckpoint[]> {
	const document = root.ownerDocument
	const checkpoints: TranscriptCheckpoint[] = []
	for (const [family, method] of [
		['offcanvas', 'show'],
		['modal', 'show'],
		[reverse ? 'modal' : 'offcanvas', 'hide'],
		[reverse ? 'offcanvas' : 'modal', 'hide'],
	] as const) {
		const host = requireValue(root.querySelector<HTMLElement>(`#hold-${family}`))
		const event = `${method === 'show' ? 'shown' : 'hidden'}.bs.${family}`
		const records: MutationRecord[] = []
		const recorder = new MutationObserver((writes) => records.push(...writes))
		recorder.observe(document.body, {
			attributes: true,
			attributeFilter: ['style', 'data-bs-overflow', 'data-bs-padding-right'],
		})
		try {
			if (family === 'modal' && method === 'show')
				requireValue(root.querySelector<HTMLElement>('#hold-opener')).focus()
			await waitForEvent<readonly [Event]>((listener) => {
				host.addEventListener(event, listener, { once: true })
				execute(family, method)
				return () => host.removeEventListener(event, listener)
			}, event)
			records.push(...recorder.takeRecords())
			const focus = document.activeElement?.id ?? ''
			requireValue(root.querySelector<HTMLElement>('#hold-outside')).focus()
			checkpoints.push({
				label: `trap-owner:${reverse ? 'modal-first' : 'offcanvas-first'}:${family}:${method}`,
				results: [
					{ path: '$', property: 'focus', value: focus },
					{ path: '$', property: 'trap', value: document.activeElement?.id ?? '' },
					{ path: 'body', property: 'overflow', value: document.body.style.overflow },
					{
						path: 'body',
						property: 'saved',
						value: document.body.getAttribute('data-bs-overflow') ?? undefined,
					},
					{
						path: 'body',
						property: 'writes',
						value: JSON.stringify(records.map((record) => record.attributeName)),
					},
				],
			})
		} finally {
			recorder.disconnect()
		}
	}
	return checkpoints
}

/** Configures an isolated Bootstrap realm and its plugin driver. */
export interface OracleOptions {
	readonly markup: string
	readonly plugin: string
	/** Sets the child viewport; omitted dimensions use the test viewport. Default: 800 by 600. */
	readonly frame?: {
		readonly width?: number
		readonly height?: number
		readonly direction?: 'ltr' | 'rtl'
	}
}

/** Lists configured and written slots for the tip content oracle. */
export const TIP_CONTENT_CASES = Object.freeze([
	{
		name: 'written title on an untitled host',
		attributes: '',
		title: 'Written',
		shown: false,
	},
	{
		name: 'empty written title on a titled host',
		attributes: 'title="Configured"',
		title: '',
		shown: true,
	},
	{
		name: 'partial write after configured slots',
		attributes: 'title="Configured" data-bs-content="Body"',
		title: 'Written',
		shown: true,
	},
	{
		name: 'body-only write on an untitled host',
		attributes: '',
		body: 'Written body',
		shown: false,
	},
])

/** Builds an option handler whose calls one realm records. */
export type OptionHandlerRecord = <A extends readonly unknown[], T>(
	answer: (...args: A) => T,
) => (this: unknown, ...args: A) => T

/** Pairs one function option with the plugin that takes it and the calls Bootstrap makes. */
export interface OptionHandlerCase {
	readonly plugin: 'Tooltip' | 'Popover' | 'Dropdown'
	readonly option: string
	/** Names the receiver and then each argument of a call. */
	readonly call: string
	readonly build: (
		record: OptionHandlerRecord,
	) => BootstrapPopoverOptions & BootstrapDropdownOptions
}

/** Carries what one realm reads after a show whose option is a function. */
export interface OptionHandlerResult {
	/** Lists the distinct calls in sorted order. */
	readonly calls: readonly string[]
	/** Names the panel's classes, its text, its side, and its distance from the host. */
	readonly panel: string
	/** Carries the state an offset function took for the side the panel stands on. */
	readonly state: string | undefined
}

/** Lists the function options of a tooltip, a popover, and a dropdown with the receiver and the arguments Bootstrap gives each one. */
export const OPTION_HANDLER_CASES: readonly OptionHandlerCase[] = Object.freeze([
	{
		plugin: 'Tooltip',
		option: 'title',
		call: 'host(host)',
		build: (record) => ({ title: record(() => 'Two crates') }),
	},
	{
		plugin: 'Tooltip',
		option: 'customClass',
		call: 'host(host)',
		build: (record) => ({ customClass: record(() => 'wide marked') }),
	},
	{
		plugin: 'Tooltip',
		option: 'placement',
		call: 'component(panel,host)',
		build: (record) => ({ placement: record(() => 'bottom') }),
	},
	{
		plugin: 'Tooltip',
		option: 'offset',
		call: 'undefined(state,host)',
		build: (record) => ({ offset: record(() => [12, 20]) }),
	},
	{
		plugin: 'Tooltip',
		option: 'popperConfig',
		call: 'undefined(config)',
		build: (record) => ({
			popperConfig: record((config: PopperInput) => ({ ...config, placement: 'left' })),
		}),
	},
	{
		plugin: 'Tooltip',
		option: 'sanitizeFn',
		call: 'undefined(text)',
		build: (record) => ({
			html: true,
			sanitizeFn: record((html: string) => html.replace('Two', 'Three')),
		}),
	},
	{
		plugin: 'Popover',
		option: 'title',
		call: 'host(host)',
		build: (record) => ({ title: record(() => 'Two crates') }),
	},
	{
		plugin: 'Popover',
		option: 'content',
		call: 'host(host)',
		build: (record) => ({ content: record(() => 'Left at noon') }),
	},
	{
		plugin: 'Popover',
		option: 'placement',
		call: 'component(panel,host)',
		build: (record) => ({ placement: record(() => 'left') }),
	},
	{
		plugin: 'Dropdown',
		option: 'offset',
		call: 'undefined(state,host)',
		build: (record) => ({
			reference: 'parent',
			offset: record(({ reference, popper }: BootstrapOffsetInput) => [
				reference.width / 10,
				popper.height / 5,
			]),
		}),
	},
	{
		plugin: 'Dropdown',
		option: 'popperConfig',
		call: 'undefined(config)',
		build: (record) => ({
			popperConfig: record((config: PopperInput) => ({ ...config, placement: 'top-start' })),
		}),
	},
])

/**
 * Names a value an option function takes, the same way in the page and in the oracle's document.
 * @param value - Receiver or argument of a call.
 * @param host - Element the component stands on.
 * @returns The value's part in the call.
 */
export function describeHandlerValue(value: unknown, host: HTMLElement): string {
	if (value === undefined) return 'undefined'
	if (value === host) return 'host'
	if (isString(value)) return 'text'
	if (isRealmElement(value)) return 'panel'
	if (!isObject(value)) return typeof value
	if ('modifiers' in value) return 'config'
	return 'popper' in value ? 'state' : 'component'
}

/**
 * Builds the recorder of one realm's option functions.
 * @param host - Element the component stands on.
 * @param handler - Receives each call's name and its first argument.
 * @returns The wrapper that records a function's receiver and arguments and returns its answer.
 */
export function createHandlerRecord(
	host: HTMLElement,
	handler: (call: string, input: unknown) => void,
): OptionHandlerRecord {
	return (answer) =>
		function (this: unknown, ...args) {
			const names = args.map((value) => describeHandlerValue(value, host))
			handler(`${describeHandlerValue(this, host)}(${names.join(',')})`, args[0])
			return answer(...args)
		}
}

/**
 * Shows one component whose option is a function in Bootstrap's realm and in the engine's.
 * @param subject - Plugin, option, and options builder.
 * @returns What each realm called and what it showed; both realms are released.
 */
export async function compareOptionHandler(
	subject: OptionHandlerCase,
): Promise<{ readonly expected: OptionHandlerResult; readonly actual: OptionHandlerResult }> {
	const toggle = '<button id="host" type="button"'
	const markup = `<div id="stage" style="position:relative;width:400px;padding:180px 130px">${
		subject.plugin === 'Dropdown'
			? `<div class="dropdown" style="width:240px">${toggle} class="btn" data-bs-toggle="dropdown">Shipments</button><div class="dropdown-menu"><a class="dropdown-item" href="#one">Quay seven</a></div></div>`
			: `${toggle} class="btn" data-bs-container="#stage" data-bs-padding="0" data-bs-animation="false" data-bs-trigger="manual" data-bs-title="Two parcels" data-bs-content="At the quay">Shipments</button>`
	}</div>`
	const oracle = await createOracle({ plugin: subject.plugin, markup })
	const root = render(markup)
	document.body.append(root)
	const teardown = createTeardown()
	teardown.add(() => root.remove())
	teardown.add(() => oracle.destroy())
	try {
		const results = []
		for (const scope of [oracle.root, root]) {
			const host = requireValue(scope.querySelector<HTMLElement>('#host'))
			const calls = createRecorder<readonly [string, unknown]>()
			const options = subject.build(createHandlerRecord(host, calls.handler))
			if (scope === oracle.root) {
				const instance = oracle.construct(host, subject.plugin, { ...options })
				teardown.add(() => {
					instance.call('dispose')
				})
				instance.call('show')
			} else {
				const component =
					subject.plugin === 'Dropdown'
						? createBootstrapDropdown(host, options)
						: subject.plugin === 'Popover'
							? createBootstrapPopover(host, options)
							: createBootstrapTooltip(host, options)
				teardown.add(() => component.dispose())
				component.show()
			}
			const panel = requireValue(
				scope.querySelector<HTMLElement>('.tooltip, .popover, .dropdown-menu'),
			)
			await waitForCondition('the panel stands on a side', () =>
				panel.hasAttribute('data-popper-placement'),
			)
			await waitForFrame()
			await waitForFrame()
			const side = panel.getAttribute('data-popper-placement')
			const box = panel.getBoundingClientRect()
			const anchor = host.getBoundingClientRect()
			const state = calls.calls
				.map(([, input]) => input)
				.findLast(
					(input) =>
						isObject(input) && 'popper' in input && Reflect.get(input, 'placement') === side,
				)
			results.push({
				calls: [...new Set(calls.calls.map(([call]) => call))].toSorted(),
				panel: [
					[...panel.classList].toSorted().join('.'),
					panel.textContent.trim(),
					side,
					Math.round(box.x - anchor.x),
					Math.round(box.y - anchor.y),
				].join(' '),
				state: isObject(state)
					? ['placement', 'reference', 'popper']
							.map((name) =>
								JSON.stringify(Reflect.get(state, name), ['x', 'y', 'width', 'height']),
							)
							.join(' ')
					: undefined,
			})
		}
		const [expected, actual] = results
		return { expected: requireValue(expected), actual: requireValue(actual) }
	} finally {
		await teardown.destroy()
	}
}

/** Names an option with the values that `data-bs-config`, its attribute, and a script give it in turn. */
export interface OptionFormCase {
	readonly plugin: 'Tooltip' | 'Popover' | 'Dropdown'
	readonly option: string
	/** Holds the value of `data-bs-config`, the text of the attribute, and the value a script passes. */
	readonly values: readonly [unknown, string, unknown]
}

/** Lists each option with a serializable form, in the value forms Bootstrap's `DefaultType` accepts. */
export const OPTION_FORM_CASES: readonly OptionFormCase[] = Object.freeze([
	{ plugin: 'Dropdown', option: 'autoClose', values: ['inside', 'false', 'outside'] },
	{ plugin: 'Dropdown', option: 'boundary', values: ['viewport', 'document', 'clippingParents'] },
	{ plugin: 'Dropdown', option: 'display', values: ['static', 'dynamic', 'static'] },
	{ plugin: 'Dropdown', option: 'offset', values: [[1, 2], '3,4', [5, 6]] },
	{ plugin: 'Dropdown', option: 'offset', values: ['1,2', '3,-4', '5,6'] },
	{
		plugin: 'Dropdown',
		option: 'popperConfig',
		values: [{ placement: 'top' }, '{"placement":"left"}', null],
	},
	{ plugin: 'Dropdown', option: 'reference', values: ['parent', 'toggle', 'parent'] },
	{ plugin: 'Tooltip', option: 'animation', values: [false, 'false', true] },
	{ plugin: 'Tooltip', option: 'boundary', values: ['viewport', 'document', 'viewport'] },
	{ plugin: 'Tooltip', option: 'container', values: ['#stage', '#stage', false] },
	{ plugin: 'Tooltip', option: 'customClass', values: ['one', 'two wide', 'three'] },
	{ plugin: 'Tooltip', option: 'delay', values: [10, '30', { show: 5, hide: 9 }] },
	{ plugin: 'Tooltip', option: 'delay', values: [10, '{"show":5,"hide":9}', 30] },
	{ plugin: 'Tooltip', option: 'fallbackPlacements', values: [['left'], '["right"]', ['bottom']] },
	{ plugin: 'Tooltip', option: 'html', values: [true, 'true', false] },
	{ plugin: 'Tooltip', option: 'offset', values: [[1, 2], '3,4', [5, 6]] },
	{ plugin: 'Tooltip', option: 'offset', values: ['1,2', '[3,4]', '5,6'] },
	{ plugin: 'Tooltip', option: 'placement', values: ['left', 'right', 'bottom'] },
	{
		plugin: 'Tooltip',
		option: 'popperConfig',
		values: [{ placement: 'top' }, '{"placement":"left"}', null],
	},
	{ plugin: 'Tooltip', option: 'selector', values: ['.one', '.two', false] },
	{ plugin: 'Tooltip', option: 'template', values: ['<i></i>', '<b></b>', '<u></u>'] },
	{ plugin: 'Tooltip', option: 'title', values: ['One', '7', 9] },
	{ plugin: 'Tooltip', option: 'trigger', values: ['click', 'hover', 'manual'] },
	{ plugin: 'Popover', option: 'content', values: ['One', '7', 9] },
	{ plugin: 'Popover', option: 'content', values: ['One', 'Two', null] },
	{ plugin: 'Popover', option: 'offset', values: [[1, 2], '3,4', [5, 6]] },
	{ plugin: 'Popover', option: 'placement', values: ['left', 'bottom', 'top'] },
	{ plugin: 'Popover', option: 'title', values: ['One', '7', 9] },
	{ plugin: 'Popover', option: 'trigger', values: ['focus', 'hover', 'manual'] },
])

/**
 * Names an option value the same way in the page and in the oracle's document.
 * @param value - Resolved option value.
 * @returns The element's tag and id, the text of an offset or a scalar, or the JSON of a record.
 */
export function describeOptionValue(value: unknown): string {
	if (isRealmElement(value)) return `${value.localName}#${value.id}`
	return isObject(value) && !isArray(value) ? JSON.stringify(value) : String(value)
}

/**
 * Resolves one option in Bootstrap's realm and in the engine's, first from `data-bs-config`, then with the attribute, and then with a typed value.
 * @param subject - Plugin, option, and the three values.
 * @returns The value each realm resolves at each step; the oracle is released.
 */
export async function compareOptionSteps(
	subject: OptionFormCase,
): Promise<{ readonly expected: readonly string[]; readonly actual: readonly string[] }> {
	const [config, attribute, typed] = subject.values
	const root = render(
		'<div id="stage"><button id="host" type="button">Shipments</button><div class="dropdown-menu"></div></div>',
	)
	const oracle = await createOracle({ plugin: subject.plugin, markup: root.innerHTML })
	const name = `data-bs-${subject.option.replaceAll(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`)}`
	try {
		const results = [oracle.root, root].map((scope) => {
			const host = requireValue(scope.querySelector<HTMLElement>('#host'))
			host.setAttribute('data-bs-config', JSON.stringify({ [subject.option]: config }))
			return [undefined, attribute, attribute].map((text, step) => {
				for (const value of [text].filter(isString)) host.setAttribute(name, value)
				const options = step === 2 ? { [subject.option]: typed } : {}
				const resolved: unknown =
					scope === oracle.root
						? oracle.call(host, '_getConfig', [options])
						: subject.plugin === 'Dropdown'
							? resolveDropdownOptions(parseBootstrapInput(host), options)
							: resolveTipOptions(
									parseTipInput(host),
									options,
									subject.plugin === 'Tooltip' ? 'tooltip' : 'popover',
								)
				return describeOptionValue(
					isObject(resolved) ? Reflect.get(resolved, subject.option) : undefined,
				)
			})
		})
		const [expected, actual] = results
		return { expected: requireValue(expected), actual: requireValue(actual) }
	} finally {
		root.remove()
		oracle.destroy()
	}
}

/** Lists the supplied-offset forms and child-markup controls for delegation. */
export const TIP_OFFSET_CASES = Object.freeze([
	'array',
	'string',
	'options',
	'absent',
	'nondefault',
] as const)

/** Presses the real mouse at a point of the protocol's top-level viewport.
 * @param point - Coordinates in the protocol's top-level viewport, as `readProtocolPoint` returns them.
 * @returns Completion after the mouse moves to the point and presses.
 */
export async function pressMouse(point: ProtocolPoint): Promise<void> {
	await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point })
	await sendProtocol('Input.dispatchMouseEvent', {
		type: 'mousePressed',
		...point,
		button: 'left',
		buttons: 1,
		clickCount: 1,
	})
}

/** Moves the held mouse to a point of the protocol's top-level viewport.
 * @param point - Coordinates in the protocol's top-level viewport, as `readProtocolPoint` returns them.
 * @returns Completion after the move.
 */
export async function dragMouse(point: ProtocolPoint): Promise<void> {
	await sendProtocol('Input.dispatchMouseEvent', {
		type: 'mouseMoved',
		...point,
		button: 'left',
		buttons: 1,
	})
}

/** Resizes the tester's window and waits until its document reports the resize.
 * @param width - The width of the window in pixels, which must differ from its present width.
 * @returns Completion after the resize event.
 */
export async function resizeWindow(width: number): Promise<void> {
	const sized = createRecorder<readonly [Event]>()
	window.addEventListener('resize', sized.handler, { once: true })
	await page.viewport(width, 600)
	await waitForCondition(`the window is ${width} px wide`, () => sized.count === 1)
}

/** Releases the held mouse at a point of the protocol's top-level viewport.
 * @param point - Coordinates in the protocol's top-level viewport, as `readProtocolPoint` returns them.
 * @returns Completion after the release.
 */
export async function releaseMouse(point: ProtocolPoint): Promise<void> {
	await sendProtocol('Input.dispatchMouseEvent', {
		type: 'mouseReleased',
		...point,
		button: 'left',
		buttons: 0,
		clickCount: 1,
	})
}

/** Presses and moves the real mouse to begin a native drag.
 * @param source - Authored draggable element.
 * @returns Completion after the initial mouse movement.
 */
export async function startNativeDrag(source: Element): Promise<void> {
	const point = readProtocolPoint(source, { x: 10, y: 10 })
	await pressMouse(point)
	await dragMouse({ x: point.x + 10, y: point.y + 10 })
}

/** Moves the held mouse through native drag entry and over delivery.
 * @param target - Element that locates the destination.
 * @param point - Physical offsets from its top-left corner.
 * @returns Completion after native mouse delivery.
 */
export async function moveNativeDrag(target: Element, point: ProtocolPoint): Promise<void> {
	const destination = readProtocolPoint(target, point)
	for (const _ of [0, 1]) await dragMouse(destination)
}

/** Releases the real mouse and parks it outside the page after a drag proof.
 * @returns Completion after release and pointer cleanup.
 */
export async function releaseNativeDrag(): Promise<void> {
	await releaseMouse({ x: -1, y: -1 })
	await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
}

/** Releases emulated touch and any native drag it started.
 * @returns Completion after touch cancellation, mouse release, and pointer cleanup.
 */
export async function releaseTouchDrag(): Promise<void> {
	await releaseTouch()
	await releaseNativeDrag()
}

/** Sends one pen event through the browser protocol with the tip pressed for a press or a move.
 * @param type - Protocol mouse event type.
 * @param element - Connected element that locates the pen.
 * @param point - Physical offsets from the element's top-left corner.
 * @returns Completion after the browser accepts the event.
 */
export async function sendPen(
	type: 'mousePressed' | 'mouseMoved' | 'mouseReleased',
	element: Element,
	point: ProtocolPoint = { x: 20, y: 20 },
): Promise<void> {
	await sendProtocol('Input.dispatchMouseEvent', {
		type,
		...readProtocolPoint(element, point),
		button: 'left',
		buttons: type === 'mouseReleased' ? 0 : 1,
		clickCount: 1,
		pointerType: 'pen',
	})
}

/** Reads a nested object field of a Chrome DevTools Protocol reply.
 * @param value - The reply.
 * @param path - The object keys to follow.
 * @returns The field, or `undefined` when a key is missing or a step is not an object.
 */
export function readCDPField(value: unknown, path: readonly string[]): unknown {
	return isRecord(value) ? resolveField(value, path) : undefined
}

/** Counts the listeners of one event type in a `DOMDebugger.getEventListeners` reply.
 * @param reply - The command's reply.
 * @param type - The event type to count.
 * @returns The number of listeners of that type, or 0 when the reply carries no listener list.
 */
export function countCDPListeners(reply: unknown, type: string): number {
	const listeners = readCDPField(reply, ['listeners'])
	return Array.isArray(listeners)
		? listeners.filter((listener: unknown) => readCDPField(listener, ['type']) === type).length
		: 0
}

/** Reads native listener counts on an element or its owner document after proving the reader observes a sentinel's acquisition and release.
 * @param element - Connected element whose listeners, or whose owner document's listeners, are measured.
 * @param types - Event types to count, in order.
 * @param owner - If true, measures the element's owner document; if false, the element itself.
 * @returns The listener count of each type, in the order of `types`.
 * @throws Error - Thrown when the element is not one connected node, a CDP reply lacks a field the reader needs, or the sentinel does not record acquisition and release.
 */
export async function readEventListeners(
	element: HTMLElement,
	types: readonly string[],
	owner = false,
): Promise<readonly number[]> {
	const key = crypto.randomUUID()
	const controller = new AbortController()
	const target: EventTarget = owner ? element.ownerDocument : element
	const resolved = await sendProtocol('DOM.resolveNode', {
		nodeId: await readProtocolNode(element),
	})
	const hostId = readCDPField(resolved, ['object', 'objectId'])
	if (typeof hostId !== 'string') throw new Error('Listener reader received no object id')
	try {
		const reply = owner
			? await sendProtocol('Runtime.callFunctionOn', {
					objectId: hostId,
					functionDeclaration: 'function () { return this.ownerDocument }',
				})
			: undefined
		const objectId = owner ? readCDPField(reply, ['result', 'objectId']) : hostId
		if (typeof objectId !== 'string') throw new Error('Listener reader received no document id')
		try {
			const before = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
			target.addEventListener(key, () => {}, { signal: controller.signal })
			const midway = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
			controller.abort()
			const after = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
			const control = [before, midway, after].map((sample) => countCDPListeners(sample, key))
			if (control.join(',') !== '0,1,0')
				throw new Error(`Listener sentinel failed: ${control.join(',')}`)
			return Object.freeze(types.map((type) => countCDPListeners(after, type)))
		} finally {
			if (objectId !== hostId) await sendProtocol('Runtime.releaseObject', { objectId })
		}
	} finally {
		controller.abort()
		await sendProtocol('Runtime.releaseObject', { objectId: hostId })
	}
}

/** Reads native mouseover listeners after proving the reader observes a sentinel's acquisition and release.
 * @param element - Connected element whose listeners are measured.
 * @returns The native mouseover listener count.
 * @throws Error - Thrown when the element is not one connected node, a CDP reply lacks a field the reader needs, or the sentinel does not record acquisition and release.
 */
export async function readTouchListeners(element: HTMLElement): Promise<number> {
	const [count] = await readEventListeners(element, ['mouseover'])
	return count ?? 0
}

/** Reads the effective author anchor and its independently positioned follower.
 * @param reference - Element carrying the author's anchor name.
 * @param follower - Author element positioned against that name.
 * @param generated - Engine-owned name omitted from the author-name reading.
 * @returns Computed author names and the follower's viewport coordinates.
 */
export function readAnchorStylesheet(
	reference: HTMLElement,
	follower: HTMLElement,
	generated?: string,
): readonly TranscriptResult[] {
	const names = readStyle(reference, 'anchor-name')
		.split(/,\s*/u)
		.filter((name) => name !== generated)
	const box = follower.getBoundingClientRect()
	return [
		{ path: 'reference', property: 'anchor', value: names.join(', ') || 'none' },
		{ path: 'follower', property: 'position', value: `${box.x},${box.y}` },
	]
}

/** Lists ancestor visibility and closed-details fixtures from Bootstrap's utility specifications. */
export const BROWSER_VISIBILITY_SCENARIOS = Object.freeze([
	{
		name: 'display: none ancestor',
		markup:
			'<div style="display: none"><div><div><div id="candidate" class="dropdown-item" tabindex="0">Candidate</div></div></div></div>',
		visible: false,
	},
	{
		name: 'visibility: hidden ancestor',
		markup:
			'<div style="visibility: hidden"><div><div><div id="candidate" class="dropdown-item" tabindex="0">Candidate</div></div></div></div>',
		visible: false,
	},
	{
		name: 'reverted ancestor visibility',
		markup:
			'<div style="visibility: hidden"><div style="visibility: visible"><div><div id="candidate" class="dropdown-item" tabindex="0">Candidate</div></div></div></div>',
		visible: true,
	},
	{
		name: 'closed details element',
		markup: '<details id="candidate" class="dropdown-item" tabindex="0"></details>',
		visible: true,
	},
])

/** Lists non-form disabled attributes from Bootstrap's utility specifications. */
export const BROWSER_DISABLED_ATTRIBUTES = Object.freeze(['', 'disabled', 'true'])

/** Creates a same-origin Bootstrap document with a private registry and listeners.
 * @param options - Fixture markup and the Bootstrap constructor name.
 * @returns The realm and its method driver; destroy releases the entire realm.
 */
export async function createOracle(options: OracleOptions) {
	const frame = document.createElement('iframe')
	frame.width = String(options.frame ? (options.frame.width ?? innerWidth) : 800)
	frame.height = String(options.frame ? (options.frame.height ?? innerHeight) : 600)
	frame.srcdoc = `<!doctype html><html dir="${options.frame?.direction ?? 'ltr'}"><head><link rel="stylesheet" href="${new URL(sheetURL, location.href).href}"><script defer src="${new URL(bundleURL, location.href).href}"></script></head><body>${options.markup}</body></html>`
	document.body.append(frame)
	try {
		await waitForCondition(
			'Bootstrap bundle in oracle frame',
			() => {
				const realm = frame.contentWindow
				return (
					realm !== null && 'bootstrap' in realm && frame.contentDocument?.readyState === 'complete'
				)
			},
			{ budget: 5000 },
		)
		const realm = requireValue(frame.contentWindow)
		const root = requireValue(frame.contentDocument)
		const errors = createRecorder<readonly unknown[]>()
		const output: unknown = Reflect.get(realm, 'console')
		if (!isObject(output)) throw new Error('Missing oracle console')
		Reflect.set(output, 'error', errors.handler)
		return {
			frame,
			document: root,
			window: realm,
			root: root.body,
			get errors(): readonly TranscriptResult[] {
				return errors.calls.map((args, index) => ({
					path: '$',
					property: `console.error[${index}]`,
					value: args.map(String).join(' '),
				}))
			},
			construct(element: Element, name: string, config: Readonly<Record<string, unknown>> = {}) {
				const bootstrap: unknown = Reflect.get(realm, 'bootstrap')
				if (!isObject(bootstrap)) throw new Error('Missing Bootstrap registry')
				const constructor: unknown = Reflect.get(bootstrap, name)
				if (typeof constructor !== 'function') throw new Error(`Unknown Bootstrap plugin ${name}`)
				const instance: unknown = Reflect.construct(constructor, [element, config])
				if (!isObject(instance)) throw new Error('Missing Bootstrap instance')
				return {
					get config(): Readonly<Record<string, unknown>> {
						const defaults: unknown = Reflect.get(constructor, 'Default')
						const settings: unknown = Reflect.get(instance, '_config')
						if (!isObject(defaults) || !isObject(settings)) throw new Error('Missing options')
						return Object.fromEntries(
							Object.keys(defaults).map((key) => [key, Reflect.get(settings, key)]),
						)
					},
					call(method: string, args: readonly unknown[] = []): unknown {
						const operation: unknown = Reflect.get(instance, method)
						if (typeof operation !== 'function')
							throw new Error(`Unknown Bootstrap method ${method}`)
						return Reflect.apply(operation, instance, args)
					},
				}
			},
			destroy() {
				frame.remove()
			},
			async resize(width: number, height: number): Promise<void> {
				frame.width = String(width)
				frame.height = String(height)
				await waitForCondition(
					'Oracle frame resize',
					() => realm.innerWidth === width && realm.innerHeight === height,
				)
			},
			call(element: Element, method: string, args: readonly unknown[] = []): unknown {
				const bootstrap: unknown = Reflect.get(realm, 'bootstrap')
				if (!isObject(bootstrap)) throw new Error('Missing Bootstrap registry')
				const plugin: unknown = Reflect.get(bootstrap, options.plugin)
				if (typeof plugin !== 'function')
					throw new Error(`Unknown Bootstrap plugin ${options.plugin}`)
				const factory: unknown = Reflect.get(plugin, 'getOrCreateInstance')
				if (typeof factory !== 'function') throw new Error('Missing Bootstrap factory')
				const instance: unknown = Reflect.apply(factory, plugin, [element])
				if (!isObject(instance)) throw new Error('Missing Bootstrap instance')
				const operation: unknown = Reflect.get(instance, method)
				if (typeof operation !== 'function') throw new Error(`Unknown Bootstrap method ${method}`)
				return Reflect.apply(operation, instance, args)
			},
		}
	} catch (error) {
		frame.remove()
		throw error
	}
}

/** Reads what the instance statics of a class answer over the life of one component.
 * @param plugin - Class with `getInstance`, `getOrCreateInstance`, and components that `dispose` ends.
 * @param host - Host that the input names.
 * @param input - Host or selector passed to every call.
 * @returns For each step, whether the class answered as named.
 */
export function readInstanceCalls(
	plugin: unknown,
	host: Element,
	input: unknown,
): Readonly<Record<string, boolean>> {
	const [find, create] = ['getInstance', 'getOrCreateInstance'].map((name) => {
		const method: unknown = isFunction(plugin) ? Reflect.get(plugin, name) : undefined
		if (!isFunction(method)) throw new Error(`Missing static ${name}`)
		return (...args: readonly unknown[]): unknown => Reflect.apply(method, plugin, args)
	})
	const absent = find?.(input)
	const first = create?.(input, {})
	const found = find?.(input)
	const kept = create?.(input, { on: {} })
	const element = find?.(host)
	const end: unknown = isObject(first) ? Reflect.get(first, 'dispose') : undefined
	if (!isFunction(end)) throw new Error('Missing instance teardown')
	Reflect.apply(end, first, [])
	const ended = find?.(input)
	const second = create?.(input)
	Reflect.apply(end, second, [])
	return {
		'null ahead of a component': absent === null,
		'found after its creation': found === first,
		'kept over other options': kept === first,
		'found by its host': element === first,
		'null after its end': ended === null,
		'fresh after its end': isObject(second) && second !== first,
	}
}

/** Names the answer of one instance static, and ends the component that the call created.
 * @param plugin - Class that holds the static.
 * @param method - `getInstance` or `getOrCreateInstance`.
 * @param input - Host, selector, or other value passed to the call.
 * @returns `null`, `error` for a call that throws, `component` for one with a host, or `hollow` for one without.
 */
export function readInstanceAnswer(plugin: unknown, method: string, input: unknown): string {
	const operation: unknown = isFunction(plugin) ? Reflect.get(plugin, method) : undefined
	if (!isFunction(operation)) throw new Error(`Missing static ${method}`)
	const answer = attempt((): unknown => Reflect.apply(operation, plugin, [input]))
	if (!answer.success) return 'error'
	const component = answer.value
	if (component === null) return 'null'
	if (!isObject(component)) throw new Error(`Unexpected answer of ${method}`)
	const element: unknown = Reflect.get(component, 'element') ?? Reflect.get(component, '_element')
	if (!isRealmElement(element)) return 'hollow'
	const end: unknown = Reflect.get(component, 'dispose')
	if (isFunction(end)) Reflect.apply(end, component, [])
	return 'component'
}

// Settles a button on a host through the registry of a scope, which owns what it builds.
function settleButton(
	registry: VeneerRegistryInterface,
	host: HTMLElement,
	options: BootstrapButtonOptions,
): BootstrapButtonInterface {
	return registry.settle(
		createBootstrapButtonPlugin(),
		host,
		options,
		(context) => new BootstrapButton(host, context, options),
	)
}

/** Drives one act on a host whose button has the named owner, and reads who owns the button after it.
 * @param owner - Creator of the button: `own`, the scope that receives the acts; `other`, a second scope; `manual`, a factory; or `nobody`.
 * @param act - Act of the scope, a factory, a static, the button, or the page.
 * @param configured - If `true`, the button was built from typed options; if `false`, from markup.
 * @returns The owner after the act, and whether the host keeps its button, has a fresh one, or has none. The two scopes end in the reading.
 * @throws Thrown when the owner or the act has no other name in the lists.
 */
export function recordOwnerAct(
	owner: string,
	act: string,
	configured: boolean,
): { readonly becomes: string; readonly button: string } {
	const root = render(
		'<section><button data-bs-toggle="button">Berth</button></section><section></section>',
	)
	const [home, side] = root.querySelectorAll<HTMLElement>('section')
	const host = requireValue(root.querySelector<HTMLElement>('button'))
	const captured = createRecorder<readonly [VeneerRegistryInterface]>()
	const plugin = createBootstrapButtonPlugin()
	const scopes = [requireValue(home), requireValue(side)].map((section) => {
		const scope = createVeneer(section, {
			plugins: [
				{
					...plugin,
					routes: [
						...plugin.routes,
						{
							event: 'capture',
							selector: 'section',
							execute: ({ registry }) => captured.handler(registry),
						},
					],
				},
			],
		})
		section.dispatchEvent(new Event('capture', { bubbles: true }))
		return scope
	})
	const [own, other] = captured.calls.map(([registry]) => registry)
	const options = configured ? { on: {} } : {}
	try {
		if (owner === 'own') settleButton(requireValue(own), host, options)
		else if (owner === 'other') settleButton(requireValue(other), host, options)
		else if (owner === 'manual') createBootstrapButton(host, options)
		else if (owner !== 'nobody') throw new Error(`Unknown owner ${owner}`)
		const before = BootstrapButton.getInstance(host)
		if (act === 'press') host.click()
		else if (act === 'factory') createBootstrapButton(host)
		else if (act === 'configure') createBootstrapButton(host, { on: {} })
		else if (act === 'static') BootstrapButton.getOrCreateInstance(host)
		else if (act === 'request') BootstrapButton.getOrCreateInstance(host, { on: {} })
		else if (act === 'settle') settleButton(requireValue(own), host, { on: {} })
		else if (act === 'stop') scopes[0]?.stop(host)
		else if (act === 'destroy') scopes[0]?.destroy()
		else if (act === 'dispose') before?.dispose()
		else if (act === 'leave') document.body.append(host)
		else if (act === 'move') document.implementation.createHTMLDocument().body.append(host)
		else throw new Error(`Unknown act ${act}`)
		const after = BootstrapButton.getInstance(host)
		if (new VeneerRegistry(document).component(plugin, host) !== (after ?? undefined))
			throw new Error('The two documents of a host give different buttons')
		if (after === null) return { becomes: 'nobody', button: 'nothing' }
		const ended = scopes.findIndex((scope) => {
			scope.destroy()
			return after.isDisposed()
		})
		return {
			becomes: ['own', 'other'][ended] ?? 'manual',
			button: after === before ? 'kept' : 'fresh',
		}
	} finally {
		for (const scope of scopes) scope.destroy()
		BootstrapButton.getInstance(host)?.dispose()
		host.remove()
		root.remove()
	}
}

/** Makes one call from inside the first of two teardowns of a scope, and reads what the call left.
 * @param midway - Teardown that runs: `stop` or `destroy`.
 * @param call - Call that the first component makes as it ends.
 * @returns How the call answered, who owns a component on the first host after the teardown, and whether the second component ended.
 * @throws Thrown when the teardown or the call has another name.
 */
export function recordTeardownCall(
	midway: string,
	call: string,
): { readonly reply: string; readonly leaves: string; readonly rest: string } {
	const root = render('<button data-notice>First</button><button data-notice>Second</button>')
	const [first, second] = Array.from(root.querySelectorAll('button'), (host) => requireValue(host))
	const host = requireValue(first)
	const plain = new VeneerRegistry(document)
	const replies = createRecorder<readonly [string]>()
	const captured = createRecorder<readonly [VeneerRegistryInterface]>()
	const fixture = buildEnginePlugin({
		boot: { selector: '[data-notice]' },
		create: (element, _context, registry) => {
			captured.handler(registry)
			if (fixture.creations.count > 1) return buildComponentLifetime(element)
			return buildComponentLifetime(element, () => {
				const answer = attempt((): string => {
					if (call === 'destroy') scope.destroy()
					else if (call === 'stop') scope.stop(root)
					else if (call === 'start') scope.start(root)
					else if (call === 'press')
						host.dispatchEvent(new Event('mechanics-route', { bubbles: true }))
					else if (call === 'factory') fixture.plugin.create(host, plain)
					else if (call === 'settle')
						registry.settle(fixture.plugin, host, { on: {} }, () =>
							fixture.plugin.create(host, registry),
						)
					else if (call === 'resolve') return createVeneer(root) === scope ? 'same' : 'fresh'
					else throw new Error(`Unknown call ${call}`)
					return 'done'
				})
				if (answer.success) replies.handler(answer.value)
				else if (isVeneerError(answer.error) && answer.error.code === 'VENEER_DESTROYED')
					replies.handler('refused')
				else throw answer.error
			})
		},
	})
	const scope = createVeneer(root, { plugins: [fixture.plugin] })
	try {
		const rest = requireValue(plain.component(fixture.plugin, requireValue(second)))
		if (midway === 'stop') scope.stop(root)
		else if (midway === 'destroy') scope.destroy()
		else throw new Error(`Unknown teardown ${midway}`)
		const left = plain.component(fixture.plugin, host)
		scope.destroy()
		const owner = left === undefined ? 'nobody' : left.destroyed ? 'own' : 'manual'
		left?.destroy()
		return {
			reply: requireValue(replies.calls[0]?.[0]),
			leaves: owner,
			rest: rest.destroyed ? 'ended' : 'live',
		}
	} finally {
		scope.destroy()
		createVeneer(root).destroy()
		root.remove()
	}
}

/** Prints resolved options, with each element as its tag and ID and with the two loose carousel
 * options as the comparison that Bootstrap makes with them.
 * @param config - Resolved options of either side.
 * @param keys - Options to print, in order.
 * @returns One line of JSON.
 */
export function readOptionForm(config: object, keys: readonly string[]): string {
	return JSON.stringify(
		Object.fromEntries(
			keys.map((key) => {
				const value: unknown = Reflect.get(config, key)
				if (key === 'pause') return [key, value === 'hover']
				if (key === 'ride') return [key, value === 'carousel' ? value : Boolean(value)]
				return [key, isRealmElement(value) ? `${value.tagName}#${value.id}` : value]
			}),
		),
	)
}

/** Resolves each option form on both sides, as a typed option, an attribute, and a config record, alone
 * and over an earlier record.
 * @param plugin - Bootstrap constructor whose options the forms configure.
 * @param base - Config record that a later form overrides.
 * @param forms - Options that markup and a script both express; a selector names an element of the markup.
 * @param resolve - Resolver of the engine.
 * @returns The printed options of Bootstrap and of the engine, one line for each form and channel.
 */
export async function compareOptionForms<T extends object>(
	plugin: 'Carousel' | 'Collapse' | 'ScrollSpy',
	base: NoInfer<T>,
	forms: ReadonlyArray<NoInfer<T>>,
	resolve: (input: unknown, options: T | undefined, root: Document) => object,
): Promise<{ readonly expected: readonly string[]; readonly actual: readonly string[] }> {
	const root = render(
		'<div id="option-parent"></div><nav id="option-target"></nav><svg id="option-drawing"></svg>',
	)
	const oracle = await createOracle({ plugin, markup: root.innerHTML })
	const expected: string[] = []
	const actual: string[] = []
	try {
		for (const form of forms)
			for (const channel of ['typed', 'attribute', 'config'])
				for (const earlier of channel === 'config' ? [undefined] : [undefined, base]) {
					const label = `${channel}${earlier ? ' over a config' : ''} ${JSON.stringify(form)}`
					const [theirs, ours] = [oracle.root, root].map((container) => {
						const host = container.ownerDocument.createElement('div')
						const record = channel === 'config' ? form : earlier
						if (record) host.setAttribute('data-bs-config', JSON.stringify(record))
						if (channel === 'attribute')
							for (const [key, value] of Object.entries(form))
								host.setAttribute(
									`data-bs-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`,
									typeof value === 'string' ? value : JSON.stringify(value),
								)
						container.append(host)
						return host
					})
					const { config } = oracle.construct(
						requireValue(theirs),
						plugin,
						channel === 'typed' ? { ...form } : {},
					)
					const keys = Object.keys(config)
					expected.push(`${label} ${readOptionForm(config, keys)}`)
					const options = resolve(
						parseBootstrapInput(requireValue(ours)),
						channel === 'typed' ? form : undefined,
						document,
					)
					actual.push(`${label} ${readOptionForm(options, keys)}`)
				}
		return { expected, actual }
	} finally {
		oracle.destroy()
		root.remove()
	}
}

/** Loads Bootstrap's installed helper modules in the oracle's isolated document.
 * @param markup - Identical markup for the helper comparison.
 * @returns The oracle realm and a driver for its real helper exports.
 */
export async function createHelperOracle(markup: string) {
	const oracle = await createOracle({ plugin: 'Collapse', markup })
	try {
		const script = oracle.document.createElement('script')
		script.type = 'module'
		script.textContent = `
import selectors from ${JSON.stringify(new URL(selectorURL, location.href).href)}
import attributes from ${JSON.stringify(new URL(manipulatorURL, location.href).href)}
import { sanitizeHtml, DefaultAllowlist } from ${JSON.stringify(new URL('sanitizer.js', new URL(templateURL, location.href)).href)}
import TemplateFactory from ${JSON.stringify(new URL(templateURL, location.href).href)}
import { executeAfterTransition, isDisabled } from ${JSON.stringify(new URL('index.js', new URL(templateURL, location.href)).href)}
import ScrollBarHelper from ${JSON.stringify(new URL('scrollbar.js', new URL(templateURL, location.href)).href)}
import Backdrop from ${JSON.stringify(new URL('backdrop.js', new URL(templateURL, location.href)).href)}
import FocusTrap from ${JSON.stringify(new URL('focustrap.js', new URL(templateURL, location.href)).href)}
import Swipe from ${JSON.stringify(new URL('swipe.js', new URL(templateURL, location.href)).href)}
window.helperOracle = {
	ScrollBarHelper,
	Backdrop,
	FocusTrap,
	swipe: (element, options) => new Swipe(element, options),
	focusable: selectors.focusableChildren.bind(selectors),
	targets: selectors.getMultipleElementsFromSelector.bind(selectors),
	target: selectors.getElementFromSelector.bind(selectors),
	attributes: attributes.getDataAttributes.bind(attributes),
	sanitize: (html, allowlist = DefaultAllowlist, transform = null) => sanitizeHtml(html, allowlist, transform),
	template: options => new TemplateFactory(options).toHtml(),
	transition: executeAfterTransition,
	disabled: isDisabled
}
`
		oracle.document.head.append(script)
		await waitForCondition('Bootstrap helper modules', () => 'helperOracle' in oracle.window)
		return {
			...oracle,
			utility(name: string, options: Readonly<Record<string, unknown>> = {}) {
				const helpers: unknown = Reflect.get(oracle.window, 'helperOracle')
				if (!isObject(helpers)) throw new Error('Missing Bootstrap helper modules')
				const constructor: unknown = Reflect.get(helpers, name)
				if (typeof constructor !== 'function') throw new Error(`Unknown Bootstrap utility ${name}`)
				const instance: unknown = Reflect.construct(constructor, [options])
				if (!isObject(instance)) throw new Error('Missing Bootstrap utility instance')
				return {
					call(method: string, args: readonly unknown[] = []): unknown {
						const operation: unknown = Reflect.get(instance, method)
						if (typeof operation !== 'function')
							throw new Error(`Unknown Bootstrap utility method ${method}`)
						return Reflect.apply(operation, instance, args)
					},
				}
			},
			helper(name: string, args: readonly unknown[]): unknown {
				const helpers: unknown = Reflect.get(oracle.window, 'helperOracle')
				if (!isObject(helpers)) throw new Error('Missing Bootstrap helper modules')
				const operation: unknown = Reflect.get(helpers, name)
				if (typeof operation !== 'function') throw new Error(`Unknown Bootstrap helper ${name}`)
				return Reflect.apply(operation, helpers, args)
			},
		}
	} catch (error) {
		oracle.destroy()
		throw error
	}
}

/** Reads how many times the browser laid the test page out since the page opened.
 * @returns The browser protocol's `LayoutCount` metric.
 * @throws Thrown when the protocol reply carries no `LayoutCount` number.
 */
export async function readLayoutCount(): Promise<number> {
	await sendProtocol('Performance.enable')
	const reply = await sendProtocol('Performance.getMetrics')
	const metrics: readonly unknown[] =
		isRecord(reply) && Array.isArray(reply['metrics']) ? reply['metrics'] : []
	const count = metrics.filter(isRecord).find((metric) => metric['name'] === 'LayoutCount')?.[
		'value'
	]
	if (typeof count !== 'number') throw new Error('The protocol reply carries no LayoutCount')
	return count
}

/** Reads compensation styles and saved attributes for a body and its fixed content.
 * @param root - Document whose lock state is observed.
 * @returns Inline, computed, and saved values at each compensation target.
 */
export function readLockStyles(root: Document): readonly TranscriptResult[] {
	return [root.body, ...root.querySelectorAll<HTMLElement>('.fixed-top, .sticky-top')].flatMap(
		(element) =>
			['overflow', 'padding-right', 'margin-right'].flatMap((property) => [
				{
					path: element.id || 'body',
					property: `${property}.inline`,
					value: element.style.getPropertyValue(property),
				},
				{
					path: element.id || 'body',
					property: `${property}.computed`,
					value: requireValue(root.defaultView)
						.getComputedStyle(element)
						.getPropertyValue(property),
				},
				{
					path: element.id || 'body',
					property: `data-bs-${property}`,
					value: element.getAttribute(`data-bs-${property}`) ?? undefined,
				},
			]),
	)
}

/** Describes a driver shared by Bootstrap and a family implementation. */
export interface StepTarget {
	readonly root: HTMLElement
	call(element: Element, method: string, args: readonly unknown[]): unknown
	/** Changes the driver's own viewport; a resize step requires it. */
	resize?(width: number, height: number): Promise<void>
}

/** Describes an input, a viewport change, or a driver call and its completion event. */
export interface OracleStep {
	readonly action: 'click' | 'key' | 'hover' | 'focus' | 'tab' | 'scroll' | 'call' | 'resize'
	readonly selector?: string
	/** Names the element that receives the completion when it is dispatched on a node removed from the root. */
	readonly host?: string
	readonly key?: string
	readonly method?: string
	readonly arguments?: readonly unknown[]
	readonly until?: string
}

/** Lists delegated element routes on identical Bootstrap and engine markup. */
export const ELEMENT_ROUTE_SCENARIOS = Object.freeze([
	{
		name: 'alert SVG dismiss',
		plugin: 'Alert',
		markup:
			'<div class="alert show"><svg data-bs-dismiss="alert"><rect width="20" height="20" /></svg></div>',
		target: 'rect',
		completion: 'closed.bs.alert',
		host: '.alert',
	},
	{
		name: 'dropdown toggle SVG child',
		plugin: 'Dropdown',
		markup:
			'<div class="dropdown"><button data-bs-toggle="dropdown" data-bs-display="static"><svg><rect width="20" height="20" /></svg></button><div class="dropdown-menu"><button class="dropdown-item">Choice</button></div></div>',
		target: 'rect',
		completion: 'shown.bs.dropdown',
		host: '.dropdown',
	},
	{
		name: 'modal opener SVG child',
		plugin: 'Modal',
		markup:
			'<button id="opener" data-bs-toggle="modal" data-bs-target="#panel"><svg><rect width="20" height="20" /></svg></button><div id="panel" class="modal" tabindex="-1" data-bs-backdrop="false"><div class="modal-dialog"><div class="modal-content"><svg data-bs-dismiss="modal"><rect width="20" height="20" /></svg></div></div></div>',
		target: '#opener rect',
		completion: 'shown.bs.modal',
		host: '.modal',
	},
	{
		name: 'offcanvas opener SVG child',
		plugin: 'Offcanvas',
		markup:
			'<button id="opener" data-bs-toggle="offcanvas" data-bs-target="#panel"><svg><rect width="20" height="20" /></svg></button><div id="panel" class="offcanvas offcanvas-start" tabindex="-1" data-bs-backdrop="false" data-bs-scroll="true"><svg data-bs-dismiss="offcanvas"><rect width="20" height="20" /></svg></div>',
		target: '#opener rect',
		completion: 'shown.bs.offcanvas',
		host: '.offcanvas',
	},
	{
		name: 'collapse SVG toggle',
		plugin: 'Collapse',
		markup:
			'<svg data-bs-toggle="collapse" data-bs-target="#panel"><rect width="20" height="20" /></svg><div id="panel" class="collapse">Panel</div>',
		target: 'rect',
		completion: 'shown.bs.collapse',
		host: '.collapse',
	},
	{
		name: 'direct SVG modal opener lifecycle',
		plugin: 'Modal',
		markup:
			'<svg id="opener" data-bs-toggle="modal" data-bs-target="#panel"><rect width="20" height="20" /></svg><div id="panel" class="modal" tabindex="-1" data-bs-backdrop="false"><div class="modal-dialog"><div class="modal-content"><button data-bs-dismiss="modal">Close</button></div></div></div>',
		target: '#opener rect',
		completion: 'shown.bs.modal',
		host: '.modal',
	},
	{
		name: 'direct SVG offcanvas opener lifecycle',
		plugin: 'Offcanvas',
		markup:
			'<svg id="opener" data-bs-toggle="offcanvas" data-bs-target="#panel"><rect width="20" height="20" /></svg><div id="panel" class="offcanvas offcanvas-start" tabindex="-1" data-bs-backdrop="false"><button data-bs-dismiss="offcanvas">Close</button></div>',
		target: '#opener rect',
		completion: 'shown.bs.offcanvas',
		host: '.offcanvas',
	},
	{
		name: 'carousel SVG next',
		plugin: 'Carousel',
		markup:
			'<svg data-bs-slide="next" data-bs-target="#panel"><rect width="20" height="20" /></svg><div id="panel" class="carousel" data-bs-interval="false"><div class="carousel-inner"><div class="carousel-item active">First</div><div class="carousel-item">Second</div></div></div>',
		target: 'rect',
		completion: 'slid.bs.carousel',
		host: '.carousel',
	},
])

/** Lists Bootstrap target selector inputs, including absent, escaped, and malformed targets. */
export const ELEMENT_SELECTOR_SCENARIOS = Object.freeze([
	{ name: 'target precedence', attributes: 'data-bs-target="#target" href="#other"', id: 'target' },
	{ name: 'class href', attributes: 'href=".target"', id: 'target' },
	{ name: 'hash fallback', attributes: 'data-bs-target="#" href=".target"', id: 'target' },
	{ name: 'URL fragment', attributes: 'href="page.html#target"', id: 'target' },
	{ name: 'escaped ID', attributes: 'href="#123/target"', id: '123/target' },
	{ name: 'selector list', attributes: 'data-bs-target="#123/target, #target"', id: 'target' },
	{ name: 'unmatched selector', attributes: 'href=".absent"', id: undefined },
	{ name: 'hashless URL', attributes: 'href="page.html"', id: undefined },
	{ name: 'empty fragment', attributes: 'href="#"', id: undefined },
	{ name: 'absent attributes', attributes: '', id: undefined },
	{ name: 'malformed relative href', attributes: 'href="./page.html"', invalid: true },
	{ name: 'malformed target', attributes: 'data-bs-target="["', invalid: true },
])

/** Carries a canonical observation at one node and property. */
export interface TranscriptResult {
	readonly path: string
	readonly property: string
	readonly value: string | undefined
}

/** Carries ordered writes, events, state, and focus for one checkpoint. */
export interface TranscriptCheckpoint {
	readonly label: string
	readonly results: readonly TranscriptResult[]
}

/** Carries an unmatched observation or a departure with no witness. */
export interface TranscriptDifference {
	readonly checkpoint: string
	readonly path: string
	readonly property: string
	readonly expected: string | undefined
	readonly actual: string | undefined
}

/** Configures fixture text, identity, and optional transition classes. */
export interface BootstrapFixtureOptions {
	readonly id?: string
	readonly text?: string
	readonly fade?: boolean
}

/** Lists Bootstrap lifecycle wire events and the button extension event. */
export const ORACLE_EVENTS: readonly string[] = Object.freeze([
	'close.bs.alert',
	'closed.bs.alert',
	'slide.bs.carousel',
	'slid.bs.carousel',
	'show.bs.collapse',
	'shown.bs.collapse',
	'hide.bs.collapse',
	'hidden.bs.collapse',
	'show.bs.dropdown',
	'shown.bs.dropdown',
	'hide.bs.dropdown',
	'hidden.bs.dropdown',
	'show.bs.modal',
	'shown.bs.modal',
	'hide.bs.modal',
	'hidden.bs.modal',
	'hidePrevented.bs.modal',
	'show.bs.offcanvas',
	'shown.bs.offcanvas',
	'hide.bs.offcanvas',
	'hidden.bs.offcanvas',
	'hidePrevented.bs.offcanvas',
	'show.bs.tooltip',
	'shown.bs.tooltip',
	'hide.bs.tooltip',
	'hidden.bs.tooltip',
	'inserted.bs.tooltip',
	'show.bs.popover',
	'shown.bs.popover',
	'hide.bs.popover',
	'hidden.bs.popover',
	'inserted.bs.popover',
	'show.bs.tab',
	'shown.bs.tab',
	'hide.bs.tab',
	'hidden.bs.tab',
	'show.bs.toast',
	'shown.bs.toast',
	'hide.bs.toast',
	'hidden.bs.toast',
	'activate.bs.scrollspy',
	'toggle.vn.button',
	'click.bs.button.data-api',
	'click.bs.carousel.data-api',
	'click.bs.collapse.data-api',
	'click.bs.dropdown.data-api',
	'click.bs.modal.data-api',
	'click.bs.offcanvas.data-api',
	'click.bs.scrollspy',
	'click.bs.tab',
	'click.dismiss.bs.alert',
	'click.dismiss.bs.modal',
	'click.dismiss.bs.offcanvas',
	'click.dismiss.bs.toast',
	'focusin.bs.focustrap',
	'focusin.bs.toast',
	'focusout.bs.toast',
	'keydown.bs.carousel',
	'keydown.bs.dropdown.data-api',
	'keydown.bs.tab',
	'keydown.dismiss.bs.modal',
	'keydown.dismiss.bs.offcanvas',
	'keydown.tab.bs.focustrap',
	'keyup.bs.dropdown.data-api',
	'load.bs.carousel.data-api',
	'load.bs.offcanvas.data-api',
	'load.bs.scrollspy.data-api',
	'load.bs.tab',
	'mousedown.bs.backdrop',
	'mousedown.dismiss.bs.modal',
	'mouseout.bs.toast',
	'mouseover.bs.toast',
	'resize.bs.modal',
	'resize.bs.offcanvas',
])

/** Builds an alert element and the identical serialized iframe fixture.
 * @param options - Identity, message, and fade switch; fade defaults to false.
 * @returns Detached markup in both DOM and string form.
 */
export function buildAlert(options: BootstrapFixtureOptions = {}) {
	const element = build('div', {
		classes: `alert alert-warning alert-dismissible show${options.fade ? ' fade' : ''}`,
		attributes: { id: options.id ?? 'alert', role: 'alert' },
		text: options.text ?? 'Alert message',
	})
	element.append(
		build('button', {
			classes: 'btn-close',
			attributes: { type: 'button', 'data-bs-dismiss': 'alert', 'aria-label': 'Close' },
		}),
	)
	return { element, markup: element.outerHTML }
}

/** Builds paired alert lifetimes with native error recorders.
 * @param fade - If true, slows the fade so repeated clicks precede completion; otherwise closes synchronously.
 * @param orphan - If true, moves the dismiss button outside the alert; otherwise keeps it inside.
 * @returns Both realms, retained instances, error records, and teardown.
 */
export async function buildAlertErrors(fade = false, orphan = false) {
	const root = build('div')
	const fixture = buildAlert({ fade })
	if (fade) fixture.element.style.transition = 'opacity 0.1s linear'
	root.append(fixture.element)
	const button = requireValue(fixture.element.querySelector('button'))
	if (orphan) root.append(button)
	const oracle = await createOracle({ plugin: 'Alert', markup: root.outerHTML })
	const expectedRoot = requireValue(oracle.root.querySelector('div'))
	const expectedHost = requireValue(expectedRoot.querySelector<HTMLElement>('.alert'))
	const expectedButton = requireValue(expectedRoot.querySelector('button'))
	document.body.append(root)
	const scope = createVeneer(root, { plugins: [createBootstrapAlertPlugin()] })
	const alert = createBootstrapAlert(fixture.element)
	const instance = oracle.construct(expectedHost, 'Alert')
	const errors = createRecorder<readonly [string]>()
	const engineErrors = createRecorder<readonly [string]>()
	const stopOracle = recordWindowErrors(oracle.window, (event) => errors.handler(event.message))
	const stopEngine = recordWindowErrors(window, (event) => engineErrors.handler(event.message))
	expectedHost.getBoundingClientRect()
	fixture.element.getBoundingClientRect()
	return {
		root,
		host: fixture.element,
		button,
		expectedRoot,
		expectedHost,
		expectedButton,
		instance,
		alert,
		errors,
		engineErrors,
		destroy() {
			stopOracle()
			stopEngine()
			alert.dispose()
			scope.destroy()
			root.remove()
			oracle.destroy()
		},
	}
}

/**
 * Builds a button or anchor toggle with a nested click target.
 * @param options - Identity and text.
 * @param anchor - If true, builds an anchor; if false, builds a button.
 * @returns The host and its serialized markup.
 */
export function buildButton(options: BootstrapFixtureOptions = {}, anchor = false) {
	const element = build(anchor ? 'a' : 'button', {
		classes: 'btn btn-primary',
		attributes: {
			id: options.id ?? 'button',
			'data-bs-toggle': 'button',
			'aria-pressed': 'false',
			...(anchor ? { href: '#button', role: 'button' } : { type: 'button' }),
		},
	})
	element.append(build('span', { text: options.text ?? 'Toggle' }))
	return { element, markup: element.outerHTML }
}

/**
 * Builds a toast with dismiss and focus controls and a short real autohide delay.
 * @param options - Identity, text, and animation switch.
 * @param automatic - If true, enables autohide; if false, leaves dismissal to the caller.
 * @returns The host and its serialized markup.
 */
export function buildToast(options: BootstrapFixtureOptions = {}, automatic = false) {
	const element = build('div', {
		classes: 'toast hide',
		attributes: {
			id: options.id ?? 'toast',
			role: 'status',
			'data-bs-animation': String(options.fade ?? false),
			'data-bs-autohide': String(automatic),
			'data-bs-delay': '30',
		},
	})
	element.append(
		build('div', { classes: 'toast-body', text: options.text ?? 'Saved' }),
		build('button', {
			attributes: { type: 'button', 'data-bs-dismiss': 'toast' },
			text: 'Dismiss',
		}),
		build('input', { attributes: { id: 'first', 'aria-label': 'First' } }),
		build('input', { attributes: { id: 'second', 'aria-label': 'Second' } }),
	)
	return { element, markup: element.outerHTML }
}

/** Builds modal dialog/content markup with a dismiss control.
 * @param options - Identity, message, and fade switch; fade defaults to false.
 * @returns Detached markup in both DOM and string form.
 */
export function buildModal(options: BootstrapFixtureOptions = {}) {
	const element = build('div', {
		classes: `modal${options.fade ? ' fade' : ''}`,
		attributes: { id: options.id ?? 'modal', tabindex: '-1', 'aria-hidden': 'true' },
	})
	const dialog = build('div', { classes: 'modal-dialog' })
	const content = build('div', { classes: 'modal-content' })
	content.append(
		build('div', { classes: 'modal-body', text: options.text ?? 'Modal message' }),
		build('button', {
			classes: 'btn-close',
			attributes: { type: 'button', 'data-bs-dismiss': 'modal', 'aria-label': 'Close' },
		}),
	)
	dialog.append(content)
	element.append(dialog)
	return { element, markup: element.outerHTML }
}

/** Builds a fixed-geometry disclosure fixture.
 * @param horizontal - If true, measures width; if false, measures height.
 * @param parent - Inline declarations constraining the parent.
 * @returns Detached fixture element and serialized markup.
 */
export function buildCollapse(horizontal = false, parent = '') {
	const element = build('div', { attributes: { id: 'fixture', tabindex: '-1' } })
	element.style.cssText = 'width:600px'
	element.innerHTML = `<a href="#panel" data-bs-toggle="collapse">Toggle</a><div style="${parent}"><div id="panel" class="collapse${horizontal ? ' collapse-horizontal' : ''}" data-bs-toggle="false"><div style="width:240px;height:48px">Disclosure content</div></div></div>`
	return { element, markup: element.outerHTML }
}

/** Builds an accordion with an expanded nested panel.
 * @returns Detached fixture element and serialized markup.
 */
export function buildAccordion() {
	const element = build('div', { attributes: { id: 'fixture', tabindex: '-1' } })
	element.style.width = '600px'
	element.innerHTML =
		'<div id="accordion"><button data-bs-toggle="collapse" data-bs-target="#first">First</button><div id="first" class="collapse show" data-bs-parent="#accordion" data-bs-toggle="false"><div style="height:48px">First content</div><div id="nested" class="collapse show" data-bs-parent="#first"><div style="height:24px">Nested content</div></div></div><button data-bs-toggle="collapse" data-bs-target="#second">Second</button><div id="second" class="collapse" data-bs-parent="#accordion" data-bs-toggle="false"><div style="height:48px">Second content</div></div></div>'
	return { element, markup: element.outerHTML }
}

/** Supplies Bootstrap collapse markup and settled states for data-API comparisons. */
export const COLLAPSE_ORACLE_SCENARIOS = Object.freeze([
	{
		name: 'SVG trigger show and hide',
		markup:
			'<svg id="toggle" data-bs-toggle="collapse" data-bs-target="#panel"><rect width="20" height="20" /></svg><div id="panel" class="collapse">Panel</div>',
		steps: [
			{ clicks: ['#toggle'], shown: ['panel'] },
			{ clicks: ['#toggle'], shown: [] },
		],
	},
	{
		name: 'SVG accordion trigger state',
		// Distinct durations order the two panels' completion events in both realms.
		markup:
			'<div id="accordion"><svg id="first-toggle" data-bs-toggle="collapse" data-bs-target="#first"><rect width="20" height="20" /></svg><div id="first" class="collapse show" data-bs-parent="#accordion" style="transition-duration:0.2s">First</div><svg id="second-toggle" data-bs-toggle="collapse" data-bs-target="#second"><rect width="20" height="20" /></svg><div id="second" class="collapse" data-bs-parent="#accordion" style="transition-duration:0.1s">Second</div></div>',
		steps: [
			{ clicks: ['#second-toggle'], shown: ['second'] },
			{ clicks: ['#first-toggle'], shown: ['first'] },
		],
	},
	{
		name: 'nested accordion scope',
		// Separate sibling completion times so the transcript compares a defined event order.
		markup:
			'<div id="parentGroup" class="accordion"><div class="accordion-header"><button data-bs-target="#parentContent" data-bs-toggle="collapse" class="accordion-toggle">Parent</button></div><div id="parentContent" class="accordion-collapse collapse" data-bs-parent="#parentGroup"><div class="accordion-body"><div id="childGroup" class="accordion"><div class="accordion-item"><div class="accordion-header"><button data-bs-target="#childContent1" data-bs-toggle="collapse" class="accordion-toggle">Child 1</button></div><div id="childContent1" class="accordion-collapse collapse" data-bs-parent="#childGroup" style="transition-duration:0.2s"><div>content</div></div></div><div class="accordion-item"><div class="accordion-header"><button data-bs-target="#childContent2" data-bs-toggle="collapse" class="accordion-toggle">Child 2</button></div><div id="childContent2" class="accordion-collapse collapse" data-bs-parent="#childGroup" style="transition-duration:0.1s"><div>content</div></div></div></div></div></div></div>',
		steps: [
			{ clicks: ['[data-bs-target="#parentContent"]'], shown: ['parentContent'] },
			{ clicks: ['[data-bs-target="#childContent1"]'], shown: ['parentContent', 'childContent1'] },
			{ clicks: ['[data-bs-target="#childContent2"]'], shown: ['parentContent', 'childContent2'] },
		],
	},
	{
		name: 'multi-target show',
		markup:
			'<a role="button" data-bs-toggle="collapse" class="collapsed" href=".multi"></a><div id="collapse1" class="collapse multi"></div><div id="collapse2" class="collapse multi"></div>',
		steps: [{ clicks: ['a'], shown: ['collapse1', 'collapse2'] }],
	},
	{
		name: 'multi-target hide',
		markup:
			'<a role="button" data-bs-toggle="collapse" href=".multi"></a><div id="collapse1" class="collapse multi show"></div><div id="collapse2" class="collapse multi show"></div>',
		steps: [{ clicks: ['a'], shown: [] }],
	},
	{
		name: 'multi-target trigger in an accordion',
		markup:
			'<div id="accordion"><a id="linkTriggerOne" data-bs-toggle="collapse" data-bs-target=".collapseOne" href="#" aria-expanded="false" aria-controls="collapseOne"></a><a id="linkTriggerTwo" data-bs-toggle="collapse" data-bs-target=".collapseTwo" href="#" aria-expanded="false" aria-controls="collapseTwo"></a><div id="collapseOneOne" class="collapse collapseOne" role="tabpanel" data-bs-parent="#accordion"></div><div id="collapseOneTwo" class="collapse collapseOne" role="tabpanel" data-bs-parent="#accordion"></div><div id="collapseTwoOne" class="collapse collapseTwo" role="tabpanel" data-bs-parent="#accordion"></div><div id="collapseTwoTwo" class="collapse collapseTwo" role="tabpanel" data-bs-parent="#accordion"></div></div>',
		steps: [
			{ clicks: ['#linkTriggerOne'], shown: ['collapseOneOne', 'collapseOneTwo'] },
			{ clicks: ['#linkTriggerTwo'], shown: ['collapseTwoOne', 'collapseTwoTwo'] },
		],
	},
	{
		name: 'first-target trigger state',
		markup:
			'<a id="trigger1" role="button" data-bs-toggle="collapse" href="#test1"></a><a id="trigger2" role="button" data-bs-toggle="collapse" href="#0/my/id"></a><a id="trigger3" role="button" data-bs-toggle="collapse" href=".multi"></a><div id="test1" class="multi"></div><div id="0/my/id" class="multi"></div>',
		steps: [
			{ clicks: ['#trigger3'], shown: ['test1', '0/my/id'] },
			{ clicks: ['#trigger2'], shown: ['test1'] },
			{ clicks: ['#trigger1'], shown: [] },
		],
	},
	{
		name: 'two triggers for one panel shown',
		markup:
			'<a id="link1" role="button" data-bs-toggle="collapse" class="collapsed" href="#" data-bs-target="#test1"></a><a id="link2" role="button" data-bs-toggle="collapse" class="collapsed" href="#" data-bs-target="#test1"></a><div id="test1"></div>',
		steps: [
			{ clicks: ['#link1'], shown: ['test1'] },
			{ clicks: ['#link1'], shown: [] },
		],
	},
	{
		name: 'two triggers for one panel hidden',
		markup:
			'<a id="link1" role="button" data-bs-toggle="collapse" href="#" data-bs-target="#test1"></a><a id="link2" role="button" data-bs-toggle="collapse" href="#" data-bs-target="#test1"></a><div id="test1" class="show"></div>',
		steps: [{ clicks: ['#link1'], shown: [] }],
	},
	{
		name: 'rapid sibling activation',
		markup:
			'<div id="accordion"><button data-bs-toggle="collapse" data-bs-target="#first">First</button><div id="first" class="collapse show" data-bs-parent="#accordion"><div style="height:48px">First content</div></div><button data-bs-toggle="collapse" data-bs-target="#second">Second</button><div id="second" class="collapse" data-bs-parent="#accordion"><div style="height:48px">Second content</div></div></div>',
		steps: [
			{ clicks: ['[data-bs-target="#second"]'], shown: ['second'] },
			{ clicks: ['[data-bs-target="#second"]'], shown: [] },
			{
				clicks: ['[data-bs-target="#first"]', '[data-bs-target="#second"]'],
				shown: ['first', 'second'],
			},
		],
	},
] as const)

/** Builds tabs with absent roles, a disabled neighbour, and optional pane fades or a dropdown.
 * @param active - If true, seeds the first tab active; if false, leaves selection empty.
 * @param fade - If true, gives the panes Bootstrap fade classes; if false, uses immediate panes.
 * @param dropdown - If true, nests the last tab in a dropdown; if false, uses a plain nav item.
 * @returns Detached fixture element and serialized markup.
 */
export function buildTabs(active = false, fade = false, dropdown = false) {
	const element = build('div', { attributes: { id: 'fixture', tabindex: '-1' } })
	element.style.width = '600px'
	element.innerHTML = `<ul class="nav"><li class="nav-item"><a id="first" class="nav-link${active ? ' active' : ''}" href="#first-pane" data-bs-toggle="tab">First</a></li><li class="nav-item"><button id="disabled" class="nav-link" data-bs-toggle="tab" data-bs-target="#disabled-pane" disabled>Unavailable</button></li><li class="nav-item${dropdown ? ' dropdown' : ''}">${dropdown ? '<button class="nav-link dropdown-toggle">More</button><div class="dropdown-menu">' : ''}<button id="last" class="${dropdown ? 'dropdown-item' : 'nav-link'}" data-bs-toggle="tab" data-bs-target="#last-pane">Last</button>${dropdown ? '</div>' : ''}</li></ul><div class="tab-content"><div id="first-pane" class="tab-pane${fade ? ' fade' : ''}${active ? ' active show' : ''}">First pane</div><div id="disabled-pane" class="tab-pane${fade ? ' fade' : ''}">Unavailable pane</div><div id="last-pane" class="tab-pane${fade ? ' fade' : ''}">Last pane</div></div>`
	return { element, markup: element.outerHTML }
}

/** Builds tab fixtures for list boundaries, nested lists, and refused activation.
 * @param scenario - The tab behavior to exercise.
 * @returns The detached fixture and its identical oracle markup.
 */
export function buildTabAudit(scenario: string) {
	const fixture = buildTabs(scenario === 'blur')
	const root = fixture.element
	switch (scenario) {
		case 'Home':
		case 'End':
			root.innerHTML = `<div class="nav"><button id="first" class="nav-link${scenario === 'End' ? ' active' : ' disabled'}" data-bs-toggle="tab"${scenario === 'Home' ? ' disabled' : ''}>First</button><button id="middle" class="nav-link" data-bs-toggle="tab">Middle</button><button id="last" class="nav-link${scenario === 'Home' ? ' active' : ''}" data-bs-toggle="tab"${scenario === 'End' ? ' disabled' : ''}>Last</button></div>`
			break
		case 'two navs':
			root.innerHTML = ['nav1', 'nav2']
				.map(
					(id) =>
						`<ul class="nav nav-tabs" id="${id}"><li class="nav-item active"><a class="nav-link" href="#home" data-bs-toggle="tab">Home</a></li><li class="nav-item dropdown"><a class="nav-link dropdown-toggle" data-bs-toggle="dropdown" href="#">Dropdown</a><div class="dropdown-menu"><a class="dropdown-item" href="#dropdown1" id="dropdown1-tab" data-bs-toggle="tab">Item</a></div></li></ul>`,
				)
				.join('')
			break
		case 'nested':
			root.innerHTML = `<nav class="nav nav-tabs" role="tablist"><button type="button" id="tab1" data-bs-target="#x-tab1" class="nav-link" data-bs-toggle="tab" role="tab" aria-controls="x-tab1">Tab 1</button><button type="button" data-bs-target="#x-tab2" class="nav-link active" data-bs-toggle="tab" role="tab" aria-controls="x-tab2" aria-selected="true">Tab 2</button><button type="button" data-bs-target="#x-tab3" class="nav-link" data-bs-toggle="tab" role="tab" aria-controls="x-tab3">Tab 3</button></nav><div class="tab-content"><div class="tab-pane" id="x-tab1" role="tabpanel"><nav class="nav nav-tabs" role="tablist"><button type="button" data-bs-target="#nested-tab1" class="nav-link active" data-bs-toggle="tab" role="tab" aria-controls="x-tab1" aria-selected="true">Nested Tab 1</button><button type="button" id="tabNested2" data-bs-target="#nested-tab2" class="nav-link" data-bs-toggle="tab" role="tab" aria-controls="x-profile">Nested Tab 2</button></nav><div class="tab-content"><div class="tab-pane active" id="nested-tab1" role="tabpanel">Nested 1</div><div class="tab-pane" id="nested-tab2" role="tabpanel">Nested 2</div></div></div><div class="tab-pane active" id="x-tab2" role="tabpanel">Tab 2</div><div class="tab-pane" id="x-tab3" role="tabpanel">Tab 3</div></div>`
			break
		case 'idless':
			root.innerHTML =
				'<nav class="nav"><button class="nav-link active" data-bs-toggle="tab" data-bs-target="#panel">Tab</button></nav><div id="panel" class="tab-pane active">Pane</div>'
			break
		case 'orphan':
			root.innerHTML =
				'<a class="nav-link" href="#panel" data-bs-toggle="tab">Tab</a><div id="panel" class="tab-pane">Pane</div>'
			break
		case 'selector':
			root.innerHTML =
				'<nav class="nav"><a class="nav-link" href="./x" data-bs-toggle="tab">Tab</a></nav>'
			break
		case 'removed':
			root.innerHTML = `<ul class="nav nav-tabs" role="tablist"><li class="nav-item" role="presentation"><a class="nav-link nav-tab" href="#profile" role="tab" data-bs-toggle="tab"><button class="btn-close" aria-label="Close"></button></a></li><li class="nav-item" role="presentation"><a id="secondNav" class="nav-link nav-tab" href="#buzz" role="tab" data-bs-toggle="tab"><button class="btn-close" aria-label="Close"></button></a></li><li class="nav-item" role="presentation"><a class="nav-link nav-tab" href="#references" role="tab" data-bs-toggle="tab"><button id="btnClose" class="btn-close" aria-label="Close"></button></a></li></ul><div class="tab-content"><div role="tabpanel" class="tab-pane fade show active" id="profile">First</div><div role="tabpanel" class="tab-pane fade" id="buzz">Second</div><div role="tabpanel" class="tab-pane fade" id="references">Last</div></div>`
			break
		case 'blur':
			break
		default:
			throw new Error(`Unknown tab audit scenario ${scenario}`)
	}
	return { element: root, markup: root.outerHTML }
}

/** Builds fixed section geometry and navigation for real observer proofs.
 * @param viewport - If true, scrolls the document; if false, scrolls the section container.
 * @param area - If true, uses an image-map link for the second section; if false, uses an anchor.
 * @returns Detached fixture, navigation, section container, and identical serialized markup.
 */
export function buildScrollspy(viewport = false, area = false) {
	const element = build('div', { attributes: { id: 'fixture' } })
	element.style.cssText = `position:${viewport ? 'absolute' : 'fixed'};top:0;left:0;width:600px`
	const navigation = build('nav', { classes: 'nav flex-column', attributes: { id: 'chapters' } })
	navigation.style.cssText = 'position:fixed;top:0;left:0;width:180px'
	navigation.innerHTML =
		'<a id="first-link" class="nav-link" href="#first">First</a><a id="second-link" class="nav-link" href="#second">Second</a><a id="last-link" class="nav-link" href="#caf%C3%A9">Last</a><a id="hashless" class="nav-link" href="">Hashless</a><a id="disabled" class="nav-link disabled" href="#unavailable">Disabled</a><a id="hidden-link" class="nav-link" href="#hidden">Hidden</a>'
	if (area) {
		const map = build('map', { attributes: { name: 'chapters-map' } })
		map.innerHTML = '<area id="second-link" class="nav-link" href="#second" alt="Second">'
		requireValue(navigation.querySelector('#second-link')).replaceWith(map)
	}
	const spy = build('div', { attributes: { id: 'spy', 'data-bs-target': '#chapters' } })
	spy.style.cssText = `position:relative;left:200px;width:380px;${viewport ? 'overflow:visible' : 'height:200px;overflow:auto'}`
	const height = viewport ? 1200 : 400
	spy.innerHTML = `<section id="first" style="height:${height}px">First section</section><section id="second" style="height:${height}px">Second section</section><section id="café" style="height:${height}px">Encoded section</section><section id="unavailable" style="height:${height}px">Disabled section</section><section id="hidden" style="display:none;height:${height}px">Hidden section</section><div style="height:${height}px"></div>`
	element.append(navigation, spy)
	return { element, navigation, spy, markup: element.outerHTML }
}

/** Waits for an intersection delivery in the section container's realm.
 * @param spy - Fixture container, after creation, refresh, or an instant scroll.
 * @param sections - IDs observed by the spy at its last refresh. Default: the fixture's eligible sections.
 * @param options - Matching intersection options; the root follows the fixture's overflow.
 * @returns Completion after the delivery task, including updates with no activation or class write.
 * @remarks Call after the spy's observer exists and after scrolling has stopped. A fresh observer
 * receives initial entries even when the spy's thresholds do not change. The document's notification
 * task delivers queued observers together; timer polling resumes after that task, independently of
 * callback order. See https://www.w3.org/TR/intersection-observer/#notify-intersection-observers-algo
 * and https://www.w3.org/TR/intersection-observer/#update-intersection-observations-algo.
 */
export async function settleScrollspy(
	spy: HTMLElement,
	sections: readonly string[] = ['first', 'second', 'café'],
	options: IntersectionObserverInit = {},
): Promise<void> {
	const realm = requireValue(spy.ownerDocument.defaultView)
	const delivered = new Set<Element>()
	const targets = sections.map((id) => requireValue(spy.querySelector(`[id="${id}"]`)))
	if (targets.length === 0) throw new Error('Scrollspy delivery requires a witness target')
	const observer = new realm.IntersectionObserver(
		(entries) => {
			for (const entry of entries) delivered.add(entry.target)
		},
		{
			root: realm.getComputedStyle(spy).overflowY === 'visible' ? null : spy,
			rootMargin: '0px 0px -25%',
			threshold: [0.1, 0.5, 1],
			...options,
		},
	)
	try {
		for (const target of targets) observer.observe(target)
		await waitForCondition(
			`Scrollspy intersection delivery at ${spy.scrollTop}`,
			() => targets.every((target) => delivered.has(target)),
			{ budget: 5000 },
		)
	} finally {
		observer.disconnect()
	}
}

/**
 * Builds a scrolling spy whose observer band holds no section at its start or at its end.
 * @param gap - Height in CSS pixels of the space above the first section. Default: 120.
 * @returns The detached fixture, its navigation, and the 200 px scrolling spy, whose root margin
 * leaves the top quarter as the band; the scroll range is 0 to the gap plus 500.
 * @remarks The first section starts below the band at rest, and the last section ends the
 * content 100 px tall, so at the end it lies below the band while the section above it holds it.
 */
export function buildEdgeSpy(gap = 120) {
	const element = build('div', { attributes: { id: 'edge-fixture' } })
	element.style.cssText = 'position:fixed;top:0;left:0;width:600px'
	const navigation = build('nav', {
		classes: 'nav flex-column',
		attributes: { id: 'edge-chapters' },
	})
	navigation.style.cssText = 'position:fixed;top:0;left:0;width:180px'
	navigation.innerHTML =
		'<a id="edge-first-link" class="nav-link" href="#edge-first">First</a><a id="edge-second-link" class="nav-link" href="#edge-second">Second</a><a id="edge-last-link" class="nav-link" href="#edge-last">Last</a>'
	const spy = build('div', {
		attributes: {
			id: 'edge-spy',
			'data-bs-target': '#edge-chapters',
			'data-bs-root-margin': '0px 0px -75%',
		},
	})
	spy.style.cssText = 'position:relative;left:200px;width:380px;height:200px;overflow:auto'
	spy.innerHTML = `<div style="height:${gap}px"></div><section id="edge-first" style="height:300px">First section</section><section id="edge-second" style="height:300px">Second section</section><section id="edge-last" style="height:100px">Last section</section>`
	element.append(navigation, spy)
	return { element, navigation, spy }
}

/** Builds dropdown markup shared by the native placement and Bootstrap oracle.
 * @param options - Identity and menu text.
 * @returns Detached parent, toggle, menu, and serialized markup.
 */
export function buildDropdown(options: BootstrapFixtureOptions = {}) {
	const element = build('div', {
		classes: 'dropdown',
		attributes: { id: options.id ?? 'dropdown' },
	})
	const toggle = build('button', {
		classes: 'btn btn-secondary dropdown-toggle',
		attributes: { type: 'button', 'data-bs-toggle': 'dropdown' },
		text: 'Actions',
	})
	const menu = build('ul', { classes: 'dropdown-menu' })
	const row = build('li')
	row.append(build('button', { classes: 'dropdown-item', text: options.text ?? 'First action' }))
	menu.append(row)
	element.append(toggle, menu)
	return { element, toggle, menu, markup: element.outerHTML }
}

/** Builds a tooltip trigger carrying Bootstrap's declarative content and animation switch.
 * @param options - Identity and content; fade defaults to false.
 * @returns The detached trigger and identical serialized markup.
 */
export function buildTooltip(options: BootstrapFixtureOptions = {}) {
	const element = build('button', {
		classes: 'btn btn-secondary',
		attributes: {
			id: options.id ?? 'tooltip',
			type: 'button',
			'data-bs-toggle': 'tooltip',
			'data-bs-title': options.text ?? 'Placement message',
			'data-bs-animation': String(options.fade ?? false),
			'data-bs-trigger': 'manual',
		},
		text: 'Anchor',
	})
	return { element, markup: element.outerHTML }
}

/** Builds a popover trigger carrying Bootstrap's title and body content.
 * @param options - Identity and body content; fade defaults to false.
 * @returns The detached trigger and identical serialized markup.
 */
export function buildPopover(options: BootstrapFixtureOptions = {}) {
	const element = build('button', {
		classes: 'btn btn-secondary',
		attributes: {
			id: options.id ?? 'popover',
			type: 'button',
			'data-bs-toggle': 'popover',
			'data-bs-title': 'Placement',
			'data-bs-content': options.text ?? 'Placement message',
			'data-bs-animation': String(options.fade ?? false),
			'data-bs-trigger': 'manual',
		},
		text: 'Anchor',
	})
	return { element, markup: element.outerHTML }
}

/** Reads a floating border box and arrow in their own document's viewport coordinates.
 * @param element - The visible floating element.
 * @param arrow - Its optional arrow.
 * @returns Physical boxes and the placement attribute.
 */
export function readPlacementGeometry(element: HTMLElement, arrow?: HTMLElement) {
	const box = element.getBoundingClientRect()
	const pointer = arrow?.getBoundingClientRect()
	return {
		box: {
			x: box.x,
			y: box.y,
			width: box.width,
			height: box.height,
			right: box.right,
			bottom: box.bottom,
		},
		arrow: pointer
			? {
					x: pointer.x,
					y: pointer.y,
					width: pointer.width,
					height: pointer.height,
					right: pointer.right,
					bottom: pointer.bottom,
				}
			: undefined,
		placement: element.getAttribute('data-popper-placement'),
	}
}

/** Describes one Bootstrap-expressible geometry scenario. */
export interface PlacementScenario {
	readonly name: string
	readonly plugin: 'Dropdown' | 'Tooltip' | 'Popover'
	readonly placement: PopperPlacement
	readonly parent?: string
	readonly alignment?: string
	readonly direction?: 'ltr' | 'rtl'
	readonly width?: number
	readonly edge?: 'top' | 'right' | 'bottom' | 'left'
	readonly attributes?: Readonly<Record<string, string>>
	readonly reference?: 'parent' | 'element'
	readonly boundary?: boolean
	readonly scroll?: boolean
	readonly transformed?: boolean
	readonly transform?: string
}

/** Builds matched native and Bootstrap floating fixtures with explicit owner-side placement.
 * @param scenario - Geometry, Bootstrap markup, and the requested physical placement.
 * @returns The oracle, connected native nodes, placement options, and teardown.
 */
export async function createPlacementFixture(scenario: PlacementScenario) {
	const dropdown = scenario.plugin === 'Dropdown'
	const fixture = dropdown
		? buildDropdown()
		: scenario.plugin === 'Tooltip'
			? buildTooltip()
			: buildPopover()
	const host = fixture.element
	const toggle = dropdown ? requireValue(host.querySelector<HTMLElement>('button')) : host
	if (dropdown) {
		host.className = scenario.parent ?? 'dropdown'
		if (scenario.alignment)
			requireValue(host.querySelector('.dropdown-menu')).classList.add(scenario.alignment)
	} else toggle.setAttribute('data-bs-placement', scenario.placement)
	for (const [key, value] of Object.entries(scenario.attributes ?? {}))
		toggle.setAttribute(key, value)
	if (scenario.reference === 'parent') toggle.setAttribute('data-bs-reference', 'parent')
	const wrapper = document.createElement('div')
	wrapper.id = 'placement-boundary'
	wrapper.style.cssText = 'position:fixed;left:20px;top:100px;width:360px;height:600px'
	if (scenario.scroll) wrapper.style.overflow = 'auto'
	if (scenario.transformed) wrapper.style.transform = 'translate(12px, 18px)'
	if (scenario.transform) wrapper.style.transform = scenario.transform
	host.style.cssText = 'position:fixed;left:150px;top:300px'
	if (scenario.edge === 'top') host.style.top = '2px'
	if (scenario.edge === 'bottom') host.style.top = `${innerHeight - 40}px`
	if (scenario.edge === 'left') host.style.left = '2px'
	if (scenario.edge === 'right') host.style.left = `${innerWidth - 90}px`
	if (scenario.scroll) {
		host.style.position = 'absolute'
		host.style.top = '500px'
		const spacer = document.createElement('div')
		spacer.style.height = '1200px'
		wrapper.append(spacer)
	}
	wrapper.append(host)
	const oracle = await createOracle({
		plugin: scenario.plugin,
		markup: wrapper.outerHTML,
		frame: { direction: scenario.direction ?? 'ltr' },
	})
	// Keep the oracle frame out of native document overflow calculations.
	oracle.frame.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;border:0'
	document.body.append(wrapper)
	const originalDirection = document.documentElement.getAttribute('dir')
	document.documentElement.setAttribute('dir', scenario.direction ?? 'ltr')
	const tipPanel = dropdown ? undefined : document.createElement('div')
	try {
		const oracleHost = requireValue(oracle.document.getElementById(host.id))
		const oracleToggle = dropdown
			? requireValue(oracleHost.querySelector<HTMLElement>('button'))
			: oracleHost
		const boundary = requireValue(oracle.document.getElementById('placement-boundary'))
		if (scenario.boundary || scenario.reference === 'element') {
			const registry: unknown = Reflect.get(oracle.window, 'bootstrap')
			if (!isObject(registry)) throw new Error('Missing Bootstrap registry')
			const constructor: unknown = Reflect.get(registry, scenario.plugin)
			if (typeof constructor !== 'function') throw new Error('Missing Bootstrap constructor')
			Reflect.construct(constructor, [
				oracleToggle,
				{
					...(scenario.boundary ? { boundary } : {}),
					...(scenario.reference === 'element' ? { reference: boundary } : {}),
				},
			])
		}
		oracle.call(oracleToggle, 'show')
		await waitForFrame()
		await waitForFrame()
		const expected = requireValue(
			oracle.document.querySelector<HTMLElement>(
				dropdown ? '.dropdown-menu' : `.${scenario.plugin.toLowerCase()}`,
			),
		)
		const {
			boundary: box,
			fallbackPlacements,
			offset,
			popperConfig,
		} = dropdown
			? { ...resolveDropdownOptions(parseBootstrapInput(toggle)), fallbackPlacements: undefined }
			: resolveTipOptions(
					parseTipInput(toggle),
					{},
					scenario.plugin === 'Tooltip' ? 'tooltip' : 'popover',
				)
		const panel = dropdown
			? requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
			: requireValue(tipPanel)
		if (dropdown) {
			panel.classList.add('show')
		} else {
			panel.className = `${scenario.plugin.toLowerCase()} bs-${scenario.plugin.toLowerCase()}-auto show`
			panel.innerHTML =
				scenario.plugin === 'Tooltip'
					? '<div class="tooltip-arrow"></div><div class="tooltip-inner">Placement message</div>'
					: '<div class="popover-arrow"></div><h3 class="popover-header">Placement</h3><div class="popover-body">Placement message</div>'
			document.body.append(panel)
		}
		const arrow =
			panel.querySelector<HTMLElement>(`.${scenario.plugin.toLowerCase()}-arrow`) ?? undefined
		const expectedArrow =
			expected.querySelector<HTMLElement>(`.${scenario.plugin.toLowerCase()}-arrow`) ?? undefined
		const requested =
			!dropdown && scenario.direction === 'rtl'
				? scenario.placement === 'left'
					? 'right'
					: scenario.placement === 'right'
						? 'left'
						: scenario.placement
				: scenario.placement
		const config = parsePopper(popperConfig)
		const options: BootstrapPlacementOptions = {
			reference:
				scenario.reference === 'parent'
					? host
					: scenario.reference === 'element'
						? wrapper
						: toggle,
			element: panel,
			placement: requested,
			...(arrow ? { arrow } : {}),
			...(fallbackPlacements ? { fallback: fallbackPlacements } : {}),
			offset,
			...(config ? { config } : {}),
			boundary: scenario.boundary ? wrapper : box,
		}
		const initial = readPlacementGeometry(expected, expectedArrow)
		if (options.config?.modifiers) {
			oracle.call(oracleToggle, 'update')
			await waitForFrame()
			await waitForFrame()
		}
		return {
			initial,
			oracleToggle,
			oracle,
			host,
			toggle,
			panel,
			arrow,
			expected,
			expectedArrow,
			options,
			wrapper,
			destroy() {
				panel.remove()
				wrapper.remove()
				oracle.destroy()
				if (originalDirection === null) document.documentElement.removeAttribute('dir')
				else document.documentElement.setAttribute('dir', originalDirection)
			},
		}
	} catch (error) {
		tipPanel?.remove()
		wrapper.remove()
		oracle.destroy()
		if (originalDirection === null) document.documentElement.removeAttribute('dir')
		else document.documentElement.setAttribute('dir', originalDirection)
		throw error
	}
}

/** Records DOM changes while retaining detached hosts and final event cancellation. */
export class TranscriptRecorder {
	#root: HTMLElement
	#observer: MutationObserver
	#mutations: MutationRecord[] = []
	#events: Array<{ readonly event: Event; readonly path: string }> = []
	#seen = new WeakSet<Event>()
	#paths = new WeakMap<Node, string>()
	#nodes = new Set<Element>()
	#tokens = new Map<string, string>()
	#checkpoints: TranscriptCheckpoint[] = []

	constructor(root: HTMLElement) {
		this.#root = root
		this.#paths.set(root, '$')
		this.#watch(root)
		this.#observer = new MutationObserver((records) => this.#collect(records))
		this.#observer.observe(root, {
			attributes: true,
			attributeOldValue: true,
			childList: true,
			subtree: true,
			characterData: false,
		})
	}

	/** Returns checkpoint snapshots in recording order. */
	get checkpoints(): readonly TranscriptCheckpoint[] {
		return [...this.#checkpoints]
	}

	/** Captures final cancellation even when propagation stopped after root capture.
	 * @param event - The wire event delivered by the DOM.
	 */
	handleEvent(event: Event): void {
		if (this.#seen.has(event)) return
		this.#seen.add(event)
		this.#events.push({ event, path: this.#path(event.target) })
	}

	/** Drains pending writes and snapshots the entire observed subtree.
	 * @param label - Scenario/checkpoint identity used by departure rows.
	 */
	checkpoint(label: string, extra: readonly TranscriptResult[] = []): void {
		this.#collect(this.#observer.takeRecords())
		this.#relationships()
		const results: TranscriptResult[] = []
		for (const [index, record] of this.#mutations.entries()) {
			const path = this.#path(record.target)
			const prefix = `writes[${index}]`
			if (record.type === 'attributes' && record.target.nodeType === Node.ELEMENT_NODE) {
				const name = requireValue(record.attributeName)
				const next = this.#mutations
					.slice(index + 1)
					.find(
						(candidate) => candidate.target === record.target && candidate.attributeName === name,
					)
				const element = this.#element(record.target)
				const value = next ? next.oldValue : element.getAttribute(name)
				results.push(
					{
						path,
						property: `${prefix}.${name}.before`,
						value: this.#attribute(name, record.oldValue),
					},
					{ path, property: `${prefix}.${name}.after`, value: this.#attribute(name, value) },
				)
			} else if (record.type === 'childList') {
				for (const [operation, nodes] of [
					['added', record.addedNodes],
					['removed', record.removedNodes],
				] as const) {
					for (const [position, node] of Array.from(nodes).entries()) {
						results.push({
							path: this.#path(node),
							property: `${prefix}.${operation}[${position}]`,
							value: JSON.stringify({
								parent: path,
								tag: node.nodeName.toLowerCase(),
								classes:
									node.nodeType === Node.ELEMENT_NODE
										? Array.from(this.#element(node).classList).sort()
										: [],
							}),
						})
					}
				}
			}
		}
		for (const [index, captured] of this.#events.entries()) {
			const event = captured.event
			const fields: Readonly<Record<string, string | undefined>> = {
				name: event.type,
				cancelable: String(event.cancelable),
				defaultPrevented: String(event.defaultPrevented),
				relatedTarget: 'relatedTarget' in event ? this.#path(event.relatedTarget) : undefined,
				clickEvent: String('clickEvent' in event && event.clickEvent !== undefined),
				direction: 'direction' in event ? String(event.direction) : undefined,
				from: 'from' in event ? String(event.from) : undefined,
				to: 'to' in event ? String(event.to) : undefined,
			}
			for (const [property, value] of Object.entries(fields))
				results.push({ path: captured.path, property: `events[${index}].${property}`, value })
		}
		for (const element of [this.#root, ...this.#root.querySelectorAll('*')]) {
			const path = this.#path(element)
			results.push(
				{ path, property: 'tag', value: element.localName },
				{ path, property: 'class', value: this.#attribute('class', element.getAttribute('class')) },
			)
			for (const attribute of Array.from(element.attributes).sort((left, right) =>
				left.name.localeCompare(right.name),
			)) {
				if (attribute.name !== 'class')
					results.push({
						path,
						property: attribute.name,
						value: this.#attribute(attribute.name, attribute.value),
					})
			}
			if (element.scrollTop || element.scrollLeft)
				results.push({
					path,
					property: 'scroll',
					value: `${element.scrollTop},${element.scrollLeft}`,
				})
		}
		// Chromium clears focus from an element that stopped rendering in a later task, so the reading settles it.
		const active = this.#root.ownerDocument.activeElement
		results.push({
			path: '$',
			property: 'focus',
			value: this.#path(
				active && active.getClientRects().length === 0 ? this.#root.ownerDocument.body : active,
			),
		})
		results.push(...extra)
		this.#checkpoints.push({ label, results: results })
		this.#mutations = []
		this.#events = []
	}

	/** Disconnects observation and releases listeners, including detached hosts. */
	destroy(): void {
		this.#observer.disconnect()
		for (const node of this.#nodes)
			for (const name of ORACLE_EVENTS) node.removeEventListener(name, this, true)
		this.#nodes.clear()
	}

	#element(node: Node): Element {
		const realm = requireValue(node.ownerDocument?.defaultView)
		if (!(node instanceof realm.Element)) throw new Error('Expected an element')
		return node
	}

	#path(value: unknown): string {
		const realm = requireValue(this.#root.ownerDocument.defaultView)
		if (!(value instanceof realm.Node)) return '<none>'
		const known = this.#paths.get(value)
		if (known !== undefined) return known
		const parent = value.parentNode
		const peers = parent
			? Array.from(parent.childNodes).filter((node) => node.nodeName === value.nodeName)
			: []
		const path = `${parent ? this.#path(parent) : '<detached>'}/${value.nodeName.toLowerCase()}[${peers.findIndex((node) => node === value) + 1}]`
		this.#paths.set(value, path)
		return path
	}

	#watch(element: Element): void {
		for (const node of [element, ...element.querySelectorAll('*')]) {
			if (this.#nodes.has(node)) continue
			this.#path(node)
			this.#nodes.add(node)
			for (const name of ORACLE_EVENTS) node.addEventListener(name, this, true)
		}
	}

	#collect(records: readonly MutationRecord[]): void {
		this.#mutations.push(...records)
		for (const record of records) {
			for (const node of [...record.addedNodes, ...record.removedNodes]) {
				if (!this.#paths.has(node)) {
					const siblings = Array.from(record.target.childNodes).filter(
						(sibling) => sibling.nodeName === node.nodeName,
					)
					this.#paths.set(
						node,
						`${this.#path(record.target)}/${node.nodeName.toLowerCase()}[${
							Math.max(
								0,
								siblings.findIndex((sibling) => sibling === node),
							) + 1
						}]`,
					)
				}
				if (node.nodeType === Node.ELEMENT_NODE) this.#watch(this.#element(node))
			}
		}
	}

	#relationships(): void {
		for (const profile of ['tooltip', 'popover']) {
			const panels = Array.from(this.#nodes).filter((node) => node.classList.contains(profile))
			for (const [index, panel] of panels.entries())
				if (panel.id) this.#tokens.set(panel.id, `@${profile}[${index + 1}]`)
		}
		for (const node of this.#nodes) {
			for (const name of ['aria-describedby', 'aria-labelledby', 'aria-controls', 'for']) {
				const values = node.getAttribute(name)?.split(/\s+/u) ?? []
				for (const [index, id] of values.entries()) {
					if (
						!this.#tokens.has(id) &&
						Array.from(this.#nodes).some((candidate) => candidate.id === id)
					)
						this.#tokens.set(id, `@${this.#path(node)}:${name}[${index}]`)
				}
			}
		}
	}

	#attribute(name: string, value: string | null): string | undefined {
		if (value === null) return undefined
		if (name === 'class') return JSON.stringify(value.split(/\s+/u).filter(Boolean).sort())
		if (name === 'style') {
			const style = this.#root.ownerDocument.createElement('div').style
			style.cssText = value
			return JSON.stringify(
				Array.from(style)
					.sort()
					.map((property) => [
						property,
						style.getPropertyValue(property),
						style.getPropertyPriority(property),
					]),
			)
		}
		if (
			[
				'id',
				'for',
				'aria-activedescendant',
				'aria-controls',
				'aria-describedby',
				'aria-details',
				'aria-errormessage',
				'aria-flowto',
				'aria-labelledby',
				'aria-owns',
			].includes(name)
		)
			return value
				.split(/\s+/u)
				.map((part) => this.#tokens.get(part) ?? part)
				.join(' ')
		return value
	}
}

/** Records a scenario and always disconnects its observers and listeners.
 * @param root - The subtree owning fixture markup and DOM writes.
 * @param run - Scenario receiving a synchronous checkpoint callback.
 * @returns Checkpoints in their recorded order.
 */
export async function recordTranscript(
	root: HTMLElement,
	run: (
		checkpoint: (label: string, extra?: readonly TranscriptResult[]) => void,
	) => void | Promise<void>,
): Promise<readonly TranscriptCheckpoint[]> {
	const recorder = new TranscriptRecorder(root)
	try {
		await run((label, extra) => recorder.checkpoint(label, extra))
		return recorder.checkpoints
	} finally {
		recorder.destroy()
	}
}

/** Checks whether a value is a positive integer viewport dimension.
 * @param value - Candidate step argument.
 * @returns `true` for a positive integer.
 */
export function isDimension(value: unknown): value is number {
	return isInteger(value) && value > 0
}

/** Drives matching synthetic input, real Tab traversal, viewport changes, and calls against either implementation.
 * @param target - Observed root and family method driver.
 * @param steps - Actions; until subscribes before input and names the completion wire event.
 * @returns Transcript labeled by one-based step index and action.
 */
export async function runSteps(
	target: StepTarget,
	steps: readonly OracleStep[],
): Promise<readonly TranscriptCheckpoint[]> {
	return recordTranscript(target.root, async (checkpoint) => {
		for (const [index, step] of steps.entries()) {
			const element = step.selector
				? requireValue(
						target.root.querySelector<HTMLElement>(step.selector),
						`Missing step target ${step.selector}`,
					)
				: target.root
			const controller = new AbortController()
			const completion = step.until
				? waitForEvent<readonly [Event]>(
						(listener) => {
							const name = requireValue(step.until)
							target.root.addEventListener(name, listener, true)
							// A completion dispatched on a removed host no longer bubbles to root.
							const host = step.host
								? requireValue(
										target.root.querySelector<HTMLElement>(step.host),
										`Missing step host ${step.host}`,
									)
								: element.closest('.alert')
							host?.addEventListener(name, listener, true)
							return () => {
								target.root.removeEventListener(name, listener, true)
								host?.removeEventListener(name, listener, true)
							}
						},
						step.until,
						{ signal: controller.signal },
					)
				: undefined
			const extra: TranscriptResult[] = []
			try {
				switch (step.action) {
					case 'click':
						for (const name of ['pointerdown', 'mousedown'])
							element.dispatchEvent(createPointerEvent(name))
						element.focus()
						for (const name of ['pointerup', 'mouseup'])
							element.dispatchEvent(createPointerEvent(name))
						extra.push({
							path: '$',
							property: 'prevented',
							value: String(!element.dispatchEvent(createPointerEvent('click'))),
						})
						if (element.matches('input[type="checkbox"]') && 'checked' in element)
							extra.push({ path: '$', property: 'checked', value: String(element.checked) })
						break
					case 'hover':
						for (const name of ['pointerover', 'pointerenter', 'mouseover', 'mouseenter'])
							element.dispatchEvent(createPointerEvent(name, { bubbles: name.endsWith('over') }))
						break
					case 'focus':
						element.focus()
						break
					case 'tab':
						element.ownerDocument.defaultView?.focus()
						if (step.selector) element.focus()
						await userEvent.tab({ shift: step.key === 'Shift' })
						break
					case 'key':
						element.focus()
						extra.push({
							path: '$',
							property: 'prevented',
							value: String(
								!element.dispatchEvent(
									createKeyboardEvent('keydown', { key: requireValue(step.key) }),
								),
							),
						})
						element.dispatchEvent(createKeyboardEvent('keyup', { key: requireValue(step.key) }))
						break
					case 'scroll': {
						const [top = 0, left = 0] = step.arguments ?? []
						if (typeof top !== 'number' || typeof left !== 'number')
							throw new Error('Scroll arguments must be numbers')
						element.scrollTo({ top, left, behavior: 'instant' })
						break
					}
					case 'call':
						await target.call(element, requireValue(step.method), step.arguments ?? [])
						break
					case 'resize': {
						const [width, height] = step.arguments ?? []
						if (!isDimension(width) || !isDimension(height))
							throw new Error('Resize arguments must be positive integer dimensions')
						if (!target.resize) throw new Error('Missing viewport resize driver')
						await target.resize(width, height)
						break
					}
				}
				if (completion) await completion
				else await waitForDelay(0)
				checkpoint(`${index + 1}:${step.action}`, extra)
			} finally {
				controller.abort()
				await completion?.catch(() => undefined)
			}
		}
	})
}

/** Checks every floating tip against the anchor tokens on its own described host.
 * @param root - Container holding disjoint tip hosts and their panels.
 * @returns True if every panel has its own host's anchor; false for an empty or mismatched population.
 */
export function matchesTipAnchors(root: ParentNode): boolean {
	const panels = [...root.querySelectorAll<HTMLElement>('.tooltip, .popover')]
	return (
		panels.length > 0 &&
		panels.every((panel) => {
			const host = [...root.querySelectorAll<HTMLElement>('[aria-describedby]')].find((candidate) =>
				candidate.getAttribute('aria-describedby')?.split(/\s+/u).includes(panel.id),
			)
			if (!host) return false
			const anchor = readStyle(panel, 'position-anchor')
			return (
				anchor.startsWith('--') &&
				readStyle(host, 'anchor-name')
					.split(',')
					.map((token) => token.trim())
					.includes(anchor)
			)
		})
	)
}

/** Reads data-API event counts when one class selector matches several hosts.
 * @param family - Component family whose target resolution is exercised.
 * @returns Counts recorded by the Bootstrap bundle and the engine.
 */
export async function readTargetEvents(family: 'modal' | 'offcanvas' | 'carousel') {
	const panel =
		family === 'carousel'
			? '<div class="carousel-inner"><div class="carousel-item active">First</div><div class="carousel-item">Next</div></div>'
			: '<div class="modal-dialog"><div class="modal-content">Panel</div></div>'
	const root = render(
		`<button data-bs-target=".targets" ${family === 'carousel' ? 'data-bs-slide="next"' : `data-bs-toggle="${family}"`}>Open</button><div id="first" class="targets ${family}" tabindex="-1">${panel}</div><div id="second" class="targets ${family}" tabindex="-1">${panel}</div>`,
	)
	const oracle = await createOracle({
		plugin: family === 'modal' ? 'Modal' : family === 'offcanvas' ? 'Offcanvas' : 'Carousel',
		markup: root.innerHTML,
	})
	const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
	const counts: number[] = []
	try {
		for (const container of [oracle.root, root]) {
			const events = createRecorder<readonly [Event]>()
			const event = `${family === 'carousel' ? 'slide' : 'show'}.bs.${family}`
			container.addEventListener(event, events.handler)
			requireValue(container.querySelector<HTMLElement>('button')).click()
			counts.push(events.count)
			container.removeEventListener(event, events.handler)
		}
		return { bootstrap: counts[0], engine: counts[1] }
	} finally {
		scope.destroy()
		oracle.destroy()
		root.remove()
	}
}

/** Lists the exact family selectors used by every departure ledger. */
export const DEPARTURE_FAMILIES = createDepartureFamilies()

/** Pins Bootstrap 5.3.8 data-API creation sites; method and jQuery calls are not engine routes.
 * @remarks Citations resolve under node_modules/bootstrap/js/src. Tip boot requires page script;
 * tooltip.js:362 creates delegated children only after a manually constructed parent exists.
 */
export const BOOTSTRAP_PLUGIN_SITES = [
	{
		name: 'alert',
		routes: [{ event: 'click', selector: '[data-bs-dismiss="alert"]' }],
		boot: undefined,
		sites: ['alert.js:79', 'util/component-functions.js:26'],
	},
	{
		name: 'button',
		routes: [{ event: 'click', selector: '[data-bs-toggle="button"]' }],
		boot: undefined,
		sites: ['button.js:57-61'],
	},
	{
		name: 'carousel',
		routes: [{ event: 'click', selector: '[data-bs-slide], [data-bs-slide-to]' }],
		boot: '[data-bs-ride="carousel"]',
		sites: ['carousel.js:432-441', 'carousel.js:460-464'],
	},
	{
		name: 'collapse',
		routes: [{ event: 'click', selector: '[data-bs-toggle="collapse"]' }],
		boot: `.collapse[data-bs-searchable="true"], .collapse[data-bs-config*='"searchable"']`,
		sites: ['collapse.js:280-287'],
	},
	{
		name: 'dropdown',
		routes: [
			{
				event: 'keydown',
				selector: '[data-bs-toggle="dropdown"]:not(.disabled):not(:disabled), .dropdown-menu',
			},
			{ event: 'click', selector: '[data-bs-toggle="dropdown"]:not(.disabled):not(:disabled)' },
		],
		boot: undefined,
		sites: ['dropdown.js:419', 'dropdown.js:440-446'],
	},
	{
		name: 'modal',
		routes: [
			{ event: 'click', selector: '[data-bs-toggle="modal"]' },
			{ event: 'click', selector: '[data-bs-dismiss="modal"]' },
		],
		boot: undefined,
		sites: ['modal.js:339-365', 'modal.js:370', 'util/component-functions.js:26'],
	},
	{
		name: 'offcanvas',
		routes: [
			{ event: 'click', selector: '[data-bs-toggle="offcanvas"]' },
			{ event: 'click', selector: '[data-bs-dismiss="offcanvas"]' },
		],
		boot: '.offcanvas.show',
		sites: [
			'offcanvas.js:232-256',
			'offcanvas.js:259-262',
			'offcanvas.js:274',
			'util/component-functions.js:26',
		],
	},
	{
		name: 'popover',
		routes: [],
		boot: undefined,
		sites: ['popover.js:70-89', 'tooltip.js:362'],
	},
	{
		name: 'scrollspy',
		routes: [],
		boot: '[data-bs-spy="scroll"]',
		sites: ['scrollspy.js:284-286'],
	},
	{
		name: 'tab',
		routes: [
			{
				event: 'click',
				selector: '[data-bs-toggle="tab"], [data-bs-toggle="pill"], [data-bs-toggle="list"]',
			},
		],
		boot: '[data-bs-toggle="tab"].active, [data-bs-toggle="pill"].active, [data-bs-toggle="list"].active',
		sites: ['tab.js:289-298', 'tab.js:304-306'],
	},
	{
		name: 'toast',
		routes: [{ event: 'click', selector: '[data-bs-dismiss="toast"]' }],
		boot: undefined,
		sites: ['toast.js:216', 'util/component-functions.js:26'],
	},
	{
		name: 'tooltip',
		routes: [],
		boot: undefined,
		sites: ['tooltip.js:606-632', 'tooltip.js:362'],
	},
] as const

/** Records interleaved panel writes with a repeated side and a changed final side. */
export const TIP_TRANSCRIPT_SAMPLE: readonly TranscriptCheckpoint[] = [
	{
		label: 'both',
		results: [
			{ path: 'hint', property: 'writes[3].style.after', value: 'position: absolute' },
			{ path: 'hint', property: 'writes[4].class.after', value: '["tooltip","show"]' },
			{ path: 'hint', property: 'writes[5].data-popper-placement.after', value: 'top' },
			{ path: 'hint', property: 'writes[6].data-popper-placement.after', value: 'top' },
			{ path: 'detail', property: 'writes[7].class.after', value: '["popover","show"]' },
			{ path: 'detail', property: 'writes[8].data-popper-placement.after', value: 'right' },
			{ path: 'hint', property: 'writes[9].data-popper-placement.after', value: 'bottom' },
			{ path: 'hint', property: 'writes[10].data-popper-placement.after', value: 'top' },
			{ path: 'hint', property: 'data-popper-placement', value: 'top' },
			{ path: '$', property: 'events[0].name', value: 'shown.bs.tooltip' },
		],
	},
]

/** Tracks successful comparisons within one proof file without cross-file state. */
export class DepartureLedger {
	readonly #rows: readonly EngineDeparture[]
	readonly #consumed = new Map<EngineDeparture, Set<string>>()
	/** Selects the guide rows owned by one family.
	 * @param rows - Parsed guide table.
	 * @param family - Family key in the shared predicate map.
	 */
	constructor(rows: readonly EngineDeparture[], family: string) {
		this.#rows = rows.filter(requireValue(DEPARTURE_FAMILIES[family]))
	}
	/** Returns the family's selected rows. */
	get rows(): readonly EngineDeparture[] {
		return this.#rows
	}
	/** Returns selected rows with no successful comparison. */
	get unused(): readonly EngineDeparture[] {
		return this.#rows.filter((row) => !this.#consumed.has(row))
	}
	/** Returns rows whose Proof title names no successful consuming case. */
	get unproven(): readonly EngineDeparture[] {
		return this.#rows.filter(
			(row) => !this.consumers(row).some((title) => matchesDepartureProof(row, title)),
		)
	}
	/** Returns the titles of cases that successfully consumed a row.
	 * @param row - Owned departure row.
	 * @returns Recorded consuming titles, or an empty collection for an unconsumed row.
	 */
	consumers(row: EngineDeparture): readonly string[] {
		return [...(this.#consumed.get(row) ?? [])]
	}
	/** Compares transcripts and records only fully satisfied departure comparisons.
	 * @param expected - Oracle readings.
	 * @param actual - Engine readings.
	 * @param rows - Rows selected for this comparison.
	 * @returns The comparator's differences and unused rows.
	 */
	compare(
		expected: readonly TranscriptCheckpoint[],
		actual: readonly TranscriptCheckpoint[],
		rows: readonly EngineDeparture[],
	) {
		const result = compareTranscripts(expected, actual, rows)
		if (result.differences.length === 0 && result.unused.length === 0) {
			const test = TestRunner.getCurrentTest()
			if (!test) throw new Error('A departure comparison requires a running test')
			const title = test.name
			for (const row of rows) {
				if (!this.#rows.includes(row)) continue
				const titles = this.#consumed.get(row) ?? new Set<string>()
				titles.add(title)
				this.#consumed.set(row, titles)
			}
		}
		return result
	}
}

/** Renders presence separately from a recorded result with no value.
 * @param result - Observation, or undefined when the transcript omitted it.
 * @returns The recorded value, `<unset>` for a valueless observation, or `<absent>` for omission.
 */
export function renderTranscriptResult(result: TranscriptResult | undefined): string {
	return result ? (result.value ?? '<unset>') : '<absent>'
}

/** Compares observations and requires every departure to witness both declared values.
 * @param expected - Bootstrap checkpoints.
 * @param actual - Engine checkpoints.
 * @param departures - Rows whose scenario is the checkpoint label and path is node::property.
 * @returns Ordered differences, including orphan rows, and the unused departure rows.
 */
export function compareTranscripts(
	expected: readonly TranscriptCheckpoint[],
	actual: readonly TranscriptCheckpoint[],
	departures: readonly EngineDeparture[],
) {
	const differences: TranscriptDifference[] = []
	const matched = new Set<EngineDeparture>()
	for (const index of Array.from({ length: Math.max(expected.length, actual.length) }).keys()) {
		const left = expected[index]
		const right = actual[index]
		const checkpoint = left?.label ?? requireValue(right).label
		if (left?.label !== right?.label)
			differences.push({
				checkpoint,
				path: '$',
				property: 'checkpoint',
				expected: left?.label,
				actual: right?.label,
			})
		const keys = new Set(
			[...(left?.results ?? []), ...(right?.results ?? [])].map((result) =>
				JSON.stringify([result.path, result.property]),
			),
		)
		for (const key of keys) {
			const before = left?.results.find(
				(result) => JSON.stringify([result.path, result.property]) === key,
			)
			const after = right?.results.find(
				(result) => JSON.stringify([result.path, result.property]) === key,
			)
			if (before?.value === after?.value && Boolean(before) === Boolean(after)) continue
			const result = requireValue(before ?? after)
			const row = departures.find(
				(departure) =>
					!matched.has(departure) &&
					departure.scenario === checkpoint &&
					departure.path === `${result.path}::${result.property}` &&
					departure.bootstrap === renderTranscriptResult(before) &&
					departure.engine === renderTranscriptResult(after),
			)
			if (row) matched.add(row)
			else
				differences.push({
					checkpoint,
					path: result.path,
					property: result.property,
					expected: before?.value,
					actual: after?.value,
				})
		}
	}
	const unused = departures.filter((row) => !matched.has(row))
	for (const row of unused)
		differences.push({
			checkpoint: row.scenario,
			path: row.path,
			property: 'departure',
			expected: row.bootstrap,
			actual: undefined,
		})
	return { differences: Object.freeze(differences), unused: Object.freeze(unused) }
}

/** Separates placement styles while retaining raw attribute and event order.
 * @param transcript - Recorded checkpoints for a floating scenario.
 * @returns Checkpoints with style readings removed and remaining write indices compacted.
 */
export function readTipTranscript(
	transcript: readonly TranscriptCheckpoint[],
): readonly TranscriptCheckpoint[] {
	return transcript.map((checkpoint) => {
		const indices = new Map<string, number>()
		const results = checkpoint.results.filter(
			(result) => result.property !== 'style' && !/^writes\[\d+\]\.style\./u.test(result.property),
		)
		return {
			...checkpoint,
			results: results.map((result) => ({
				...result,
				property: result.property.replace(/^writes\[(\d+)\]/u, (_match, index: string) => {
					if (!indices.has(index)) indices.set(index, indices.size)
					return `writes[${indices.get(index)}]`
				}),
			})),
		}
	})
}

/** Normalizes adjacent placement repeats and each panel's initial placement timing.
 * @param transcript - Tip checkpoints in raw write order.
 * @returns Checkpoints retaining later placement changes with compacted write indices.
 */
export function normalizeTipTranscript(
	transcript: readonly TranscriptCheckpoint[],
): readonly TranscriptCheckpoint[] {
	return readTipTranscript(
		transcript.map((checkpoint) => {
			const results = checkpoint.results
			const writes = new Map<string, TranscriptResult[]>()
			for (const result of results) {
				const index = /^writes\[(\d+)\]/u.exec(result.property)?.[1]
				if (index === undefined) continue
				const group = writes.get(index)
				if (group) group.push(result)
				else writes.set(index, [result])
			}
			const written = [...writes.values()]
			const groups = written.filter((group, index) => {
				const current = group.find((result) =>
					result.property.endsWith('.data-popper-placement.after'),
				)
				const previous = written[index - 1]?.find((result) =>
					result.property.endsWith('.data-popper-placement.after'),
				)
				return !(
					current &&
					previous &&
					current.path === previous.path &&
					current.value === previous.value
				)
			})
			const paths = new Set<string>()
			for (const group of [...groups]) {
				const side = group.find((result) =>
					result.property.endsWith('.data-popper-placement.after'),
				)
				if (!side || paths.has(side.path)) continue
				paths.add(side.path)
				const show = groups.find((candidate) =>
					candidate.some(
						(result) =>
							result.path === side.path &&
							result.property.endsWith('.class.after') &&
							result.value?.includes('"show"'),
					),
				)
				if (show && groups.indexOf(group) > groups.indexOf(show)) {
					groups.splice(groups.indexOf(group), 1)
					groups.splice(groups.indexOf(show), 0, group)
				}
			}
			return {
				...checkpoint,
				results: [
					...groups.flat(),
					...results.filter((result) => !/^writes\[/u.test(result.property)),
				],
			}
		}),
	)
}

/** Drops placement writes while retaining settled placement attributes and events.
 * @param transcript - Tip checkpoints to compare without placement timing.
 * @returns Checkpoints with placement writes removed and remaining indices compacted.
 */
export function dropTipPlacement(
	transcript: readonly TranscriptCheckpoint[],
): readonly TranscriptCheckpoint[] {
	return readTipTranscript(
		transcript.map((checkpoint) => ({
			...checkpoint,
			results: checkpoint.results.filter(
				(result) => !/^writes\[\d+\]\.data-popper-placement\./u.test(result.property),
			),
		})),
	)
}

/** Builds a real abortable DOM lifetime at the plugin factory boundary.
 * @param element - Host whose listeners the lifetime owns.
 * @param end - Runs one time in the teardown, after the lifetime ends. Default: nothing.
 * @returns A component contract that releases its native event listener on destroy.
 */
export function buildComponentLifetime(
	element: HTMLElement,
	end?: () => void,
): VeneerComponentInterface {
	const controller = new AbortController()
	element.addEventListener('mechanics-lifetime', (event) => event.preventDefault(), {
		signal: controller.signal,
	})
	return {
		element,
		get destroyed() {
			return controller.signal.aborted
		},
		destroy() {
			if (controller.signal.aborted) return
			controller.abort()
			end?.()
		},
	}
}

/** Builds a factory-boundary recorder without implementing plugin behavior.
 * @param input - Consumer plugin construction and routing overrides.
 * @returns The plugin and records of creation, dispatch, and clearing.
 */
export function buildEnginePlugin(input: Partial<PluginInput<VeneerComponentInterface>> = {}) {
	const creations =
		createRecorder<readonly [HTMLElement, ComponentContext<VeneerComponentInterface>]>()
	const dispatches =
		createRecorder<
			readonly [VeneerComponentInterface, PluginInteraction<VeneerComponentInterface>]
		>()
	const clears = createRecorder<readonly [Event, ComponentContext<VeneerComponentInterface>]>()
	const lifetimes = new WeakSet<object>()
	const plugin = buildPlugin<VeneerComponentInterface>({
		name: input.name ?? 'notice',
		is: (value): value is VeneerComponentInterface => isObject(value) && lifetimes.has(value),
		create(element, registry, origin) {
			creations.handler(element, registry)
			const component = input.create?.(element, registry, origin) ?? buildComponentLifetime(element)
			lifetimes.add(component)
			registry.own(component)
			return component
		},
		routes: input.routes ?? [
			{ event: 'mechanics-route', selector: '[data-notice]', execute: dispatches.handler },
		],
		...(input.boot ? { boot: input.boot } : {}),
		dismiss: input.dismiss ?? { events: ['mechanics-clear'], execute: clears.handler },
	})
	return { plugin, creations, dispatches, clears }
}

/** Builds identical carousel markup with controls, indicators, and visible item content. */
export function buildCarousel(animated = true, count = 3) {
	const element = build('div', { attributes: { id: 'fixture' } })
	const host = build('div', {
		classes: animated ? 'carousel slide' : 'carousel',
		attributes: { id: 'carousel', tabindex: '0' },
	})
	const indicators = build('div', { classes: 'carousel-indicators' })
	const inner = build('div', { classes: 'carousel-inner' })
	for (const index of Array.from({ length: count }).keys()) {
		indicators.append(
			build('button', {
				classes: index === 0 ? 'active' : '',
				attributes: {
					'data-bs-target': '#carousel',
					'data-bs-slide-to': String(index),
					...(index === 0 ? { 'aria-current': 'true' } : {}),
				},
				text: String(index),
			}),
		)
		inner.append(
			build('div', {
				classes: index === 0 ? 'carousel-item active' : 'carousel-item',
				attributes: { style: 'height:80px' },
				text: `Panel ${index}`,
			}),
		)
	}
	if (count) host.append(indicators)
	host.append(inner, build('input'), build('textarea'))
	element.append(
		host,
		build('a', {
			attributes: { href: '#carousel', 'data-bs-slide': 'next', id: 'next' },
			text: 'Next',
		}),
		build('a', {
			attributes: { href: '#carousel', 'data-bs-slide': 'prev', id: 'previous' },
			text: 'Previous',
		}),
	)
	return { element, host, markup: element.outerHTML }
}

/** Constructs a family with a real registry and hooks for conflict cleanup proofs.
 * @param name - Built-in family name.
 * @param element - Held host.
 * @param hook - Recorder receiving the family's wire event.
 * @returns The constructed component; a held host throws its registry conflict.
 */
export function buildConflict(
	name: string,
	element: HTMLElement,
	hook: (event: Event) => void,
): ComponentContract {
	const registry = new VeneerRegistry(element.ownerDocument)
	const on = {
		show: hook,
		hide: hook,
		hidden: hook,
		close: hook,
		toggle: hook,
		slide: hook,
		activate: hook,
	}
	switch (name) {
		case 'alert':
			return new BootstrapAlert(element, registry.context(createBootstrapAlertPlugin()), { on })
		case 'button':
			return new BootstrapButton(element, registry.context(createBootstrapButtonPlugin()), { on })
		case 'carousel':
			return new BootstrapCarousel(element, registry.context(createBootstrapCarouselPlugin()), {
				on,
			})
		case 'collapse':
			return new BootstrapCollapse(element, registry.context(createBootstrapCollapsePlugin()), {
				on,
				toggle: false,
			})
		case 'dropdown':
			return new BootstrapDropdown(element, registry.context(createBootstrapDropdownPlugin()), {
				on,
			})
		case 'modal':
			return new BootstrapModal(element, registry.context(createBootstrapModalPlugin()), { on })
		case 'offcanvas':
			return new BootstrapOffcanvas(element, registry.context(createBootstrapOffcanvasPlugin()), {
				on,
			})
		case 'scrollspy':
			return new BootstrapScrollspy(element, registry.context(createBootstrapScrollspyPlugin()), {
				on,
			})
		case 'tab':
			return new BootstrapTab(element, registry.context(createBootstrapTabPlugin()), { on })
		case 'toast':
			return new BootstrapToast(element, registry.context(createBootstrapToastPlugin()), { on })
		case 'tooltip':
			return new BootstrapTooltip(element, registry.context(createBootstrapTooltipPlugin()), {
				on,
			})
		case 'popover':
			return new BootstrapPopover(element, registry.context(createBootstrapPopoverPlugin()), {
				on,
			})
		default:
			throw new Error(`Unknown family ${name}`)
	}
}

/** Lists Bootstrap 5.3.8 sanitizer URL inputs, including encoded script schemes. */
export const HELPER_SANITIZER_URLS = Object.freeze([
	'',
	'http://abc',
	'HTTP://abc',
	'https://abc',
	'HTTPS://abc',
	'ftp://abc',
	'FTP://abc',
	'mailto:me@example.com',
	'MAILTO:me@example.com',
	'tel:123-123-1234',
	'TEL:123-123-1234',
	'sip:me@example.com',
	'SIP:me@example.com',
	'#anchor',
	'/page1.md',
	'http://JavaScript/my.js',
	'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/',
	'data:video/webm;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/',
	'data:audio/opus;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/',
	'unknown-scheme:abc',
	'javascript:alert(7)',
	'javascript:evil()',
	'JavaScript:abc',
	' javascript:abc',
	' \n Java\n Script:abc',
	'&#106;&#97;&#118;&#97;&#115;&#99;&#114;&#105;&#112;&#116;&#58;',
	'&#106&#97;&#118;&#97;&#115;&#99;&#114;&#105;&#112;&#116;&#58;',
	'&#106 &#97;&#118;&#97;&#115;&#99;&#114;&#105;&#112;&#116;&#58;',
	'&#0000106&#0000097&#0000118&#0000097&#0000115&#0000099&#0000114&#0000105&#0000112&#0000116&#0000058',
	'&#x6A&#x61&#x76&#x61&#x73&#x63&#x72&#x69&#x70&#x74&#x3A;',
	'jav&#x09;ascript:alert();',
	'jav\u0000ascript:alert();',
])

/** Creates the explicit title document used by adapter lifecycle proofs. */
export function createAdapterFormDocument(): FormInterface {
	return createForm({ fields: [{ name: 'title', control: 'text', default: 'Dispatch' }] })
}

/** Authors stable fixture metadata and creates its caller-owned table document.
 * @param element - The fixture table, before adapter construction.
 * @param kinds - Explicit cell kinds, in fixture header order.
 * @param language - The consumer's collation language.
 * @returns The document parsed from the declared fixture metadata.
 */
export function createAdapterTableDocument(
	element: HTMLTableElement,
	kinds: ReadonlyArray<'text' | 'number'> = ['text'],
	language = 'en',
): GridInterface {
	element.setAttribute('data-table-key', 'id')
	for (const [index, cell] of Array.from(element.tHead?.rows[0]?.cells ?? []).entries()) {
		if (cell.getAttribute('data-table-column') === 'id') continue
		cell.setAttribute('data-table-column', String(index))
		cell.setAttribute('data-table-cell', kinds[index] ?? 'text')
		cell.querySelector('button')?.setAttribute('data-table-sort', String(index))
	}
	for (const [index, row] of Array.from(element.tBodies[0]?.rows ?? []).entries()) {
		row.setAttribute('data-table-key', `row-${index}`)
		for (const [column, cell] of Array.from(row.cells).entries()) {
			if (cell.textContent?.trim() !== '') cell.setAttribute('data-table-column', String(column))
		}
	}
	if (element.tHead?.querySelector('[data-table-column="id"]') === null) {
		const identity = element.ownerDocument.createElement('th')
		identity.hidden = true
		identity.setAttribute('data-table-column', 'id')
		identity.setAttribute('data-table-cell', 'text')
		identity.textContent = 'Identity'
		element.tHead.rows[0]?.append(identity)
	}
	const projection = readTable(element)
	const collator = new Intl.Collator(language, { numeric: true })
	return createGrid(projection.schema, {
		rows: projection.rows,
		comparators: Object.fromEntries(
			projection.schema.columns
				.filter((column) => column.cell === 'text')
				.map((column) => [
					column.key,
					(left: unknown, right: unknown) =>
						collator.compare(String(left ?? ''), String(right ?? '')),
				]),
		),
	})
}

/** Opens a real isolated preferences store; a foreign key path tests platform refusal. */
export function openPreferenceFixture(
	name: string,
	keyPath = 'id',
	version = 1,
): Promise<IDBDatabase> {
	const request = indexedDB.open(name, version)
	request.addEventListener('upgradeneeded', () =>
		request.result.objectStoreNames.contains('preferences')
			? undefined
			: request.result.createObjectStore('preferences', { keyPath }),
	)
	return promisifyRequest(request)
}

/** Stores untrusted fixture data through the browser's actual structured-clone boundary. */
export async function writePreferenceFixture(name: string, value: unknown): Promise<void> {
	const database = await openPreferenceFixture(name)
	try {
		const transaction = database.transaction('preferences', 'readwrite')
		transaction.objectStore('preferences').put(value)
		await promisifyTransaction(transaction)
	} finally {
		database.close()
	}
}

/**
 * Lists each two-word label a command control can show. Every other command shows one word, an icon
 * with one word, or an icon alone.
 */
export const TWO_WORD_LABELS: readonly string[] = Object.freeze([
	'Add 1',
	'Add 10',
	'Full screen',
	'Full view',
	'Go to',
	'High contrast',
	'Mark read',
	'One Half',
	'Sign in',
	'Sign out',
])

/**
 * Lists the glyph of each icon a command control can show alone, by its Bootstrap Icons name.
 */
export const LABEL_GLYPHS: readonly string[] = Object.freeze([
	'x-lg',
	'list',
	'reply',
	'archive',
	'search',
	'plus-lg',
	'pencil',
	'trash',
	'copy',
	'code-slash',
	'download',
	'upload',
	'gear',
	'three-dots',
	'funnel',
	'arrow-clockwise',
	'eye',
	'eye-slash',
	'info-circle',
	'question-circle',
	'chevron-left',
	'chevron-right',
	'arrow-up',
	'arrow-down',
	'arrows-fullscreen',
	'arrows-move',
	'fullscreen-exit',
	'zoom-in',
	'zoom-out',
	'aspect-ratio',
	'printer',
	'sun',
	'moon-stars',
	'circle-half',
	'palette',
])

/**
 * Lists the registry classes no element of the page holds at rest: an open popover takes three, and a
 * script writes `paper-alone` for the time of a print.
 */
export const SUMMONED_CLASS_NAMES: readonly string[] = Object.freeze([
	CLASS_NAMES.veneer.components.popover.sm,
	CLASS_NAMES.veneer.components.popover.lg,
	CLASS_NAMES.veneer.components.popover.scrollable,
	CLASS_NAMES.veneer.components.paper.alone,
])

/** Lists the breakpoint part of Bootstrap's display classes from the narrowest width up, the base first. */
export const DISPLAY_INFIXES: readonly string[] = Object.freeze([
	'',
	'sm-',
	'md-',
	'lg-',
	'xl-',
	'xxl-',
])

/**
 * Checks whether an element's display utilities hide it at a width.
 * @param element - The element whose classes to read.
 * @param width - The position of the width's breakpoint in `DISPLAY_INFIXES`.
 * @returns True if the last display class that applies at that width ends in `none`; false otherwise.
 * @example
 * ```ts
 * const word = render('<span class="d-none d-lg-inline">Plans</span>')
 * DISPLAY_INFIXES.map((_, width) => matchesHiddenDisplay(word, width)) // [true, true, true, false, false, false]
 * ```
 */
export function matchesHiddenDisplay(element: Element, width: number): boolean {
	const applied = DISPLAY_INFIXES.slice(0, width + 1).flatMap((infix) =>
		[...element.classList].filter((name) =>
			new RegExp(`^d-${infix}(?!(?:sm|md|lg|xl|xxl|print)-)`, 'u').test(name),
		),
	)
	return applied.at(-1)?.endsWith('none') === true
}

/**
 * Reads how one command control departs from the label rule at a width.
 * @param control - The command control.
 * @param width - The position of the width's breakpoint in `DISPLAY_INFIXES`.
 * @returns The label the control shows at that width, or its accessible name where it shows no word, when either departs from the rule; `undefined` when neither does. `readLabelFindings` lists the departures.
 * @example
 * ```ts
 * const root = render('<div><button type="button">Save<span class="d-none d-lg-inline"> this draft</span></button></div>')
 * const button = requireValue(root.querySelector('button'))
 * readLabelDeparture(button, 0) // undefined
 * readLabelDeparture(button, 3) // 'Save this draft'
 * ```
 */
export function readLabelDeparture(control: HTMLElement, width: number): string | undefined {
	const shown = control.cloneNode(true)
	if (!(shown instanceof HTMLElement)) return undefined
	for (const part of shown.querySelectorAll('*'))
		if (part.hasAttribute('hidden') || matchesHiddenDisplay(part, width)) part.remove()
	const stated =
		shown.matches('button, a, [role="button"]') &&
		(shown.hasAttribute('aria-busy') ||
			shown.hasAttribute('aria-pressed') ||
			shown.hasAttribute('aria-expanded'))
	const held =
		shown.getAttribute('aria-busy') === 'true' ||
		shown.getAttribute('aria-pressed') === 'true' ||
		shown.getAttribute('aria-expanded') === 'true'
	const inactive = Array.from(shown.querySelectorAll('.tab-pane')).filter((pane) => {
		const level = pane.parentElement
		const managed =
			stated &&
			level !== null &&
			level.parentElement === shown &&
			level.classList.contains('tab-content') &&
			level.classList.contains('level')
		return managed
			? !pane.matches(held ? ':nth-child(2)' : ':first-child')
			: !pane.classList.contains('active')
	})
	for (const pane of inactive) pane.remove()
	// A reference resolves in the document alone, and content names a control by what this width shows.
	const name = readName(control.hasAttribute('aria-labelledby') ? control : shown)
	const glyph = shown.querySelector('svg.bi')
	for (const part of shown.querySelectorAll(
		'.visually-hidden, kbd, .badge, .avatar, svg, .spinner-border, .spinner-grow',
	))
		part.remove()
	const label = (control instanceof HTMLInputElement ? control.value : shown.textContent)
		.replaceAll(/\s+/gu, ' ')
		.trim()
	const words = label === '' ? 0 : label.split(' ').length
	const choice =
		control.classList.contains('dropdown-toggle') &&
		control.parentElement?.querySelector('.dropdown-menu .dropdown-item[aria-pressed]') !== null
	if (words > 0) {
		const item = control.classList.contains('dropdown-item')
		// A question the name writes in full ends both, so the words before the mark are compared.
		const stem = name.endsWith('?') ? label.replace(/\?$/u, '') : label
		const named =
			name === '' ||
			(name.startsWith(stem) && !/^[\p{L}\p{N}]/u.test(name.slice(stem.length))) ||
			(choice && name.endsWith(`: ${stem}`))
		return words > 2 || (words === 2 && !item && !TWO_WORD_LABELS.includes(label)) || !named
			? label
			: undefined
	}
	// The accessible name falls back to the title, so a title alone names nothing apart from itself.
	// A live Bootstrap tooltip holds its host's title in `data-bs-original-title`.
	const titled =
		(control.getAttribute('data-bs-original-title') ?? control.title) === name &&
		(control.hasAttribute('aria-label') ||
			control.hasAttribute('aria-labelledby') ||
			control.querySelector('.visually-hidden') !== null)
	const row = control.closest('li, tr')
	const toolbar = control.closest('[role="toolbar"][aria-label]')
	const object = new Set(
		[
			...(row === null ? [] : collectTextNodes(row))
				.filter((node) => !control.contains(node))
				.flatMap((node) => (node.textContent ?? '').split(/\s+/u)),
			...(toolbar?.getAttribute('aria-label')?.split(/\s+/u) ?? []),
		].map((word) => word.toLowerCase()),
	)
	const own = name.split(' ').filter((word) => !object.has(word.replace(/,$/u, '').toLowerCase()))
	const [setting, chosen, ...extra] = choice ? name.split(': ') : []
	const chosenWords = chosen === undefined || chosen === '' ? 0 : chosen.split(' ').length
	const concise = choice
		? extra.length === 0 &&
			setting !== undefined &&
			setting.split(' ').length === 1 &&
			(chosenWords === 1 || (chosenWords === 2 && TWO_WORD_LABELS.includes(chosen ?? '')))
		: own.length <= 2
	const admitted =
		glyph === null ||
		// A link is draggable by default, so the attribute is read, never the property.
		(control.getAttribute('draggable') === 'true' &&
			glyph.classList.contains('bi-grip-vertical')) ||
		LABEL_GLYPHS.some((icon) => glyph.classList.contains(`bi-${icon}`))
	return titled && concise && admitted ? undefined : name
}

/**
 * Reads each command control whose label departs from the label rule.
 * @param root - Holds the controls.
 * @returns One finding for each `button`, `a.btn`, button-type `input`, and `dropdown-item` that departs from the rule at any width its display utilities show it:
 *
 * - It shows more than two words, or it is a button that shows two words absent from `TWO_WORD_LABELS`.
 * - It shows a word, and its accessible name starts with another.
 * - It shows no word, and its icon is absent from `LABEL_GLYPHS`. A control that draws Bootstrap's own mark, such as a caret or a toggler, holds no icon, and the grip of a `draggable` handle marks what a person drags and no command.
 * - It shows no word, and its accessible name holds more than two words. The words of the `li` or `tr` that holds the control name its object and do not count, so `Move Review orders up` in the Review orders row reads as two.
 * - It shows no word and has no accessible name apart from its `title`, or its `title`, or the `data-bs-original-title` a live tooltip holds in its place, is absent or differs from that name.
 *
 * A finding reads as the id of the nearest `section` or `article`, a colon, and the label at the narrowest width that departs, or the accessible name where the control shows no word. A label counts the words a person sees at that width: text in `visually-hidden`, `kbd`, `badge`, `avatar`, and spinner elements, in an inactive `tab-pane` (a `tab-pane` without `active`, or inside a direct-child `level` of a control carrying `aria-busy`, `aria-pressed`, or `aria-expanded`, every pane other than the first at rest or the second while any of those is true), and in an element a display utility hides there, is left out. A control no width shows, such as one script reveals, reads at every width. A control that names content has no finding: a tab, an option, an accordion header, a list row, a navigation or page link, the brand, the close button, and a `form-select` button, which shows its value.
 * @example
 * ```ts
 * const root = render('<div><section id="buttons"><button type="button">Save this draft</button></section></div>')
 * readLabelFindings(root) // ['buttons: Save this draft']
 * ```
 */
export function readLabelFindings(root: ParentNode): readonly string[] {
	const widths = DISPLAY_INFIXES.map((_, width) => width)
	return Array.from(
		root.querySelectorAll<HTMLElement>(
			'button, a.btn, input[type="submit"], input[type="button"], input[type="reset"], .dropdown-item',
		),
	)
		.filter(
			(control) =>
				!control.matches(
					'[role="tab"], [role="option"], .accordion-button, .list-group-item, .nav-link, .page-link, .navbar-brand, .btn-close, .form-select',
				),
		)
		.flatMap((control) => {
			const shown = widths.filter((width) => !matchesHiddenDisplay(control, width))
			const departures = (shown.length === 0 ? widths : shown).flatMap((width) => {
				const departure = readLabelDeparture(control, width)
				return departure === undefined ? [] : [departure]
			})
			const owner = control.closest('section[id], article[id]')?.id ?? 'shell'
			return departures.slice(0, 1).map((departure) => `${owner}: ${departure}`)
		})
}

/**
 * Reads the text the Settings slot over the fields shows.
 * @param root - Holds the mounted Settings section. Default: the document.
 * @returns The active pane's text with its whitespace collapsed, or an empty string when no pane is active.
 * @example
 * ```ts
 * readSettingsSlot() // 'Changes could not be saved on this device. Your draft is unchanged. Retry'
 * ```
 */
export function readSettingsSlot(root: ParentNode = document): string {
	const pane = root.querySelector('[data-settings-slot] > .active')
	return pane === null ? '' : pane.textContent.replaceAll(/\s+/gu, ' ').trim()
}

/** Builds a connected marked intake with a real native file input. */
export function renderIntakeFixture(root: Document = document): {
	readonly host: HTMLDivElement
	readonly input: HTMLInputElement
} {
	const host = root.createElement('div')
	const input = root.createElement('input')
	input.type = 'file'
	input.id = `intake-${crypto.randomUUID()}`
	host.setAttribute('data-vn-intake', input.id)
	host.append(input)
	root.body.append(host)
	return Object.freeze({ host, input })
}

/**
 * Builds a connected native form around an intake host marked for a retained selection.
 * @param multiple - Whether the native input carries `multiple`.
 * @returns The form, the host carrying both markers, its named file input, and its empty `ul[data-vn-files]`.
 */
export function renderAttachFixture(multiple = true): {
	readonly form: HTMLFormElement
	readonly host: HTMLDivElement
	readonly input: HTMLInputElement
	readonly list: HTMLUListElement
} {
	const form = document.createElement('form')
	const { host, input } = renderIntakeFixture()
	const list = document.createElement('ul')
	input.name = 'attachments'
	input.multiple = multiple
	host.setAttribute('data-vn-attach', '')
	list.setAttribute('data-vn-files', '')
	list.className = 'list-group'
	host.append(list)
	form.append(host)
	document.body.append(form)
	return Object.freeze({ form, host, input, list })
}

/** Assigns real DataTransfer files and dispatches a fixture change without claiming chooser activation. */
export function dispatchIntakeSelection(input: HTMLInputElement, files: readonly File[]): void {
	const transfer = new DataTransfer()
	for (const file of files) transfer.items.add(file)
	input.files = transfer.files
	input.dispatchEvent(new Event('change', { bubbles: true }))
}

/** Delivers real File references through a constructed drop handler fixture, without claiming OS drag.
 * @param host - Connected intake host.
 * @param files - Borrowed payload references.
 */
export function dispatchFilesDrop(host: HTMLElement, files: readonly File[]): void {
	const transfer = new DataTransfer()
	for (const file of files) transfer.items.add(file)
	host.dispatchEvent(
		new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer }),
	)
}

/**
 * Builds a stand-in for a dropped folder's entry, which lists its members in one part.
 * @param name - Folder name.
 * @param members - Entries the folder lists.
 * @returns The directory entry, whose readers each list the members and then the empty end part.
 */
export function buildFolderEntry(name: string, members: readonly unknown[]) {
	return {
		name,
		isFile: false,
		isDirectory: true,
		createReader: () => {
			const parts = [members, []].values()
			return {
				readEntries: (resolve: (part: readonly unknown[]) => void) =>
					resolve(parts.next().value ?? []),
			}
		},
	}
}

/**
 * Drops a folder whose nested folder lists more files than a fixture can write to a disk.
 * @param host - Connected intake host.
 * @param count - Files the nested folder lists, each the same empty File.
 * @returns The dispatched drop event, whose transfer stands in for the browser's own.
 */
export function dispatchFolderDrop(host: HTMLElement, count: number): DragEvent {
	const file = new File([], 'manifest.txt')
	const folder = buildFolderEntry('manifests', [
		buildFolderEntry(
			'archive',
			Array.from({ length: count }, () => ({
				name: file.name,
				isFile: true,
				isDirectory: false,
				file: (resolve: (file: File) => void) => resolve(file),
			})),
		),
	])
	const event = new DragEvent('drop', { bubbles: true, cancelable: true })
	Object.defineProperty(event, 'dataTransfer', {
		value: {
			types: ['Files'],
			files: [],
			items: [{ kind: 'file', getAsFile: () => file, webkitGetAsEntry: () => folder }],
		},
	})
	host.dispatchEvent(event)
	return event
}

/** Builds explicit connected pane anatomy with the contracted physical flex geometry. */
export function renderSplitterFixture(vertical = false): {
	readonly host: HTMLDivElement
	readonly primary: HTMLDivElement
	readonly separator: HTMLDivElement
	readonly secondary: HTMLDivElement
} {
	const host = document.createElement('div')
	const primary = document.createElement('div')
	const separator = document.createElement('div')
	const secondary = document.createElement('div')
	host.setAttribute('data-vn-splitter', '')
	host.style.cssText = `display:flex;flex-direction:${vertical ? 'column' : 'row'};width:600px;height:300px;gap:12px`
	primary.id = `pane-${crypto.randomUUID()}`
	primary.setAttribute('data-vn-pane', 'primary')
	secondary.setAttribute('data-vn-pane', 'secondary')
	primary.style.cssText = 'flex-basis:0;flex-grow:var(--vn-splitter-size);min-width:0;min-height:0'
	secondary.style.cssText =
		'flex-basis:0;flex-grow:calc(100 - var(--vn-splitter-size));min-width:0;min-height:0'
	separator.setAttribute('data-vn-separator', '')
	separator.setAttribute('aria-label', 'Primary pane size')
	separator.style.cssText = 'flex:0 0 24px;touch-action:none'
	host.append(primary, separator, secondary)
	document.body.append(host)
	return Object.freeze({ host, primary, separator, secondary })
}

/**
 * Builds a connected four-column Bootstrap table whose first three header cells end in named
 * separators and whose one row wraps in every column. The source projects load no Veneer sheet, so
 * the separator geometry the styles sheet contracts is written inline: a 24 px hit area centered on
 * each column edge.
 * @returns The 640 px host, the table, its header cells, and its separators in column order.
 */
export function renderResizerFixture(): {
	readonly host: HTMLDivElement
	readonly table: HTMLTableElement
	readonly cells: readonly HTMLTableCellElement[]
	readonly separators: readonly HTMLElement[]
} {
	const host = document.createElement('div')
	host.style.cssText = 'width:640px'
	const table = document.createElement('table')
	table.className = 'table mb-0'
	table.setAttribute('data-vn-resizer', '')
	const head = table.createTHead().insertRow()
	const separators: HTMLElement[] = []
	for (const [index, label] of ['Shipment', 'Destination', 'Carrier', 'Notes'].entries()) {
		const cell = document.createElement('th')
		cell.scope = 'col'
		cell.style.position = 'relative'
		cell.append(label)
		if (index < 3) {
			const separator = document.createElement('span')
			separator.setAttribute('data-vn-separator', '')
			separator.setAttribute('aria-label', `${label} column width`)
			separator.style.cssText =
				'position:absolute;inset-block:0;inset-inline-end:-12px;z-index:1;width:24px;touch-action:none'
			cell.append(separator)
			separators.push(separator)
		}
		head.append(cell)
	}
	// Every value wraps and the row's one-line widths exceed the host, so every column holds width
	// above its content minimum.
	const row = table.createTBody().insertRow()
	for (const text of [
		'Harbor crane inspection',
		'Gdańsk outer harbor',
		'Baltic Cargo Lines',
		'Inspect the hoist cable before the crane lifts the container onto the deck.',
	])
		row.insertCell().textContent = text
	host.append(table)
	document.body.append(host)
	return Object.freeze({
		host,
		table,
		cells: Object.freeze(Array.from(head.cells)),
		separators: Object.freeze(separators),
	})
}
/**
 * Records and prevents only reported errors carrying one machine-readable code, leaving other errors visible.
 * @param code - The `code` an expected error carries.
 * @param record - Receives each matching error event.
 * @returns A window `error` listener to register in the capture phase.
 */
export function createCodeErrorListener(
	code: string,
	record: (event: ErrorEvent) => void,
): (event: ErrorEvent) => void {
	return (event) => {
		if (!isObject(event.error) || Reflect.get(event.error, 'code') !== code) return
		event.preventDefault()
		event.stopImmediatePropagation()
		record(event)
	}
}

/** Records and prevents only an expected native listener exception, leaving unrelated errors visible. */
export function createEngineErrorListener(
	error: unknown,
	record: (event: ErrorEvent) => void,
): (event: ErrorEvent) => void {
	return (event) => {
		if (event.error !== error) return
		event.preventDefault()
		event.stopImmediatePropagation()
		record(event)
	}
}

/**
 * Creates a listener that prevents and records every reported error it receives.
 * @param record - Receives each error event after its default is prevented.
 * @returns A window `error` listener to register in the capture phase.
 */
export function createErrorListener(
	record: (event: ErrorEvent) => void,
): (event: ErrorEvent) => void {
	return (event) => {
		event.preventDefault()
		event.stopImmediatePropagation()
		record(event)
	}
}

/**
 * Records a realm's reported errors until disposed and keeps each from the runner's unhandled-error report.
 * @param realm - The window whose `error` events to record.
 * @param record - Receives each error event.
 * @returns A disposer that removes the listener through `removeEventListener`.
 * @remarks Dispose through the returned function, never through an `AbortSignal` option. The browser runner counts a user `error` listener until `removeEventListener` runs, and while that count is above zero it logs a later uncaught error instead of failing the test.
 * @example
 * const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
 * try { ... } finally { stop() }
 */
export function recordWindowErrors(realm: Window, record: (event: ErrorEvent) => void): () => void {
	const listener = createErrorListener(record)
	realm.addEventListener('error', listener, true)
	return () => realm.removeEventListener('error', listener, true)
}

/** Lists the ports the listbox fixture offers in author order, with the sea that groups each one. */
export const LISTBOX_PORTS = Object.freeze([
	Object.freeze({ label: 'Gdańsk', value: 'gdansk', sea: 'Baltic' }),
	Object.freeze({ label: 'Gdynia', value: 'gdynia', sea: 'Baltic' }),
	Object.freeze({ label: 'Szczecin', value: 'szczecin', sea: 'Baltic' }),
	Object.freeze({ label: 'Świnoujście', value: 'swinoujscie', sea: 'Baltic' }),
	Object.freeze({ label: 'Klaipėda', value: 'klaipeda', sea: 'Baltic' }),
	Object.freeze({ label: 'Rīga', value: 'riga', sea: 'Baltic' }),
	Object.freeze({ label: 'Tallinn', value: 'tallinn', sea: 'Baltic' }),
	Object.freeze({ label: 'Kiel', value: 'kiel', sea: 'Baltic' }),
	Object.freeze({ label: 'Göteborg', value: 'goteborg', sea: 'North Sea' }),
	Object.freeze({ label: 'Århus', value: 'arhus', sea: 'North Sea' }),
	Object.freeze({ label: 'Aalborg', value: 'aalborg', sea: 'North Sea' }),
	Object.freeze({ label: 'Hamburg', value: 'hamburg', sea: 'North Sea' }),
	Object.freeze({ label: 'Bremerhaven', value: 'bremerhaven', sea: 'North Sea' }),
	Object.freeze({ label: 'Rotterdam', value: 'rotterdam', sea: 'North Sea' }),
	Object.freeze({ label: 'Antwerp', value: 'antwerp', sea: 'North Sea' }),
	Object.freeze({ label: 'Felixstowe', value: 'felixstowe', sea: 'North Sea' }),
])

/**
 * Renders one `dropdown-item` option per port, carrying the port's value and showing its label.
 * @param ports - Ports in author order.
 * @returns The option markup.
 */
export function renderListboxOptions(
	ports: ReadonlyArray<{ readonly label: string; readonly value: string }>,
): string {
	return ports
		.map(
			(port) =>
				`<div role="option" class="dropdown-item" data-vn-value="${port.value}">${port.label}</div>`,
		)
		.join('')
}

/** Configures the listbox fixture's container, host marker, frame, groups, and empty row. */
export interface ListboxFixtureOptions {
	/** If `true`, a native form wraps the field; if `false`, a plain container does. Default: false. */
	readonly form?: boolean
	/** If `true`, the frame is a manual popover; if `false`, it is an in-flow list. Default: true. */
	readonly popup?: boolean
	/** If `true`, options sit in one labelled group per sea; if `false`, the list is flat. Default: false. */
	readonly groups?: boolean
	/** If `true`, the frame carries a `No matching ports` empty row beside the listbox. Default: false. */
	readonly empty?: boolean
	/** Lists the hidden state rows the frame carries beside the listbox; the `failed` row holds a Retry button. Default: none. */
	readonly rows?: ReadonlyArray<keyof typeof LISTBOX_ROWS>
	/** Names the host attribute. Default: `data-vn-autocomplete`. */
	readonly marker?: string
}

/** Holds the wording of each state row the listbox fixture renders. */
export const LISTBOX_ROWS = Object.freeze({
	slow: 'Loading ports',
	failed: 'The port search failed. <button type="button">Retry</button>',
	short: 'Type two or more letters.',
})

/** Carries the connected listbox fixture and its parts. */
export interface ListboxFixture {
	readonly root: HTMLElement
	readonly host: HTMLElement
	readonly input: HTMLInputElement
	readonly frame: HTMLElement
	readonly listbox: HTMLElement
	readonly empty: HTMLElement | undefined
	readonly options: readonly HTMLElement[]
}

/**
 * Renders a connected port field over `LISTBOX_PORTS`, with a `dropdown-menu` frame and `dropdown-item` options.
 * @param options - Container, frame, grouping, empty row, and host marker.
 * @returns The fixture's parts; the caller removes `root`.
 */
export function renderListboxFixture(options: ListboxFixtureOptions = {}): ListboxFixture {
	const key = crypto.randomUUID()
	const list = options.groups
		? [...new Set(LISTBOX_PORTS.map(({ sea }) => sea))]
				.map(
					(sea, index) =>
						`<div role="group" aria-labelledby="sea-${key}-${index}"><div role="presentation" id="sea-${key}-${index}" class="dropdown-header">${sea}</div>${renderListboxOptions(LISTBOX_PORTS.filter((port) => port.sea === sea))}</div>`,
				)
				.join('')
		: renderListboxOptions(LISTBOX_PORTS)
	const root = document.createElement(options.form === true ? 'form' : 'div')
	const rows = (options.rows ?? [])
		.map(
			(row) => `<p class="dropdown-item-text mb-0" data-vn-${row} hidden>${LISTBOX_ROWS[row]}</p>`,
		)
		.join('')
	root.innerHTML = `<label class="form-label" for="port-${key}">Destination port</label><div ${options.marker ?? 'data-vn-autocomplete'}><input class="form-control" id="port-${key}" name="port" type="text" autocomplete="off"><div class="dropdown-menu"${options.popup === false ? '' : ' popover="manual"'}><div role="listbox" aria-label="Ports">${list}</div>${options.empty === true ? '<p class="dropdown-item-text mb-0" data-vn-empty>No matching ports</p>' : ''}${rows}</div></div>`
	document.body.append(root)
	const input = requireValue(root.querySelector<HTMLInputElement>('input'))
	return Object.freeze({
		root,
		host: requireValue(input.parentElement),
		input,
		frame: requireValue(root.querySelector<HTMLElement>('.dropdown-menu')),
		listbox: requireValue(root.querySelector<HTMLElement>('[role="listbox"]')),
		empty: root.querySelector<HTMLElement>('[data-vn-empty]') ?? undefined,
		options: Object.freeze(Array.from(root.querySelectorAll<HTMLElement>('[role="option"]'))),
	})
}

/** Renders a native recipient select beside a token editor and authored suggestions.
 * @returns The connected form and its token anatomy.
 */
export function renderTagsFixture() {
	const root = document.createElement('form')
	const id = `recipients-${crypto.randomUUID()}`
	root.innerHTML = `<label for="${id}">Recipients</label><div data-vn-tagger><select id="${id}" name="recipients" multiple required autocomplete="off"><option value="desk@example.test" selected>Harbor desk</option></select><div class="form-control tags"><ul class="d-flex flex-wrap gap-1 list-unstyled m-0" data-vn-tokens aria-label="Recipients"></ul><input class="tags-input" autocomplete="off" type="text"></div><div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Contacts"><div role="option" class="dropdown-item" data-vn-value="ops@example.test">Operations</div><div role="option" class="dropdown-item" data-vn-value="crew@example.test">Crew</div></div><p data-vn-empty class="dropdown-item-text mb-0">No matching contacts</p></div></div><button type="submit">Send</button><button type="reset">Reset</button>`
	document.body.append(root)
	return Object.freeze({
		root,
		host: requireValue(root.querySelector<HTMLElement>('[data-vn-tagger]')),
		control: requireValue(root.querySelector('select')),
		input: requireValue(root.querySelector('input')),
		frame: requireValue(root.querySelector<HTMLElement>('[popover]')),
	})
}

/** Renders a shipment-status token field over a listbox of four statuses, an author-hidden Delivered, and an `aria-disabled` Held.
 * @param options - `strict` marks the host with `data-vn-strict`, `group` adds an author-hidden Closed group holding Cancelled, and `held` authors one selected native option per value.
 * @returns The connected form, its token anatomy, and the option that carries a value.
 */
export function renderStatusFixture(
	options: {
		readonly strict?: boolean
		readonly group?: boolean
		readonly held?: readonly string[]
	} = {},
) {
	const root = document.createElement('form')
	const id = `statuses-${crypto.randomUUID()}`
	const statuses = STATUS_OPTIONS.map(
		({ value, label }) =>
			`<div role="option" class="dropdown-item" data-vn-value="${value}">${label}</div>`,
	).join('')
	const closed = options.group
		? '<div role="group" aria-label="Closed" hidden><div role="option" class="dropdown-item" data-vn-value="cancelled">Cancelled</div></div>'
		: ''
	const held = (options.held ?? [])
		.map((value) => `<option value="${value}" selected>${value}</option>`)
		.join('')
	root.innerHTML = `<label for="${id}">Statuses</label><div data-vn-tagger${options.strict ? ' data-vn-strict' : ''}><select id="${id}" name="status" multiple autocomplete="off">${held}</select><div class="form-control tags"><ul class="d-flex flex-wrap gap-1 list-unstyled m-0" data-vn-tokens aria-label="Statuses"></ul><input class="tags-input" autocomplete="off" type="text"></div><div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Shipment statuses">${statuses}<div role="option" class="dropdown-item" data-vn-value="delivered" hidden>Delivered</div><div role="option" class="dropdown-item" data-vn-value="held" aria-disabled="true">Held</div>${closed}</div><p data-vn-empty class="dropdown-item-text mb-0">No matching statuses left</p></div></div><button type="submit">Filter</button>`
	document.body.append(root)
	const listbox = requireValue(root.querySelector<HTMLElement>('[role="listbox"]'))
	return Object.freeze({
		root,
		host: requireValue(root.querySelector<HTMLElement>('[data-vn-tagger]')),
		control: requireValue(root.querySelector('select')),
		input: requireValue(root.querySelector('input')),
		frame: requireValue(root.querySelector<HTMLElement>('[popover]')),
		listbox,
		empty: requireValue(root.querySelector<HTMLElement>('[data-vn-empty]')),
		option: (value: string) =>
			requireValue(listbox.querySelector<HTMLElement>(`[data-vn-value="${value}"]`)),
	})
}

/** Lists the statuses `renderStatusFixture` offers, in authored order. */
export const STATUS_OPTIONS: ReadonlyArray<{ readonly value: string; readonly label: string }> =
	Object.freeze([
		Object.freeze({ value: 'booked', label: 'Booked' }),
		Object.freeze({ value: 'transit', label: 'In transit' }),
		Object.freeze({ value: 'customs', label: 'Customs' }),
		Object.freeze({ value: 'delayed', label: 'Delayed' }),
	])

/**
 * Reads the text of each listbox option the browser paints, in DOM order.
 * @param listbox - Listbox element.
 * @returns The painted options' collapsed text; none while the popup is closed.
 */
export function readPaintedOptions(listbox: Element): readonly string[] {
	return Array.from(listbox.querySelectorAll<HTMLElement>('[role="option"]'))
		.filter((option) => option.checkVisibility())
		.map((option) => option.textContent.replace(/\s+/gu, ' ').trim())
}

/** Lists the sources of a token field's `strict` leaf with the rule each row resolves to: `plugin` boots the host through the scope plugin with those options, `markup` adds `data-vn-strict`, `factory` then calls the factory with those options, and `bare` calls it with none. */
export const TAGGER_STRICT_SOURCES: ReadonlyArray<{
	readonly name: string
	readonly plugin?: VeneerTaggerOptions
	readonly markup: boolean
	readonly factory?: VeneerTaggerOptions
	readonly bare?: boolean
	readonly strict: boolean
}> = Object.freeze([
	{ name: 'the default', markup: false, factory: {}, strict: false },
	{ name: 'a factory option', markup: false, factory: { strict: true }, strict: true },
	{ name: 'the markup under a factory', markup: true, factory: {}, strict: true },
	{
		name: 'a factory option over the markup',
		markup: true,
		factory: { strict: false },
		strict: false,
	},
	{ name: 'a plugin option', plugin: { strict: true }, markup: false, strict: true },
	{
		name: 'the markup over a plugin option',
		plugin: { strict: false },
		markup: true,
		strict: true,
	},
	{
		name: 'a factory rebuild without the plugin option',
		plugin: { strict: true },
		markup: false,
		factory: { limit: 9 },
		strict: false,
	},
	{
		name: 'a bare factory call on a booted host',
		plugin: { strict: true },
		markup: false,
		bare: true,
		strict: true,
	},
])

/** Lists the refusals a strict token field limited to one tag, holding the unlisted `desk`, words for each token, in the order the engine tests them. */
export const TAGGER_REFUSAL_ORDER: ReadonlyArray<{
	readonly token: string
	readonly sentence: string
}> = Object.freeze([
	{ token: 'desk', sentence: 'desk is already added.' },
	{ token: 'docked', sentence: 'docked is not in the list.' },
	{ token: 'Booked', sentence: 'A maximum of 1 tags is allowed.' },
])

/**
 * Mounts a flat folder tree with nested branches and a lazy archive.
 * @returns The host and its authored direct rows.
 */
export function renderTreeFixture(): {
	readonly host: HTMLElement
	readonly nodes: readonly HTMLElement[]
} {
	const host = document.createElement('div')
	host.className = 'list-group'
	host.setAttribute('role', 'tree')
	host.setAttribute('aria-label', 'Folders')
	host.setAttribute('data-vn-tree', '')
	host.innerHTML =
		'<div class="list-group-item" role="treeitem" aria-level="1" aria-expanded="false">Projects</div><div class="list-group-item" role="treeitem" aria-level="2" aria-expanded="false">Baltic</div><a class="list-group-item list-group-item-action" role="treeitem" aria-level="3" href="#tree-contract">Brief</a><div class="list-group-item" role="treeitem" aria-level="2">Reports</div><div class="list-group-item" role="treeitem" aria-level="1" aria-expanded="false">Ports</div><div class="list-group-item" role="treeitem" aria-level="2">Gdańsk</div><div class="list-group-item" role="treeitem" aria-level="1" data-vn-lazy aria-expanded="false">Archive</div>'
	document.body.append(host)
	return Object.freeze({
		host,
		nodes: Object.freeze(Array.from(host.querySelectorAll<HTMLElement>('[role="treeitem"]'))),
	})
}

/**
 * Reads the text of each listbox option a selector matches, in DOM order.
 * @param listbox - Listbox element.
 * @param selector - Selector each `[role="option"]` must also match. Default: options without `hidden`.
 * @returns The matching options' text.
 */
export function readListboxOptions(
	listbox: Element,
	selector = ':not([hidden])',
): readonly string[] {
	return Array.from(listbox.querySelectorAll(`[role="option"]${selector}`), ({ textContent }) =>
		String(textContent),
	)
}

/**
 * Reads a listbox fixture's open state from each place the engine writes it.
 * @param fixture - Rendered listbox fixture.
 * @returns Whether the frame is an open popover, the input's `aria-expanded`, and whether the host carries `data-vn-shown`.
 */
export function readListboxState(fixture: ListboxFixture): readonly unknown[] {
	return [
		fixture.frame.matches(':popover-open'),
		fixture.input.getAttribute('aria-expanded'),
		fixture.host.hasAttribute('data-vn-shown'),
	]
}

/**
 * Reads the text each range of a registered custom highlight covers, sorted.
 * @param name - Highlight registry name.
 * @returns The covered text of every range, or an empty list when the name is unregistered.
 */
export function readHighlightText(name: string): readonly string[] {
	return Array.from(CSS.highlights.get(name) ?? [], (range) => String(range)).sort()
}

/**
 * Lists the palette fixture's options in author order with the group and the dispatch path of each:
 * a link to a fixture section, a `--copy` invoker button, a plain option a page listener serves, or
 * a plain option that carries `aria-disabled="true"`.
 */
export const PALETTE_ACTIONS = Object.freeze([
	Object.freeze({ label: 'Board', slug: 'board', group: 'Sections', path: 'link' }),
	Object.freeze({ label: 'Files', slug: 'files', group: 'Sections', path: 'link' }),
	Object.freeze({ label: 'Records', slug: 'records', group: 'Sections', path: 'link' }),
	Object.freeze({ label: 'Copy the reference', slug: 'copy', group: 'Actions', path: 'command' }),
	Object.freeze({ label: 'Notify the desk', slug: 'notify', group: 'Actions', path: 'listener' }),
	Object.freeze({ label: 'Print the manifest', slug: 'print', group: 'Actions', path: 'listener' }),
	Object.freeze({
		label: 'Refresh the rates',
		slug: 'refresh',
		group: 'Actions',
		path: 'listener',
	}),
	Object.freeze({ label: 'Archive the run', slug: 'archive', group: 'Actions', path: 'disabled' }),
] as const)

/** Configures the palette fixture's recent group, empty row, modal fade, and frame. */
export interface PaletteFixtureOptions {
	/** If `true`, the listbox opens with a `[data-vn-recent]` group. Default: true. */
	readonly recent?: boolean
	/** If `true`, the frame carries a `No matching actions` empty row. Default: true. */
	readonly empty?: boolean
	/** If `true`, the modal host carries Bootstrap's `fade` class. Default: false. */
	readonly fade?: boolean
	/** If `true`, the frame is a manual popover, which the palette refuses. Default: false. */
	readonly popup?: boolean
}

/** Carries the connected palette fixture and its parts. */
export interface PaletteFixture {
	readonly root: HTMLElement
	/** Names the `data-bs-toggle="modal"` button that opens the palette through the data API. */
	readonly opener: HTMLButtonElement
	readonly host: HTMLElement
	readonly input: HTMLInputElement
	readonly frame: HTMLElement
	readonly listbox: HTMLElement
	readonly recent: HTMLElement | undefined
	readonly empty: HTMLElement | undefined
	/** Lists the authored options in `PALETTE_ACTIONS` order. */
	readonly options: readonly HTMLElement[]
	/** Names the element the `--copy` option's `commandfor` names. */
	readonly reference: HTMLElement
	/** Resolves the fixture section a link option's slug names. */
	section(slug: string): HTMLElement
}

/**
 * Renders a connected command palette over `PALETTE_ACTIONS`: an opener, a modal host without
 * `fade` holding the search input in its header and a static `dropdown-menu` frame in its body, and
 * the sections and reference the options reach.
 * @param options - Recent group, empty row, fade, and frame.
 * @returns The fixture's parts; the caller removes `root`.
 */
export function renderPaletteFixture(options: PaletteFixtureOptions = {}): PaletteFixture {
	const key = `palette-${crypto.randomUUID()}`
	const groups = [...new Set(PALETTE_ACTIONS.map(({ group }) => group))]
		.map((group, index) => {
			const items = PALETTE_ACTIONS.filter((action) => action.group === group)
				.map(({ label, slug, path }) =>
					path === 'link'
						? `<a role="option" id="${key}-option-${slug}" class="dropdown-item" href="#${key}-${slug}">${label}</a>`
						: path === 'command'
							? `<button role="option" id="${key}-option-${slug}" type="button" class="dropdown-item" command="--copy" commandfor="${key}-reference">${label}</button>`
							: `<div role="option" id="${key}-option-${slug}" class="dropdown-item"${path === 'disabled' ? ' aria-disabled="true"' : ''} data-vn-value="${slug}">${label}</div>`,
				)
				.join('')
			return `<div role="group" aria-labelledby="${key}-group-${index}"><div role="presentation" id="${key}-group-${index}" class="small text-uppercase fw-semibold font-monospace text-body-secondary px-3 pt-2 pb-1">${group}</div>${items}</div>`
		})
		.join('')
	const recent =
		options.recent === false
			? ''
			: `<div role="group" aria-labelledby="${key}-recent" data-vn-recent><div role="presentation" id="${key}-recent" class="small text-uppercase fw-semibold font-monospace text-body-secondary px-3 pt-2 pb-1">Recent</div></div>`
	const sections = PALETTE_ACTIONS.filter(({ path }) => path === 'link')
		.map(
			({ label, slug }) =>
				`<section id="${key}-${slug}" tabindex="-1" aria-label="${label}"><h2>${label}</h2></section>`,
		)
		.join('')
	const root = document.createElement('div')
	root.innerHTML = `<button type="button" class="btn btn-outline-dark" data-bs-toggle="modal" data-bs-target="#${key}">Actions</button><code id="${key}-reference">REF-2041</code>${sections}<div class="modal${options.fade === true ? ' fade' : ''}" id="${key}" tabindex="-1" aria-labelledby="${key}-title" data-vn-palette><div class="modal-dialog modal-dialog-scrollable"><div class="modal-content"><div class="modal-header gap-2"><h2 class="visually-hidden" id="${key}-title">Actions</h2><input class="form-control" type="text" aria-labelledby="${key}-title" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="go"><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div><div class="modal-body p-0"><div class="dropdown-menu position-static d-block w-100 border-0 rounded-0"${options.popup === true ? ' popover="manual"' : ''}><div role="listbox" aria-label="Actions">${recent}${groups}</div>${options.empty === false ? '' : '<p class="dropdown-item-text mb-0" data-vn-empty>No matching actions</p>'}</div></div></div></div></div>`
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-palette]'))
	const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
	return Object.freeze({
		root,
		opener: requireValue(root.querySelector<HTMLButtonElement>('[data-bs-toggle="modal"]')),
		host,
		input: requireValue(host.querySelector<HTMLInputElement>('input')),
		frame: requireValue(host.querySelector<HTMLElement>('.dropdown-menu')),
		listbox,
		recent: listbox.querySelector<HTMLElement>('[data-vn-recent]') ?? undefined,
		empty: host.querySelector<HTMLElement>('[data-vn-empty]') ?? undefined,
		options: Object.freeze(Array.from(listbox.querySelectorAll<HTMLElement>('[role="option"]'))),
		reference: requireValue(root.querySelector<HTMLElement>('code')),
		section: (slug: string) => requireValue(document.getElementById(`${key}-${slug}`)),
	})
}

/**
 * Renders one native `option` per port, carrying the port's value and showing its label.
 * @param ports - Ports in author order.
 * @param value - The value whose option carries `selected`. Default: none.
 * @returns The option markup.
 */
export function renderComboboxOptions(
	ports: ReadonlyArray<{ readonly label: string; readonly value: string }>,
	value?: string,
): string {
	return ports
		.map(
			(port) =>
				`<option value="${port.value}"${port.value === value ? ' selected' : ''}>${port.label}</option>`,
		)
		.join('')
}

/**
 * Creates the caller-owned form document a combobox fixture's form binds: a `port` select over `LISTBOX_PORTS` and a `note` text field.
 * @param port - The port field's `required` rule and default value. Default: optional with no default.
 * @returns The form document.
 */
export function createPortFormDocument(
	port: { readonly required?: boolean; readonly default?: string } = {},
): FormInterface {
	return createForm({
		fields: [
			{
				name: 'port',
				label: 'Destination port',
				control: 'select',
				choices: LISTBOX_PORTS.map(({ value, label }) => ({ value, label })),
				...(port.default === undefined ? {} : { default: port.default }),
				...(port.required === true ? { rule: { required: true } } : {}),
			},
			{ name: 'note', control: 'text' },
		],
	})
}

/** Configures the combobox fixture's container, select options, chosen value, and host marker. */
export interface ComboboxFixtureOptions {
	/** If `true`, a native form wraps the field and a following named note field; if `false`, a plain container does. Default: false. */
	readonly form?: boolean
	/** If `true`, the ports sit in one `optgroup` per sea; if `false`, the select is flat. Default: false. */
	readonly groups?: boolean
	/** If `true`, the select opens with a `Choose a port` option whose value is empty. Default: true. */
	readonly blank?: boolean
	/** If `true`, the select carries `required`. Default: false. */
	readonly required?: boolean
	/** Names the port the select's markup chooses with `selected`. Default: none. */
	readonly value?: string
	/** Names the host attribute. Default: `data-vn-combobox`. */
	readonly marker?: string
}

/** Carries the connected combobox fixture and its parts. */
export interface ComboboxFixture {
	readonly root: HTMLElement
	readonly label: HTMLLabelElement
	readonly host: HTMLElement
	readonly control: HTMLSelectElement
	readonly input: HTMLInputElement
	readonly frame: HTMLElement
	readonly listbox: HTMLElement
	readonly empty: HTMLElement
	/** Names the following field: a named text input inside the form, or a button in a plain container. */
	readonly next: HTMLElement
}

/**
 * Renders a connected port combobox over `LISTBOX_PORTS`: a label for a native select, the hidden
 * text input, and a `popover="manual"` frame with an empty listbox and a `No matching ports` row.
 * @param options - Container, select options, chosen value, and host marker.
 * @returns The fixture's parts; the caller removes `root`.
 */
export function renderComboboxFixture(options: ComboboxFixtureOptions = {}): ComboboxFixture {
	const key = `combobox-${crypto.randomUUID()}`
	const ports = options.groups
		? [...new Set(LISTBOX_PORTS.map(({ sea }) => sea))]
				.map(
					(sea) =>
						`<optgroup label="${sea}">${renderComboboxOptions(
							LISTBOX_PORTS.filter((port) => port.sea === sea),
							options.value,
						)}</optgroup>`,
				)
				.join('')
		: renderComboboxOptions(LISTBOX_PORTS, options.value)
	const blank = options.blank === false ? '' : '<option value="">Choose a port</option>'
	const next =
		options.form === true
			? `<input class="form-control" name="note" aria-label="Note">`
			: '<button type="button">Next field</button>'
	const root = document.createElement(options.form === true ? 'form' : 'div')
	root.innerHTML = `<label class="form-label" for="${key}">Destination port</label><div ${options.marker ?? 'data-vn-combobox'}><select class="form-select" id="${key}" name="port"${options.required === true ? ' required' : ''}>${blank}${ports}</select><input class="form-select" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" hidden><div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Ports"></div><p class="dropdown-item-text mb-0" data-vn-empty>No matching ports</p></div></div>${next}`
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('div'))
	return Object.freeze({
		root,
		label: requireValue(root.querySelector('label')),
		host,
		control: requireValue(host.querySelector('select')),
		input: requireValue(host.querySelector<HTMLInputElement>('input')),
		frame: requireValue(host.querySelector<HTMLElement>('[popover]')),
		listbox: requireValue(host.querySelector<HTMLElement>('[role="listbox"]')),
		empty: requireValue(host.querySelector<HTMLElement>('[data-vn-empty]')),
		next: requireValue(
			root.lastElementChild instanceof HTMLElement ? root.lastElementChild : undefined,
		),
	})
}

/**
 * Selects every frame whose height a capture's viewport change moves: Bootstrap's `vh-100`, each
 * Veneer `svh-KEY` height, and each Veneer `max-svh-KEY` cap.
 */
export const VIEWPORT_FRAMES: string = [
	CLASS_NAMES.bootstrap.utilities.vh['100'],
	...collectLeaves(CLASS_NAMES.veneer.utilities.svh).map(([, name]) => name),
	...collectLeaves(CLASS_NAMES.veneer.utilities.max.svh).map(([, name]) => name),
]
	.map((name) => `.${name}`)
	.join(', ')

/**
 * Creates a portfolio whose placements run the supplied scripts, for a proof that drives a capture
 * helper without writing an image.
 * @param place - The script that answers each `place`: it receives the state name and the framed
 * element, and returns the written path or `undefined`.
 * @param view - The script that answers each `view`: it receives the state name alone. Default:
 * `place`, called with no element.
 * @returns A portfolio that accepts every state name, lists no observation or placement, and
 * delegates `place` and `view`.
 * @example
 * ```ts
 * const portfolio = createCapturePortfolio(async () => undefined)
 * await placeShowcaseCapture(portfolio, 'any-state', true)
 * ```
 */
export function createCapturePortfolio(
	place: (state: string, element?: Element) => Promise<string | undefined>,
	view: (state: string) => Promise<string | undefined> = place,
): PortfolioInterface {
	return Object.freeze({
		variant: 'light-390',
		observed: Object.freeze([]),
		placements: Object.freeze([]),
		paths: Object.freeze([]),
		files: Object.freeze([]),
		place,
		view,
	})
}

/**
 * Describes the mounted page: the accessible tree of its main region and the forward Tab order
 * through it.
 * @returns The tree, then the focus order, as the text a journey's written artifact records.
 * @throws Thrown when no main region, or more than one, is rendered.
 * @example
 * ```ts
 * JOURNAL.record('observe', 'Dispatch page accessibility and focus order', describePage())
 * ```
 */
export function describePage(): string {
	const main = page.getByRole('main').element()
	return `${describeTree(main)}\n${describeFocus(main)}`
}

/**
 * Captures a showcase state while retaining the declared viewport's viewport-height frames.
 * @param portfolio - The existing registry and output owner.
 * @param state - The registered state reached by the journey.
 * @param capture - Whether this run writes images.
 * @param element - The ruled section target, omitted for a whole-page capture.
 * @param pointer - If `true`, the placement parks the real pointer; if `false`, it leaves the pointer
 * where the journey holds it, for a drag in flight. Default: `true`.
 * @returns The existing portfolio's written path, or undefined when disabled.
 * @throws Thrown when the portfolio refuses the state, as an unregistered name or a second placement
 * with capture on or off, and when the settle or the shot fails.
 * @remarks A capturing placement first settles the page through `settleCapture` and logs
 * `describeScrollRegions` of the framed subtree, so the journey's output records which regions
 * scroll and where they stand. A whole-page frame also shows every scroll region at its origin,
 * except the region that holds focus, and puts each offset back after the shot, so no state's
 * frame depends on how far an earlier step scrolled a pane. Only capture staging borrows the
 * styles. Every original attribute is restored,
 * including on rejection; the helper never changes the state the journey proves. Every rendered
 * `VIEWPORT_FRAMES` element holds its measured height through the shot, because the capture
 * restages the tester to the framed height and a viewport-relative height follows it. A breakpoint
 * height, such as `svh-lg-75`, holds only where the viewport is as wide as its breakpoint; under
 * that width the element keeps its natural height, as the page draws it. A `max-svh-KEY` region
 * holds its measured height the same way and has its cap lifted for the shot. A whole page
 * frames a transparent box laid over the document from its top at the page's height: the capture
 * re-aligns an element frame immediately before the shot, so the page top lands under the frame
 * whatever scroll the staging left, and the box's fixed height settles where the root element's
 * box grows with every staged pane. An element inside a clipping scroller has that scroller
 * opened for the shot, so the frame holds the element whole; the opened element then paints the
 * opaque surface it sits on, read before the staging, and rises above the in-flow content after it
 * when it is not positioned, so no later content shows through the frame. The framed element
 * clears the page's banner by the banner's height, and by nothing where the page has no banner.
 */
export async function placeShowcaseCapture(
	portfolio: PortfolioInterface,
	state: string,
	capture: boolean,
	element?: Element,
	pointer = true,
): Promise<string | undefined> {
	if (!capture) return portfolio.place(state, element)
	const applied = VIEWPORT_FRAMES.split(', ').filter((selector) => {
		const breakpoint = /^\.(?:max-)?svh-([a-z]+)-/u.exec(selector)?.[1]
		if (breakpoint === undefined) return true
		const minimum = readToken(document.documentElement, `--bs-breakpoint-${breakpoint}`)
		return matchMedia(`(min-width: ${minimum})`).matches
	})
	const caps = collectLeaves(CLASS_NAMES.veneer.utilities.max.svh).map(([, name]) => name)
	const frames = Array.from(document.querySelectorAll<HTMLElement>(applied.join(', ')))
		.filter((frame) => frame.getClientRects().length > 0)
		.map((frame) => ({ frame, height: frame.getBoundingClientRect().height }))
	const clips = (element === undefined ? [] : collectAncestors(element, document.documentElement))
		.filter((ancestor) => ancestor instanceof HTMLElement)
		.filter(
			(ancestor) =>
				ancestor.scrollHeight > ancestor.clientHeight + 1 &&
				['auto', 'scroll', 'hidden'].includes(readStyle(ancestor, 'overflow-y')),
		)
	const section = element instanceof HTMLElement ? element : undefined
	const surface =
		section !== undefined && clips.length > 0 ? readBackdrop(section, CANVAS_COLOR) : undefined
	const borrowed = [...frames.map(({ frame }) => frame), ...clips, ...(section ? [section] : [])]
	const styles = new Map(borrowed.map((owner) => [owner, owner.getAttribute('style')]))
	const sheet = element === undefined ? document.createElement('div') : undefined
	const regions = collectScrollRegions(element ?? document.documentElement)
	console.info(`capture ${state}\n${describeScrollRegions(regions)}`)
	const offsets =
		element === undefined
			? regions
					.filter((region) => !region.contains(document.activeElement))
					.map((region) => ({ region, left: region.scrollLeft, top: region.scrollTop }))
			: []
	const release = await settlePlacement({ ...COMPONENT_WAIT, pointer })
	try {
		for (const entry of frames) {
			entry.frame.style.setProperty('height', `${entry.height}px`, 'important')
			// A cap follows the restaged viewport and wins over a height, so the shot lifts it.
			if (caps.some((name) => entry.frame.classList.contains(name)))
				entry.frame.style.setProperty('max-height', 'none', 'important')
		}
		for (const clip of clips) clip.style.setProperty('overflow', 'visible', 'important')
		for (const { region } of offsets) region.scrollTo({ left: 0, top: 0, behavior: 'instant' })
		if (section !== undefined && surface !== undefined) {
			section.style.setProperty(
				'background-color',
				`rgb(${String(surface[0])} ${String(surface[1])} ${String(surface[2])})`,
			)
			if (readStyle(section, 'position') === 'static') {
				section.style.setProperty('position', 'relative')
				section.style.setProperty('z-index', '1')
			}
		}
		section?.style.setProperty(
			'scroll-margin-top',
			`${page.getByRole('banner').elements()[0]?.getBoundingClientRect().height ?? 0}px`,
		)
		if (section !== undefined) {
			// A crop is whole pixels: a fractional box would put the next row of the page into the frame.
			const box = section.getBoundingClientRect()
			for (const [property, size] of [
				['width', box.width],
				['height', box.height],
			] as const)
				if (!Number.isInteger(size)) {
					section.style.setProperty(property, `${String(Math.floor(size))}px`, 'important')
					section.style.setProperty('box-sizing', 'border-box', 'important')
				}
		}
		if (sheet !== undefined) {
			sheet.id = 'capture-page'
			sheet.setAttribute('aria-hidden', 'true')
			sheet.style.cssText = `position:absolute;top:0;left:0;width:100%;height:${String(document.documentElement.scrollHeight)}px;opacity:0;pointer-events:none`
			document.body.append(sheet)
		}
		return await portfolio.place(state, element ?? sheet)
	} finally {
		sheet?.remove()
		for (const { region, left, top } of offsets) region.scrollTo({ left, top, behavior: 'instant' })
		release()
		for (const [owner, style] of styles) {
			if (style === null) owner.removeAttribute('style')
			else owner.setAttribute('style', style)
		}
	}
}

/**
 * Captures the viewport a person has, at the scroll the journey reached.
 * @param portfolio - The existing registry and output owner.
 * @param state - The registered state reached by the journey.
 * @param capture - Whether this run writes images.
 * @returns The existing portfolio's written path, or undefined when disabled.
 * @throws Thrown when the portfolio refuses the state, as an unregistered name or a second
 * placement with capture on or off, and when the settle or the shot fails.
 * @remarks The frame is the portfolio's `view`, which shoots the declared viewport at the scroll the
 * journey reached, so the page keeps its scroll. A whole-page frame restages the tester at the
 * document's height and the page top: a scroll-driven mark, such as the Scrollspy entry that names
 * the section in view, then reads against that taller viewport and no longer names what a person
 * sees. A capturing placement settles the page through `settleCapture` and logs
 * `describeScrollRegions` of the document, and it leaves every scroll offset as the journey reached
 * it, because the frame pictures what the person sees.
 * @example
 * ```ts
 * await placeViewportCapture(PORTFOLIO, 'article-handover', CAPTURE)
 * ```
 */
export async function placeViewportCapture(
	portfolio: PortfolioInterface,
	state: string,
	capture: boolean,
): Promise<string | undefined> {
	if (!capture) return portfolio.view(state)
	console.info(
		`capture ${state}\n${describeScrollRegions(collectScrollRegions(document.documentElement))}`,
	)
	const release = await settlePlacement(COMPONENT_WAIT)
	try {
		return await portfolio.view(state)
	} finally {
		release()
	}
}

/** Holds the text a second writer saves over a contended Workspace save. */
export const CONTENDED_TEXT = 'Another writer saved this text first.'

/**
 * Builds the seeded session store a transport journey hands the showcase's Workspace screen, with a
 * second writer that replaces the saved text during the next save.
 * @returns The seeded workspace, armed for one contended save.
 * @remarks The Workspace package and the application load dynamically, as `buildShowcase` loads the
 * application, so a project that never builds the store loads neither. The second writer acts on the
 * next save alone, so the save after it stands. The store stays the caller's: the screen it is
 * handed to neither clears nor releases it.
 * @example
 * ```ts
 * const workspace = await buildContendedWorkspace()
 * await buildJourney(OWN, false, { documents: { workspace } })
 * ```
 */
export async function buildContendedWorkspace(): Promise<WorkspaceInterface> {
	const [{ createWorkspace }, { DOCUMENT_SEEDS }] = await Promise.all([
		import('@orkestrel/workspace'),
		import('@app/browser'),
	])
	const workspace = createWorkspace({ id: 'showcase-documents' })
	workspace.write(DOCUMENT_SEEDS)
	workspace.emitter.once('write', (file) => workspace.write(file.path, CONTENDED_TEXT))
	return workspace
}

/**
 * Finds the button of a day in a calendar.
 * @param host - The calendar host.
 * @param day - The day, as `YYYY-MM-DD`.
 * @returns The button whose `time` holds the day.
 * @throws Thrown when the month in view draws no such day.
 * @example
 * ```ts
 * findCalendarDay(host, '2027-03-03').click()
 * ```
 */
export function findCalendarDay(host: ParentNode, day: string): HTMLButtonElement {
	return requireValue(
		host.querySelector<HTMLButtonElement>(`table button:has(time[datetime="${day}"])`),
	)
}

/**
 * Reads the days a calendar draws, in the order of the grid.
 * @param host - The calendar host.
 * @param mark - A selector that keeps only the buttons it matches. Default: every day.
 * @returns The `datetime` of each day.
 * @example
 * ```ts
 * readCalendarDays(host, '.active') // ['2027-03-08', '2027-03-12']
 * ```
 */
export function readCalendarDays(host: ParentNode, mark = '*'): readonly string[] {
	return [...host.querySelectorAll('table button')]
		.filter((button) => button.matches(mark))
		.map((button) => button.querySelector('time')?.getAttribute('datetime') ?? '')
}

/**
 * Names the choice a calendar holds after a press in a fixture whose former choice is one day.
 * @param value - The choice, absent when none is.
 * @param day - The day pressed, absent for a call that names none.
 * @param former - The one day chosen before the press.
 * @returns `nothing`, `the day` pressed, `the former day`, `the range` between those two, or the ends
 * of any other choice.
 * @example
 * ```ts
 * nameCalendarValue({ start: '2027-03-08', end: '2027-03-10' }, '2027-03-08') // 'the range'
 * ```
 */
export function nameCalendarValue(
	value: VeneerCalendarRange | undefined,
	day: string | undefined,
	former = '2027-03-10',
): string {
	if (value === undefined) return 'nothing'
	const { start, end } = value
	if (start === day && end === day) return 'the day'
	if (start === former && end === former) return 'the former day'
	return [start, end].sort().join() === [day, former].sort().join()
		? 'the range'
		: `${start} to ${end}`
}

/**
 * Finds a step of a form in steps by its name.
 * @param form - The form that holds the step.
 * @param name - The `name` of the step's `fieldset`. Default: the first step that shows.
 * @returns The `fieldset` of the step.
 * @throws Thrown when the form holds no such step.
 * @example
 * ```ts
 * findWizardStep(form, 'pickup').hidden // true before the move to it
 * ```
 */
export function findWizardStep(form: HTMLFormElement, name?: string): HTMLFieldSetElement {
	return requireValue(
		form.querySelector<HTMLFieldSetElement>(
			name === undefined ? 'fieldset:not([hidden])' : `fieldset[name="${name}"]`,
		),
	)
}

/**
 * Finds the parts of the booking form that the wizard cases drive.
 * @param root - The subtree that holds the form.
 * @returns The form, its three steps in order, and the fields that a case answers or empties.
 * @throws Thrown when the subtree holds no such form.
 * @example
 * ```ts
 * findBookingParts(root).weight.value = '' // the check of the first step refuses it
 * ```
 */
export function findBookingParts(root: ParentNode): Readonly<{
	form: HTMLFormElement
	parcel: HTMLFieldSetElement
	pickup: HTMLFieldSetElement
	terms: HTMLFieldSetElement
	weight: HTMLInputElement
	morning: HTMLInputElement
	accepted: HTMLInputElement
}> {
	const form = requireValue(root.querySelector('form'))
	return {
		form,
		parcel: findWizardStep(form, 'parcel'),
		pickup: findWizardStep(form, 'pickup'),
		terms: findWizardStep(form, 'terms'),
		weight: findWizardField(form, 'weight'),
		morning: requireValue(form.querySelector<HTMLInputElement>('[value="morning"]')),
		accepted: findWizardField(form, 'accepted'),
	}
}

/**
 * Finds a field of a form by its name.
 * @param form - The form that holds the field.
 * @param name - The `name` of the field.
 * @returns The first `input` of that name.
 * @throws Thrown when the form holds no such field.
 * @example
 * ```ts
 * findWizardField(form, 'weight').value // '120'
 * ```
 */
export function findWizardField(form: HTMLFormElement, name: string): HTMLInputElement {
	return requireValue(form.querySelector<HTMLInputElement>(`input[name="${name}"]`))
}

/**
 * Finds a button of the step that shows by the name a person hears.
 * @param form - The form in steps.
 * @param name - The `aria-label` of the button, or its text where it has none.
 * @returns The button of that name.
 * @throws Thrown when the step that shows holds no such button.
 * @example
 * ```ts
 * findWizardButton(form, 'Next').click()
 * ```
 */
export function findWizardButton(form: HTMLFormElement, name: string): HTMLButtonElement {
	return requireValue(
		[...findWizardStep(form).querySelectorAll('button')].find(
			(button) => (button.ariaLabel ?? button.innerText) === name,
		),
	)
}

/**
 * Reads what a person meets in a form in steps.
 * @param form - The form in steps.
 * @returns The names of the steps that show, the text of the status line, the position of the current
 * marker, and the text of each marker whose button takes a press.
 * @example
 * ```ts
 * readWizard(form) // { shown: ['pickup'], line: 'Step 2 of 3: Pickup', current: 1, open: ['Parcel Completed'] }
 * ```
 */
export function readWizard(form: HTMLFormElement): Readonly<{
	shown: readonly string[]
	line: string | undefined
	current: number
	open: readonly string[]
}> {
	const markers = [...form.querySelectorAll('li')]
	return {
		shown: [...form.querySelectorAll('fieldset')]
			.filter((step) => !step.hidden)
			.map(({ name }) => name),
		line: form.querySelector('[role="status"]')?.textContent,
		current: markers.findIndex((marker) => marker.getAttribute('aria-current') === 'step'),
		open: markers
			.filter((marker) => marker.querySelector('button')?.disabled === false)
			.map((marker) => marker.textContent.replaceAll(/\s+/gu, ' ').trim()),
	}
}

/**
 * Records where a wizard stands, and which events it reports, after a case acts on it.
 * @param wizard - The wizard the case acts on.
 * @param execute - The press or the call. A returned promise holds the recorder open until it settles.
 * @returns A promise of the name of the step that shows, or `destroyed`, and the events in order, the
 * native `submit` among them, or `nothing`.
 * @example
 * ```ts
 * await observeWizard(wizard, () => next.click()) // { to: 'middle', emits: 'show change' }
 * ```
 */
export async function observeWizard(
	wizard: VeneerWizardInterface,
	execute: () => unknown,
): Promise<Readonly<{ to: string; emits: string }>> {
	const events = createRecorder<readonly [Event]>()
	const lifetime = new AbortController()
	for (const name of [...Object.values(VENEER_WIZARD_EVENTS), 'submit'])
		wizard.element.addEventListener(name, events.handler, { signal: lifetime.signal })
	await execute()
	lifetime.abort()
	return {
		to: wizard.destroyed ? 'destroyed' : wizard.step.name,
		emits: events.calls.map(([{ type }]) => type.split('.')[0]).join(' ') || 'nothing',
	}
}

/**
 * Reads where the focus stands, and which items of a group hold the Tab stop and an open menu.
 * @param host - The group, such as a toolbar or a menu bar.
 * @returns The text of the focused element, of each item with `tabindex="0"`, and of each open toggle.
 * @example
 * ```ts
 * readRove(bar) // { focus: 'Lanes', stops: ['Lanes'], open: ['Lanes'] }
 * ```
 */
export function readRove(
	host: Element,
): Readonly<{ focus: string; stops: readonly string[]; open: readonly string[] }> {
	const [focus, stops = [], open = []] = [
		[document.activeElement],
		[...host.querySelectorAll('[tabindex="0"]')],
		[...host.querySelectorAll('.dropdown-toggle.show')],
	].map((elements) =>
		elements.map((element) => element?.textContent.replaceAll(/\s+/gu, ' ').trim() ?? ''),
	)
	return { focus: focus?.[0] ?? '', stops, open }
}

/**
 * Reads what a row that folds shows, what stands in the menu of its More button, and how the button reads.
 * @param host - The row that carries `data-vn-overflow`.
 * @returns The text of each item, whether the menu is open, and whether More is gone, plain, or marked as holding the current item.
 * @example
 * ```ts
 * readOverflow(row) // { row: ['Parcels', 'Lanes'], menu: ['Claims'], more: 'plain', open: false }
 * ```
 */
export function readOverflow(host: Element): Readonly<{
	row: readonly string[]
	menu: readonly string[]
	more: string
	open: boolean
}> {
	const more = requireValue(host.querySelector<HTMLElement>(':scope > [data-vn-overflow-more]'))
	const toggle = requireValue(more.querySelector('[data-bs-toggle="dropdown"]'))
	const [row = [], menu = []] = [
		[...host.children].filter((child) => child !== more),
		[...requireValue(more.querySelector('.dropdown-menu')).children],
	].map((items) => items.map((item) => item.textContent.replaceAll(/\s+/gu, ' ').trim()))
	return {
		row,
		menu,
		more: more.hidden ? 'gone' : toggle.classList.contains('active') ? 'current' : 'plain',
		open: toggle.getAttribute('aria-expanded') === 'true',
	}
}

/**
 * Sets the width of a frame, and waits until the row inside it has folded for that width.
 * @param frame - The element whose width the row takes.
 * @param width - The width in pixels.
 * @returns A promise that resolves after the fit and the frame that watches the row again.
 * @example
 * ```ts
 * await resizeOverflow(frame, 250)
 * ```
 */
export async function resizeOverflow(frame: HTMLElement, width: number): Promise<void> {
	frame.style.width = `${width}px`
	await waitForFrame()
	await waitForFrame()
}

/**
 * Writes a silent WAV file that the browser can load and seek.
 * @param seconds - The length of the sound.
 * @returns The file as a data URL. Two lengths give two URLs.
 * @example
 * ```ts
 * audio.src = buildSilence(20)
 * ```
 */
export function buildSilence(seconds: number): string {
	// Chromium refuses a sample rate under 3000.
	const rate = 4000
	const length = rate * seconds
	const bytes = new Uint8Array(44 + length).fill(128, 44)
	const view = new DataView(bytes.buffer)
	bytes.set(new TextEncoder().encode('RIFF'))
	bytes.set(new TextEncoder().encode('WAVEfmt '), 8)
	bytes.set(new TextEncoder().encode('data'), 36)
	for (const [at, value] of [
		[4, 36 + length],
		[16, 16],
		[20, 0x10001],
		[24, rate],
		[28, rate],
		[32, 0x80001],
		[40, length],
	] as const)
		view.setUint32(at, value, true)
	return `data:audio/wav;base64,${bytes.toBase64()}`
}

/**
 * Records a clip of a fifth of a second from a canvas.
 * @returns The object URL of the clip, which the caller revokes.
 * @example
 * ```ts
 * video.src = await recordClip()
 * ```
 */
export async function recordClip(): Promise<string> {
	const canvas = document.createElement('canvas')
	canvas.width = 160
	canvas.height = 90
	document.body.append(canvas)
	const pen = requireValue(canvas.getContext('2d'))
	const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
		? 'video/webm;codecs=vp8'
		: 'video/webm'
	const stream = canvas.captureStream(0)
	const [track] = stream.getVideoTracks()
	const chunks = createRecorder<readonly [BlobEvent]>()
	const stopped = createRecorder<readonly [Event]>()
	const recorder = new MediaRecorder(stream, { mimeType })
	recorder.addEventListener('dataavailable', chunks.handler)
	recorder.addEventListener('stop', stopped.handler)
	try {
		recorder.start(40)
		for (const color of ['black', 'navy', 'teal', 'olive']) {
			pen.fillStyle = color
			pen.fillRect(0, 0, 160, 90)
			if (
				track !== undefined &&
				'requestFrame' in track &&
				typeof track.requestFrame === 'function'
			) {
				track.requestFrame()
			}
			await waitForPaint()
			await waitForDelay(50)
		}
		await waitForCondition(
			'the recorder receives a frame',
			() => {
				if (chunks.calls.some(([{ data }]) => data.size > 0)) return true
				if (
					track !== undefined &&
					'requestFrame' in track &&
					typeof track.requestFrame === 'function'
				) {
					pen.fillRect(0, 0, 160, 90)
					track.requestFrame()
				}
				return false
			},
			{ budget: 5000 },
		)
		recorder.requestData()
		recorder.stop()
		await waitForCondition('the recorder stops', () => stopped.count > 0, { budget: 5000 })
		if (!chunks.calls.some(([{ data }]) => data.size > 0)) {
			throw new Error(
				`empty clip: mime=${mimeType} count=${chunks.count} sizes=${chunks.calls.map(([{ data }]) => data.size).join(',')} stopped=${stopped.count} state=${recorder.state}`,
			)
		}
	} finally {
		for (const item of stream.getTracks()) item.stop()
		canvas.remove()
	}
	return URL.createObjectURL(
		new Blob(
			chunks.calls.map(([{ data }]) => data),
			{ type: mimeType },
		),
	)
}

/**
 * Renders markup in the page that frames the test page. The platform opens a window for an element only there.
 * @param markup - The markup to render.
 * @returns The added element, which the caller removes, and the window of its page.
 * @example
 * ```ts
 * const { root, view } = renderAlone('<section>Northline Freight</section>')
 * ```
 */
export function renderAlone(markup: string): Readonly<{ root: HTMLElement; view: Window }> {
	const view = window.top ?? window
	const root = view.document.createElement('div')
	root.innerHTML = markup
	view.document.body.append(root)
	return { root, view }
}

/**
 * Builds an element that runs a callback in the browser's synchronous reaction to a write of one attribute, or to its own removal.
 * @param name - The tag, whose own behavior the element keeps.
 * @param attributes - The attributes it starts with, which run no callback.
 * @param observed - The attribute whose later writes run the callback.
 * @param execute - The callback.
 * @returns The detached element.
 * @example
 * ```ts
 * host.prepend(buildReaction('input', { type: 'range' }, 'disabled', () => player.destroy()))
 * ```
 */
export function buildReaction(
	name: 'a' | 'input' | 'p' | 'span',
	attributes: Readonly<Record<string, string>>,
	observed: string,
	execute: () => unknown,
): HTMLElement {
	const is = `vn-reaction-${crypto.randomUUID()}`
	const Base: new () => HTMLElement = {
		a: HTMLAnchorElement,
		input: HTMLInputElement,
		p: HTMLParagraphElement,
		span: HTMLSpanElement,
	}[name]
	const start = new Set<string>()
	customElements.define(
		is,
		class extends Base {
			static get observedAttributes(): readonly string[] {
				return [observed]
			}
			attributeChangedCallback(): void {
				if (start.has('ready')) execute()
			}
			disconnectedCallback(): void {
				execute()
			}
		},
		{ extends: name },
	)
	const element = document.createElement(name, { is })
	for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value)
	start.add('ready')
	return element
}

/**
 * Records what a player does after a case acts on it, when its media has settled.
 * @param player - The player the case acts on, with links that carry `data-name`.
 * @param execute - The press or the call.
 * @returns Whether it plays, the name of the link that carries `aria-current`, and the events in order, or `nothing`.
 * @example
 * ```ts
 * await observePlayer(player, () => next.click()) // { plays: 'no', loads: 'middle', emits: 'track' }
 * ```
 */
export async function observePlayer(
	player: VeneerPlayerInterface,
	execute: () => unknown,
): Promise<Readonly<{ plays: string; loads: string; emits: string }>> {
	const { element, media } = player
	const events = createRecorder<readonly [Event]>()
	const lifetime = new AbortController()
	for (const name of Object.values(VENEER_PLAYER_EVENTS))
		element.addEventListener(name, events.handler, { signal: lifetime.signal })
	execute()
	await waitForDelay(50)
	await waitForCondition('the media settles', () => media.readyState > 1)
	await waitForDelay(50)
	lifetime.abort()
	return {
		plays: player.active ? 'yes' : 'no',
		loads: element.querySelector('[aria-current="true"]')?.getAttribute('data-name') ?? 'none',
		emits: events.calls.map(([{ type }]) => type.split('.')[0]).join(' ') || 'nothing',
	}
}

/**
 * Reads the free space between each two neighbors of a block.
 * @param block - The element whose drawn children to read. A child `row` stands wider than its columns,
 * so the parts inside its columns give its box.
 * @returns The larger of the gap down and the gap across for each two children, in pixels; a negative
 * number for two that overlap.
 * @example
 * ```ts
 * readBlockGaps(actions) // [8]
 * ```
 */
export function readBlockGaps(block: Element): readonly number[] {
	const boxes = [...block.children]
		.map((child) =>
			(child.matches('.row') ? [...child.querySelectorAll(':scope > * > *')] : [child])
				.filter((part) => part.checkVisibility({ visibilityProperty: true }))
				.map((part) => part.getBoundingClientRect()),
		)
		.filter((parts) => parts.length > 0)
	return boxes.slice(1).map((parts, index) => {
		const last = requireValue(boxes[index])
		return Math.max(
			Math.min(...parts.map(({ top }) => top)) - Math.max(...last.map(({ bottom }) => bottom)),
			Math.min(...parts.map(({ left }) => left)) - Math.max(...last.map(({ right }) => right)),
		)
	})
}

/**
 * Names each part of a card specimen that a person cannot read, reach, or tell from its neighbor.
 * @param figure - The figure whose `card-body` holds the specimen.
 * @returns One finding for each part that leaves the frame, stands closer than 4 px to its neighbor in a
 * `d-flex`, `vstack`, or `fieldset`, holds text under 4.5:1, is a status dot under 3:1, or is a control
 * smaller than 44 px under 768 px of width, and one when the page scrolls sideways.
 * @example
 * ```ts
 * scanCardSpecimen(resolveSpecimen('Booking in four steps')) // []
 * ```
 */
export function scanCardSpecimen(figure: HTMLElement): readonly string[] {
	const frame = requireValue(figure.querySelector('.card-body')).getBoundingClientRect()
	// The box of a place to wrap is empty, and it can stand past the line that breaks there.
	const parts = [...figure.querySelectorAll('.card-body *:not(wbr)')].filter(
		(part) =>
			part.checkVisibility({ visibilityProperty: true }) &&
			part.closest('.visually-hidden') === null,
	)
	const { scrollWidth, clientWidth } = document.documentElement
	return [
		...(scrollWidth === clientWidth ? [] : ['the page scrolls sideways']),
		...parts.flatMap((part) => {
			const box = part.getBoundingClientRect()
			const boxes = [...(part.matches('.row') ? [] : [box]), ...readLineBoxes(part)]
			const texts = [...part.childNodes].filter(
				(node) => node instanceof Text && node.data.trim() !== '',
			)
			return [
				...(boxes.some(({ left, right }) => right > frame.right || left < frame.left)
					? ['outside']
					: []),
				...(part.matches('.d-flex:not(ol), .vstack, fieldset') &&
				readBlockGaps(part).some((space) => space < 4)
					? [`gaps of ${readBlockGaps(part).join(' ')}`]
					: []),
				...(texts.length > 0 && readPaintedContrast(part) < 4.5
					? [`text at ${readPaintedContrast(part)}`]
					: []),
				...(part.matches('.status-dot') && readMarkContrast(part) < 3
					? [`mark at ${readMarkContrast(part)}`]
					: []),
				...(innerWidth < 768 &&
				part.matches('button, input, select') &&
				Math.min(box.height, box.width) < 44
					? [`target of ${box.width} by ${box.height}`]
					: []),
			].map((finding) => `${finding}: ${part.outerHTML.slice(0, 160)}`)
		}),
	]
}

/**
 * Walks a form in steps from its first step to its result and back, as a person who leaves an answer
 * open: each step with an open answer is refused, answered, and then left.
 * @param figure - The figure of a form in steps whose forward button carries `ms-auto`.
 * @param answers - The answer of each open field, by its name.
 * @returns The findings of `scanCardSpecimen` in every state, with one for each refusal that moves a
 * part, and each line that stood with its tone, both without repeats.
 * @throws Thrown when an open field has no answer.
 * @example
 * ```ts
 * await walkWizard(figure, new Map([['weight', '120']])) // { findings: [], lines: ['Step 1 of 4: Parcel (secondary)', …] }
 * ```
 */
export async function walkWizard(
	figure: HTMLElement,
	answers: ReadonlyMap<string, string>,
): Promise<Readonly<{ findings: readonly string[]; lines: readonly string[] }>> {
	const form = requireValue(figure.querySelector('form'))
	const line = requireValue(form.querySelector<HTMLElement>('[data-vn-tone]'))
	const findings: string[] = []
	const lines = [`${readWizard(form).line} (${line.dataset.vnTone})`]
	for (const step of form.querySelectorAll('fieldset')) {
		await waitForPaint()
		findings.push(...scanCardSpecimen(figure))
		const forward = requireValue(step.querySelector<HTMLElement>('button.ms-auto'))
		const held = [...form.querySelectorAll('*')].filter(
			// The words of a refusal change the width of their own text box alone.
			(part) => part.checkVisibility() && !part.matches('[data-wizard-need], [role="status"]'),
		)
		const rest = readOffsetBoxes(held, figure).join()
		for (const field of [...step.querySelectorAll('input')].filter(({ value }) => value === '')) {
			forward.click()
			await waitForPaint()
			lines.push(`${readWizard(form).line} (${line.dataset.vnTone})`)
			findings.push(...scanCardSpecimen(figure))
			if (readOffsetBoxes(held, figure).join() !== rest)
				findings.push(`the refusal of the step ${step.name} moves a part`)
			field.focus()
			await pressKeys(requireValue(answers.get(field.name)))
			await waitForPaint()
			findings.push(...scanCardSpecimen(figure))
		}
		forward.click()
		lines.push(`${readWizard(form).line} (${line.dataset.vnTone})`)
	}
	await waitForPaint()
	findings.push(...scanCardSpecimen(figure))
	requireValue(figure.querySelector<HTMLElement>('[data-wizard-restart]')).click()
	await waitForPaint()
	return { findings: [...new Set(findings)], lines: [...new Set(lines)] }
}

/**
 * Reads the key of each row a table binding draws under a root, in drawn order.
 * @param root - The subtree whose table bodies hold the rows.
 * @param mark - A selector that keeps only the rows holding a rendered element it matches. Default:
 * every keyed row.
 * @returns The `data-table-key` of each `tbody` row that carries one, filtered by `mark` when given.
 * @example
 * ```ts
 * readRowKeys(stage) // ['PL-101', 'PL-102', 'PL-103', 'PL-104', 'PL-105']
 * readRowKeys(stage, '[data-vn-changed]') // ['PL-101']
 * ```
 */
export function readRowKeys(root: ParentNode, mark?: string): readonly string[] {
	return Object.freeze(
		Array.from(root.querySelectorAll('tbody > tr[data-table-key]')).flatMap((row) =>
			mark === undefined || Array.from(row.querySelectorAll(mark)).some(isRendered)
				? [String(row.getAttribute('data-table-key'))]
				: [],
		),
	)
}

/**
 * Reads how many pixels a control lacks to show its widest content whole at the width it holds.
 * @param control - A rendered select or date field.
 * @returns The width the control takes at its intrinsic size minus the width it holds; a value of
 * zero or less shows its content whole.
 * @remarks A select's intrinsic width fits its widest option, and a date field's fits its date. The
 * reading measures a clone of the control with `width: auto`, placed beside the control in the same
 * layout context and removed again, so the control keeps every attribute it had.
 * @example
 * ```ts
 * readInlineShortfall(category) <= 0.5
 * ```
 */
export function readInlineShortfall(control: HTMLElement): number {
	const held = control.getBoundingClientRect().width
	const clone = control.cloneNode(true)
	if (!(clone instanceof HTMLElement)) throw new Error('A cloned element is an element')
	clone.removeAttribute('id')
	clone.removeAttribute('name')
	clone.style.setProperty('width', 'auto')
	clone.style.setProperty('visibility', 'hidden')
	control.after(clone)
	try {
		return clone.getBoundingClientRect().width - held
	} finally {
		clone.remove()
	}
}

/**
 * Reads the box of each line a text run occupies.
 * @param element - The rendered element whose children hold the text.
 * @returns One rectangle per rendered line fragment of each text node under the element, in layout
 * order; an element whose text wraps to two lines returns two.
 * @remarks The rectangles bound the glyph run of each line and not the element, so a centered line
 * reads its own edges rather than the edges of the box that holds it. Only text nodes contribute,
 * so an inline element, such as an icon or a `span`, adds no border box of its own.
 * @example
 * ```ts
 * readLineBoxes(header).map((line) => line.left)
 * ```
 */
export function readLineBoxes(element: Element): readonly DOMRect[] {
	return collectTextNodes(element).flatMap((node) => {
		const range = document.createRange()
		range.selectNodeContents(node)
		return Array.from(range.getClientRects()).filter((box) => box.width > 0)
	})
}

/**
 * Lists the text nodes under a node in document order.
 * @param root - The node whose descendants to list.
 * @returns Every descendant text node, the node itself excluded.
 * @example
 * ```ts
 * collectTextNodes(header).map((node) => node.data)
 * ```
 */
export function collectTextNodes(root: Node): readonly Node[] {
	return Array.from(root.childNodes).flatMap((child) =>
		child.nodeType === Node.TEXT_NODE ? [child] : collectTextNodes(child),
	)
}

/**
 * Reads the active class and pressed state a button transcript compares.
 * @param element - The button host to read.
 * @returns The `active` class and `aria-pressed` readings at the host's root path.
 */
export function readButtonResults(element: Element): readonly TranscriptResult[] {
	return [
		{ path: '$', property: 'active', value: String(element.classList.contains('active')) },
		{
			path: '$',
			property: 'aria-pressed',
			value: element.getAttribute('aria-pressed') ?? undefined,
		},
	]
}

/** Carries one carousel under comparison, Bootstrap's or the engine's, behind the methods a transcript drives. */
export interface CarouselTarget {
	readonly root: HTMLElement
	readonly host: HTMLElement
	readonly realm: Window
	/**
	 * Calls one carousel method on this target.
	 * @param method - `next`, `cycle`, `pause`, `to`, or `dispose`.
	 * @param args - The method arguments; `to` takes the slide index.
	 */
	call(method: string, args?: readonly unknown[]): void
}

/**
 * Creates the Bootstrap and engine carousel targets a transcript drives in turn.
 * @param oracle - The Bootstrap realm that owns the expected carousel.
 * @param expected - The expected fixture root and carousel host inside the oracle realm.
 * @param fixture - The engine fixture built beside the oracle.
 * @param carousel - The engine carousel mounted on the fixture host.
 * @returns The Bootstrap target first and the engine target second.
 */
export function createCarouselTargets(
	oracle: Awaited<ReturnType<typeof createOracle>>,
	expected: { readonly root: HTMLElement; readonly host: HTMLElement },
	fixture: ReturnType<typeof buildCarousel>,
	carousel: BootstrapCarouselInterface,
): readonly CarouselTarget[] {
	return [
		{
			root: expected.root,
			host: expected.host,
			realm: oracle.window,
			call(method, args = []) {
				oracle.call(expected.host, method, args)
			},
		},
		{
			root: fixture.element,
			host: fixture.host,
			realm: window,
			call(method, args = []) {
				if (method === 'next') carousel.next()
				else if (method === 'cycle') carousel.cycle()
				else if (method === 'pause') carousel.pause()
				else if (method === 'to' && typeof args[0] === 'number') carousel.to(args[0])
				else if (method === 'dispose') carousel.dispose()
			},
		},
	]
}

/**
 * Builds a placement reference that is a rectangle and no element.
 * @param x - The rectangle's left edge in pixels.
 * @param y - The rectangle's top edge in pixels.
 * @returns A reference whose box is a zero-size rectangle at that point.
 */
export function buildVirtualReference(x: number, y: number): { getBoundingClientRect(): DOMRect } {
	return { getBoundingClientRect: () => new DOMRect(x, y, 0, 0) }
}

/**
 * Reads where a placed panel's box begins as a rounded point.
 * @param element - The placed panel.
 * @returns The box's left and top edges, rounded, joined by a comma.
 */
export function readPlacementPoint(element: HTMLElement): string {
	const { box } = readPlacementGeometry(element)
	return `${Math.round(box.x)},${Math.round(box.y)}`
}

/**
 * Sanitizes tip HTML the way the transform scenarios do: the arrow passes and everything else is replaced.
 * @param html - The generated tip markup.
 * @returns The markup itself when it carries the arrow, otherwise a fixed replacement.
 */
export function replaceTipHtml(html: string): string {
	return html.includes('tooltip-arrow') ? html : '<em>Replacement</em>'
}

/**
 * Reopens a popover on both realms by clicking its host once and reads what each realm shows.
 * @param oracle - The Bootstrap realm that owns the expected host.
 * @param expectedHost - The host inside the oracle realm.
 * @param host - The engine host.
 * @returns Whether the engine popover is visible and how many panels the oracle shows; both realms are released.
 */
export async function reopenPopover(
	oracle: Awaited<ReturnType<typeof createOracle>>,
	expectedHost: HTMLElement,
	host: HTMLElement,
): Promise<{ readonly visible: boolean; readonly panels: number }> {
	const expected = oracle.construct(expectedHost, 'Popover')
	const actual = createBootstrapPopover(host)
	const shown = createRecorder<readonly [Event]>()
	expectedHost.addEventListener('shown.bs.popover', shown.handler)
	try {
		expectedHost.click()
		host.click()
		await waitForCondition(
			'the engine and oracle popovers finish opening',
			() => actual.phase === 'shown' && shown.count > 0,
			COMPONENT_WAIT,
		)
		return {
			visible: actual.isShown(),
			panels: oracle.root.querySelectorAll('.popover.show').length,
		}
	} finally {
		expectedHost.removeEventListener('shown.bs.popover', shown.handler)
		expected.call('dispose')
		actual.dispose()
	}
}

/**
 * Reads the painted width of one box.
 * @param element - The element to measure.
 * @returns The width of the element's bounding box in pixels.
 */
export function readBoxWidth(element: Element): number {
	return element.getBoundingClientRect().width
}

/**
 * Waits for the next primary pointer press on an element.
 * @param target - The element the press lands on.
 * @param description - The press described in a timeout error.
 * @returns The press event, delivered once.
 * @remarks Call this before the press is sent, then await the result after it, so the listener is in place when the press arrives.
 */
export function waitForPointerDown(
	target: HTMLElement,
	description: string,
): Promise<readonly [PointerEvent]> {
	return waitForEvent<readonly [PointerEvent]>((listener) => {
		target.addEventListener('pointerdown', listener, { once: true })
		return () => target.removeEventListener('pointerdown', listener)
	}, description)
}

/** Carries what a resizer shows after a gesture ended in a rollback. */
export interface ResizerRollback {
	readonly name: string
	readonly captured: boolean
	readonly marked: boolean
	readonly width: number
	readonly ended: number
	readonly last: unknown
}

/**
 * Reads what a resizer shows once a gesture has ended.
 * @param name - The ending that was driven, which labels the reading.
 * @param resizer - The resizer that ran the gesture.
 * @param table - The table the resizer projects onto.
 * @param column - The column the gesture moved.
 * @param ended - The recorder of the resizer's end events.
 * @returns Whether it still resizes, whether the table is marked as resizing, the column width, and the end events so far.
 */
export function readResizerRollback(
	name: string,
	resizer: { readonly captured: boolean },
	table: HTMLTableElement,
	column: Element,
	ended: { readonly calls: ReadonlyArray<readonly [{ readonly detail: unknown }]> },
): ResizerRollback {
	return {
		name,
		captured: resizer.captured,
		marked: table.hasAttribute('data-vn-captured'),
		width: readBoxWidth(column),
		ended: ended.calls.length,
		last: ended.calls.at(-1)?.[0].detail,
	}
}

/** Lists each way a resizer fixture is broken, with the options it is constructed under. */
export const RESIZER_REFUSALS: ReadonlyArray<
	readonly [(table: HTMLTableElement) => void, { readonly min?: number; readonly step?: number }]
> = [
	[(table) => table.removeAttribute('data-vn-resizer'), {}],
	[(table) => table.deleteTHead(), {}],
	[
		(table) => {
			const separator = document.createElement('span')
			separator.setAttribute('data-vn-separator', '')
			separator.setAttribute('aria-label', 'Notes column width')
			table.tHead?.rows[0]?.cells[3]?.append(separator)
		},
		{},
	],
	[(table) => table.tHead?.rows[0]?.cells[1]?.setAttribute('colspan', '2'), {}],
	[
		(table) => {
			for (const separator of table.querySelectorAll('[data-vn-separator]')) separator.remove()
		},
		{},
	],
	[(table) => table.querySelector('[data-vn-separator]')?.removeAttribute('aria-label'), {}],
	[() => undefined, { min: -1 }],
	[() => undefined, { step: 0 }],
	[() => undefined, { step: Number.NaN }],
]

/**
 * Builds the one click route whose execution hands the scope's registry to a recorder.
 * @param captured - The recorder that receives the registry each routed click carries.
 * @returns A single route on `button` clicks.
 */
export function buildCaptureRoutes(captured: {
	readonly handler: (
		registry: Parameters<NonNullable<PluginInterface['dismiss']>['execute']>[1],
	) => void
}): PluginInterface['routes'] {
	return [
		{ event: 'click', selector: 'button', execute: ({ registry }) => captured.handler(registry) },
	]
}

/**
 * Builds a live component whose teardown records itself and then fails.
 * @param element - The host the component reports.
 * @param releases - The recorder that receives one call per teardown.
 * @param failure - The error every teardown throws.
 * @returns A component that is never destroyed and always throws on `destroy`.
 */
export function buildFaultyComponent(
	element: HTMLElement,
	releases: { readonly handler: () => void },
	failure: Error,
): VeneerComponentInterface {
	return {
		element,
		destroyed: false,
		destroy: () => {
			releases.handler()
			throw failure
		},
	}
}

/**
 * Builds a Popper options record carrying every callback shape the serializer must refuse.
 * @returns A fresh record whose placement is serializable and whose functions are not.
 */
export function buildPopperInput() {
	return {
		placement: 'bottom-end',
		onFirstUpdate: () => undefined,
		modifiers: [
			{
				name: 'offset',
				fn: () => undefined,
				effect: () => undefined,
				options: { offset: [0, 12], callback: () => undefined },
			},
		],
	}
}

/**
 * Builds an overlay record whose commands do nothing and whose toggle reports the related trigger.
 * @param element - The overlay host.
 * @param parts - The backdrop, focus trap, and scroll lock the overlay holds.
 * @param toggles - The recorder that receives each toggle's related element.
 * @returns A hidden overlay in the shape `toggleOverlay` reads.
 */
export function buildOverlay<TBackdrop, TTrap, TLock>(
	element: HTMLElement,
	parts: { readonly backdrop: TBackdrop; readonly trap: TTrap; readonly lock: TLock },
	toggles: { readonly handler: (related: Element | undefined) => void },
) {
	return {
		element,
		backdrop: parts.backdrop,
		trap: parts.trap,
		lock: parts.lock,
		signal: new AbortController().signal,
		isDisposed: () => false,
		returnsFocus: () => false,
		isShown: () => false,
		phase: 'hidden' as const,
		show: () => undefined,
		hide: () => undefined,
		toggle: (related?: Element) => toggles.handler(related),
		handleUpdate: () => undefined,
		dispose: () => undefined,
	}
}

/**
 * Builds the overlay that a newly opened one replaces, whose hide is recorded.
 * @param overlay - The overlay to copy.
 * @param element - The host the replaced overlay reports.
 * @param hides - The recorder that receives one call per hide.
 * @returns The copy with its own host and a recording hide.
 */
export function buildPreviousOverlay<TOverlay extends object>(
	overlay: TOverlay,
	element: HTMLElement,
	hides: { readonly handler: () => void },
) {
	return { ...overlay, element, hide: () => hides.handler() }
}

/** Carries the two plants a layer-exception proof reads. */
export interface PlantedLayerSheets {
	readonly moved: string
	readonly exemption: string
}

/**
 * Plants the two scratch records of the important-layer proof: a sheet with one important
 * declaration moved into the bootstrap layer, and a departure guide that exempts it.
 * @param sheet - The compiled sheet text to adopt as the baseline.
 * @param guide - The guide whose departure table the exemption extends.
 * @returns The sheet text with the declaration moved and the guide text that records it; the baseline is released.
 * @throws When the baseline carries no unlayered important style rule.
 */
export function plantLayerSheets(sheet: string, guide: string): PlantedLayerSheets {
	const baseline = adoptSheet(sheet)
	try {
		const target = requireValue(
			scanSheetRules(baseline.sheet).find(
				({ rule, layer, context }) =>
					rule instanceof CSSStyleRule &&
					layer === undefined &&
					context === '' &&
					Array.from(rule.style).some(
						(property) => rule.style.getPropertyPriority(property) === 'important',
					),
			),
		).rule
		if (!(target instanceof CSSStyleRule)) throw new Error('Expected a style rule')
		const property = requireValue(
			Array.from(target.style).find(
				(name) => target.style.getPropertyPriority(name) === 'important',
			),
		)
		const value = target.style.getPropertyValue(property)
		const exemption = guide.replace(
			/(\|\s*Selector\s*\|[^\n]*\n[^\n]*\n)/u,
			'$1| ' + target.selectorText + ' | ' + property + ' | all | scratch placement proof |\n',
		)
		target.style.removeProperty(property)
		const moved =
			Array.from(baseline.sheet.cssRules, (rule) => rule.cssText).join('\n') +
			'\n@layer bootstrap { ' +
			target.selectorText +
			' { ' +
			property +
			': ' +
			value +
			' !important } }'
		return { moved, exemption }
	} finally {
		baseline.release()
	}
}

/**
 * Lists the ancestors of an element from its parent up to, but not including, the stop element.
 *
 * @param element - The element whose ancestors to list.
 * @param stop - The ancestor at which the walk ends; the walk also ends where the parents run out.
 * @returns The ancestors nearest first.
 */
export function collectAncestors(element: Element, stop: Element): readonly Element[] {
	const parent = element.parentElement
	return parent === null || parent === stop ? [] : [parent, ...collectAncestors(parent, stop)]
}

/**
 * Reads the region names a board's columns carry, one per column, from its accessibility tree.
 *
 * @param board - The board region.
 * @returns The `region "…"` lines of the tree, without the board's own.
 */
export function readBoardRegions(board: Element): readonly string[] {
	return readTreeLines(board)
		.filter((line) => line.startsWith('region '))
		.slice(1)
}

/**
 * Builds one sortable-list row: a grip and one command button for each command, all named for it.
 *
 * @param host - The id of the list the commands act on.
 * @param name - The row's name, which opens each button's accessible name.
 * @param commands - The `command` values of the row's command buttons, in order.
 * @returns The `li` markup.
 */
export function buildCommandRow(host: string, name: string, commands: readonly string[]): string {
	return `<li aria-label="${name}"><button type="button" draggable="true" aria-label="Move ${name}"></button>${commands
		.map(
			(command) =>
				`<button type="button" command="${command}" commandfor="${host}" aria-label="${name} ${command}"></button>`,
		)
		.join('')}</li>`
}

/**
 * Reads the button a root holds under an accessible label.
 *
 * @param root - The element to search.
 * @param label - The button's `aria-label`.
 * @returns The button.
 * @throws An `Error` when the root holds no element with that label.
 */
export function readLabelledButton(root: ParentNode, label: string): HTMLButtonElement {
	return requireValue(root.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`))
}

/**
 * Counts the distinct lines an element's text lays out on.
 *
 * @param element - The element to read.
 * @returns The number of distinct rounded line tops.
 */
export function countLineRows(element: Element): number {
	return new Set(readLineBoxes(element).map((line) => Math.round(line.top))).size
}

/**
 * Reads the element painted inside the top-left corner of a bordered frame.
 *
 * @param box - The frame's border box.
 * @param inset - The frame's border width.
 * @returns The element at that point, or `null` outside the viewport.
 */
export function readCornerElement(box: DOMRect, inset: number): Element | null {
	return document.elementFromPoint(box.left + inset + 0.1, box.top + inset + 0.1)
}

/**
 * Reads how far a card's body extends past the bottom of its responsive table.
 *
 * @param card - The card holding a `.card-body` and a `.table-responsive`.
 * @returns The body's bottom edge less the table's bottom edge and the body's bottom padding.
 */
export function readCardReach(card: Element): number {
	const body = requireValue(card.querySelector('.card-body'))
	return (
		body.getBoundingClientRect().bottom -
		requireValue(body.querySelector('.table-responsive')).getBoundingClientRect().bottom -
		readPixels(body, 'padding-bottom')
	)
}

/**
 * Reads the accessible labels of frames.
 *
 * @param frames - The frames to read.
 * @returns Each frame's `aria-label`, or `null` where it has none.
 */
export function readFrameLabels(frames: readonly Element[]): ReadonlyArray<string | null> {
	return frames.map((frame) => frame.getAttribute('aria-label'))
}

/**
 * Reads the labels of the scrolling frames that have a shown sideways-scroll hint before them.
 *
 * @param scrollers - The scrolling frames.
 * @param hintText - The hint's text.
 * @returns The labels of the frames whose previous sibling is a shown hint.
 */
export function readHintedLabels(
	scrollers: readonly Element[],
	hintText: string,
): ReadonlyArray<string | null> {
	return readFrameLabels(
		scrollers.filter((scroller) => {
			const hint = scroller.previousElementSibling
			return hint !== null && hint.textContent === hintText && readStyle(hint, 'display') !== 'none'
		}),
	)
}

/**
 * Appends an image specimen to a host, optionally pointing it at another image source.
 *
 * @param host - The element to append to.
 * @param specimen - The specimen, which must be an image.
 * @param source - The `src` to set. Default: the specimen's own.
 * @returns The appended image.
 * @throws An `Error` when the specimen is not an image.
 */
export function appendImageSpecimen(
	host: HTMLElement,
	specimen: HTMLElement,
	source?: string,
): HTMLImageElement {
	if (!(specimen instanceof HTMLImageElement)) throw new Error('The specimen is not an image')
	if (source !== undefined) specimen.src = source
	host.append(specimen)
	return specimen
}

/**
 * Lists the ids of the figures a host shows.
 *
 * @param host - The element to search.
 * @returns The ids of the figures that pass `checkVisibility`, in document order.
 */
export function collectVisibleFigureIds(host: Element): readonly string[] {
	return [...host.querySelectorAll('figure')]
		.filter((figure) => figure.checkVisibility())
		.map((figure) => figure.id)
}

/**
 * Reads how many lines a wrapping specimen lays out and how far its text runs past its frame.
 *
 * @param figure - The figure holding the `.text-{value}` specimen.
 * @param value - The specimen's wrapping utility suffix.
 * @returns The distinct line count and the overflow of the widest line past the frame's right edge.
 */
export function readWrapResult(
	figure: Element,
	value: string,
): { readonly lines: number; readonly over: number } {
	const inner = requireValue(figure.querySelector(`.text-${value}`))
	const frame = requireValue(inner.parentElement)
	const lines = readLineBoxes(inner)
	return {
		lines: countLineRows(inner),
		over: Math.max(...lines.map((line) => line.right)) - frame.getBoundingClientRect().right,
	}
}

/**
 * Reads the contrast between a stage and the black its shadow's alpha darkens it to.
 *
 * @param element - The element wearing a shadow.
 * @returns The contrast ratio of the stage against the stage under the shadow.
 */
export function readShadowContrast(element: Element): number {
	const alpha = Number.parseFloat(
		requireValue(/rgba\([^)]*?,\s*([\d.]+)\)/u.exec(readStyle(element, 'box-shadow'))?.[1]),
	)
	const stage = readBackdrop(requireValue(element.parentElement), CANVAS_COLOR)
	return measureContrast(blendColor([0, 0, 0, alpha], stage), stage)
}

/**
 * Reads the color, background, border, and shadow an element resolves to.
 *
 * @param element - The element to read.
 * @returns The four resolved values, in that order.
 */
export function readPaintStates(element: Element): readonly string[] {
	return ['color', 'background-color', 'border-color', 'box-shadow'].map((property) =>
		readStyle(element, property),
	)
}

/**
 * Lists the descendants of a scope that the scope itself owns, leaving out any a nested theme or
 * color-mode scope owns.
 *
 * @param scope - The theme or color-mode scope.
 * @param selector - The selector of the descendants to list.
 * @returns The matching descendants whose nearest scope is this one.
 */
export function collectOwnedElements(scope: Element, selector: string): readonly Element[] {
	return Array.from(scope.querySelectorAll(selector)).filter(
		(element) => element.closest('[data-vn-theme], [data-bs-theme]') === scope,
	)
}

/**
 * Reads the state input a scope owns under a state name.
 *
 * @param scope - The theme or color-mode scope.
 * @param name - The `data-state` value.
 * @returns The input.
 * @throws An `Error` when the scope owns no input in that state.
 */
export function readOwnedState(scope: Element, name: string): HTMLInputElement {
	return requireValue(
		Array.from(scope.querySelectorAll<HTMLInputElement>(`[data-state="${name}"]`)).find(
			(element) => element.closest('[data-vn-theme], [data-bs-theme]') === scope,
		),
	)
}

/**
 * Reads the ink token of each owned ink probe in each scope.
 *
 * @param scopes - The scopes to read.
 * @param tokens - The token each probe, in order, reads.
 * @returns The resolved token values, scope by scope.
 */
export function readOwnedInks(
	scopes: readonly Element[],
	tokens: readonly string[],
): readonly string[] {
	return scopes.flatMap((scope) =>
		collectOwnedElements(scope, '[data-ink]').map((element, index) =>
			readToken(element, tokens[index] ?? ''),
		),
	)
}

/**
 * Presses Tab the given number of times from the focused element and reads each stop.
 *
 * @param count - How many stops to read.
 * @returns For each stop its accessible name and the spread that ends its ring shadow.
 */
export async function readTabRings(count: number): Promise<readonly string[]> {
	const rings: string[] = []
	for await (const stop of stepFocus(count)) {
		const focused = requireValue(stop)
		const spread = readStyle(focused, 'box-shadow').split(' ').at(-1) ?? ''
		rings.push(`${readName(focused)} ${spread}`)
	}
	return rings
}

/**
 * Focuses a start element and reads the ring of each Tab stop after it.
 *
 * @param start - The element focused before the first Tab.
 * @param count - How many stops to read.
 * @returns The readings `readTabRings` gives.
 */
export async function walkTabRings(start: HTMLElement, count: number): Promise<readonly string[]> {
	start.focus()
	return readTabRings(count)
}

/**
 * Tests whether an element's resolved property matches the color a token resolves to on it.
 *
 * @param item - The element to read.
 * @param property - The CSS property to read.
 * @param token - The custom property whose color to compare against.
 * @returns Whether the two colors match.
 */
export function matchesTokenColor(item: Element, property: string, token: string): boolean {
	return matchesColor(readStyle(item, property), readToken(item, token))
}

/**
 * Lists the declarations a theme sheet writes as a literal where its law asks for a reference.
 *
 * @param rules - The sheet's flattened rules.
 * @param scopes - The selectors of the scopes the law covers.
 * @param tokens - The token names the law covers.
 * @returns One `selector property` entry for each declaration that is outside a covered scope, is not
 * a covered token, is `!important`, or holds a `var(` or `color-mix(` reference.
 */
export function collectLiteralTokens(
	rules: ReadonlyArray<{
		readonly selector: string
		readonly declarations: ReadonlyArray<{
			readonly property: string
			readonly value: string
			readonly important: boolean
		}>
	}>,
	scopes: readonly string[],
	tokens: ReadonlySet<string>,
): readonly string[] {
	return rules.flatMap(({ selector, declarations }) =>
		declarations
			.filter(
				({ property, value, important }) =>
					!scopes.includes(selector) ||
					!tokens.has(property) ||
					important ||
					value.includes('var(') ||
					value.includes('color-mix('),
			)
			.map(({ property }) => `${selector} ${property}`),
	)
}

/**
 * Lists the tokens an element resolves to something other than a fixture's value.
 *
 * @param element - The element to read.
 * @param fixture - The expected value of each token name.
 * @returns The names that differ, leaving out `color-scheme`.
 */
export function collectTokenMisses(
	element: Element,
	fixture: Readonly<Record<string, string>>,
): readonly string[] {
	return Object.keys(fixture).filter(
		(name) => name !== 'color-scheme' && readToken(element, name) !== fixture[name],
	)
}

/**
 * Reads the color a select's resolved background image draws its icon in.
 *
 * @param element - The element wearing the image.
 * @returns The icon's six hex digits; the last fill or stroke in the image is the icon's.
 * @throws An `Error` when the image names no color.
 */
export function readIconColor(element: Element): string {
	return requireValue(
		[
			...readStyle(element, 'background-image').matchAll(/(?:fill|stroke)='%23([0-9a-f]{6})'/giu),
		].at(-1)?.[1],
	)
}

/**
 * Resolves a custom property through the browser as the color it paints under a root's scope.
 *
 * @param root - The connected element whose scope declares the token.
 * @param token - The custom property name.
 * @returns The parsed color.
 * @throws An `Error` when the browser resolves no color, or the root is not connected.
 */
export function resolveColor(
	root: Element,
	token: string,
): NonNullable<ReturnType<typeof parseColor>> {
	return requireValue(parseCSSColor(`var(${token})`, root))
}

/**
 * Reads the value of each named token on an element.
 *
 * @param element - The element to read.
 * @param names - The token names.
 * @returns The values, in name order.
 */
export function readTokens(element: Element, names: readonly string[]): readonly string[] {
	return names.map((name) => readToken(element, name))
}

/** Drives an alert scenario against Bootstrap and the engine with identical markup and steps. */
export async function compareAlert(
	ledger: DepartureLedger,
	fade: boolean,
	steps: readonly OracleStep[],
	veto = false,
	anchor = false,
	reduced = false,
	planted = false,
) {
	const root = build('div')
	const fixture = buildAlert({ fade })
	root.append(fixture.element)
	if (anchor) {
		root.append(
			build('a', { attributes: { href: '#alert', 'data-bs-dismiss': 'alert' }, text: 'Dismiss' }),
		)
	}
	if (reduced) root.append(build('style', { text: '.alert { transition: none !important; }' }))
	const oracle = await createOracle({ plugin: 'Alert', markup: root.outerHTML })
	const expectedRoot = requireValue(oracle.root.querySelector('div'))
	document.body.append(root)
	const engine = createVeneer(root, { plugins: createBootstrapPlugins() })
	const alert = createBootstrapAlert(fixture.element, {
		on: {
			close: (event) => {
				if (veto) event.preventDefault()
			},
		},
	})
	const expectedHost = requireValue(expectedRoot.querySelector('.alert'))
	if (veto) expectedHost.addEventListener('close.bs.alert', (event) => event.preventDefault())
	if (planted)
		fixture.element.addEventListener('close.bs.alert', () =>
			fixture.element.classList.add('planted'),
		)
	try {
		fixture.element.getBoundingClientRect()
		expectedHost.getBoundingClientRect()
		const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
		const actual = await runSteps(
			{
				root,
				call() {
					alert.close()
				},
			},
			steps,
		)
		return { expected, actual, comparison: ledger.compare(expected, actual, []) }
	} finally {
		alert.dispose()
		engine.destroy()

		root.remove()
		oracle.destroy()
	}
}

/** Compares alert error transcripts against declared and deliberately incorrect departures. */
export function compareAlertErrors(
	ledger: DepartureLedger,
	expected: readonly TranscriptCheckpoint[],
	actual: readonly TranscriptCheckpoint[],
	rows: readonly EngineDeparture[],
) {
	return {
		rows,
		comparison: ledger.compare(expected, actual, rows),
		absent: ledger.compare(expected, actual, []),
		orphan: ledger.compare(actual, actual, rows),
		wrong: ledger.compare(
			expected,
			actual,
			rows.map((row) => ({ ...row, engine: '1' })),
		),
	}
}

/** Drives identical toggles and requires the notification departure at every step. */
export async function compareButton(
	ledger: DepartureLedger,
	departures: readonly EngineDeparture[],
	steps: readonly OracleStep[],
	anchor = false,
	planted = false,
) {
	const root = build('div')
	const fixture = buildButton({}, anchor)
	root.append(fixture.element)
	const oracle = await createOracle({ plugin: 'Button', markup: root.outerHTML })
	const expectedRoot = requireValue(oracle.root.querySelector('div'))
	document.body.append(root)
	const engine = createVeneer(root, { plugins: createBootstrapPlugins() })
	const button = createBootstrapButton(fixture.element)
	const events = createRecorder<readonly [Event]>()
	fixture.element.addEventListener('toggle.vn.button', events.handler)
	if (planted)
		fixture.element.addEventListener('toggle.vn.button', () =>
			fixture.element.classList.add('planted'),
		)
	const rows = departures.filter((row) => row.path.startsWith(anchor ? '$/a[1]' : '$/button[1]'))
	try {
		const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
		const actual = await runSteps(
			{
				root,
				call() {
					button.toggle()
				},
			},
			steps,
		)
		return {
			events: events.count,
			comparisons: expected.map((checkpoint, index) =>
				ledger.compare(
					[{ ...checkpoint, label: 'button-toggle' }],
					[{ ...requireValue(actual[index]), label: 'button-toggle' }],
					rows,
				),
			),
			absent: ledger.compare(
				[{ ...requireValue(expected[0]), label: 'button-toggle' }],
				[{ ...requireValue(actual[0]), label: 'button-toggle' }],
				rows.slice(1),
			),
			orphan: ledger.compare(
				[{ ...requireValue(expected[0]), label: 'button-toggle' }],
				[{ ...requireValue(expected[0]), label: 'button-toggle' }],
				rows,
			),
			wrong: ledger.compare(
				[{ ...requireValue(expected[0]), label: 'button-toggle' }],
				[{ ...requireValue(actual[0]), label: 'button-toggle' }],
				rows.map((row, index) => (index === 0 ? { ...row, engine: 'wrong.vn.button' } : row)),
			),
		}
	} finally {
		button.dispose()
		engine.destroy()
		createVeneer().destroy()
		root.remove()
		oracle.destroy()
	}
}

/** Drives the same real delays and mouseout events through either family method adapter. */
export async function driveToast(
	target: StepTarget,
	element: Element,
	method: string,
	args: readonly unknown[],
): Promise<void> {
	if (method === 'wait') return
	if (method === 'absence') {
		await waitForDelay(60)
		return
	}
	if (method === 'delay') {
		const [duration] = args
		if (typeof duration !== 'number') throw new Error('Missing toast delay')
		await waitForDelay(duration)
		return
	}
	if (method === 'mouseout') {
		const [selector] = args
		const related =
			typeof selector === 'string' ? requireValue(target.root.querySelector(selector)) : null
		element.dispatchEvent(createPointerEvent('mouseout', { bubbles: true, relatedTarget: related }))
		return
	}
	await target.call(element, method, args)
}

/** Drives one toast scenario against Bootstrap and the engine with identical markup and steps. */
export async function compareToast(
	ledger: DepartureLedger,
	steps: readonly OracleStep[],
	fade: boolean | 'default' = false,
	automatic = false,
	veto = false,
	planted = false,
	vetoShow = false,
	delay = 30,
) {
	const root = build('div')
	const fixture = buildToast({ fade: fade === true }, automatic)
	if (fade === 'default') fixture.element.removeAttribute('data-bs-animation')
	fixture.element.setAttribute('data-bs-delay', String(delay))
	root.append(
		fixture.element,
		build('button', { attributes: { id: 'outside', type: 'button' }, text: 'Outside' }),
	)
	const oracle = await createOracle({ plugin: 'Toast', markup: root.outerHTML })
	const expectedRoot = requireValue(oracle.root.querySelector('div'))
	const expectedHost = requireValue(expectedRoot.querySelector('.toast'))
	oracle.call(expectedHost, 'isShown')
	document.body.append(root)
	const engine = createVeneer(root, { plugins: createBootstrapPlugins() })
	const toast = createBootstrapToast(fixture.element, {
		on: {
			show: (event) => {
				if (vetoShow) event.preventDefault()
			},
			hide: (event) => {
				if (veto) event.preventDefault()
			},
		},
	})
	if (veto) expectedHost.addEventListener('hide.bs.toast', (event) => event.preventDefault())
	if (vetoShow) expectedHost.addEventListener('show.bs.toast', (event) => event.preventDefault())
	if (planted)
		fixture.element.addEventListener('show.bs.toast', () =>
			fixture.element.classList.add('planted'),
		)
	try {
		requireValue(expectedRoot.querySelector<HTMLElement>('#outside')).focus()
		const expected = await runSteps(
			{
				root: expectedRoot,
				call: (element, method, args) =>
					driveToast({ ...oracle, root: expectedRoot }, element, method, args),
			},
			steps,
		)
		requireValue(root.querySelector<HTMLElement>('#outside')).focus()
		const actual = await runSteps(
			{
				root,
				call: (element, method, args) =>
					driveToast(
						{
							root,
							call(_element, operation) {
								if (operation === 'show') toast.show()
								else if (operation === 'hide') toast.hide()
								else if (operation === 'dispose') toast.dispose()
								else throw new Error(`Unknown toast method ${operation}`)
							},
						},
						element,
						method,
						args,
					),
			},
			steps,
		)
		return {
			expected,
			actual,
			comparison: ledger.compare(expected, actual, []),
		}
	} finally {
		toast.dispose()
		engine.destroy()

		root.remove()
		oracle.destroy()
	}
}

/** Compares matching carousel actions against the Bootstrap realm. */
export async function compareCarousel(
	ledger: DepartureLedger,
	scenario: string,
	steps: readonly OracleStep[],
) {
	const fixture = buildCarousel(scenario !== 'synchronous', scenario === 'empty' ? 0 : 3)
	if (scenario === 'wrap') fixture.host.setAttribute('data-bs-wrap', 'false')
	if (scenario === 'keyboard off') fixture.host.setAttribute('data-bs-keyboard', 'false')
	if (scenario === 'hidden') fixture.host.style.visibility = 'hidden'
	if (scenario === 'gate') {
		fixture.host.classList.remove('carousel')
		requireValue(fixture.element.querySelector('#next')).replaceWith(
			build('button', {
				attributes: { id: 'next', 'data-bs-target': '#carousel', 'data-bs-slide': 'next' },
				text: 'Next',
			}),
		)
	}
	if (scenario === 'disabled')
		requireValue(fixture.element.querySelector('#next')).classList.add('disabled')
	if (scenario === 'encoded')
		requireValue(fixture.element.querySelector('#next')).setAttribute('data-bs-slide', '%22next%22')
	if (scenario === 'reduced')
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
		})
	const oracle = await createOracle({
		plugin: 'Carousel',
		markup: fixture.element.outerHTML,
		frame: { direction: scenario === 'rtl' ? 'rtl' : 'ltr' },
	})
	const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
	const expectedHost = requireValue(expectedRoot.querySelector<HTMLElement>('#carousel'))
	const previousDirection = document.documentElement.dir
	if (scenario === 'rtl') document.documentElement.dir = 'rtl'
	document.body.append(fixture.element)
	const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
	const carousel = createBootstrapCarousel(fixture.host)
	const events = createRecorder<readonly [Event]>()
	fixture.host.addEventListener('slide.bs.carousel', events.handler)
	if (scenario === 'veto')
		for (const host of [expectedHost, fixture.host])
			host.addEventListener('slide.bs.carousel', (event) => event.preventDefault())
	try {
		oracle.call(expectedHost, 'pause')
		const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
		const actual = await runSteps(
			{
				root: fixture.element,
				call(_element, method, args) {
					if (method === 'next') carousel.next()
					else if (method === 'nextWhenVisible') carousel.nextWhenVisible()
					else if (method === 'prev') carousel.prev()
					else if (method === 'to' && typeof args[0] === 'number') carousel.to(args[0])
					else if (method === 'pause') carousel.pause()
					else if (method === 'cycle') carousel.cycle()
					else throw new Error(`Unknown carousel operation ${method}`)
				},
			},
			steps,
		)
		return {
			expected,
			actual,
			index: carousel.index,
			events: events.calls,
			comparison: ledger.compare(expected, actual, []),
		}
	} finally {
		carousel.dispose()
		engine.destroy()
		oracle.destroy()
		fixture.element.remove()
		document.documentElement.dir = previousDirection
		if (scenario === 'reduced') await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
	}
}

/** Reads a separator's center and optional horizontal offset in protocol coordinates. */
export function readSeparatorPoint(separator: HTMLElement, shift = 0): ProtocolPoint {
	const box = separator.getBoundingClientRect()
	return readProtocolPoint(separator, { x: box.width / 2 + shift, y: box.height / 2 })
}

/** Renders a table fixture with caller-owned detail panels and model. */
export function renderDetailTable(options: DetailTableOptions = {}) {
	const { motion = true, panels = 1, bare, owned = false } = options
	const root = render(
		`<section><button type="button" data-table-expand="page">All</button><table><thead><tr><th>Name</th><th>Open</th></tr></thead><tbody><tr><td>B</td><td><button type="button" data-table-expand>Details</button></td></tr><tr><td>A</td><td><button type="button" data-table-expand>Details</button></td></tr></tbody></table>${motion ? '' : '<style>.collapsing{transition:none!important}</style>'}</section>`,
	)
	const host = requireValue(root.querySelector('table'))
	const body = requireValue(host.tBodies[0])
	const model = createAdapterTableDocument(host)
	const adapter = createVeneerTable(host, model, {
		binding: {
			scope: requireValue(root.querySelector('section')),
			detail: (element, row) => {
				const cell = requireValue(element.cells[0])
				if (cell.firstElementChild !== null || row['0'] === bare) return
				for (const index of Array.from({ length: panels }).keys()) {
					const panel = document.createElement('div')
					panel.className = 'collapse'
					panel.textContent = `Notes ${String(index)} for ${String(row['0'])}`
					cell.append(panel)
					if (owned) createBootstrapCollapse(panel, { toggle: false })
				}
			},
		},
	})
	return {
		root,
		body,
		model,
		adapter,
		page: requireValue(root.querySelector('button[data-table-expand="page"]')),
		rows: Array.from(body.querySelectorAll('button[data-table-expand]')),
	}
}

/** Renders the named section from the caller's catalog and class families. */
export function renderCatalogSection(
	id: string,
	create: typeof createSection,
	sections: readonly Section[],
	families: ReadonlyMap<Owner, readonly string[]>,
): HTMLElement {
	return create(document, requireValue(sections.find((section) => section.id === id)), families)
}

/**
 * Fills the empty reference screens of a shell with their content, for a case that reads more than one.
 * @param shell - The shell, or the page that holds it.
 * @param create - The factory of a screen's content.
 * @param sections - The sections whose screens to fill.
 * @param families - The class families the content shows.
 * @returns The shell. A screen that holds content already stays as it is, and no controller starts.
 * @throws Thrown when the shell holds no screen of a section.
 * @example
 * ```ts
 * fillScreens(createShell(document, 'light'), createScreen, SECTIONS, families).querySelectorAll('main h1')
 * ```
 */
export function fillScreens<T extends ParentNode>(
	shell: T,
	create: typeof createScreen,
	sections: readonly Section[],
	families: ReadonlyMap<Owner, readonly string[]>,
): T {
	for (const section of sections) {
		const screen = requireValue(shell.querySelector(`[data-workbench-screen="${section.id}"]`))
		if (!screen.hasChildNodes()) screen.append(create(document, section, families))
	}
	return shell
}

/**
 * Reads the box and the name that a button shows.
 * @param button - The button.
 * @returns Its width and its height in whole pixels, its `aria-label`, and its `title`.
 */
export function readFace(
	button: HTMLButtonElement,
): readonly [number, number, string | null, string] {
	const { width, height } = button.getBoundingClientRect()
	return [Math.round(width), Math.round(height), button.ariaLabel, button.title]
}

/**
 * Reads where the page stands beside a Collapse panel that holds one state of its motion.
 * @param root - The element that holds the panel and grows with it.
 * @param panel - The panel, which keeps the state.
 * @param state - The classes the engine writes in that state.
 * @param size - The height, or the width of a horizontal panel, that the engine writes.
 * @returns The height of the root, then the top and the left of the panel from the root.
 */
export function readCollapseState(
	root: HTMLElement,
	panel: HTMLElement,
	state: readonly string[],
	size = '',
): readonly [number, number, number] {
	panel.classList.remove('collapse', 'collapsing', 'show')
	panel.classList.add(...state)
	panel.style.transition = 'none'
	panel.style[panel.classList.contains('collapse-horizontal') ? 'width' : 'height'] = size
	const outer = root.getBoundingClientRect()
	const inner = panel.getBoundingClientRect()
	return [outer.height, inner.top - outer.top, inner.left - outer.left]
}

/**
 * Lists the moments at which a Collapse panel makes the page jump: its size and the page agree at the
 * two ends of the motion only where every space beside the panel lies inside it.
 * @param root - The element that holds the panel and grows with it.
 * @param panel - The panel; it ends closed.
 * @returns One `ID MOMENT` line for each jump of more than 1 px: `opening`, `moving`, `opened`, or `closing`.
 */
export function collectCollapseJumps(root: HTMLElement, panel: HTMLElement): readonly string[] {
	const side = panel.classList.contains('collapse-horizontal') ? 'width' : 'height'
	const [closed] = readCollapseState(root, panel, ['collapse'])
	const start = readCollapseState(root, panel, ['collapsing'], '0px')
	const full = side === 'width' ? panel.scrollWidth : panel.scrollHeight
	const end = readCollapseState(root, panel, ['collapsing'], `${full}px`)
	const shown = readCollapseState(root, panel, ['collapse', 'show'])
	const size = panel.getBoundingClientRect()[side]
	const turn = readCollapseState(root, panel, ['collapsing'], `${size}px`)
	readCollapseState(root, panel, ['collapse'])
	const steps: ReadonlyArray<readonly [string, readonly number[]]> = [
		['opening', [start[0] - closed]],
		['moving', [side === 'width' ? end[0] - start[0] : 0, end[1] - start[1], end[2] - start[2]]],
		['opened', shown.map((value, index) => value - Number(end[index]))],
		['closing', turn.map((value, index) => value - Number(shown[index]))],
	]
	return steps
		.filter(([, moves]) => moves.some((move) => Math.abs(move) > 1))
		.map(([moment]) => `${panel.id} ${moment}`)
}

/**
 * Reads the refusal a Prices cell names under itself.
 * @param name - The cell's accessible name, such as `Price (required) PL-107`.
 * @returns The text of the element the cell's `aria-describedby` points at.
 */
export function readPriceFeedback(name: string): string | undefined {
	return document.getElementById(String(resolveRendered(name).getAttribute('aria-describedby')))
		?.textContent
}

/** Carries a rendered structural reorder fixture: its attached root, the tree host, and its rows in preorder. */
export interface TreeReorderFixture {
	readonly root: HTMLElement
	readonly host: HTMLElement
	readonly rows: readonly HTMLElement[]
}

/**
 * Reads a rendered reorder fixture from its root: the root's tree host and that host's rows in preorder.
 * @param root - Attached fixture root holding one `role="tree"` host.
 * @returns The frozen fixture.
 */
export function readTreeFixture(root: HTMLElement): TreeReorderFixture {
	const host = requireValue(root.querySelector<HTMLElement>('[role="tree"]'))
	return Object.freeze({
		root,
		host,
		rows: Object.freeze(Array.from(host.querySelectorAll<HTMLElement>('[role="treeitem"]'))),
	})
}

/**
 * Renders the structural reorder outline: a Move section toolbar of the four tree commands beside a
 * tree of Guides(1), Setup(2), Install(2), Reference(1), Events(2), and Archive(1).
 * @param host - Attribute text the tree host carries. Default: `data-vn-reorder`.
 * @param archive - Attribute text the Archive row carries. Default: none.
 * @returns The attached fixture; removing its root is the caller's.
 */
export function renderTreeOutline(host = 'data-vn-reorder', archive = ''): TreeReorderFixture {
	const root = document.createElement('div')
	root.innerHTML = `<div role="toolbar" aria-label="Move section">
	<button type="button" command="--previous" commandfor="tree-outline">Move up</button>
	<button type="button" command="--next" commandfor="tree-outline">Move down</button>
	<button type="button" command="--indent" commandfor="tree-outline">Indent</button>
	<button type="button" command="--outdent" commandfor="tree-outline">Outdent</button>
	<button type="button">Outside</button>
</div>
<div class="list-group" role="tree" aria-label="Sections" id="tree-outline" data-vn-tree ${host}>
	<div class="list-group-item" role="treeitem" aria-level="1" aria-expanded="true">Guides</div>
	<div class="list-group-item" role="treeitem" aria-level="2">Setup</div>
	<div class="list-group-item" role="treeitem" aria-level="2">Install</div>
	<div class="list-group-item" role="treeitem" aria-level="1" aria-expanded="true">Reference</div>
	<div class="list-group-item" role="treeitem" aria-level="2">Events</div>
	<div class="list-group-item" role="treeitem" aria-level="1" ${archive}>Archive</div>
</div>`
	document.body.append(root)
	return readTreeFixture(root)
}

/**
 * Renders a reorder tree whose branch rows carry their own tree commands: a Guides branch with a
 * Move Guides down button, its Setup child, and an Archive link row with a Move Archive down button.
 * @returns The attached fixture; removing its root is the caller's.
 */
export function renderTreeCommandRows(): TreeReorderFixture {
	const root = document.createElement('div')
	root.innerHTML = `<div class="list-group" role="tree" aria-label="Sections" id="tree-rows" data-vn-tree data-vn-reorder>
	<div class="list-group-item" role="treeitem" aria-level="1" aria-expanded="true" aria-label="Guides">Guides <button type="button" command="--next" commandfor="tree-rows">Move Guides down</button></div>
	<div class="list-group-item" role="treeitem" aria-level="2" aria-label="Setup">Setup</div>
	<a class="list-group-item" role="treeitem" aria-level="1" aria-label="Archive" href="#tree-gate">Archive <button type="button" command="--next" commandfor="tree-rows">Move Archive down</button></a>
</div>`
	document.body.append(root)
	return readTreeFixture(root)
}

/**
 * Renders a reorder tree with an unloaded lazy Archive branch followed by Shared and Notes rows.
 * @returns The attached fixture; removing its root is the caller's.
 */
export function renderTreeLazyOutline(): TreeReorderFixture {
	const root = document.createElement('div')
	root.innerHTML = `<div class="list-group" role="tree" aria-label="Archive" data-vn-tree data-vn-reorder>
	<div class="list-group-item" role="treeitem" aria-level="1" aria-expanded="false" data-vn-lazy>Archive</div>
	<div class="list-group-item" role="treeitem" aria-level="1">Shared</div>
	<div class="list-group-item" role="treeitem" aria-level="1">Notes</div>
</div>`
	document.body.append(root)
	return readTreeFixture(root)
}

/**
 * Reads a tree host's rows in document order as `Name(level)` entries.
 * @param host - Tree host.
 * @returns Each direct child's `aria-label`, or its trimmed text, with its `aria-level`, comma-joined.
 */
export function readTreeOrder(host: Element): string {
	return Array.from(
		host.children,
		(row) =>
			`${(row.getAttribute('aria-label') ?? row.textContent).trim()}(${row.getAttribute('aria-level')})`,
	).join(', ')
}

/**
 * Rewrites, once, the level of the sibling row its `data-tree-rewrite` attribute names when the
 * platform moves it with its state, as application work reentering a structural move would.
 */
export class TreeRowReaction extends HTMLElement {
	/** Writes level 1 on the named sibling row and drops the attribute, so a later move rewrites nothing. */
	connectedMoveCallback(): void {
		const name = this.getAttribute('data-tree-rewrite')
		if (name === null) return
		this.removeAttribute('data-tree-rewrite')
		Array.from(this.parentElement?.children ?? [])
			.find((row) => row.textContent.trim() === name)
			?.setAttribute('aria-level', '1')
	}
}

/**
 * Renders {@link renderTreeOutline} with its Archive row replaced by a {@link TreeRowReaction} that
 * rewrites Events to level 1 on its first state-preserving move.
 * @returns The attached fixture; removing its root is the caller's.
 */
export function renderTreeReactionOutline(): TreeReorderFixture {
	if (!customElements.get('vn-tree-row-reaction'))
		customElements.define('vn-tree-row-reaction', TreeRowReaction)
	const fixture = renderTreeOutline()
	const archive = requireValue(fixture.rows[5])
	const replacement = document.createElement('vn-tree-row-reaction')
	for (const attribute of archive.attributes)
		replacement.setAttribute(attribute.name, attribute.value)
	replacement.setAttribute('data-tree-rewrite', 'Events')
	replacement.append(...archive.childNodes)
	archive.replaceWith(replacement)
	return readTreeFixture(fixture.root)
}

/** Reports each layout reading of a tree row, which the platform answers. */
export class TreeRowProbe extends HTMLElement {
	/** Reports the reading, then answers with the row's own boxes. */
	override getClientRects(): DOMRectList {
		this.dispatchEvent(new Event('reading', { bubbles: true }))
		return super.getClientRects()
	}
}

/**
 * Renders a tree of the closed branches Guides, Reference, and Archive, each over one item, whose
 * last branch is a {@link TreeRowProbe}, and records each layout reading of that branch.
 * @returns The attached fixture and its results; removing its root is the caller's.
 */
export function renderTreeResults(): TreeReorderFixture & {
	readonly results: RecorderInterface<readonly [Event]>
} {
	if (!customElements.get('vn-tree-row-probe'))
		customElements.define('vn-tree-row-probe', TreeRowProbe)
	const root = document.createElement('div')
	root.innerHTML = `<div role="tree" aria-label="Sections">${['Guides', 'Reference', 'Archive']
		.map((name) => {
			const tag = name === 'Archive' ? 'vn-tree-row-probe' : 'div'
			return `<${tag} role="treeitem" aria-level="1" aria-expanded="false" style="display:block">${name}</${tag}><div role="treeitem" aria-level="2">${name} notes</div>`
		})
		.join('')}</div>`
	document.body.append(root)
	const results = createRecorder<readonly [Event]>()
	root.addEventListener('reading', results.handler)
	return Object.freeze({ ...readTreeFixture(root), results: results })
}

/**
 * Renders the structural reorder outline of {@link renderTreeOutline} for the pointer path: every
 * row leads with a drag grip, and the host carries `data-vn-drag` beside `data-vn-reorder`.
 * @param host - Further attribute text the tree host carries. Default: none.
 * @param archive - Attribute text the Archive row carries. Default: none.
 * @param group - The host's `data-vn-drag` value, which names its Drag group. Default: none.
 * @returns The attached fixture; removing its root is the caller's.
 */
export function renderTreeGrips(host = '', archive = '', group = ''): TreeReorderFixture {
	const root = document.createElement('div')
	const rows: ReadonlyArray<readonly [string, number, string]> = [
		['Guides', 1, 'aria-expanded="true"'],
		['Setup', 2, ''],
		['Install', 2, ''],
		['Reference', 1, 'aria-expanded="true"'],
		['Events', 2, ''],
		['Archive', 1, archive],
	]
	root.innerHTML = `<div class="list-group" role="tree" aria-label="Sections" id="tree-grips" data-vn-tree data-vn-reorder data-vn-drag="${group}" ${host}>${rows
		.map(
			([name, level, extra]) =>
				`<div class="list-group-item" role="treeitem" aria-level="${level}" aria-label="${name}" ${extra}><span style="display:inline-block;width:24px;height:24px;touch-action:none" draggable="true" aria-hidden="true">||</span>${name}</div>`,
		)
		.join('')}</div>`
	document.body.append(root)
	return readTreeFixture(root)
}

/**
 * Drags a grip with the real mouse through native drag and drops it at a point on a target row.
 * @param grip - Draggable grip inside the dragged row.
 * @param target - Row that locates the drop.
 * @param y - Vertical offset from the target's top edge.
 * @returns Completion after the release; parking the mouse is the caller's `releaseNativeDrag`.
 */
export async function dropTreeGrip(grip: Element, target: Element, y: number): Promise<void> {
	await startNativeDrag(grip)
	await moveNativeDrag(target, { x: 60, y })
	await releaseMouse(readProtocolPoint(target, { x: 60, y }))
}

/**
 * Creates a command button that names a host and appends it to a row.
 * @param row - Row that receives the button.
 * @param host - Host the button's `commandfor` names.
 * @param name - The button's text, which names it.
 * @param command - The custom command it invokes, such as `--next`.
 * @returns The appended button.
 */
export function createCommandButton(
	row: Element,
	host: Element,
	name: string,
	command: string,
): HTMLButtonElement {
	const button = row.ownerDocument.createElement('button')
	button.type = 'button'
	button.textContent = name
	button.setAttribute('command', command)
	button.setAttribute('commandfor', host.id)
	row.append(button)
	return button
}

/**
 * Renders a flat sortable list of Notes and Drafts in a Drag group, each item with a grip and a
 * Move forward command, and appends it to a root.
 * @param root - Element that receives the list.
 * @param group - The `data-vn-drag` group value.
 * @returns The appended list.
 */
export function renderTreeShelf(root: Element, group: string): HTMLUListElement {
	const list = root.ownerDocument.createElement('ul')
	list.id = 'tree-shelf'
	list.setAttribute('data-vn-drag', group)
	list.setAttribute('aria-label', 'Shelf')
	list.innerHTML = ['Notes', 'Drafts']
		.map(
			(name) =>
				`<li tabindex="0" aria-label="${name}"><span style="display:inline-block;width:24px;height:24px;touch-action:none" draggable="true" aria-hidden="true">||</span>${name}</li>`,
		)
		.join('')
	for (const item of list.children)
		createCommandButton(item, list, `Move ${item.getAttribute('aria-label')} forward`, '--forward')
	root.append(list)
	return list
}

/** Supplies the two boot orders of a scope that composes Drag and Tree on one host. */
export const TREE_POINTER_ORDERS = Object.freeze([
	{ name: 'Drag boots first', order: ['drag', 'tree'] },
	{ name: 'Tree boots first', order: ['tree', 'drag'] },
] as const)

/** Names the five notifications of one structural pointer move in the order they fire. */
export const TREE_POINTER_EVENTS = Object.freeze([
	'start.vn.drag',
	'move.vn.drag',
	'move.vn.tree',
	'change.vn.tree',
	'end.vn.drag',
])

/**
 * Records every Drag and Tree reorder notification a host dispatches, by event type, until the signal aborts.
 * @param host - Tree host that also carries a Drag.
 * @param signal - Ends the recording.
 * @returns The recorder; each call carries one event type.
 */
export function recordTreePointer(
	host: HTMLElement,
	signal: AbortSignal,
): RecorderInterface<readonly [string]> {
	const recorder = createRecorder<readonly [string]>()
	for (const name of TREE_POINTER_EVENTS)
		host.addEventListener(name, (event) => recorder.handler(event.type), { signal })
	return recorder
}

/**
 * Supplies the construction orders and option sources that try to put a structural tree beside a
 * grid layout on one host; `order` names which engine is built first and `source` where the grid
 * layout comes from.
 */
export const TREE_LAYOUT_CASES = Object.freeze([
	{
		name: 'host markup, Tree first',
		source: 'markup',
		order: ['tree', 'drag'],
		reorder: 'markup',
		outcomes: ['TREE_LAYOUT', 'built'],
	},
	{
		name: 'host markup, Drag first',
		source: 'markup',
		order: ['drag', 'tree'],
		reorder: 'markup',
		outcomes: ['built', 'TREE_LAYOUT'],
	},
	{
		name: 'plugin option, Tree first',
		source: 'plugin',
		order: ['tree', 'drag'],
		reorder: 'markup',
		outcomes: ['built', 'TREE_LAYOUT'],
	},
	{
		name: 'plugin option, Drag first',
		source: 'plugin',
		order: ['drag', 'tree'],
		reorder: 'markup',
		outcomes: ['built', 'TREE_LAYOUT'],
	},
	{
		name: 'factory option, Tree first',
		source: 'factory',
		order: ['tree', 'drag'],
		reorder: 'markup',
		outcomes: ['built', 'TREE_LAYOUT'],
	},
	{
		name: 'factory option, Drag first',
		source: 'factory',
		order: ['drag', 'tree'],
		reorder: 'markup',
		outcomes: ['built', 'TREE_LAYOUT'],
	},
	{
		name: 'plugin option, Tree first with reorder from its option',
		source: 'plugin',
		order: ['tree', 'drag'],
		reorder: 'option',
		outcomes: ['built', 'TREE_LAYOUT'],
	},
	{
		name: 'factory option, Drag first with reorder from the Tree option',
		source: 'factory',
		order: ['drag', 'tree'],
		reorder: 'option',
		outcomes: ['built', 'TREE_LAYOUT'],
	},
] as const)

/** Supplies the Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1) outline as 40-pixel rows stacked from the top. */
export const TREE_SLOT_ROWS = Object.freeze(
	(
		[
			[1, true],
			[2, false],
			[2, false],
			[1, true],
			[2, false],
			[1, false],
		] as const
	).map(([level, branch], at) =>
		Object.freeze({
			level,
			branch,
			box: Object.freeze({ top: at * 40, left: 0, width: 200, height: 40 }),
		}),
	),
)

/** Supplies pointer drops over {@link TREE_SLOT_ROWS}, with hidden rows by index, and the slot each must find. */
export const TREE_SLOT_CASES = Object.freeze([
	{
		name: 'a branch row middle takes the branch inside as its last child',
		source: 5,
		hidden: [],
		point: { x: 10, y: 140 },
		slot: { index: 5, parent: 3, before: undefined, cue: 4, edge: 'bottom' },
	},
	{
		name: 'a horizontal position far outside the rows changes nothing',
		source: 5,
		hidden: [],
		point: { x: -500, y: 140 },
		slot: { index: 5, parent: 3, before: undefined, cue: 4, edge: 'bottom' },
	},
	{
		name: 'a branch row bottom quarter drops after its whole branch',
		source: 0,
		hidden: [],
		point: { x: 10, y: 158 },
		slot: { index: 2, parent: undefined, before: 5, cue: 4, edge: 'bottom' },
	},
	{
		name: 'a branch row top quarter drops before it',
		source: 0,
		hidden: [],
		point: { x: 10, y: 122 },
		slot: { index: 0, parent: undefined, before: 3, cue: 3, edge: 'top' },
	},
	{
		name: 'a leaf row top half drops before it',
		source: 5,
		hidden: [],
		point: { x: 10, y: 45 },
		slot: { index: 1, parent: 0, before: 1, cue: 1, edge: 'top' },
	},
	{
		name: 'a leaf row bottom half drops after it',
		source: 5,
		hidden: [],
		point: { x: 10, y: 75 },
		slot: { index: 2, parent: 0, before: 2, cue: 1, edge: 'bottom' },
	},
	{
		name: 'a collapsed branch takes the drop inside and its own row takes the cue',
		source: 5,
		hidden: [4],
		point: { x: 10, y: 140 },
		slot: { index: 5, parent: 3, before: undefined, cue: 3, edge: 'bottom' },
	},
	{
		name: 'a pointer below every row drops after the last shown row',
		source: 0,
		hidden: [],
		point: { x: 10, y: 1000 },
		slot: { index: 3, parent: undefined, before: undefined, cue: 5, edge: 'bottom' },
	},
	{
		name: 'a pointer above every row drops before the first shown row',
		source: 5,
		hidden: [],
		point: { x: 10, y: -50 },
		slot: { index: 0, parent: undefined, before: 0, cue: 0, edge: 'top' },
	},
	{
		name: 'a pointer over the branch own descendant finds no slot',
		source: 0,
		hidden: [],
		point: { x: 10, y: 60 },
		slot: undefined,
	},
	{
		name: 'a root index past the rows finds no slot',
		source: 6,
		hidden: [],
		point: { x: 10, y: 140 },
		slot: undefined,
	},
	{
		name: 'a fractional root index finds no slot',
		source: 0.5,
		hidden: [],
		point: { x: 10, y: 140 },
		slot: undefined,
	},
	{
		name: 'every row outside the branch hidden finds no slot',
		source: 0,
		hidden: [3, 4, 5],
		point: { x: 10, y: 140 },
		slot: undefined,
	},
])

/** Carries one reference section's registry row, its parsed markup, and the hashes a Related link can name. */
export interface SectionResult {
	readonly section: Section
	readonly root: DocumentFragment
	readonly hashes: ReadonlySet<string>
}

/** Names the part a child of a figure's caption plays; `other` plays none the standard admits. */
export type CaptionPart = 'title' | 'badge' | 'list' | 'description' | 'other'

/** Lists the element forms the section standard fixes, each as a tag and its whole class list. */
export const SECTION_FORMS = Object.freeze({
	sprite: 'svg.d-none',
	row: 'div.row.row-cols-1.row-cols-lg-2.g-4',
	column: 'div.col.d-flex',
	wide: 'div.col-lg-12.d-flex',
	related: 'p.small.text-body-secondary.mt-4.mb-0',
	reference: 'a.link-body-emphasis',
	card: 'figure.card.flex-fill.mb-0',
	bare: 'figure.flex-fill.mb-0',
	footer: 'figcaption.card-footer.bg-transparent.small',
	caption: 'figcaption.small.mt-3.px-1',
	title: 'span.d-block.fw-semibold',
	badge: 'span.badge.text-bg-secondary',
	list: 'code.text-body-secondary',
	description: 'span.d-block.text-body-secondary',
	table: 'dl.row.small.mb-0',
	name: 'dt.col-12.col-md-4.font-monospace.text-break',
	sense: 'dd.col-12.col-md-8.text-body-secondary',
	hint: 'p.d-flex.d-lg-none.align-items-center.gap-2.small.text-body-secondary.mb-2',
	scroller: 'div.table-responsive',
	grid: 'table.table.table-sm.align-middle.mb-0',
})

/** Lists a caption's parts in the order the section standard gives them. */
export const CAPTION_PARTS: readonly CaptionPart[] = Object.freeze([
	'title',
	'badge',
	'list',
	'description',
])

/** Lists the classes of a structural label in the order the section standard gives them. */
export const LABEL_RUN: readonly string[] = Object.freeze([
	'small',
	'text-uppercase',
	'fw-semibold',
	'font-monospace',
	'text-body-secondary',
])

/** Matches a specimen element that the bare figure form holds: a card, a navbar, or a page frame. */
export const FRAME_SELECTOR = '.card, .navbar, .bg-page'

/** Matches an element whose class holds content wider than itself, by a sideways scroll or by one truncated line. */
export const OVERFLOW_SELECTOR =
	'[class*="table-responsive"], .overflow-auto, .overflow-scroll, .overflow-x-auto, .overflow-x-scroll, .text-truncate'

/** Matches a `datetime` value that opens with a date or a month in numerals. */
export const NUMERAL_DATE = /^\d{4}-\d{2}(?:-\d{2})?(?:T|$)/u

/** Matches a month name beside a day or a year. */
export const MONTH_DATE =
	/\b\d{1,2}(?:st|nd|rd|th)?(?:\s+of)?[\s-]+(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec)\b(?:[.,]*[\s-]+\d{4}\b)?|\b(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec)\b\.?[\s-]+\d{1,4}(?:st|nd|rd|th)?\b(?:,\s+\d{4}\b)?/gu

/**
 * Parses the markup of every reference section in registry order.
 * @param groups - The registry's groups; a group marked `area` holds no reference section.
 * @param fragments - The markup of each section file by section id. A section with no entry has no file and gives no reading.
 * @returns One reading per section file, with the hash of every destination the groups hold. The markup is parsed into an inert template, so no script runs and nothing is laid out.
 */
export function readSectionMarkup(
	groups: ReadonlyArray<{ readonly area?: boolean; readonly sections: readonly Section[] }>,
	fragments: Readonly<Record<string, string>>,
): readonly SectionResult[] {
	const hashes = new Set(
		groups.flatMap((group) => group.sections.map((section) => `#${section.id}`)),
	)
	return groups
		.filter((group) => group.area !== true)
		.flatMap((group) => group.sections)
		.flatMap((section) => {
			const markup = fragments[section.id]
			if (markup === undefined) return []
			const template = document.createElement('template')
			template.innerHTML = markup
			return [{ section, root: template.content, hashes }]
		})
}

/**
 * Collects what one scan finds across the results, each finding opened by its section's id.
 * @returns Every finding as `SECTION: ELEMENT: what stands, what the rule asks`, in registry order.
 */
export function collectDepartures(
	results: readonly SectionResult[],
	scan: (result: SectionResult) => readonly string[],
): readonly string[] {
	return results.flatMap((result) =>
		scan(result).map((finding) => `${result.section.id}: ${finding}`),
	)
}

/** Reads an element's text with each run of whitespace as one space. */
export function readPlainText(element: Element): string {
	return element.textContent.replaceAll(/\s+/gu, ' ').trim()
}

/** Describes an element by its tag and classes, such as `p.small.mb-0`. */
export function describeForm(element: Element): string {
	return [element.localName, ...element.classList].join('.')
}

/** Checks whether an element holds the tag and exactly the classes a form such as `p.small.mb-0` names, in any order. */
export function matchesForm(element: Element, form: string): boolean {
	const [tag, ...names] = form.split('.')
	return (
		element.localName === tag &&
		element.classList.length === names.length &&
		names.every((name) => element.classList.contains(name))
	)
}

/**
 * Describes where an element stands in a section.
 * @returns The `aria-labelledby` of the figure that holds the element, then the element by its id, or by its tag and first words, or by its form where it holds no text. A figure reads as its own `aria-labelledby`.
 */
export function describePlace(element: Element): string {
	const label = element.closest('figure[aria-labelledby]')?.getAttribute('aria-labelledby')
	if (element.localName === 'figure') return `figure ${label ?? describeForm(element)}`
	const text = readPlainText(element)
	const name =
		element.id === ''
			? text === ''
				? describeForm(element)
				: `${element.localName} "${text.slice(0, 40)}"`
			: `${element.localName}#${element.id}`
	return label === undefined || label === null ? name : `${label} ${name}`
}

/** Counts the sentences of an English text. */
export function countSentences(text: string): number {
	return [...new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text)].length
}

/** Collects a section's own figures, leaving out each figure a specimen holds inside another. */
export function collectSectionFigures(root: ParentNode): readonly Element[] {
	return [...root.querySelectorAll('figure')].filter((figure) => !figure.matches('figure figure'))
}

/** Reads a figure's own caption. */
export function readFigureCaption(figure: Element): Element | undefined {
	return [...figure.children].find((child) => child.localName === 'figcaption')
}

/** Checks whether an element is a paragraph that opens with `Related`. */
export function matchesRelatedLine(element: Element): boolean {
	return element.localName === 'p' && readPlainText(element).startsWith('Related')
}

/**
 * Reads the root rows of a section file.
 * @returns Every top-level `div` with the class `row`, or the first top-level `div` where none has it; empty where no `div` stands at the top level.
 */
export function readSectionRows(root: DocumentFragment): readonly Element[] {
	const blocks = [...root.children].filter((child) => child.localName === 'div')
	const rows = blocks.filter((block) => block.classList.contains('row'))
	return rows.length === 0 ? blocks.slice(0, 1) : rows
}

/** Scans rule 1 of the section standard: an optional sprite, one root row, and one Related line, in that order and alone. */
export function scanSectionLayout({ root }: SectionResult): readonly string[] {
	const children = [...root.children]
	const row = readSectionRows(root)[0]
	const line = children.slice(-1).find(matchesRelatedLine)
	return [
		...children
			.filter(
				(child, index) =>
					child !== row &&
					child !== line &&
					!(index === 0 && matchesForm(child, SECTION_FORMS.sprite)),
			)
			.map(
				(child) =>
					`${describePlace(child)}: ${describeForm(child)} stands at the top level, which holds an optional sprite, one root row, and one Related line alone`,
			),
		...(row === undefined ? ['section file: no root row stands, one root row stands'] : []),
		...(line === undefined
			? ['section file: no Related line closes the top level, one Related line stands last']
			: []),
	]
}

/** Scans rule 2 of the section standard: the class list of the root row. */
export function scanSectionRow({ root }: SectionResult): readonly string[] {
	const rows = readSectionRows(root)
	return rows.length === 0
		? [`section file: no root row stands, the root row is ${SECTION_FORMS.row}`]
		: rows
				.filter((row) => !matchesForm(row, SECTION_FORMS.row))
				.map((row) => `root row: ${describeForm(row)}, the root row is ${SECTION_FORMS.row}`)
}

/** Scans rule 3 of the section standard: the form of each child of the root row and the one figure it holds. */
export function scanSectionColumns({ root }: SectionResult): readonly string[] {
	return [
		...[...root.children]
			.filter((child) => child.localName === 'figure')
			.map(
				(figure) =>
					`${describePlace(figure)}: stands at the top level, a column of the root row holds each figure`,
			),
		...readSectionRows(root)
			.flatMap((row) => [...row.children])
			.flatMap((column) => {
				const figure = column.querySelector(':scope > figure')
				const place = describePlace(figure ?? column)
				const form =
					matchesForm(column, SECTION_FORMS.column) || matchesForm(column, SECTION_FORMS.wide)
				const alone = figure !== null && column.childElementCount === 1
				return [
					...(form
						? []
						: [
								`${place}: ${describeForm(column)} stands as a child of the root row, a column is ${SECTION_FORMS.column} or ${SECTION_FORMS.wide}`,
							]),
					...(!form || alone
						? []
						: [
								`${place}: the column holds ${[...column.children].map(describeForm).join(' and ') || 'nothing'}, a column holds one figure`,
							]),
				]
			}),
	]
}

/** Scans rule 4 of the section standard: the class list, the text, and the links of the Related line. */
export function scanRelatedLine({ root, hashes }: SectionResult): readonly string[] {
	const lines = [...root.querySelectorAll('p')].filter(
		(line) => line.closest('figure') === null && matchesRelatedLine(line),
	)
	return lines.length === 0
		? [`section file: no Related line stands, every section has one as ${SECTION_FORMS.related}`]
		: lines.flatMap((line) => {
				const links = [...line.querySelectorAll('a')]
				const text = readPlainText(line)
				const asked = `Related: ${new Intl.ListFormat('en').format(links.map(readPlainText))}.`
				return [
					...(matchesForm(line, SECTION_FORMS.related)
						? []
						: [`Related line: ${describeForm(line)}, the line is ${SECTION_FORMS.related}`]),
					...(links.length >= 1 && links.length <= 5
						? []
						: [`Related line: ${links.length} links, the line holds one to five`]),
					...(text === asked ? [] : [`Related line: "${text}", the line reads "${asked}"`]),
					...links
						.filter((link) => !matchesForm(link, SECTION_FORMS.reference))
						.map(
							(link) =>
								`Related line a "${readPlainText(link)}": ${describeForm(link)}, each link is ${SECTION_FORMS.reference}`,
						),
					...links
						.filter((link) => !hashes.has(link.getAttribute('href') ?? ''))
						.map(
							(link) =>
								`Related line a "${readPlainText(link)}": href ${link.getAttribute('href') ?? 'absent'}, each link names the hash of a destination the registry holds`,
						),
				]
			})
}

/** Scans rule 6 of the section standard: a registry lead of one sentence that ends with a period. */
export function scanSectionLead({ section }: SectionResult): readonly string[] {
	const count = countSentences(section.lead)
	return [
		...(count === 1 ? [] : [`lead "${section.lead}": ${count} sentences, a lead is one sentence`]),
		...(section.lead.endsWith('.')
			? []
			: [`lead "${section.lead}": no closing period, a lead ends with a period`]),
	]
}

/** Scans rule 7 of the section standard: the card or bare form of each figure, its body, its caption, and the specimen each form admits. */
export function scanFigureForms({ root }: SectionResult): readonly string[] {
	return collectSectionFigures(root).flatMap((figure) => {
		const place = describePlace(figure)
		const card = figure.classList.contains('card')
		const form = card ? SECTION_FORMS.card : SECTION_FORMS.bare
		const held = figure.querySelector(OVERFLOW_SELECTOR) !== null
		const caption = readFigureCaption(figure)
		const footer = card ? SECTION_FORMS.footer : SECTION_FORMS.caption
		const parts = [...figure.children].filter((child) => child !== caption)
		const specimens = card ? parts.flatMap((part) => [...part.children]) : parts
		const framed = specimens.length === 1 && specimens[0]?.matches(FRAME_SELECTOR) === true
		return [
			...(matchesForm(figure, form) || (held && matchesForm(figure, `${form}.min-w-0`))
				? []
				: [
						`${place}: ${describeForm(figure)}, the figure is ${form}${held ? ' with an optional min-w-0' : ''}`,
					]),
			...(parts.length === 1 && figure.lastElementChild === caption
				? []
				: [
						`${place}: the figure holds ${[...figure.children].map(describeForm).join(' and ') || 'nothing'}, a figure holds one specimen and then its caption`,
					]),
			...parts
				.filter((part) => card && !(part.localName === 'div' && part.classList[0] === 'card-body'))
				.map(
					(part) =>
						`${place}: ${describeForm(part)} holds the specimen, the card form holds it in div.card-body`,
				),
			...(caption === undefined || matchesForm(caption, footer)
				? []
				: [`${place}: ${describeForm(caption)}, the caption of this form is ${footer}`]),
			...(card && framed
				? [
						`${place}: the card form holds ${specimens.map(describeForm).join()}, the bare form holds a specimen that is itself a card, a navbar, or a page frame`,
					]
				: []),
			...(!card && !framed
				? [
						`${place}: the bare form holds ${specimens.map(describeForm).join(' and ') || 'nothing'}, the card form holds a specimen that is no card, navbar, or page frame`,
					]
				: []),
		]
	})
}

/** Scans rule 8 of the section standard: the `aria-labelledby` of each figure names the id of its caption's title. */
export function scanFigureLabels({ root }: SectionResult): readonly string[] {
	return collectSectionFigures(root).flatMap((figure) => {
		const label = figure.getAttribute('aria-labelledby')
		const title = readFigureCaption(figure)?.querySelector('.fw-semibold')
		const stands = `aria-labelledby ${label === null ? 'is absent' : `names ${label}`}`
		return title === undefined || title === null
			? [`${describePlace(figure)}: ${stands} and the caption holds no title, it names the title`]
			: title.id !== '' && title.id === label
				? []
				: [
						`${describePlace(figure)}: ${stands}, it names the id of the title "${readPlainText(title)}", ${title.id === '' ? 'which has none' : title.id}`,
					]
	})
}

/** Reads the part a caption's child plays, where `title` is the caption's first `.fw-semibold` element. */
export function readCaptionPart(child: Element, title: Element | null): CaptionPart {
	if (title !== null && child.contains(title)) return 'title'
	if (child.classList.contains('badge')) return 'badge'
	if (child.localName === 'code') return 'list'
	return child.localName === 'span' ? 'description' : 'other'
}

/**
 * Checks whether a specimen's elements hold a class or attribute that a caption's class list names.
 * @param token - A class, an attribute, an attribute with its value, or a class with one placeholder in braces, such as `btn-{color}`, which any class of that shape holds.
 */
export function matchesListToken(token: string, elements: readonly Element[]): boolean {
	const [head = '', tail] = token.split(/\{[^{}]+\}/u)
	const [name = '', ...values] = token.split('=')
	const value = values.join('=').replaceAll('"', '')
	return elements.some(
		(element) =>
			element.classList.contains(token) ||
			(tail !== undefined &&
				[...element.classList].some(
					(held) =>
						held.length > head.length + tail.length && held.startsWith(head) && held.endsWith(tail),
				)) ||
			(values.length === 0
				? element.hasAttribute(token)
				: name !== '' && element.getAttribute(name) === value),
	)
}

/** Scans the order of a caption's children, its bare text, and the title and description every caption has. */
export function scanCaptionOrder(caption: Element): readonly string[] {
	const title = caption.querySelector('.fw-semibold')
	const children = [...caption.children]
	const parts = children.map((child) => readCaptionPart(child, title))
	return [
		...(parts.includes('title') ? [] : ['the caption holds no title, a caption opens with one']),
		...(parts.includes('description')
			? []
			: ['the caption holds no description, every caption has one']),
		...[...caption.childNodes]
			.filter((node) => node instanceof Text && node.data.trim() !== '')
			.map(
				(node) =>
					`bare text "${(node.textContent ?? '').replaceAll(/\s+/gu, ' ').trim()}", a caption holds its title, badge, class list, and description alone`,
			),
		...children.flatMap((child, index) => {
			const part = parts[index] ?? 'other'
			const earlier = parts.slice(0, index)
			if (part === 'other')
				return [
					`${describeForm(child)} stands in the caption, a caption holds its title, badge, class list, and description alone`,
				]
			if (earlier.includes(part))
				return [`a second ${part} "${readPlainText(child)}", a caption holds one ${part}`]
			const passed = CAPTION_PARTS.slice(CAPTION_PARTS.indexOf(part) + 1).find((later) =>
				earlier.includes(later),
			)
			return passed === undefined
				? []
				: [`the ${part} stands after the ${passed}, the order is ${CAPTION_PARTS.join(', ')}`]
		}),
	]
}

/** Scans the form, the id, the first letter, and the length of a caption's title. */
export function scanCaptionTitle(caption: Element): readonly string[] {
	const title = caption.querySelector('.fw-semibold')
	const holder = [...caption.children].find((child) => title !== null && child.contains(title))
	if (title === null || holder === undefined) return []
	const text = readPlainText(title)
	const count = text.split(' ').length
	return [
		...(matchesForm(holder, SECTION_FORMS.title)
			? []
			: [
					`the title "${text}" stands as ${describeForm(holder)}${holder === title ? '' : ` around ${[...holder.children].map(describeForm).join(' and ')}`}, a title is ${SECTION_FORMS.title}`,
				]),
		...(title.id.endsWith('-title')
			? []
			: [
					`the title "${text}" has ${title.id === '' ? 'no id' : `the id ${title.id}`}, its id ends in -title`,
				]),
		...(/^\p{Ll}/u.test(text)
			? [`the title "${text}" opens in lowercase, a title is in sentence case`]
			: []),
		...(count <= 6
			? []
			: [
					`the title "${text}" holds ${count} ${count === 1 ? 'word' : 'words'}, a title holds one to six`,
				]),
	]
}

/** Scans the form of each badge in a caption against the kind of its section. */
export function scanCaptionBadge(caption: Element, kind: Section['kind']): readonly string[] {
	return [...caption.querySelectorAll('.badge')].flatMap((badge) => [
		...(matchesForm(badge, SECTION_FORMS.badge)
			? []
			: [`the badge stands as ${describeForm(badge)}, a badge is ${SECTION_FORMS.badge}`]),
		...(readPlainText(badge) === 'Veneer'
			? []
			: [`the badge reads "${readPlainText(badge)}", a badge reads Veneer`]),
		...(kind === 'bootstrap-class' || kind === 'veneer-engine'
			? []
			: [
					`a badge stands in a section of the ${kind ?? 'undeclared'} kind, a section of a Veneer kind carries none`,
				]),
	])
}

/** Scans the form of a caption's class list and each class or attribute it names against the specimen's elements. */
export function scanCaptionList(caption: Element, elements: readonly Element[]): readonly string[] {
	return [...caption.children]
		.filter((child) => child.localName === 'code')
		.flatMap((list) => [
			...(matchesForm(list, SECTION_FORMS.list)
				? []
				: [
						`the class list "${readPlainText(list)}" stands as ${describeForm(list)}, a class list is ${SECTION_FORMS.list}`,
					]),
			...(readPlainText(list).match(/(?:[^\s"]|"[^"]*")+/gu) ?? [])
				.filter((token) => !matchesListToken(token, elements))
				.map(
					(token) =>
						`the class list names ${token}, which the specimen does not hold, each name stands in the specimen's markup`,
				),
		])
}

/** Scans the form and the length of a caption's descriptions and the class of each `code` element they hold. */
export function scanCaptionDescription(caption: Element): readonly string[] {
	const title = caption.querySelector('.fw-semibold')
	return [
		...[...caption.children]
			.filter((child) => readCaptionPart(child, title) === 'description')
			.flatMap((description) => {
				const text = readPlainText(description)
				const count = countSentences(text)
				return [
					...(matchesForm(description, SECTION_FORMS.description)
						? []
						: [
								`the description stands as ${describeForm(description)}, a description is ${SECTION_FORMS.description}`,
							]),
					...(count >= 1 && count <= 3
						? []
						: [`the description holds ${count} sentences, a description holds one to three`]),
				]
			}),
		...[...caption.querySelectorAll('code')]
			.filter(
				(code) => code.parentElement !== caption && !code.classList.contains('text-body-secondary'),
			)
			.map(
				(code) =>
					`code "${readPlainText(code)}" stands as ${describeForm(code)}, each code element carries text-body-secondary`,
			),
	]
}

/** Scans rule 9 of the section standard: the order of a caption's children and the form of each. */
export function scanCaptions({ section, root }: SectionResult): readonly string[] {
	return collectSectionFigures(root).flatMap((figure) => {
		const caption = readFigureCaption(figure)
		const findings =
			caption === undefined
				? ['the figure holds no caption, a caption holds a title and a description']
				: [
						...scanCaptionOrder(caption),
						...scanCaptionTitle(caption),
						...scanCaptionBadge(caption, section.kind),
						...scanCaptionList(
							caption,
							collectElements(figure).filter((element) => !caption.contains(element)),
						),
						...scanCaptionDescription(caption),
					]
		return findings.map((finding) => `${describePlace(figure)}: ${finding}`)
	})
}

/**
 * Checks whether a figure is a reference table.
 * @returns True if the figure's body directly holds a definition list or a table, and either its title names attributes, options, events, or state or its list sets its names in monospace; false otherwise.
 */
export function matchesReferenceTable(figure: Element): boolean {
	const title = readFigureCaption(figure)?.querySelector('.fw-semibold')
	return (
		figure.querySelector(':scope > .card-body > dl > dt.font-monospace') !== null ||
		(figure.querySelector(
			':scope > * > dl, :scope > * > table, :scope > * > .table-responsive > table',
		) !== null &&
			/\b(?:attribute|option|event|state)s?\b/iu.test(title?.textContent ?? ''))
	)
}

/**
 * Checks whether a reference table compares three or more columns.
 * @returns True if the figure's body holds a sideways scroller whose table opens with a row of three or more cells; false otherwise.
 */
export function matchesComparisonTable(figure: Element): boolean {
	const row = figure.querySelector(':scope > :not(figcaption) > .table-responsive > table tr')
	return (row?.children.length ?? 0) >= 3
}

/** Scans the comparison form of rule 10: the hint, the scroller, the table, and the figure's `min-w-0`. */
export function scanComparisonTable(figure: Element): readonly string[] {
	const parts = [...(figure.querySelector(':scope > :not(figcaption)')?.children ?? [])]
	const scroller = parts.at(-1)
	const table = scroller?.firstElementChild
	return [
		...(figure.classList.contains('card') && figure.classList.contains('min-w-0')
			? []
			: [
					`${describeForm(figure)} holds a comparison table, the figure takes the card form with min-w-0`,
				]),
		...parts
			.slice(0, -1)
			.filter((part, index) => !(index === 0 && matchesForm(part, SECTION_FORMS.hint)))
			.map(
				(part) =>
					`${describeForm(part)} stands before the table, one hint ${SECTION_FORMS.hint} can stand there`,
			),
		...(scroller === undefined || matchesForm(scroller, SECTION_FORMS.scroller)
			? []
			: [`the table stands in ${describeForm(scroller)}, it stands in ${SECTION_FORMS.scroller}`]),
		...(table === null || table === undefined || matchesForm(table, SECTION_FORMS.grid)
			? []
			: [
					`the table stands as ${describeForm(table)}, a comparison table is ${SECTION_FORMS.grid}`,
				]),
	].map((finding) => `${describePlace(figure)}: ${finding}`)
}

/** Scans rule 10 of the section standard: the form of a reference table, its names, and its meanings, or its comparison form. */
export function scanReferenceTables({ root }: SectionResult): readonly string[] {
	return collectSectionFigures(root)
		.filter(matchesReferenceTable)
		.flatMap((figure) => {
			if (matchesComparisonTable(figure)) return scanComparisonTable(figure)
			const parts = [...(figure.querySelector(':scope > :not(figcaption)')?.children ?? [])]
			const rows = parts
				.filter((part) => part.localName === 'dl')
				.flatMap((list) => [...list.children])
			return [
				...(figure.classList.contains('card')
					? []
					: [
							`${describeForm(figure)} holds a reference table, a reference table takes the card form`,
						]),
				...parts
					.filter((part) => !matchesForm(part, SECTION_FORMS.table))
					.map(
						(part) =>
							`${describeForm(part)} stands in the body, the body is ${SECTION_FORMS.table} alone`,
					),
				...rows.flatMap((row) => {
					const text = readPlainText(row).slice(0, 40)
					const last = row === row.parentElement?.lastElementChild
					const form = row.localName === 'dt' ? SECTION_FORMS.name : SECTION_FORMS.sense
					return [
						...(matchesForm(row, form) || (last && matchesForm(row, `${SECTION_FORMS.sense}.mb-0`))
							? []
							: [`"${text}" stands as ${describeForm(row)}, the row is ${form}`]),
						...[...row.children]
							.filter(
								(child) =>
									row.localName === 'dt' &&
									!child.matches('wbr') &&
									!matchesForm(child, SECTION_FORMS.badge),
							)
							.map(
								(child) =>
									`the name "${text}" stands in ${describeForm(child)}, a name stands as text with a Veneer badge after it at most`,
							),
					]
				}),
			].map((finding) => `${describePlace(figure)}: ${finding}`)
		})
}

/** Checks whether an element is set as a structural label: `text-uppercase` beside another class of `LABEL_RUN`. */
export function matchesStructuralLabel(element: Element): boolean {
	return (
		element.classList.contains('text-uppercase') &&
		LABEL_RUN.some((name) => name !== 'text-uppercase' && element.classList.contains(name))
	)
}

/** Scans rule 11 of the section standard: the element of each structural label, the order of its classes, and its one margin class, or none on a `th` or a `dt`. A label under a drop, a `data-vn-over` host, takes `text-body`, because its ground lowers the contrast of the secondary ink. Text inside a `time` element is no label. */
export function scanStructuralLabels({ root }: SectionResult): readonly string[] {
	return collectElements(root)
		.filter((element) => matchesStructuralLabel(element) && element.closest('time') === null)
		.flatMap((label) => {
			const names = [...label.classList]
			const cell = label.matches('th, dt')
			const order =
				label.closest('[data-vn-over]') === null ? LABEL_RUN : LABEL_RUN.with(-1, 'text-body')
			const run = names.filter((name) => order.includes(name))
			const margins = names.filter((name) => /^m[btsexy]?-/u.test(name))
			const next = names[names.indexOf(run.at(-1) ?? '') + 1] ?? 'nothing'
			return [
				...(cell || label.matches('p, legend, h1, h2, h3, h4, h5, h6')
					? []
					: [
							`${label.localName} carries the label, a label is a p, a legend, a heading, a th, or a dt`,
						]),
				...(run.join(' ') === order.join(' ')
					? []
					: [`the classes stand as "${run.join(' ')}", the order is "${order.join(' ')}"`]),
				...(cell && margins.length > 0
					? [`${margins.join(' and ')} stands on the label, a th or a dt takes no margin class`]
					: []),
				...(cell || (margins.length === 1 && (next === 'mb-2' || next === 'mb-0'))
					? []
					: [
							`${margins.join(' and ') || 'no margin class'} stands on the label and ${next} follows its run, mb-2 or mb-0 follows it as the one margin class`,
						]),
			].map((finding) => `${describePlace(label)}: ${finding}`)
		})
}

/** Scans rule 14 of the section standard for a `style` attribute, inside `template` elements too. */
export function scanStyleAttributes({ root }: SectionResult): readonly string[] {
	return collectElements(root)
		.filter((element) => element.hasAttribute('style'))
		.map(
			(element) =>
				`${describePlace(element)}: style="${element.getAttribute('style') ?? ''}", no element carries a style attribute`,
		)
}

/**
 * Scans rule 20 of the section standard for a hint that reads as a chosen value: a `placeholder` that opens with `For example`, or that opens the text of a choice in its figure.
 * @remarks An option with no value stands for no choice.
 */
export function scanFieldHints({ root }: SectionResult): readonly string[] {
	const elements = collectElements(root)
	const choices = elements
		.filter((element) => element.matches('option:not([value=""]), [role="option"]'))
		.map(readPlainText)
	return elements
		.filter((element) => element.matches('input, textarea'))
		.flatMap((element) => {
			const hint = element.getAttribute('placeholder') ?? ''
			const name = hint.replace(/^For example,? /u, '')
			return hint !== name || (hint !== '' && choices.some((choice) => choice.startsWith(hint)))
				? [
						`${describePlace(element)}: the hint "${hint}" reads as a value, a hint of a list or a search names the act`,
					]
				: []
		})
}

/**
 * Scans rule 21 of the section standard for a visible `legend` that carries `float-none`, or that adds its margin to the gutter of a `row`.
 * @remarks A `legend` that does not float stands on the border of its `fieldset` and leaves its padding.
 */
export function scanFieldLegends({ root }: SectionResult): readonly string[] {
	return collectElements(root)
		.filter((element) => element.matches('legend:not(.visually-hidden)'))
		.flatMap((element) => {
			const names = [...(element.nextElementSibling?.classList ?? [])]
			const gutter = names.includes('row') && names.some((name) => /^gy?-[2-9]$/u.test(name))
			return [
				...(element.classList.contains('float-none')
					? [`${describePlace(element)}: carries float-none, leave its float`]
					: []),
				...(gutter && !element.classList.contains('mb-0')
					? [`${describePlace(element)}: adds its margin to the gutter of a row, write mb-0 on it`]
					: []),
			]
		})
}

/**
 * Scans rule 17 of the section standard for a date written with a month name, in text and in every attribute but `class`.
 * @remarks A date whose words stand in separate elements is named on the nearest element that holds them all. A month name beside no day and no year is no date. A `time` element whose `datetime` opens with the date in numerals can show a month name.
 */
export function scanMonthDates({ root }: SectionResult): readonly string[] {
	return collectElements(root)
		.filter(
			(element) =>
				!NUMERAL_DATE.test(element.closest('time[datetime]')?.getAttribute('datetime') ?? ''),
		)
		.flatMap((element) => {
			const split = [...element.children].some(
				(child) => readPlainText(child).match(MONTH_DATE) !== null,
			)
			const text = split
				? [...element.childNodes]
						.filter((node) => node instanceof Text)
						.map((node) => node.data)
						.join(' | ')
				: element.textContent
			const values = [
				['text', text] as const,
				...[...element.attributes]
					.filter((attribute) => attribute.name !== 'class')
					.map((attribute) => [attribute.name, attribute.value] as const),
			]
			return values.flatMap(([source, value]) =>
				(value.replaceAll(/\s+/gu, ' ').match(MONTH_DATE) ?? []).map(
					(date) =>
						`${describePlace(element)}: "${date}" in its ${source}, a date reads YYYY-MM-DD`,
				),
			)
		})
}

/** Names the width in px of each `width` that `contents.md` rules on. */
export const CONTENTS_WIDTHS: Readonly<Record<string, number>> = Object.freeze({
	phone: 412,
	rail: 1280,
})

/** Maps each `query` that `contents.md` rules on to the text it stands for. */
export const CONTENTS_QUERIES: Readonly<Record<string, string>> = Object.freeze({
	empty: '',
	matched: 'ta',
	matchless: 'zzz',
})

// The section each Contents driver starts from, a Veneer addition whose row carries the mark.
const CONTENTS_ORIGIN = 'image-compare'

// The parts of the mounted Contents panel that its drivers press and its readers read.
function resolveContents(): Readonly<Record<'panel' | 'list' | 'trigger', HTMLElement>> & {
	readonly field: HTMLInputElement
} {
	const panel = requireValue(document.getElementById('contents-panel'))
	return {
		panel,
		list: requireValue(panel.querySelector<HTMLElement>('.offcanvas-body')),
		trigger: requireValue(
			document.querySelector<HTMLElement>('button[aria-controls="contents-panel"]'),
		),
		field: requireValue(panel.querySelector<HTMLInputElement>('#contents-search')),
	}
}

// Presses a control through the pointer where a person reaches it, and reports whether one does. The
// pointer goes to the point itself, because a locator searches the whole page for the control first.
async function pressContents(control: HTMLElement | undefined): Promise<boolean> {
	if (control === undefined || !isRendered(control)) return false
	control.scrollIntoView({ behavior: 'instant', block: 'nearest' })
	const hit = readHit(control)
	if (hit === undefined || !control.contains(hit)) return false
	const point = readProtocolPoint(control)
	await pressMouse(point)
	await releaseMouse(point)
	return true
}

async function waitForContents(): Promise<void> {
	const { panel } = resolveContents()
	// A change of width reaches the panel in the frame that follows it.
	await waitForFrame()
	await waitForCondition(
		'the Contents panel and its backdrop settle',
		() =>
			!['showing', 'hiding'].some((name) => panel.classList.contains(name)) &&
			collectOverlays().length > 0 === panel.classList.contains('show'),
		COMPONENT_WAIT,
	)
	await waitForAnimations(panel, COMPONENT_WAIT)
	await waitForFrame()
}

async function arriveContents(id: string): Promise<void> {
	location.hash = `#${id}`
	await waitForCondition(
		`the ${id} heading takes focus`,
		() => document.activeElement?.id === `${id}-title`,
		COMPONENT_WAIT,
	)
}

/**
 * Collects the rows that the Contents list of the mounted showcase shows.
 * @returns Each group row and each destination row that no `hidden` attribute withholds, in order.
 * @example
 * ```ts
 * collectContentsRows().length // 10 on the Overview, where every group is closed
 * ```
 */
export function collectContentsRows(): readonly HTMLElement[] {
	return Object.freeze(
		Array.from(
			resolveContents().list.querySelectorAll<HTMLElement>('[role="treeitem"]:not([hidden])'),
		),
	)
}

/**
 * Puts the Contents panel of the mounted showcase in one start state, at the Image compare
 * section with an empty search field.
 * @param width - A key of `CONTENTS_WIDTHS`.
 * @param open - If `true`, opens the drawer; if `false`, leaves it closed. A sidebar takes `false`.
 * @returns A promise that resolves after the panel settles. Focus stands on the panel in an open
 * drawer, and on the heading of the section otherwise.
 * @throws Thrown when the width is not a key, or the panel does not settle within `COMPONENT_WAIT`.
 * @example
 * ```ts
 * await stageContents('phone', true)
 * readContents() // { to: 'open', focus: 'panel', current: 'inside', backdrop: 'shown' }
 * ```
 */
export async function stageContents(width: string, open: boolean): Promise<void> {
	const { panel, trigger, field } = resolveContents()
	const target = requireValue(CONTENTS_WIDTHS[width])
	const arrived = location.hash === `#${CONTENTS_ORIGIN}`
	if (field.value !== '') {
		field.value = ''
		field.dispatchEvent(new InputEvent('input', { bubbles: true }))
	}
	// A drawer that already stands as asked keeps standing, and takes focus as an opened one does.
	if (panel.classList.contains('show') && open && arrived && innerWidth === target) {
		panel.focus({ preventScroll: true })
		return
	}
	if (panel.classList.contains('show')) {
		panel.focus({ preventScroll: true })
		await pressKeys('{Escape}')
		await waitForContents()
	}
	if (innerWidth !== target) await page.viewport(target, 860)
	await waitForContents()
	if (arrived)
		requireValue(document.getElementById(`${CONTENTS_ORIGIN}-title`)).focus({ preventScroll: true })
	else await arriveContents(CONTENTS_ORIGIN)
	if (open) await pressContents(trigger)
	await waitForContents()
}

/**
 * Reads what the Contents panel of the mounted showcase shows and where focus stands, in the words of
 * the Panel table of `contents.md`.
 * @returns The `to`, `focus`, `current`, and `backdrop` outcomes. `focus` reads `page` when no control
 * the matrix names holds focus.
 * @example
 * ```ts
 * readContents() // { to: 'standing', focus: 'heading', current: 'inside', backdrop: 'hidden' }
 * ```
 */
export function readContents(): Readonly<Record<string, string>> {
	const { panel, list, trigger, field } = resolveContents()
	const active = document.activeElement
	const row = list.querySelector('[role="treeitem"][aria-current]')
	const holder = list.querySelector(
		`[aria-level="1"][data-contents-group="${row?.getAttribute('data-contents-group') ?? ''}"]`,
	)
	return Object.freeze({
		to:
			readStyle(panel, 'position') === 'sticky'
				? 'standing'
				: panel.classList.contains('show')
					? 'open'
					: 'closed',
		focus:
			active === panel
				? 'panel'
				: active === trigger
					? 'trigger'
					: active === field
						? 'field'
						: active?.matches('#contents-panel nav a')
							? 'destination'
							: active !== null && active.id === `${location.hash.slice(1)}-title`
								? 'heading'
								: 'page',
		current:
			row !== null &&
			holder?.getAttribute('aria-expanded') === 'true' &&
			matchesContentsView(row, list)
				? 'inside'
				: 'outside',
		backdrop: collectOverlays().length > 0 ? 'shown' : 'hidden',
	})
}

// A row stands in the view when the scroller of the list cuts neither of its edges.
function matchesContentsView(row: Element, list: Element): boolean {
	const box = row.getBoundingClientRect()
	const frame = list.getBoundingClientRect()
	return box.height > 0 && box.top >= frame.top - 1 && box.bottom <= frame.bottom + 1
}

/**
 * Drives one event of the Panel table of `contents.md` on the mounted showcase.
 * @param event - The event: open, close-button, escape, backdrop, choose, arrive, widen, or narrow.
 * @returns `yes` after the event reaches the panel, and `no` where the panel offers no way to it: no
 * control that a pointer reaches, no drawer that Escape closes, or no other width in that direction.
 * @throws Thrown when the event is not one of them, or the panel does not settle within
 * `COMPONENT_WAIT`.
 * @example
 * ```ts
 * await stageContents('rail', false)
 * await driveContents('escape') // 'no'
 * ```
 */
export async function driveContents(event: string): Promise<'yes' | 'no'> {
	const { panel, list, trigger } = resolveContents()
	const before = readContents()
	const pressed = await requireValue(
		new Map<string, () => Promise<boolean>>([
			['open', async () => pressContents(trigger)],
			[
				'close-button',
				async () =>
					pressContents(
						panel.querySelector<HTMLElement>('[data-bs-dismiss="offcanvas"]') ?? undefined,
					),
			],
			[
				'escape',
				async () => {
					await pressKeys('{Escape}')
					await waitForContents()
					return readContents().to !== before.to
				},
			],
			[
				'backdrop',
				async () => {
					const backdrop = collectOverlays()[0]
					const edge = panel.getBoundingClientRect().right
					if (backdrop === undefined || edge >= innerWidth) return false
					const point = readProtocolPoint(document.documentElement, {
						x: (edge + innerWidth) / 2 - document.documentElement.getBoundingClientRect().left,
						y: innerHeight / 2 - document.documentElement.getBoundingClientRect().top,
					})
					await pressMouse(point)
					await releaseMouse(point)
					return true
				},
			],
			[
				'choose',
				async () => {
					const link = list.querySelector<HTMLElement>('a[href="#gallery"]') ?? undefined
					if (!(await pressContents(link))) return false
					await arriveContents('gallery')
					return true
				},
			],
			[
				'arrive',
				async () => {
					await arriveContents('accordion')
					return true
				},
			],
			['widen', async () => resizeContents('rail')],
			['narrow', async () => resizeContents('phone')],
		]).get(event),
	)()
	await waitForContents()
	return pressed ? 'yes' : 'no'
}

async function resizeContents(width: string): Promise<boolean> {
	const target = requireValue(CONTENTS_WIDTHS[width])
	if (innerWidth === target) return false
	await page.viewport(target, 860)
	return true
}

/**
 * Types a query in the Contents search of the mounted showcase after the reader scrolls the list to
 * its end.
 * @param query - A key of `CONTENTS_QUERIES`. The empty query clears a typed text by the keyboard.
 * @returns A promise that resolves after the list filters.
 * @throws Thrown when the query is not a key, or the field is not reachable.
 * @example
 * ```ts
 * await typeContents('matchless')
 * collectContentsRows() // []
 * ```
 */
export async function typeContents(query: string): Promise<void> {
	const { list, field } = resolveContents()
	const text = requireValue(CONTENTS_QUERIES[query])
	list.scrollTop = list.scrollHeight
	field.focus({ preventScroll: true })
	field.select()
	if (text === '') await pressKeys('a{Backspace}')
	else await pressKeys(text)
	await waitForFrame()
}

/**
 * Drives one event of the Search table of `contents.md` on the mounted showcase. An event whose
 * control does not show presses nothing.
 * @param event - The event: type, clear, clear-result, choose, enter, or down. `typeContents` types
 * the query that each event starts from, so `type` adds nothing to it.
 * @returns A promise that resolves after the panel settles.
 * @throws Thrown when the event is not one of them, or the panel does not settle within
 * `COMPONENT_WAIT`.
 * @example
 * ```ts
 * await typeContents('matched')
 * await driveContentsSearch('clear')
 * ```
 */
export async function driveContentsSearch(event: string): Promise<void> {
	const { panel, list } = resolveContents()
	const link = collectContentsRows().find((row) => row.localName === 'a')
	await requireValue(
		new Map<string, () => Promise<void>>([
			['type', waitForFrame],
			[
				'clear',
				async () => {
					await pressContents(panel.querySelector<HTMLElement>('#contents-clear') ?? undefined)
				},
			],
			[
				'clear-result',
				async () => {
					await pressContents(
						list.querySelector<HTMLElement>('#contents-empty button') ?? undefined,
					)
				},
			],
			[
				'choose',
				async () => {
					if (await pressContents(link))
						await waitForCondition(
							'the chosen heading takes focus',
							() => readContents().focus === 'heading',
							COMPONENT_WAIT,
						)
				},
			],
			['enter', async () => pressKeys('{Enter}')],
			['down', async () => pressKeys('{ArrowDown}')],
		]).get(event),
	)()
	await waitForContents()
}

/**
 * Reads the Contents search of the mounted showcase in the words of the Search table of
 * `contents.md`.
 * @param before - The rows that `collectContentsRows` read before the query.
 * @returns The `rows`, `count`, `clear`, `result`, `view`, `lands`, and `after` outcomes. `rows` reads
 * `other` when the rows are neither the earlier rows nor the matches, and `count` keeps a number that
 * is not the number of destinations in the list.
 * @example
 * ```ts
 * const before = collectContentsRows()
 * await typeContents('matchless')
 * readContentsSearch(before).count // 'No matching sections'
 * ```
 */
export function readContentsSearch(
	before: readonly HTMLElement[],
): Readonly<Record<string, string>> {
	const { panel, list, field } = resolveContents()
	const rows = collectContentsRows()
	const links = rows.filter((row) => row.localName === 'a')
	const query = field.value.trim()
	const matched =
		query !== '' &&
		links.length > 0 &&
		links.every((link) => link.textContent.toLowerCase().includes(query))
	const restored =
		rows.length === before.length && rows.every((row, index) => row === before[index])
	const words = panel.querySelector('#contents-results')?.textContent ?? ''
	const [first] = rows
	return Object.freeze({
		rows: rows.length === 0 ? 'nothing' : restored ? 'restored' : matched ? 'matches' : 'other',
		count: words === '' ? 'nothing' : words.replace(new RegExp(`^${links.length}\\b`, 'u'), 'N'),
		// A closed drawer hides all it holds, so the state is the one that the framework's rule reads.
		clear: requireValue(panel.querySelector('#contents-clear')).matches(
			':placeholder-shown ~ .btn-close',
		)
			? 'hidden'
			: 'shown',
		result: list.querySelector('#contents-empty:not([hidden])') === null ? 'hidden' : 'shown',
		view:
			first === undefined
				? 'nothing'
				: query === ''
					? readContents().current === 'inside'
						? 'current'
						: 'cut'
					: matchesContentsView(first, list)
						? 'first'
						: 'cut',
		lands: requireValue(readContents().focus),
		after: field.value === '' ? 'empty' : 'kept',
	})
}

// The box of the words of a part, without its padding, its chevron, and its glyphs.
function readContentsWords(part: Element): DOMRect {
	const range = document.createRange()
	range.selectNodeContents(
		requireValue(document.createTreeWalker(part, NodeFilter.SHOW_TEXT).nextNode()),
	)
	return range.getBoundingClientRect()
}

// The Tree draws the chevron in a pseudo-element, which gives no box, so the pixels of the row give
// its place: its middle on the middle of the row, and 0.75rem of clear surface before the words, less
// 1 px for the blended edge. The strip leaves out the edge of the row, where the focus ring stands.
async function matchesContentsChevron(row: Element): Promise<boolean> {
	const box = row.getBoundingClientRect()
	const end = readContentsWords(row).left - box.left
	const context = requireValue(
		await paintImage(await page.screenshot({ element: row, save: false })),
	)
	const { canvas } = context
	const scale = canvas.width / box.width
	const edge = Math.ceil(readRingWidth(row) * scale)
	const width = Math.floor(end * scale) - edge
	// The ring turns round the corners of the row, so the strip starts a second ring lower.
	const top = edge * 2
	const { data } = context.getImageData(edge, top, width, canvas.height - top * 2)
	const [red = 0, green = 0, blue = 0] = data
	const inked = Array.from({ length: data.length / 4 }, (_, index) => index).filter((index) => {
		const [first = 0, second = 0, third = 0] = data.subarray(index * 4, index * 4 + 3)
		return Math.abs(first - red) + Math.abs(second - green) + Math.abs(third - blue) > 150
	})
	if (inked.length === 0) return false
	const rows = inked.map((index) => Math.floor(index / width))
	const middle = top + (Math.min(...rows) + Math.max(...rows) + 1) / 2
	const right = edge + Math.max(...inked.map((index) => index % width)) + 1
	return Math.abs(middle / scale - box.height / 2) <= 1.5 && end - right / scale >= 11
}

/**
 * Puts the pointer or the keyboard focus on one Contents row of the mounted showcase, and reads the
 * paint of the row in the words of the Look table of `contents.md`.
 * @param row - The row: group, opened, destination, current, or count. The Content group is open,
 * and the count reads under a typed query.
 * @param pointer - What the row holds: rest, hover, or focus. The opened group and the
 * count take rest alone.
 * @returns The `surface`, `ink`, `ring`, and `place` outcomes, a color as it resolves when no word
 * fits it, and `off` for a part that stands out of its place.
 * @throws Thrown when the row is not in the panel, or the browser hands out no 2D canvas.
 * @example
 * ```ts
 * await readContentsLook('current', 'rest') // { surface: 'primary', ink: 'pill', ring: 'nothing' }
 * ```
 */
export async function readContentsLook(
	row: string,
	pointer: string,
): Promise<Readonly<Record<string, string>>> {
	const { panel, field } = resolveContents()
	const holder = requireValue(
		panel
			.querySelector<HTMLElement>(
				requireValue(
					new Map([
						['group', '[aria-level="1"][data-contents-group="customize"]'],
						['opened', '[aria-level="1"][data-contents-group="content"]'],
						['destination', 'a[href="#typography"]'],
						['current', 'a[aria-current]'],
						['count', '#contents-results'],
					]).get(row),
				),
			)
			?.closest<HTMLElement>('[role="treeitem"], output'),
	)
	const group = row === 'group' || row === 'opened'
	await parkPointer()
	// Tab puts the keyboard's focus in the tree, so the row it moves to shows its ring.
	field.focus({ preventScroll: true })
	if (pointer === 'focus') {
		await pressKeys('{Tab}')
		holder.focus({ preventScroll: true })
	} else field.blur()
	holder.scrollIntoView({ behavior: 'instant', block: 'nearest' })
	if (pointer === 'hover')
		await sendProtocol('Input.dispatchMouseEvent', {
			type: 'mouseMoved',
			...readProtocolPoint(holder),
		})
	await waitForFrame()
	await waitForAnimations(holder, COMPONENT_WAIT)
	const surface = readBackdrop(holder, CANVAS_COLOR)
	const ink = readStyle(holder, 'color')
	const surfaces = [
		['page', readStyle(document.body, 'background-color')],
		['secondary', readToken(document.body, '--bs-secondary-bg')],
		['primary', readToken(holder, '--bs-nav-pills-link-active-bg')],
	] as const
	// One Half paints the body and the emphasis words one color, so the word the row asks for is read
	// first.
	const plain = [
		['body', readToken(document.body, '--bs-body-color')] as const,
		['emphasis', readToken(document.body, '--bs-emphasis-color')] as const,
	]
	const inks = [
		...(row === 'current'
			? [['pill', readToken(holder, '--bs-nav-pills-link-active-color')] as const]
			: []),
		...(row === 'count'
			? [['quiet', readToken(document.body, '--bs-secondary-color')] as const]
			: []),
		...(holder.matches('.text-body-emphasis, :hover, :focus') ? plain.toReversed() : plain),
	]
	const shadow = readStyle(holder, 'box-shadow')
	const ringColor = shadow.slice(0, shadow.indexOf(')') + 1)
	const words = readContentsWords(holder)
	const title = readContentsWords(requireValue(panel.querySelector('#contents-title')))
	const column = readContentsWords(requireValue(panel.querySelector('[aria-level="1"]')))
	const held =
		row === 'count'
			? Math.abs(words.top + words.height / 2 - (title.top + title.height / 2)) <= 2 &&
				words.left > title.right &&
				Math.abs(words.right - holder.getBoundingClientRect().right) <= 1
			: group
				? await matchesContentsChevron(holder)
				: Math.abs(words.left - (column.left + 20)) < 0.5
	return Object.freeze({
		place: held ? (row === 'count' ? 'head' : group ? 'centered' : 'indented') : 'off',
		surface:
			surfaces.find(([, color]) => matchesColor(surface, color))?.[0] ??
			`rgb(${surface.slice(0, 3).join(', ')})`,
		ink: inks.find(([, color]) => matchesColor(ink, color))?.[0] ?? ink,
		ring:
			shadow === 'none'
				? 'nothing'
				: row !== 'current' || readColorContrast(holder, ringColor) >= 3
					? 'shown'
					: 'covered',
	})
}

/**
 * Reads the accessible description the browser computed for one connected element.
 * @param element - The connected element to read.
 * @returns The computed description string, or `undefined` when the browser computes none.
 * @example
 * ```ts
 * await readAccessibleDescription(row) // 'Veneer addition'
 * ```
 */
export async function readAccessibleDescription(element: Element): Promise<string | undefined> {
	const tree = await sendProtocol('Accessibility.getPartialAXTree', {
		nodeId: await readProtocolNode(element),
		fetchRelatives: false,
	})
	const nodes = readCDPField(tree, ['nodes'])
	if (!isArray(nodes) || nodes.length === 0) return undefined
	const value = readCDPField(nodes[0], ['description', 'value'])
	return isString(value) && value !== '' ? value : undefined
}

/** Names the link row inputs that the Link rows table of `contents.md` rules on. */
export const CONTENTS_LINK_INPUTS = Object.freeze(['enter', 'click', 'middle', 'arrow'] as const)

/** Names the modifier keys that the Link rows table of `contents.md` rules on. */
export const CONTENTS_LINK_MODIFIERS = Object.freeze([
	'nothing',
	'control',
	'meta',
	'shift',
	'alt',
] as const)

/**
 * Drives one combination of input and modifier on the Gallery link row of the mounted Contents list,
 * and reads the outcome in the words of the Link rows table of `contents.md`.
 * @param input - One of `enter`, `click`, `middle`, or `arrow`.
 * @param modifier - One of `nothing`, `control`, `meta`, `shift`, or `alt`.
 * @returns The `default`, `follows`, and `active` outcomes.
 * @throws Thrown when the input or modifier is unknown, or an in-page arrival does not settle within `COMPONENT_WAIT`.
 * @example
 * ```ts
 * await stageContents('rail', false)
 * await driveContentsLink('enter', 'nothing') // { default: 'prevented', follows: 'page', active: 'link' }
 * ```
 */
export async function driveContentsLink(
	input: string,
	modifier: string,
): Promise<Readonly<Record<string, string>>> {
	const { list } = resolveContents()
	const target = requireValue(list.querySelector<HTMLAnchorElement>('a[href="#gallery"]'))
	const origin = requireValue(
		list.querySelector<HTMLAnchorElement>(`a[href="#${CONTENTS_ORIGIN}"]`),
	)
	target.scrollIntoView({ behavior: 'instant', block: 'nearest' })
	if (input === 'enter' || input === 'arrow') target.focus({ preventScroll: true })
	else origin.focus({ preventScroll: true })
	await waitForFrame()
	const before = list.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]')
	const masks: Readonly<Record<string, number>> = {
		alt: 1,
		control: 2,
		meta: 4,
		shift: 8,
	}
	const keys: Readonly<Record<string, string>> = {
		control: 'Control',
		meta: 'Meta',
		shift: 'Shift',
		alt: 'Alt',
	}
	const mask = masks[modifier] ?? 0
	const hold = keys[modifier] ?? ''
	const observed = { prevented: false, seen: false, clicks: 0 }
	const lifetime = new AbortController()
	const watched = input === 'middle' ? 'auxclick' : input === 'click' ? 'click' : 'keydown'
	const browserAction = input === 'middle' || modifier !== 'nothing'
	window.addEventListener(
		watched,
		(event) => {
			if (event.target instanceof Node && !target.contains(event.target)) return
			observed.seen = true
			observed.prevented = event.defaultPrevented
			if (browserAction) event.preventDefault()
		},
		{ signal: lifetime.signal },
	)
	target.addEventListener(
		'click',
		() => {
			observed.clicks += 1
		},
		{ signal: lifetime.signal },
	)
	try {
		if (input === 'enter' || input === 'arrow') {
			const stroke = input === 'enter' ? '{Enter}' : '{ArrowDown}'
			await pressKeys(hold === '' ? stroke : `{${hold}>}${stroke}{/${hold}}`)
		} else {
			const point = readProtocolPoint(target)
			const button = input === 'middle' ? 'middle' : 'left'
			const buttons = input === 'middle' ? 4 : 1
			await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point })
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mousePressed',
				...point,
				button,
				buttons,
				clickCount: 1,
				modifiers: mask,
			})
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...point,
				button,
				buttons: 0,
				clickCount: 1,
				modifiers: mask,
			})
		}
		if ((input === 'enter' || input === 'click') && modifier === 'nothing') {
			await waitForCondition(
				'the Gallery heading takes focus',
				() => location.hash === '#gallery' && document.activeElement?.id === 'gallery-title',
				COMPONENT_WAIT,
			)
		} else await waitForFrame()
	} finally {
		lifetime.abort()
	}
	const stop = list.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]')
	return Object.freeze({
		default: observed.seen && observed.prevented ? 'prevented' : 'kept',
		follows:
			location.hash === '#gallery' && document.activeElement?.id === 'gallery-title'
				? 'page'
				: input === 'arrow'
					? 'nothing'
					: !observed.prevented && (input !== 'enter' || observed.clicks === 0)
						? 'browser'
						: 'nothing',
		active: stop === target ? 'link' : stop === before ? 'kept' : 'moved',
	})
}

/** Maps each example of the Sidebars section to the id of its figure. */
export const SIDEBAR_FIGURES = Object.freeze({
	application: 'sidebars-sections',
	settings: 'sidebars-settings',
	rail: 'sidebars-rail',
})

/** Maps each side of the `lg` breakpoint to a viewport width; the phone leaves a strip of the page beside an open drawer. */
export const SIDEBAR_WIDTHS = Object.freeze({ phone: 412, wide: 1280 })

/** Maps each state of a sidebar to the presses that reach it from rest at each width. */
export const SIDEBAR_PATHS = Object.freeze({
	rest: Object.freeze({ phone: [], wide: [] }),
	open: Object.freeze({ phone: ['menu'], wide: ['menu'] }),
	account: Object.freeze({ phone: ['menu', 'account'], wide: ['account'] }),
	depot: Object.freeze({ phone: ['menu', 'depot'], wide: ['depot'] }),
	folded: Object.freeze({ phone: ['toggle'], wide: ['toggle'] }),
}) satisfies Readonly<
	Record<string, Readonly<Record<keyof typeof SIDEBAR_WIDTHS, readonly string[]>>>
>

/** Maps each control of the sidebars to its selector inside a figure; a press takes the first match that the pointer reaches. */
export const SIDEBAR_CONTROLS: Readonly<Record<string, string>> = Object.freeze({
	menu: '[data-bs-toggle="offcanvas"]',
	close: '.btn-close',
	choose: 'nav a:not([aria-current])',
	unfold: 'nav [data-bs-toggle="collapse"][aria-expanded="false"]',
	fold: 'nav [data-bs-toggle="collapse"][aria-expanded="true"]',
	account: '.dropup > button',
	depot: '[data-navbar-depot] > button',
	settings: '.dropup .dropdown-item',
	select: '[data-navbar-depot] .dropdown-item:not(.active)',
	toggle: '[data-navbar-rail-toggle]',
})

/** Lists each event that a sidebar answers: a press of each control, Escape, a press on the page, and each change of width. */
export const SIDEBAR_EVENTS = Object.freeze([
	...Object.keys(SIDEBAR_CONTROLS),
	'escape',
	'beside',
	'widen',
	'narrow',
])

/** Maps each place that holds the focus in a sidebar figure to its selector. */
export const SIDEBAR_STOPS: Readonly<Record<string, string>> = Object.freeze({
	menu: '[data-bs-toggle="offcanvas"]',
	close: '.btn-close',
	group: 'nav [data-bs-toggle="collapse"]',
	account: '.dropup > button',
	depot: '[data-navbar-depot] > button',
	toggle: '[data-navbar-rail-toggle]',
	link: 'nav a',
	choice: '.dropdown-item',
	panel: '.offcanvas-lg',
})

/** Describes what a sidebar figure shows and where the focus stands. */
export interface SidebarResult {
	readonly to: string
	readonly panel: string
	readonly current: string
	readonly focus: string
	readonly line: string
	readonly groups: number
}

/**
 * Reads what a sidebar figure shows: its state, its panel, its current link, its words, and its open groups.
 * @param figure - One figure of the Sidebars section.
 * @returns The reading, whose `panel` is `closed`, `open`, or `standing`, or the `row` or `column` of a list with no panel, and whose `focus` is a key of `SIDEBAR_STOPS`, or `page` for a focus outside the figure.
 */
export function readSidebar(figure: HTMLElement): SidebarResult {
	const states = [
		['account', `${SIDEBAR_STOPS.account}[aria-expanded="true"]`],
		['depot', `${SIDEBAR_STOPS.depot}[aria-expanded="true"]`],
		['folded', `${SIDEBAR_STOPS.toggle}[aria-expanded="false"]`],
		['open', '.offcanvas-lg.show'],
	] as const
	const panel = figure.querySelector('.offcanvas-lg')
	const list = requireValue(figure.querySelector('.nav'))
	const focused = figure.contains(document.activeElement) ? document.activeElement : null
	return Object.freeze({
		to: states.find(([, selector]) => figure.querySelector(selector) !== null)?.[0] ?? 'rest',
		panel:
			panel === null
				? list.matches('.flex-nowrap')
					? readStyle(list, 'flex-direction')
					: 'standing'
				: panel.matches('.show')
					? 'open'
					: isRendered(panel)
						? 'standing'
						: 'closed',
		current: [...figure.querySelectorAll('a[aria-current="page"]')]
			.map((link) => readName(link))
			.join(' and '),
		focus:
			Object.entries(SIDEBAR_STOPS).find(
				([, selector]) => focused?.matches(selector) === true,
			)?.[0] ?? 'page',
		line: figure.querySelector('[role="status"]')?.textContent.trim() ?? '',
		groups: figure.querySelectorAll('nav [data-bs-toggle="collapse"][aria-expanded="true"]').length,
	})
}

/** Removes every hidden part of a mounted showcase that holds no part of an element, so each frame lays out the shown section alone. */
export function isolateElement(element: Element): void {
	for (const part of document.querySelectorAll('[hidden]'))
		if (!part.contains(element) && !element.contains(part)) part.remove()
}

/** Waits until no drawer, menu, or group of a sidebar figure moves, after the frame that carries a change of width. */
export async function settleSidebar(figure: HTMLElement): Promise<void> {
	await waitForFrame()
	await waitForCondition(
		'the sidebar stands still',
		() =>
			figure.querySelector('.showing, .hiding, .collapsing') === null &&
			(document.querySelector('.offcanvas-backdrop:not(.position-absolute)') === null) ===
				(figure.querySelector('.offcanvas-lg.show') === null),
		COMPONENT_WAIT,
	)
}

/** Finds the first control of a sidebar figure that a selector names and the pointer reaches at its center. */
export function findSidebarControl(figure: HTMLElement, selector: string): HTMLElement | undefined {
	return [...figure.querySelectorAll<HTMLElement>(selector)].find((candidate) => {
		if (!isRendered(candidate)) return false
		candidate.scrollIntoView({ block: 'nearest', behavior: 'instant' })
		const hit = readHit(candidate)
		return hit !== undefined && candidate.contains(hit)
	})
}

/**
 * Sends one event to a sidebar figure as a person sends it, with the real pointer, the real keyboard, or a real viewport.
 * @param figure - One figure of the Sidebars section.
 * @param event - One of `SIDEBAR_EVENTS`.
 * @returns True if the event reached the figure; false if no control for it stands in reach of the pointer, or the viewport has that width.
 */
export async function sendSidebar(figure: HTMLElement, event: string): Promise<boolean> {
	const width = event === 'widen' ? SIDEBAR_WIDTHS.wide : SIDEBAR_WIDTHS.phone
	if (event === 'widen' || event === 'narrow') {
		if (innerWidth === width) return false
		await page.viewport(width, 900)
		// The frame that hides a focused control moves the focus only at its end.
		await waitForFrame()
	} else if (event === 'escape') await userEvent.keyboard('{Escape}')
	else {
		// A width change moves the page and its frame until the next paint, so the control is found after it.
		await waitForPaint()
		const drawer = figure.querySelector('.offcanvas-lg.show')
		const selector = event === 'beside' ? 'figcaption' : SIDEBAR_CONTROLS[event]
		const target = findSidebarControl(figure, selector ?? ':not(*)')
		if (target === undefined && (drawer === null || event !== 'beside')) return false
		// An open drawer covers the caption, and its backdrop shows from the edge of the drawer on.
		const point =
			target === undefined && drawer !== null
				? readProtocolPoint(drawer, {
						x: (drawer.getBoundingClientRect().right + innerWidth) / 2,
						y: innerHeight / 2,
					})
				: readProtocolPoint(requireValue(target))
		await pressMouse(point)
		await releaseMouse(point)
	}
	await settleSidebar(figure)
	return true
}

/** Brings a sidebar figure from rest to the start of a subject, with the focus on each control that it activates.
 * @param steps - Keys of `SIDEBAR_CONTROLS` in order, as `SIDEBAR_PATHS` lists them.
 * @returns True if the pointer reaches each control in its turn; false at the first one that it does not reach.
 */
export async function startSidebar(
	figure: HTMLElement,
	steps: readonly string[],
): Promise<boolean> {
	for (const step of steps) {
		const control = findSidebarControl(figure, SIDEBAR_CONTROLS[step] ?? ':not(*)')
		if (control === undefined) return false
		control.focus()
		control.click()
		await settleSidebar(figure)
	}
	return true
}

/** Checks whether two readings of a sidebar figure tell the same state, words, and focus. */
export function matchesSidebarResult(left: SidebarResult, right: SidebarResult): boolean {
	return JSON.stringify(left) === JSON.stringify(right)
}

/** Returns a sidebar figure to rest at a width: its menus and its drawer closed, its first group and its first link as they stood. */
export async function restSidebar(
	figure: HTMLElement,
	width: keyof typeof SIDEBAR_WIDTHS,
): Promise<void> {
	const groups = [...figure.querySelectorAll('nav [data-bs-toggle="collapse"]')]
	for (const control of [
		...figure.querySelectorAll('[data-bs-toggle="dropdown"][aria-expanded="true"]'),
		...figure.querySelectorAll('[data-navbar-rail-toggle][aria-expanded="false"]'),
		...groups.filter(
			(group, index) => (group.getAttribute('aria-expanded') === 'true') !== (index === 0),
		),
	])
		if (control instanceof HTMLElement) control.click()
	for (const panel of figure.querySelectorAll<HTMLElement>('.offcanvas-lg.show')) {
		createBootstrapOffcanvas(panel).hide()
		await settleSidebar(figure)
	}
	figure.querySelector<HTMLElement>('nav a')?.click()
	if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
	if (innerWidth !== SIDEBAR_WIDTHS[width]) await page.viewport(SIDEBAR_WIDTHS[width], 900)
	await settleSidebar(figure)
}

/** Describes one start of `sidebars.md`: an example in a state at a width. */
export interface SidebarStart {
	readonly example: keyof typeof SIDEBAR_FIGURES
	readonly width: keyof typeof SIDEBAR_WIDTHS
	readonly from: keyof typeof SIDEBAR_PATHS
}

/**
 * Drives every event of `sidebars.md` from one start over the live section.
 * @param start - The example, the width, and the state before each event.
 * @returns One case for each of `SIDEBAR_EVENTS` that holds what the example shows after the event, or `refused` alone where the state or the event stands out of a person's reach.
 * @remarks An event that leaves the whole reading as it stood starts the next event from the same figure; any other event returns the figure to its start by its controls.
 */
export async function driveSidebar({
	example,
	width,
	from,
}: SidebarStart): Promise<readonly MatrixCase[]> {
	const figure = requireValue(document.getElementById(SIDEBAR_FIGURES[example]))
	const cases: MatrixCase[] = []
	const starts: SidebarResult[] = []
	for (const event of SIDEBAR_EVENTS) {
		const subject = { example, width, from, event }
		const [start] = starts
		if (
			innerWidth !== SIDEBAR_WIDTHS[width] ||
			start === undefined ||
			!matchesSidebarResult(start, readSidebar(figure))
		) {
			await restSidebar(figure, width)
			const reached = await startSidebar(figure, SIDEBAR_PATHS[from][width])
			if (!reached)
				return SIDEBAR_EVENTS.map((name) => ({
					subject: { ...subject, event: name },
					observed: { to: 'refused' },
				}))
		}
		const before = readSidebar(figure)
		starts.splice(0, 1, before)
		const sent = await sendSidebar(figure, event)
		const after = readSidebar(figure)
		cases.push({
			subject,
			observed: sent
				? {
						to: after.to,
						panel: after.panel,
						current: after.current === before.current ? 'kept' : 'moved',
						focus: after.focus,
						line:
							after.line === before.line
								? 'kept'
								: (['page', 'depot'].find((word) => after.line.toLowerCase().startsWith(word)) ??
									after.line),
						...(example === 'application'
							? {
									groups:
										after.groups === before.groups
											? 'kept'
											: after.groups > before.groups
												? 'opened'
												: 'closed',
								}
							: {}),
					}
				: { to: 'refused' },
		})
	}
	return cases
}

// === Printed scripts of the examples

/** Holds what an example of the reference runs alone: its markup, its script, the sheets, the width, and the modules. */
export interface SpecimenSource {
	readonly markup: string
	readonly script: string
	readonly sheet: string
	readonly width: number
	readonly modules: Readonly<Record<string, string>>
}

/** Holds what an example shows after the presses that reach its first answer. */
export interface SpecimenAnswer {
	readonly answered: boolean
	readonly presses: number
}

/** Lists the attributes that a script of an example answers with. */
export const SPECIMEN_STATES = Object.freeze([
	'aria-checked',
	'aria-current',
	'aria-disabled',
	'aria-expanded',
	'aria-invalid',
	'aria-pressed',
	'aria-selected',
	'aria-valuenow',
	'data-vn-changed',
	'disabled',
	'hidden',
])

/**
 * Opens the printed script of an example on its printed markup, in a frame that holds the sheets alone.
 * The entities that the script starts stand under `held` in the window of the frame, and the errors
 * under `faults`.
 */
export async function openSpecimen({
	markup,
	modules,
	script,
	sheet,
	width,
}: SpecimenSource): Promise<HTMLIFrameElement> {
	const code = resolveScript(script, modules).replaceAll(
		/^new \w+\(document\.body\)$/gmu,
		';held.push($&)',
	)
	const frame = document.createElement('iframe')
	const loaded = new Promise((resolve) => {
		frame.addEventListener('load', resolve, { once: true })
	})
	// The frame has the view of the page, and no scrollbar takes from its width.
	frame.width = '1280'
	frame.height = '900'
	// A frame outside the view gets no intersection.
	frame.style.cssText = 'position: fixed; inset: 0 auto auto 0; pointer-events: none'
	frame.srcdoc = `<!doctype html><html lang="en"><head><style>${sheet} html { scrollbar-width: none }</style><script>window.held = []; window.faults = ['the script did not run to its end']; for (const kind of ['error', 'unhandledrejection']) addEventListener(kind, (event) => { if (event.target === window || event.target.localName === 'script') faults.push(event.message ?? String(event.reason ?? 'a module did not load')) }, true)</script></head><body><main style="width: ${width}px">${markup}</main><script type="module">${code}\nfaults.shift()</script></body></html>`
	document.body.append(frame)
	await loaded
	return frame
}

/** Names the modules of a printed script by the addresses that serve them. */
export function resolveScript(script: string, modules: Readonly<Record<string, string>>): string {
	return script.replaceAll(/(?<=^(?:import|\}).* from ')[^']*/gmu, (module) =>
		requireValue(modules[module]),
	)
}

/**
 * Runs the printed script of a scope on its markup in an open frame, ends the scope, and returns the
 * faults it met. One frame serves many scripts in turn, so the modules load one time.
 */
export async function runScope(
	frame: HTMLIFrameElement,
	markup: string,
	script: string,
	modules: Readonly<Record<string, string>>,
): Promise<readonly string[]> {
	const inside = requireValue(frame.contentWindow)
	const document = requireValue(frame.contentDocument)
	const faults: string[] = []
	Reflect.set(inside, 'faults', faults)
	Reflect.set(inside, 'ended', false)
	Reflect.set(inside, 'held', [])
	requireValue(document.querySelector('main')).innerHTML = markup
	const code = document.createElement('script')
	code.type = 'module'
	code.textContent = `${resolveScript(script, modules).replaceAll(/^(?=createVeneer\(document)/gmu, 'held[0] = ')}\nended = true`
	document.body.append(code)
	await waitForCondition(
		'the script ends or faults',
		() => Reflect.get(inside, 'ended') === true || faults.length > 0,
		COMPONENT_WAIT,
	).catch(() => faults.push('the script did not run to its end'))
	const held: unknown = Reflect.get(inside, 'held')
	for (const scope of Array.isArray(held) ? held : []) scope.destroy()
	code.remove()
	return faults
}

/** Measures the width that the markup of an example fills: the box of its wrapper, or the room inside it. */
export function measureSpecimen(specimen: Element, markup: string): number {
	const { paddingLeft, paddingRight } = getComputedStyle(specimen)
	return markup.includes(`class="${specimen.classList.value}"`)
		? specimen.clientWidth
		: specimen.clientWidth - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight)
}

/** Destroys what the script of a frame started, removes the frame, and returns the faults it met. */
export function closeSpecimen(frame: HTMLIFrameElement): readonly string[] {
	const inside = requireValue(frame.contentWindow)
	const held: unknown = Reflect.get(inside, 'held')
	const faults: unknown = Reflect.get(inside, 'faults')
	if (!Array.isArray(held) || !Array.isArray(faults)) return ['the frame lost its page']
	for (const entity of held) entity.destroy?.()
	const lines = Array.from(faults, String)
	frame.remove()
	return lines
}

/** Lists what a reader of an example meets: the state and the own words of each element, less `noise`. */
export function readSpecimen(host: Element, noise = /^$/u): readonly string[] {
	return [...host.querySelectorAll('*')]
		.filter((element) => element.closest('svg, script, style') === null)
		.map((element) =>
			[
				element.localName,
				...SPECIMEN_STATES.flatMap((name) =>
					element.hasAttribute(name) ? [`${name}=${element.getAttribute(name)}`] : [],
				),
				...(element.matches(':checked') ? ['checked'] : []),
				...['active', 'show', 'd-none', 'invisible', 'is-invalid', 'was-validated'].filter((name) =>
					element.classList.contains(name),
				),
				...[...element.childNodes].flatMap((node) =>
					node instanceof (element.ownerDocument.defaultView ?? window).Text
						? node.data.trim().replaceAll(/\s+/gu, ' ') || []
						: [],
				),
			]
				.join(' ')
				.replace(noise, ''),
		)
}

/**
 * Presses the controls of an example in turn until its states answer, or as many as the other copy
 * took, and returns the count and the states.
 */
export async function driveSpecimen(host: Element, count?: number): Promise<SpecimenAnswer> {
	const rest = readSpecimen(host).join('\n')
	const controls = [
		...host.querySelectorAll<HTMLElement>(
			'button, input, select, textarea, [tabindex="0"], [data-vn-time]',
		),
	].slice(0, count ?? 6)
	for (const [index, control] of controls.entries()) {
		control.focus({ preventScroll: true })
		control.click()
		if (
			'value' in control &&
			!control.matches('button, select, [type="checkbox"], [type="radio"], [type="file"]')
		) {
			control.value = control.matches('[type="range"]') ? '7' : '2026-03-09'
			for (const name of ['input', 'change'])
				control.dispatchEvent(new Event(name, { bubbles: true }))
		}
		control.scrollTop = control.scrollHeight
		control.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
		if (control.localName === 'time')
			control.dispatchEvent(new CustomEvent(VENEER_TIME_EVENTS.change, { bubbles: true }))
		await waitForDelay(250)
		const answered = readSpecimen(host).join('\n') !== rest
		if (index === controls.length - 1 || (count === undefined && answered)) {
			// A field checks itself when a person leaves it, so each copy is left the same way.
			control.blur()
			return { answered, presses: index + 1 }
		}
	}
	return { answered: false, presses: 0 }
}

/** Drives the examples of a class in turn and returns the first one that answers a press, or the last. */
export async function driveSpecimens(
	hosts: readonly Element[],
): Promise<{ readonly index: number; readonly answer: SpecimenAnswer }> {
	for (const [index, host] of hosts.entries()) {
		const answer = await driveSpecimen(host)
		if (answer.answered || index === hosts.length - 1) return { index, answer }
	}
	throw new Error('The class runs no example')
}

/** Lists the widths in px that the One list table of `pages.md` rules on. */
export const PAGE_WIDTHS: readonly number[] = Object.freeze([320, 768, 1280])

/** Lists the widths in px that the Set table of `pages.md` rules on. */
export const FIGURE_WIDTHS: readonly number[] = Object.freeze([320, 390, 768, 1280])

/** Maps each `change` that `pages.md` rules on to the period and the figure of Dispatch that show it. */
export const FIGURE_SAMPLES: Readonly<
	Record<string, Readonly<{ period: string; figure: string }>>
> = Object.freeze({
	'up better': Object.freeze({ period: 'today', figure: 'shipments' }),
	'up worse': Object.freeze({ period: 'week', figure: 'exceptions' }),
	'down better': Object.freeze({ period: 'today', figure: 'exceptions' }),
	'down worse': Object.freeze({ period: 'week', figure: 'punctuality' }),
	zero: Object.freeze({ period: 'month', figure: 'punctuality' }),
})

/**
 * Collects each role and accessible name that two shown elements share.
 * @param root - Holds the elements.
 * @returns Each shared pair once, in document order, such as `link "Handover"`. A `cell` holds a value
 * and has no finding.
 * @example
 * ```ts
 * const root = render('<div><a href="#a">Intake</a><a href="#b">Intake</a></div>')
 * collectRepeatedNames(root) // ['link "Intake"']
 * ```
 */
export function collectRepeatedNames(root: Element): readonly string[] {
	const names = describeTree(root)
		.split('\n')
		.flatMap((line) => /^\s*(\w+ "[^"]+")/u.exec(line)?.slice(1) ?? [])
		.filter((name) => !name.startsWith('cell '))
	return [...new Set(names.filter((name, index) => names.indexOf(name) !== index))]
}

/**
 * Collects each control, card, and badge that passes the right edge of its page.
 * @param root - The page.
 * @returns The words of each shown one that passes the edge, outside a region that scrolls sideways.
 * @example
 * ```ts
 * const root = render('<div style="width: 1rem"><button>Compose</button></div>')
 * collectSpills(requireValue(root.firstElementChild)) // ['Compose']
 * ```
 */
export function collectSpills(root: Element): readonly string[] {
	const edge = Math.ceil(root.getBoundingClientRect().right)
	return [...root.querySelectorAll('button, a, .badge, .card')]
		.filter((element) => isRendered(element) && element.getBoundingClientRect().right > edge)
		.filter(
			(element) =>
				!collectAncestors(element, root).some((ancestor) =>
					['auto', 'scroll'].includes(readStyle(ancestor, 'overflow-x')),
				),
		)
		.map((element) => readText(element))
}

/**
 * Reads what the One list table of `pages.md` rules on for the page that shows.
 * @returns The shared names, the fit of the page, the parts past its edge, and the fit of its table region.
 * @throws Thrown when no page shows.
 * @example
 * ```ts
 * await enterPage('Accounts')
 * readPageFit() // { repeated: 'nothing', sideways: 'fits', spill: 'nothing', region: 'fits' }
 * ```
 */
export function readPageFit(): Readonly<{
	repeated: string
	sideways: string
	spill: string
	region: string
}> {
	const frame = requireValue(
		document.querySelector('[data-workbench-screen]:not([hidden]) [data-workbench-frame]'),
	)
	const { scrollWidth, clientWidth } = document.documentElement
	const region = [...frame.querySelectorAll('.table-responsive')].find(isRendered)
	return Object.freeze({
		repeated: collectRepeatedNames(frame).join(', ') || 'nothing',
		sideways: scrollWidth > clientWidth ? 'scrolls' : 'fits',
		spill: collectSpills(frame).join(', ') || 'nothing',
		region:
			region === undefined
				? 'nothing'
				: region.scrollWidth > region.clientWidth
					? 'scrolls'
					: 'fits',
	})
}

/**
 * Reads what the badge of one figure with its trend says.
 * @param figure - The badge.
 * @returns The first word, or `No change`; the name of the icon that a screen reader skips; the role
 * of the color; and `yes` when the words reach 4.5:1 on that color.
 * @throws Thrown when the badge holds no hidden icon.
 * @example
 * ```ts
 * await enterPage('Dispatch')
 * readTrend(document.querySelector('[data-dispatch-change="shipments"]'))
 * // { word: 'Up', icon: 'arrow-up-right', role: 'success', readable: 'yes' }
 * ```
 */
export function readTrend(figure: Element): Readonly<{
	word: string
	icon: string
	role: string
	readable: string
}> {
	const icon = requireValue(figure.querySelector('svg[aria-hidden="true"]'))
	const words = readText(figure)
	return Object.freeze({
		word: words === 'No change' ? words : requireValue(words.split(' ')[0]),
		icon: requireValue(/ bi-(\S+)/u.exec(icon.classList.value)?.[1]),
		role: requireValue(/ text-(\w+)-emphasis/u.exec(figure.classList.value)?.[1]),
		readable: readPaintedContrast(figure) >= 4.5 ? 'yes' : 'no',
	})
}

/**
 * Reads how a set of figures with their trends stands in its row.
 * @param set - The row, with one `col` for each figure.
 * @param words - The words put in each badge before the reading, the longest that a figure takes.
 * @returns `four` where a full row holds four figures and `two` otherwise, and `yes` when each name, number, and badge
 * stands in one line inside its card, and each card is as wide as the first one.
 * @throws Thrown when the set holds no figure, or a badge holds no words.
 * @example
 * ```ts
 * readFigureSet(document.querySelector('[data-dispatch-metrics]'), 'Down 12 pts')
 * // { columns: 'four', whole: 'yes' }
 * ```
 */
export function readFigureSet(
	set: Element,
	words: string,
): Readonly<{ columns: string; whole: string }> {
	const columns = [...set.children]
	const widths = columns.map((column) => column.getBoundingClientRect().width)
	const width = requireValue(widths[0])
	for (const badge of set.querySelectorAll('.badge'))
		requireValue(badge.lastChild).textContent = words
	const cut = columns.flatMap((column) => {
		const body = requireValue(column.querySelector('.card-body'))
		const room =
			body.getBoundingClientRect().right - Number.parseFloat(readStyle(body, 'padding-right'))
		return [...body.querySelectorAll('h3, p, button, .badge')].filter(
			(part) =>
				part.getBoundingClientRect().right > Math.ceil(room) ||
				(!part.matches('button') &&
					part.scrollWidth > Math.ceil(part.getBoundingClientRect().width)) ||
				(part.matches('h3, .badge') && readLineBoxes(part).length !== 1),
		)
	})
	return Object.freeze({
		columns: Math.round(set.getBoundingClientRect().width / width) === 4 ? 'four' : 'two',
		whole: cut.length === 0 && widths.every((each) => Math.abs(each - width) < 1) ? 'yes' : 'no',
	})
}

/**
 * Opens the contents of the Article page where they are a drawer.
 * @returns A promise that resolves after the drawer settles open, or at once from `lg`, where the
 * same list stands beside the article.
 * @throws Thrown when the Article page is not mounted, or the drawer does not settle within `COMPONENT_WAIT`.
 * @example
 * ```ts
 * await enterPage('Article')
 * await openArticleContents()
 * await page.getByRole('link', { name: 'Handover', exact: true }).click()
 * ```
 */
export async function openArticleContents(): Promise<void> {
	const trigger = requireValue(
		document.querySelector<HTMLElement>('button[aria-controls="article-contents"]'),
	)
	if (!isRendered(trigger)) return
	const panel = requireValue(document.getElementById('article-contents'))
	await page.elementLocator(trigger).click()
	await waitForCondition(
		'the contents of the article settle open',
		() => panel.classList.contains('show') && !panel.classList.contains('showing'),
		COMPONENT_WAIT,
	)
}

/**
 * Selects a stretch of the text of an element, as a drag from its first character to its last one leaves it.
 * @param root - Holds the text.
 * @param start - The place before the first character, counted over every text node.
 * @param end - The place after the last character. An equal start leaves a caret.
 * @remarks An element without text takes a caret at the line break that holds its line.
 * @throws Thrown when the text ends before the place.
 * @example
 * ```ts
 * selectText(render('<p>Late <b>load</b></p>'), 5, 9)
 * String(document.getSelection()) // 'load'
 * ```
 */
export function selectText(root: Element, start: number, end: number): void {
	const nodes = collectTextNodes(root).filter((node) => node instanceof Text)
	if (nodes.length === 0) {
		document.getSelection()?.collapse(root.querySelector('br')?.parentElement ?? root)
		return
	}
	const [from, to] = [start, end].map((place, index) => {
		const count = nodes.findIndex((_, last) => {
			const size = nodes.slice(0, last + 1).reduce((sum, { data }) => sum + data.length, 0)
			return index === 0 && start !== end ? size > place : size >= place
		})
		const before = nodes.slice(0, count).reduce((sum, { data }) => sum + data.length, 0)
		return [requireValue(nodes[count]), place - before] as const
	})
	const [node, offset] = requireValue(from)
	document.getSelection()?.setBaseAndExtent(node, offset, ...requireValue(to))
}

/**
 * Pastes a text into an editable region, as a page hears it from the clipboard.
 * @param region - The region that holds the focus.
 * @param text - The plain text of the clipboard.
 * @returns True where the page left the paste to the browser, which inserts nothing for a scripted event.
 * @example
 * ```ts
 * pasteText(editor.region, 'Late load')
 * ```
 */
export function pasteText(region: Element, text: string): boolean {
	const clipboardData = new DataTransfer()
	clipboardData.setData('text/plain', text)
	return region.dispatchEvent(
		new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData }),
	)
}

/**
 * Pastes a page into an editable region, as another page or a word processor hands it to the clipboard.
 * @param region - The region that holds the focus.
 * @param html - The markup of the clipboard.
 * @param text - The plain text beside it. Default: none.
 * @returns True where the page left the paste to the browser, which inserts nothing for a scripted event.
 * @example
 * ```ts
 * pasteMarkup(editor.region, '<p>Late <b>load</b></p>', 'Late load')
 * ```
 */
export function pasteMarkup(region: Element, html: string, text = ''): boolean {
	const clipboardData = new DataTransfer()
	clipboardData.setData('text/html', html)
	if (text !== '') clipboardData.setData('text/plain', text)
	return region.dispatchEvent(
		new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData }),
	)
}

/**
 * Reads which characters of a text stand in a mark.
 * @param root - Holds the text.
 * @param selector - The elements that mark a text.
 * @returns One `#` for each character in a mark and one `.` for each other one.
 * @example
 * ```ts
 * readMarks(render('<p>Late <b>load</b></p>'), 'b') // '.....####'
 * ```
 */
export function readMarks(root: Element, selector: string): string {
	return collectTextNodes(root)
		.filter((node) => node instanceof Text)
		.map(({ data, parentElement }) =>
			(parentElement?.closest(selector) ? '#' : '.').repeat(data.length),
		)
		.join('')
}

/** Maps each `node` that the Law table of `editor.md` rules on to its markup, whose word is `Seal`. */
export const LAW_NODES: Readonly<Record<string, string>> = Object.freeze({
	paragraph: '<p>Seal</p>',
	heading: '<h3>Seal</h3>',
	list: '<ul><li>Seal</li></ul>',
	quote: '<blockquote><p>Seal</p></blockquote>',
	fence: '<pre>Seal</pre>',
	wrapper: '<div>Seal</div>',
	table: '<table><tbody><tr><td>Seal</td></tr></tbody></table>',
	refused: '<style>Seal</style>',
	picture: '<img alt="Seal" src="data:,">',
	mark: '<em>Seal</em>',
	code: '<code>Seal</code>',
	link: '<a href="https://example.test/">Seal</a>',
	synonym: '<i>Seal</i>',
	unlisted: '<span>Seal</span>',
	unsafe: '<a href="javascript:void 0">Seal</a>',
	text: 'Seal',
	same: '<mark>Seal</mark>',
})

/** Maps each `parent` of the Law table to its element, and to the markup whose `slot` takes the node. */
export const LAW_PARENTS: Readonly<Record<string, readonly [string, string]>> = Object.freeze({
	region: ['div', '<p>Tug</p><slot></slot><p>out</p>'],
	paragraph: ['p', '<p>Tug <slot></slot> out</p>'],
	item: ['li', '<ul><li>Tug<slot></slot></li></ul>'],
	quote: ['blockquote', '<blockquote><p>Tug</p><slot></slot><p>out</p></blockquote>'],
	fence: ['pre', '<pre>Tug <slot></slot> out</pre>'],
	mark: ['strong', '<p><strong>Tug <slot></slot> out</strong></p>'],
	code: ['code', '<p><code>Tug <slot></slot> out</code></p>'],
	link: ['a', '<p><a href="https://example.test/">Tug <slot></slot> out</a></p>'],
} as const)

/**
 * Sets a node of the Law table in its parent, which no parser does for a block inside a line.
 * @param node - The `node` of a case.
 * @param parent - The `parent` of a case. The node `same` takes the element of this parent.
 * @returns A detached element that holds the document.
 * @throws Thrown for a name that no table holds.
 * @example
 * ```ts
 * buildLaw('heading', 'paragraph').innerHTML // '<p>Tug <h3>Seal</h3> out</p>'
 * ```
 */
export function buildLaw(node: string, parent: string): HTMLElement {
	const [name, markup] = requireValue(LAW_PARENTS[parent])
	const root = document.createElement('div')
	root.innerHTML = markup
	const template = document.createElement('template')
	template.innerHTML = requireValue(LAW_NODES[node]).replaceAll('mark>', `${name}>`)
	const [link] = template.content.querySelectorAll('a:not([href])')
	link?.setAttribute('href', 'https://example.test/')
	requireValue(root.querySelector('slot')).replaceWith(template.content)
	return root
}

/**
 * Reads what the markup law made of a node that {@link buildLaw} set in its parent.
 * @param root - The document after the law, in an element of its own.
 * @param node - The `node` of the case.
 * @param parent - The `parent` of the case.
 * @returns The outcome in the words of the `becomes` column.
 * @example
 * ```ts
 * readLaw(render('<p>Tug</p><h3>Seal</h3><p>out</p>'), 'heading', 'paragraph') // 'lift'
 * ```
 */
export function readLaw(root: Element, node: string, parent: string): string {
	const seat = collectTextNodes(root).find(
		(text) => text instanceof Text && text.data.includes('Seal'),
	)?.parentElement
	if (!seat) return 'drop'
	const [name] = requireValue(LAW_PARENTS[parent])
	const own = node === 'text' ? undefined : buildLaw(node, 'region').children[1]
	const tag = node === 'same' ? name : (own?.localName ?? '')
	const line = seat.closest('p')
	const shares =
		parent === 'region' ||
		[...root.querySelectorAll(name)].some(
			(element) => element.contains(seat) && element.textContent?.includes('Tug'),
		)
	const renamed = { synonym: 'em', fence: 'code' }[node]
	const kept =
		!['text', 'unsafe'].includes(node) &&
		[...root.querySelectorAll(tag)].some((element) => element.contains(seat))
	if (tag === name && shares && parent !== 'region') return 'unwrap'
	if (renamed !== undefined && seat.closest(renamed) !== null && !kept) return 'rename'
	if (kept) return shares ? 'keep' : 'lift'
	return line === null || line.textContent?.includes('Tug') === true ? 'unwrap' : 'wrap'
}

/** Holds an editor with one button for each command, whose Link button carries its address. */
export const EDITOR_MARKUP = `
	<div id="edit-host" data-vn-editor>
		<div role="toolbar" aria-label="Formats">
			${[
				'bold',
				'italic',
				'code',
				'link',
				'unlink',
				'heading',
				'quote',
				'fence',
				'list',
				'ordered',
				'task',
				'check',
				'undo',
				'redo',
			]
				.map(
					(name) =>
						`<button type="button" command="--${name}" commandfor="edit-host"${name === 'link' ? ' value="https://example.test/"' : ''}>${name}</button>`,
				)
				.join('')}
		</div>
		<div contenteditable="true" role="textbox" aria-label="Note" aria-multiline="true" data-vn-editor-region></div>
	</div>`

/** Holds a button that opens the prompt of a link beside {@link EDITOR_MARKUP}, with a field and a button for each act. */
export const EDITOR_PROMPT = `
	<div id="edit-prompt-body">
		<button type="button" id="edit-prompt" command="--link" commandfor="edit-host" data-bs-toggle="popover"
			data-bs-container="#edit-prompt-body" data-bs-auto-close="outside" data-bs-role="dialog"
			data-bs-return-focus="true" data-vn-popover="edit-prompt">Link to</button>
		<template data-vn-popover="edit-prompt">
			<div class="popover">
				<h3 class="popover-header">Link</h3>
				<form class="popover-body" novalidate>
					<input type="url" aria-label="Address" autofocus>
					<button type="submit" command="--link" commandfor="edit-host">Link</button>
					<button type="button" command="--unlink" commandfor="edit-host">Unlink</button>
				</form>
			</div>
		</template>
	</div>`

/** Maps each `address` that `editor.md` rules on to the text of the field. */
export const EDIT_ADDRESSES: Readonly<Record<string, string>> = Object.freeze({
	web: 'https://example.test/plan?berth=4',
	mail: 'mailto:crew@example.test',
	phone: 'tel:+431234567',
	place: '#berth',
	path: '/plan?berth=4',
	script: 'javascript:stop()',
	document: 'DATA:text/html,Seal',
	split: 'java\tscript:stop()',
	other: 'blob:https://example.test/plan',
	blank: '  ',
	absent: '',
})

/** Maps each `mode` that `editor.md` rules on to the step that brings an editor there. */
export const EDIT_MODES: Readonly<Record<string, (editor: VeneerEditorInterface) => void>> =
	Object.freeze({
		open: () => {},
		locked: ({ region }) => region.setAttribute('contenteditable', 'false'),
		readonly: ({ control }) => control?.setAttribute('readonly', ''),
		disabled: ({ control }) => control?.setAttribute('disabled', ''),
		fieldset: ({ control }) => control?.closest('fieldset')?.setAttribute('disabled', ''),
		composed: ({ region }) => region.dispatchEvent(new CompositionEvent('compositionstart')),
		crossed: ({ region }) =>
			document
				.getSelection()
				?.setBaseAndExtent(document.body, 0, region.firstElementChild ?? region, 1),
		prevented: ({ element }) =>
			element.addEventListener(VENEER_EDITOR_EVENTS.command, (event) => event.preventDefault()),
	})

/**
 * Renders {@link EDITOR_MARKUP} with a control that belongs to a form and stands in a `fieldset`, and creates its editor.
 * @param value - The markup that the control brings.
 * @param options - The options of the editor.
 * @returns The mounted root, the editor and its parts, the form, and `press`, which finds the button of a command.
 * @example
 * ```ts
 * const { root, editor, press } = renderEditor('<p>Seal</p>')
 * ```
 */
export function renderEditor(
	value = '',
	options: VeneerEditorOptions = {},
): {
	readonly root: HTMLElement
	readonly editor: VeneerEditorInterface
	readonly region: HTMLElement
	readonly control: HTMLTextAreaElement
	readonly form: HTMLFormElement
	readonly press: (command: string) => HTMLButtonElement
} {
	const root = render(`<form id="edit-form"></form>${EDITOR_MARKUP}`)
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-editor]'))
	const control = document.createElement('textarea')
	control.setAttribute('data-vn-editor-control', '')
	control.setAttribute('form', 'edit-form')
	control.name = 'note'
	control.hidden = true
	control.defaultValue = value
	const fieldset = document.createElement('fieldset')
	fieldset.append(control)
	host.append(fieldset)
	const editor = createVeneerEditor(host, options)
	return {
		root,
		editor,
		region: editor.region,
		control,
		form: requireValue(root.querySelector<HTMLFormElement>('#edit-form')),
		press: (command) =>
			requireValue(host.querySelector<HTMLButtonElement>(`[command="${command}"]`)),
	}
}

/**
 * Opens the prompt of {@link EDITOR_PROMPT} over the word `plan` of a sentence.
 * @param linked - If true, the word is a link and holds a caret; if false, the word is selected. Default: false.
 * @returns The mounted root, its scope, the region, the button of the prompt, `field`, which finds the open field, and `read`, which reads whether it is marked.
 * @example
 * ```ts
 * const { field, scope } = await openPrompt()
 * ```
 */
export async function openPrompt(linked = false): Promise<{
	readonly root: HTMLElement
	readonly scope: ReturnType<typeof createVeneer>
	readonly region: HTMLElement
	readonly opener: HTMLElement
	readonly field: () => HTMLInputElement
	readonly read: () => string
}> {
	const root = render(EDITOR_MARKUP + EDITOR_PROMPT)
	const scope = createVeneer(root, {
		plugins: [createBootstrapPopoverPlugin({ boot: true }), createVeneerEditorPlugin()],
	})
	const region = requireValue(root.querySelector<HTMLElement>('[data-vn-editor-region]'))
	const opener = requireValue(root.querySelector<HTMLElement>('#edit-prompt'))
	// The button of the fixture that carries an address stands in front of the opener.
	root.querySelector('[value]')?.remove()
	region.innerHTML = linked
		? '<p>Read the <a href="https://example.org/">plan</a> now</p>'
		: '<p>Read the plan now</p>'
	region.focus()
	selectText(region, linked ? 10 : 9, linked ? 10 : 13)
	await waitForFrame()
	await userEvent.click(opener)
	await waitForCondition(
		'the prompt opens',
		() => document.activeElement?.matches('.popover input') === true,
	)
	return {
		root,
		scope,
		region,
		opener,
		field: () => requireValue(document.querySelector<HTMLInputElement>('.popover input')),
		read: () =>
			document.querySelector('.popover input[aria-invalid="true"].is-invalid') === null
				? 'clean'
				: 'marked',
	}
}

/** Maps each `form` that `editor.md` rules on, except an editor without a control, to the step that brings a required control there. */
export const EDIT_FORMS: Readonly<
	Record<string, (parts: ReturnType<typeof renderEditor>) => Promise<void> | void>
> = Object.freeze({
	required: () => {},
	free: ({ control }) => control.removeAttribute('required'),
	failed: ({ form }) => form.requestSubmit(),
	marked: ({ control }) => {
		control.removeAttribute('required')
		control.setAttribute('aria-invalid', 'true')
		control.classList.add('is-invalid')
	},
	repaired: async ({ form, region }) => {
		form.requestSubmit()
		await waitForCondition('the region takes the focus', () => document.activeElement === region)
		await userEvent.keyboard('x')
	},
	reset: ({ form }) => {
		form.requestSubmit()
		form.reset()
	},
	locked: ({ control, form }) => {
		control.disabled = true
		form.requestSubmit()
	},
})

/** Maps each `prompt` that `editor.md` rules on to the step that brings an open prompt there. */
export const EDIT_PROMPTS: Readonly<
	Record<string, (parts: Awaited<ReturnType<typeof openPrompt>>) => Promise<void> | void>
> = Object.freeze({
	selection: () => {},
	caret: () => {},
	closed: ({ opener }) => userEvent.click(opener),
	command: ({ root }) => root.querySelector<HTMLElement>('[command="--bold"]')?.click(),
	link: async ({ field }) => {
		await userEvent.fill(field(), '/plan')
		await userEvent.keyboard('{Enter}')
	},
	destroyed: ({ scope }) => scope.destroy(),
})

/** Maps each command that keeps the text to the elements that hold its format, and to the ones it takes the place of. */
export const EDIT_TARGETS: Readonly<Record<string, readonly [string, string]>> = Object.freeze({
	list: ['ul > li', 'ol > li'],
	ordered: ['ol > li', 'ul > li'],
	code: ['code', 'nothing'],
	link: ['a[href="https://example.test/"]', 'a:not([href="https://example.test/"])'],
	unlink: ['a', 'nothing'],
} as const)

/**
 * Returns the markup before and after the text of a block for one case of the Lists or the Code and links table.
 * @param command - The name of the command.
 * @param context - The `context` of the case.
 * @returns The opening and the closing markup.
 * @throws Thrown for a context that no table holds.
 * @example
 * ```ts
 * resolveEditContext('ordered', 'same') // ['<ol><li>', '</li></ol>']
 * ```
 */
export function resolveEditContext(command: string, context: string): readonly [string, string] {
	const lists = { list: 'ul', ordered: 'ol' }
	const kind = command === 'ordered' ? lists.ordered : lists.list
	const other = kind === 'ul' ? 'ol' : 'ul'
	const listed: Readonly<Record<string, string>> = { same: kind, other, part: kind, mixed: other }
	const list = Object.hasOwn(lists, command) ? listed[context] : undefined
	if (list !== undefined) return [`<${list}><li>`, `</li></${list}>`]
	if (context === 'coded' || (context === 'same' && command === 'code'))
		return ['<p><code>', '</code></p>']
	if (context === 'blocked' || context === 'split') return ['<p>', '</p>']
	if (context === 'same') return ['<p><a href="https://example.org/">', '</a></p>']
	return requireValue(FORMAT_CONTEXTS[context])
}

/**
 * Returns a number that a seed fixes, so that a failing document of a walk comes back from its seed.
 * @param seed - Any integer.
 * @param limit - The count of the numbers, which start at 0.
 * @returns An integer below the limit.
 * @example
 * ```ts
 * computePick(7, 3) // the same number at each call
 * ```
 */
export function computePick(seed: number, limit: number): number {
	const mixed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d)
	const spread = Math.imul(mixed ^ (mixed >>> 12), 0x297a2d39)
	return ((spread ^ (spread >>> 15)) >>> 0) % limit
}

/** Lists the lines that {@link buildDraft} draws from: words, marks beside words, a link, a line break, and an empty line. */
export const DRAFT_LINES: readonly string[] = Object.freeze([
	'Seal',
	'Check the seal',
	'<b>Check</b> the seal',
	'Check <strong><em>the</em> seal</strong>',
	'Check <a href="https://example.org/">the seal</a>',
	'<code>dock.json</code>',
	'Open <code>dock.json</code> first',
	'Check<br>the seal',
	'<br>',
])

/**
 * Parses the markup of an editor into a detached element, for a helper that reads or changes elements.
 * @param markup - The content of a region.
 * @returns A `div` that holds the content.
 * @example
 * ```ts
 * parseDraft('<p>Seal</p>').children.length // 1
 * ```
 */
export function parseDraft(markup: string): HTMLElement {
	const root = document.createElement('div')
	root.innerHTML = markup
	return root
}

/**
 * Changes the text of the first line of a parsed document between two places, and returns its markup.
 * @param markup - The content of a region.
 * @param start - First character in the first line.
 * @param end - Place after the last character.
 * @param act - Change of the range.
 * @returns The markup after the change.
 * @example
 * ```ts
 * driveRange('<p>Seal</p>', 0, 4, (range) => range.deleteContents()) // '<p></p>'
 * ```
 */
export function driveRange(
	markup: string,
	start: number,
	end: number,
	act: (range: Range) => void,
): string {
	const root = parseDraft(markup)
	const [from, to] = [start, end].map((offset) => ({ line: 0, offset }))
	act(buildEditorRange(root, { start: requireValue(from), end: requireValue(to) }))
	return root.innerHTML
}

/**
 * Builds a document of an editor under its markup law from a seed.
 * @param seed - Any integer.
 * @param kinds - Count of the kinds of block, which adds a list with a start, a fence with a language, a quote of two paragraphs, and two lists of tasks to the first eight.
 * @returns One to five blocks: paragraphs, headings, quotes, fences, and lists of up to three depths.
 * @example
 * ```ts
 * buildDraft(4) // '<p>Check the seal</p><ul><li>Seal</li></ul>'
 * ```
 */
export function buildDraft(seed: number, kinds = 8): string {
	return Array.from({ length: 1 + computePick(seed, 5) }, (_, index) => {
		const at = seed * 31 + index * 101
		const [inner = '', first = '', second = '', deep = '', other = '', last = ''] = [
			0, 13, 17, 19, 23, 29,
		].map((step) => DRAFT_LINES[computePick(at + step, DRAFT_LINES.length)])
		const tag = computePick(at + 7, 2) === 0 ? 'ul' : 'ol'
		const box = '<input type="checkbox" disabled=""> '
		const done = '<input type="checkbox" checked="" disabled=""> '
		const nested =
			computePick(at + 11, 3) === 0
				? ''
				: `<${tag}><li>${first}</li><li>${second}<ul><li>${deep}</li></ul></li></${tag}>`
		return requireValue(
			[
				`<p>${inner}</p>`,
				`<p>${inner}</p>`,
				`<h2>${inner}</h2>`,
				`<ul><li>${inner}</li></ul>`,
				`<ul><li>${inner}${nested}</li><li>${other}</li></ul>`,
				`<ol><li>${other}</li><li>${inner}${nested}</li><li>${last}</li></ol>`,
				`<blockquote><p>${inner}</p></blockquote>`,
				'<pre>const berth = 4</pre>',
				`<ol start="3"><li>${inner}</li><li>${other}${nested}</li></ol>`,
				'<pre><code class="language-ts" data-meta="dock.ts">const berth = 4</code></pre>',
				`<blockquote><p>${inner}</p><p>${other}</p></blockquote>`,
				`<ul><li>${box}${inner}</li><li>${done}${other}</li></ul>`,
				`<ul><li>${done}${first}${nested}</li><li>${other}</li><li>${box}${last}</li></ul>`,
			][computePick(at + 3, kinds)],
		)
	}).join('')
}

/**
 * Sets a generated document in an editor with a generated selection, and runs a command, one Undo, and one Redo.
 * @param editor - The live editor that {@link EDITOR_MARKUP} holds.
 * @param seed - Fixes the document, the selection, and the command.
 * @param kinds - Count of the kinds of block that {@link buildDraft} draws from.
 * @param commands - The commands to draw from. Default: each one of a mark, a block, and a plain list.
 * @returns Whether the command ran, and one text for each promise that did not hold.
 * @example
 * ```ts
 * driveDraft(editor, 4) // { ran: true, faults: [] }
 * ```
 */
export function driveDraft(
	editor: VeneerEditorInterface,
	seed: number,
	kinds?: number,
	commands = VENEER_EDITOR_COMMANDS.slice(0, 10),
): { readonly ran: boolean; readonly faults: readonly string[] } {
	const { element, region } = editor
	const selection = requireValue(document.getSelection())
	const link = requireValue(element.querySelector<HTMLButtonElement>('[command="--link"]'))
	region.innerHTML = buildDraft(seed, kinds)
	region.focus({ preventScroll: true })
	const text = region.textContent ?? ''
	const start = computePick(seed + 1, text.length + 1)
	selectText(region, start, start + computePick(seed + 2, text.length + 1 - start))
	const seat = readEditorSeat(region, selection.getRangeAt(0))
	const before = region.innerHTML
	const command = requireValue(commands[computePick(seed + 3, commands.length)])
	const ran = editor.apply(command, link)
	const after = region.innerHTML
	const held = readEditorSeat(region, selection.getRangeAt(0))
	// The browser writes `b` and `i` and a quote without a paragraph, which the value alone renames.
	const live = after
		.replaceAll(/<(\/?)b>/gu, '<$1strong>')
		.replaceAll(/<(\/?)i>/gu, '<$1em>')
		.replaceAll(/<blockquote>(?!<p>)(.*?)<\/blockquote>/gu, '<blockquote><p>$1</p></blockquote>')
		.replaceAll(/<input[^>]*>/gu, (box) => box.replaceAll('=""', ''))
		// A task without words loses its box in the value.
		.replaceAll(/<input[^>]*> <br>/gu, '<br>')
		.replaceAll(/<pre>.*?<\/pre>/gsu, (fence) => fence.replaceAll('<br>', '\n'))
		.replaceAll(/<(strong|em)> <\/\1>/gu, ' ')
		.replaceAll(/(<(?:p|h2|li)>)(?:<(?:strong|em)>)+<br>(?:<\/(?:strong|em)>)+/gu, '$1<br>')
	const lawful = fillEditorMarkup(renderEditorMarkup(region))
	const back = after === before || (editor.apply('--undo') && region.innerHTML === before)
	const forth = after === before || (editor.apply('--redo') && region.innerHTML === after)
	const promises = {
		// Code takes a space for a line break.
		text: text.replaceAll(' ', '') === region.textContent?.replaceAll(' ', ''),
		seat: JSON.stringify(held) === JSON.stringify(seat),
		law: text === '' || lawful === live,
		undo: back,
		redo: forth,
	}
	return {
		ran,
		faults: Object.entries(promises).flatMap(([name, holds]) =>
			holds
				? []
				: [`${seed} ${command} ${name} ${JSON.stringify(seat)}\n${before}\n${after}\n${lawful}`],
		),
	}
}

/**
 * Sets a document and a selection in an editor, presses the button of a command, and then Undo and Redo one time each.
 * @param editor - The live editor that {@link EDITOR_MARKUP} holds.
 * @param command - The command to press.
 * @param markup - The content of the region.
 * @param start - First character of the selection, counted over every text node.
 * @param end - Place after the last character. Default: the start, for a caret.
 * @returns The state of the button before the press, the markup after it, and `exact` where one Undo returns the markup before and one Redo the markup after.
 * @example
 * ```ts
 * await driveCommand(editor, '--quote', '<blockquote><p>Seal</p></blockquote>', 2) // { button: 'on', after: '<p>Seal</p>', undo: 'exact' }
 * ```
 */
export async function driveCommand(
	{ element, region }: VeneerEditorInterface,
	command: VeneerEditorCommand,
	markup: string,
	start: number,
	end = start,
): Promise<{ readonly button: string; readonly after: string; readonly undo: string }> {
	const button = requireValue(
		element.querySelector<HTMLButtonElement>(`[role="toolbar"] [command="${command}"]`),
	)
	region.innerHTML = markup
	document.getSelection()?.removeAllRanges()
	await waitForFrame()
	region.focus({ preventScroll: true })
	selectText(region, start, end)
	await waitForFrame()
	const { ariaDisabled, ariaPressed } = button
	const before = region.innerHTML
	button.click()
	const after = region.innerHTML
	const steps = ['--undo', '--redo'].map((name) => {
		if (after !== before)
			requireValue(element.querySelector<HTMLElement>(`[command="${name}"]`)).click()
		return region.innerHTML
	})
	return {
		button: ariaDisabled === 'true' ? 'rests' : ariaPressed === 'true' ? 'on' : 'off',
		after,
		undo:
			after === before
				? 'nothing'
				: steps[0] === before && steps[1] === after
					? 'exact'
					: steps.join('\n'),
	}
}

/**
 * Sets a document in an editor with a caret in one of its items, presses keys, and takes one step back and forth.
 * @param editor - The live editor that {@link EDITOR_MARKUP} holds.
 * @param markup - The content of the region.
 * @param place - The caret: the count of the items before its item, the child of the item that holds it, and the offset there; without a child the offset counts the children.
 * @param keys - Keys to press, as `pressKeys` reads them.
 * @returns The markup after the keys, and `exact` where one Undo returns the markup before and one Redo the markup after.
 * @example
 * ```ts
 * await driveKeys(editor, '<ul><li>Seal</li></ul>', [0, 0, 2], '{Enter}') // { after: '<ul><li>Se</li><li>al</li></ul>', undo: 'exact' }
 * ```
 */
export async function driveKeys(
	{ element, region }: VeneerEditorInterface,
	markup: string,
	[item, child, offset]: readonly [number, number | undefined, number],
	keys: string,
): Promise<{ readonly after: string; readonly undo: string }> {
	region.innerHTML = markup
	region.focus({ preventScroll: true })
	const line = requireValue(region.querySelectorAll('li, p, pre')[item])
	document
		.getSelection()
		?.collapse(child === undefined ? line : requireValue(line.childNodes[child]), offset)
	await waitForFrame()
	await pressKeys(keys)
	const after = region.innerHTML
	const steps = ['--undo', '--redo'].map((name) => {
		requireValue(element.querySelector<HTMLElement>(`[command="${name}"]`)).click()
		return region.innerHTML
	})
	return {
		after,
		undo: steps[0] === markup && steps[1] === after ? 'exact' : steps.join('\n'),
	}
}

/** Lists what {@link driveWalk} draws from: the keys that part, join, and move through items, and the commands of a list. */
export const WALK_STEPS: readonly string[] = Object.freeze([
	'{Enter}',
	'{Enter}',
	'{Backspace}',
	'{Backspace}',
	'{Delete}',
	'x',
	' ',
	'{Home}',
	'{End}',
	'{ArrowLeft}',
	'{ArrowRight}',
	'{ArrowUp}',
	'{ArrowDown}',
	'{Shift>}{ArrowRight}{/Shift}',
	'{Shift>}{ArrowDown}{/Shift}',
	'{Control>}{Backspace}{/Control}',
	'{Control>}z{/Control}',
	'--task',
	'--check',
	'--list',
])

/**
 * Walks a generated document of an editor with keys and commands, then takes every step back and forth.
 * @param editor - The live editor that {@link EDITOR_MARKUP} holds.
 * @param seed - Fixes the document, the first caret, and the steps.
 * @param count - Count of the steps.
 * @returns One text for each promise that did not hold: a box that opens no item, a value that the control or a second pass of the law lacks, and an end that Undo and Redo miss.
 * @example
 * ```ts
 * await driveWalk(editor, 4, 12) // []
 * ```
 */
export async function driveWalk(
	editor: VeneerEditorInterface,
	seed: number,
	count: number,
): Promise<readonly string[]> {
	const { control, element, region } = editor
	const buttons = [...element.querySelectorAll<HTMLElement>('[command]')]
	requireValue(control).value = renderEditorMarkup(parseDraft(buildDraft(seed, 13)))
	editor.refresh()
	const start = region.innerHTML
	region.focus({ preventScroll: true })
	const at = computePick(seed + 1, (region.textContent ?? '').length + 1)
	selectText(region, at, at)
	await waitForFrame()
	const trail: string[] = []
	const faults: string[] = []
	for (const index of Array(count).keys()) {
		const step = requireValue(WALK_STEPS[computePick(seed * 97 + index * 13, WALK_STEPS.length)])
		const before = region.innerHTML
		if (step.startsWith('--'))
			buttons.find((button) => button.getAttribute('command') === step)?.click()
		else await pressKeys(step)
		trail.push(`${step} ${region.innerHTML === before ? '=' : region.innerHTML}`)
		const strays = [...region.querySelectorAll('input')].filter(
			(box) => box.parentElement?.localName !== 'li' || box.parentElement.firstChild !== box,
		)
		const value = renderEditorMarkup(region)
		faults.push(
			...(strays.length > 0 ? ['box'] : []),
			...(control?.value === value ? [] : ['control']),
			...(renderEditorMarkup(parseDraft(value)) === value ? [] : ['law']),
		)
	}
	const end = region.innerHTML
	for (const _ of trail)
		buttons.find((button) => button.getAttribute('command') === '--undo')?.click()
	if (region.innerHTML !== start) faults.push(`undo ${region.innerHTML}`)
	const back = region.innerHTML
	for (const _ of trail)
		buttons.find((button) => button.getAttribute('command') === '--redo')?.click()
	// An Undo of the walk that no change followed leaves a step to take again.
	const changed = trail.findLast((entry) => !entry.endsWith(' ='))
	if (region.innerHTML !== end && changed?.startsWith('{Control>}z') !== true)
		faults.push(`redo ${region.innerHTML} from ${back}`)
	return faults.length === 0 ? [] : [`${seed} ${faults.join(' ')}`, start, ...trail]
}

/**
 * Reads which characters of a region an element holds, or whether one stands in a region without text.
 * @param region - The region to read.
 * @param selector - The elements that count.
 * @returns One `#` for each held character and one `.` for each other one; a single sign without text.
 * @example
 * ```ts
 * readHolds(region, 'ul > li') // '......####'
 * ```
 */
export function readHolds(region: Element, selector: string): string {
	if (region.textContent !== '') return readMarks(region, selector)
	return region.querySelector(selector) === null ? '.' : '#'
}

/**
 * Sets a block in an editor with its selection, presses the button of a command that keeps the text, presses
 * Undo one time, and returns what each stage shows.
 * @param host - The host that {@link EDITOR_MARKUP} writes, with its editor.
 * @param subject - The `command`, `selection`, and `context` of one case.
 * @returns The case, whose outcome names the markup that no rule accounts for.
 * @example
 * ```ts
 * await driveEdit(host, { command: 'list', selection: 'two', context: 'plain' })
 * ```
 */
export async function driveEdit(
	host: Element,
	subject: MatrixCase['subject'],
): Promise<MatrixCase> {
	const [command = '', selection = '', context = ''] = ['command', 'selection', 'context'].map(
		(column) => String(subject[column]),
	)
	const region = requireValue(host.querySelector<HTMLElement>('[data-vn-editor-region]'))
	const button = requireValue(host.querySelector<HTMLButtonElement>(`[command="--${command}"]`))
	const [own, peer] = requireValue(EDIT_TARGETS[command])
	const [open, close] = resolveEditContext(command, context)
	const [empty, two, split] = [selection === 'empty', selection === 'two', context === 'split']
	const [start, end] = split && !two ? [6, 14] : requireValue(FORMAT_PLACES[selection])
	const block = `${open}Seal ${split ? '<code>thetrailer</code>' : 'thetrailer'}${close}`
	const paragraph = '<p>Seal thetrailer</p>'
	const seconds: Readonly<Record<string, string>> = {
		part: paragraph,
		mixed: paragraph,
		blocked: '<pre>Seal thetrailer</pre>',
	}
	const second = seconds[context] ?? block
	region.innerHTML = empty
		? `${open}<br>${close}`
		: `<p>Before</p>${block}${two ? second : ''}<p>After</p>`
	document.getSelection()?.removeAllRanges()
	await waitForFrame()
	region.focus({ preventScroll: true })
	selectText(region, start, end)
	if (selection === 'triple') document.getSelection()?.extend(requireValue(region.children[2]), 0)
	await waitForFrame()
	const { ariaDisabled, ariaPressed } = button
	const [before, text] = [region.innerHTML, region.textContent]
	const [held, taken] = [readHolds(region, own), readHolds(region, peer)]
	const whole = ['list', 'ordered'].includes(command) || ['same', 'coded'].includes(context)
	const code = split ? ([two ? 11 : 6, two ? 25 : 21] as const) : ([start, end] as const)
	const [from, to] = empty ? [0, 1] : whole ? [6, two ? 36 : 21] : code
	button.click()
	const after = region.innerHTML
	const lawful =
		region.textContent === text &&
		region.querySelector(
			'p :is(p, ul, ol), li :is(p, h4), :is(ul, ol) > :not(li), span, font, [style], code *',
		) === null
	const word = taken.slice(from, to).includes('.') ? 'apply' : 'replace'
	const marks = ['#', '.'].map(
		(state) => `${held.slice(0, from)}${state.repeat(to - from)}${held.slice(to)}`,
	)
	const does = [word, 'remove'][marks.indexOf(readHolds(region, own))] ?? after
	if (after !== before) requireValue(host.querySelector<HTMLElement>('[command="--undo"]')).click()
	return {
		subject,
		observed: {
			does: after === before ? 'refuse' : lawful ? does : after,
			undo:
				region.innerHTML === before ? (after === before ? 'nothing' : 'exact') : region.innerHTML,
			button: ariaDisabled === 'true' ? 'rests' : ariaPressed === 'true' ? 'on' : 'off',
		},
	}
}

/** Maps each inline command of the rich text toolbar to the elements that mark a text with its format. */
export const FORMAT_MARKS: Readonly<Record<string, string>> = Object.freeze({
	bold: 'b, strong',
	italic: 'i, em',
})

/**
 * Maps each `context` that `editor.md` rules on to the markup before and after the text of the block. The
 * name of a command stands for the text that holds its format.
 */
export const FORMAT_CONTEXTS: Readonly<Record<string, readonly [string, string]>> = Object.freeze({
	plain: ['<p>', '</p>'],
	heading: ['<h4>', '</h4>'],
	quote: ['<blockquote>', '</blockquote>'],
	fence: ['<pre>', '</pre>'],
	loaded: ['<blockquote><p>', '</p></blockquote>'],
	coded: ['<p><code>', '</code></p>'],
	loud: ['<h4>', '</h4>'],
	list: ['<ul><li>', '</li></ul>'],
	bold: ['<p><b>', '</b></p>'],
	italic: ['<p><i>', '</i></p>'],
} as const)

/**
 * Maps each `selection` that `editor.md` rules on to its first and last place in the text. The first block
 * holds 6 characters and each block under test holds 15, and the caret stands in its last line.
 */
export const FORMAT_PLACES: Readonly<Record<string, readonly [number, number]>> = Object.freeze({
	caret: [18, 18],
	word: [14, 21],
	block: [6, 21],
	triple: [6, 21],
	two: [14, 25],
	empty: [0, 0],
} as const)

/**
 * Reads where a format stands in a region, so that two readings compare in one step.
 * @param region - The editable region.
 * @param command - The name of the command, such as `bold` or `quote`.
 * @returns For an inline command, one character for each character of the text. For a block command, one line
 * for each block with its state and its text, then the count of the blocks that stand in another block.
 * @example
 * ```ts
 * readFormat(render('<p>Late <b>load</b></p>'), 'bold') // '.....####'
 * ```
 */
export function readFormat(region: Element, command: string): string {
	const mark = FORMAT_MARKS[command]
	if (mark !== undefined) return readMarks(region, mark)
	const block = ':is(p, h4, li, blockquote, pre)'
	const [open] = requireValue(FORMAT_CONTEXTS[command])
	return [...region.children]
		.map((child) => `${`<${child.localName}>` === open ? '#' : '.'} ${child.textContent}`)
		.concat(`${region.querySelectorAll(`${block} ${block}`).length}`)
		.join('\n')
}

/**
 * Sets a block of `editor.md` in the region with its selection, presses the button of the command, takes
 * one step back, and returns what each stage shows.
 * @param figure - The example that holds the toolbar and the region.
 * @param subject - The `command`, `selection`, `context`, and `lines` of one case.
 * @param press - Runs the command of the button.
 * @returns The case, whose outcome names the markup that no rule of the sheet accounts for.
 * @example
 * ```ts
 * await driveFormat(resolveSpecimen('Editing surface'), subject, (button) => button.click())
 * ```
 */
export async function driveFormat(
	figure: Element,
	subject: MatrixCase['subject'],
	press: (button: HTMLButtonElement) => void,
): Promise<MatrixCase> {
	const [command, selection, context, lines] = ['command', 'selection', 'context', 'lines'].map(
		(column) => String(subject[column]),
	)
	const region = requireValue(figure.querySelector<HTMLElement>('[contenteditable]'))
	const button = requireValue(
		figure.querySelector<HTMLButtonElement>(`[role="toolbar"] [command="--${command}"]`),
	)
	const name = requireValue(command)
	const [open, close] = requireValue(
		FORMAT_CONTEXTS[context === 'same' ? name : requireValue(context)],
	)
	const [start, end] = requireValue(FORMAT_PLACES[requireValue(selection)])
	const empty = selection === 'empty'
	const block = `${open}${empty ? '<br>' : lines === 'several' ? 'Seal the<br>trailer' : 'Seal thetrailer'}${close}`
	region.innerHTML = empty
		? block
		: `<p>Before</p>${block}${selection === 'two' ? block : ''}<p>After</p>`
	region.focus({ preventScroll: true })
	selectText(region, start, end)
	if (selection === 'triple') document.getSelection()?.extend(requireValue(region.children[2]), 0)
	await waitForEvent((handler: () => void) => {
		document.addEventListener('selectionchange', handler, { once: true })
		return () => document.removeEventListener('selectionchange', handler)
	}, 'the selection reports its change')
	const { ariaDisabled, ariaPressed } = button
	const before = region.innerHTML
	const held = readFormat(region, name)
	press(button)
	// A mark at a caret stands on no text, so it shows on the character that a person types next.
	const typed = Object.hasOwn(FORMAT_MARKS, name) && start === end && ariaDisabled !== 'true'
	if (typed) document.execCommand('insertText', false, 'x')
	const after = region.innerHTML
	const targets = ['#', '.'].map((state) =>
		Object.hasOwn(FORMAT_MARKS, name)
			? `${held.slice(0, start)}${state.repeat(typed ? 1 : end - start)}${held.slice(end)}`
			: held
					.replace(empty ? /^[#.]/u : /^[#.](?= Seal)/mu, state)
					// A quote that leaves holds its paragraph no more.
					.replace(state === '.' ? /\d+$/u : /$^/u, '0'),
	)
	const does = ['apply', 'remove'][targets.indexOf(readFormat(region, name))] ?? after
	const back = document.querySelector<HTMLButtonElement>(
		`button[command="--undo"][commandfor="${button.getAttribute('commandfor')}"]`,
	)
	const undone = after !== before
	if (undone) press(requireValue(back))
	return {
		subject,
		observed: {
			does: after === before ? 'refuse' : does,
			undo: region.innerHTML === before ? (undone ? 'exact' : 'nothing') : region.innerHTML,
			button: ariaDisabled === 'true' ? 'rests' : ariaPressed === 'true' ? 'on' : 'off',
		},
	}
}

/** Holds one mounted Vue application and what its component returned from `setup`. */
export interface VueMount<T> {
	readonly root: HTMLElement
	readonly composed: T
	/** Records each error and each warning of Vue, and each error the page reports. */
	readonly errors: RecorderInterface<readonly [unknown]>
	/** Unmounts the application, removes its root, and stops the recording. */
	readonly unmount: () => void
}

/**
 * Mounts one Vue component on a connected root and records every error of Vue and of the page.
 * @param compose - Runs in `setup` and calls the composables.
 * @param view - Returns the content of the component from what `compose` returned.
 * @param shown - Reads whether a `KeepAlive` shows the component. Default: no `KeepAlive`.
 * @returns The mounted root, what `compose` returned, the recorded errors, and the unmount.
 * @throws Thrown with the recorded errors when `compose` throws, after the root is removed.
 * @example
 * ```ts
 * const { composed: modal, unmount } = mountVue(
 * 	() => useEngine(useTemplateRef<HTMLElement>('host'), (host) => createBootstrapModal(host)),
 * 	() => h('div', { ref: 'host', class: 'modal' }),
 * )
 * ```
 */
export function mountVue<T>(
	compose: () => T,
	view: (composed: T) => VNodeChild,
	shown?: () => boolean,
): VueMount<T> {
	const composed = createRecorder<readonly [T]>()
	const errors = createRecorder<readonly [unknown]>()
	const content = defineComponent({
		setup: () => {
			const value = compose()
			composed.handler(value)
			return () => view(value)
		},
	})
	const app = createApp({
		render: () =>
			shown === undefined
				? h(content)
				: h(KeepAlive, null, { default: () => (shown() ? h(content) : null) }),
	})
	app.config.errorHandler = errors.handler
	app.config.warnHandler = errors.handler
	const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
	const root = document.body.appendChild(document.createElement('main'))
	app.mount(root)
	const [value] = composed.calls
	if (value === undefined) {
		app.unmount()
		root.remove()
		stop()
		throw new Error(describeVueErrors(errors))
	}
	return Object.freeze({
		root,
		composed: value[0],
		errors,
		unmount: () => {
			app.unmount()
			root.remove()
			stop()
		},
	})
}

/**
 * Describes the errors that a mounted case recorded, without the component that Vue adds to each.
 * @param errors - The recorder of the case.
 * @returns One line for each error.
 */
export function describeVueErrors(errors: VueMount<unknown>['errors']): string {
	return errors.calls.map(([error]) => String(error)).join('\n')
}

/**
 * Reads what stands on the document outside the root of a case: the attributes of the page and its body, apart from an empty `class` or `style`, the children of the body, and the elements in full screen and in the small window.
 * @returns One line for each, in document order.
 * @example
 * ```ts
 * readResidue() // ['body style="overflow: hidden;"', 'div.modal-backdrop.show']
 * ```
 */
export function readResidue(): readonly string[] {
	return [
		...[document.documentElement, document.body].flatMap((element) =>
			Array.from(element.attributes, ({ name, value }) => `${element.localName} ${name}="${value}"`)
				.filter((line) => !/ (?:class|style)=""$/u.test(line))
				.toSorted(),
		),
		...Array.from(document.body.children, (element) =>
			[element.localName, ...element.classList].join('.'),
		),
		...[document.fullscreenElement, document.pictureInPictureElement].flatMap((element) =>
			element === null ? [] : [`top ${element.localName}`],
		),
	]
}

/** Holds what the acts of a walk change: whether the host is present, its key, whether the `KeepAlive` shows the component, and the count that the component prints. */
export interface VueWalkState {
	present: boolean
	key: number
	shown: boolean
	count: number
}

/** Changes the state of a walk for each event, in the order a walk counts them; `flush` changes nothing. */
export const VUE_WALK_ACTS = Object.freeze({
	appear: (state: VueWalkState) => Object.assign(state, { present: true }),
	leave: (state: VueWalkState) => Object.assign(state, { present: false }),
	replace: (state: VueWalkState) => Object.assign(state, { key: state.key + 1 }),
	deactivate: (state: VueWalkState) => Object.assign(state, { shown: false }),
	activate: (state: VueWalkState) => Object.assign(state, { shown: true }),
	render: (state: VueWalkState) => Object.assign(state, { count: state.count + 1 }),
	flush: (state: VueWalkState) => state,
})

/** Names one event of a walk. */
export type VueWalkEvent = keyof typeof VUE_WALK_ACTS

/**
 * Builds every order of a count of walk events, repeats included.
 * @param length - The count of events in each order.
 * @returns The orders: seven to the power of `length`.
 * @example
 * ```ts
 * buildVueOrders(1) // [['appear'], ['leave'], ['replace'], …]
 * ```
 */
export function buildVueOrders(length: number): ReadonlyArray<readonly VueWalkEvent[]> {
	const events: readonly VueWalkEvent[] = [
		...(['appear', 'leave', 'replace'] as const),
		...(['deactivate', 'activate', 'render', 'flush'] as const),
	]
	return length === 0
		? [[]]
		: buildVueOrders(length - 1).flatMap((order) => events.map((event) => [...order, event]))
}

/**
 * Drives one order of events through an engine and its reading, and checks both between the events and after the unmount.
 * @param order - The events. `render` and `flush` wait for Vue; the others follow one another with no flush between them.
 * @returns One line for each fault: a second live engine, an engine off the present host, a reading out of step, a part that lives after the unmount, or an error.
 * @example
 * ```ts
 * await walkVueHost(['leave', 'appear', 'flush']) // []
 * ```
 */
export async function walkVueHost(order: readonly VueWalkEvent[]): Promise<readonly string[]> {
	const state = shallowReactive<VueWalkState>({ present: true, key: 0, shown: true, count: 0 })
	const built = createRecorder<readonly [BootstrapCollapseInterface]>()
	const faults: string[] = []
	const { root, composed, errors, unmount } = mountVue(
		() => {
			const engine = useEngine(useTemplateRef<HTMLElement>('host'), (element) => {
				if (built.calls.some(([collapse]) => !collapse.isDisposed()))
					throw new Error('A second engine is built beside a live one')
				const collapse = createBootstrapCollapse(element, { toggle: false })
				built.handler(collapse)
				return collapse
			})
			return Object.freeze({
				engine,
				value: useEngineValue(engine, ['shown.bs.collapse'], (collapse) => collapse.element),
			})
		},
		() => [
			String(state.count),
			state.present
				? h('div', { ref: 'host', key: state.key, class: 'collapse' }, String(state.count))
				: null,
		],
		() => state.shown,
	)
	for (const event of ['flush', ...order] as const) {
		VUE_WALK_ACTS[event](state)
		if (composed.engine.value?.element !== composed.value.value)
			faults.push(`${event}: the reading is out of step`)
		if (event !== 'flush' && event !== 'render') continue
		await nextTick()
		const host = root.querySelector('.collapse') ?? undefined
		const live = built.calls.flatMap(([collapse]) => (collapse.isDisposed() ? [] : [collapse]))
		if (live.length !== (state.present && state.shown ? 1 : 0))
			faults.push(`${event}: ${live.length} engines live`)
		if (live[0] !== composed.engine.value) faults.push(`${event}: the ref names another engine`)
		if (composed.engine.value?.element !== host) faults.push(`${event}: the host is another`)
		if (composed.value.value !== host) faults.push(`${event}: the reading is another`)
	}
	unmount()
	if (built.calls.some(([collapse]) => !collapse.isDisposed())) faults.push('unmount: one lives')
	if (composed.engine.value !== undefined) faults.push('unmount: the ref holds')
	if (composed.value.value !== undefined) faults.push('unmount: the reading holds')
	if (errors.count > 0) faults.push(describeVueErrors(errors))
	return faults
}

/** Names the parts of a markup that a render of Vue marks: the host of the engine, and the element whose text Vue changes. */
export interface VueMarks {
	/** Selects the element that takes the template ref `host`. */
	readonly host: string
	/** Selects the element, inside the host or beside it, whose text ends in the count. */
	readonly text: string
}

/**
 * Builds the nodes of Vue that render a parsed markup, so Vue owns every element, attribute, and text in it.
 * @param source - The parsed markup.
 * @param marks - The host and the element whose text changes.
 * @param count - The count that ends that text.
 * @returns The nodes. A `template` takes its content as `innerHTML`, because Vue appends child nodes beside that content.
 * @example
 * ```ts
 * buildVueNodes(template.content, { host: '.alert', text: 'p' }, 1)
 * ```
 */
export function buildVueNodes(source: Node, marks: VueMarks, count: number): VNodeArrayChildren {
	return Array.from(source.childNodes, (node) => {
		if (!(node instanceof Element)) return node.textContent ?? ''
		const content = node instanceof HTMLTemplateElement ? { innerHTML: node.innerHTML } : {}
		const reference = node.matches(marks.host) ? { ref: 'host' } : {}
		return h(
			node.localName,
			{
				...Object.fromEntries(Array.from(node.attributes, ({ name, value }) => [name, value])),
				...content,
				...reference,
			},
			node.matches(marks.text)
				? `${node.textContent} ${count}`
				: 'innerHTML' in content
					? undefined
					: buildVueNodes(node, marks, count),
		)
	})
}

/**
 * Reads what a mounted case shows apart from the text that Vue changes: its markup, the values of its controls, and the residue on the document.
 * @param root - The mounted root.
 * @param text - Selects the element whose text Vue changes.
 * @returns The markup, one line for each tag, then one value for each control, and one line for each part of the residue.
 * @example
 * ```ts
 * readVuePage(root, '.modal-body')
 * ```
 */
export function readVuePage(root: HTMLElement, text: string): readonly string[] {
	const copy = root.cloneNode(true)
	if (!(copy instanceof HTMLElement)) return []
	copy.querySelector(text)?.replaceChildren()
	return [
		...copy.innerHTML.split(/(?<=>)/u),
		...Array.from(
			root.querySelectorAll<HTMLInputElement | HTMLMeterElement | HTMLProgressElement>(
				'input, select, textarea, meter, progress',
			),
			({ value }) => String(value),
		),
		...readResidue(),
	]
}

/** Configures one row of the engine table. */
export interface VueEngineInput<
	TElement extends HTMLElement,
	TEngine extends ComponentContract,
> extends VueMarks {
	/** Names the factory. */
	readonly name: string
	/** Writes the markup that Vue renders. */
	readonly markup: () => string
	/** Constructs the engine, as a caller hands it to `useEngine`. */
	readonly create: (element: TElement) => TEngine
	/** Opens or edits the engine. Default: the construction is the act. */
	readonly act?: (engine: TEngine) => unknown
	/** Reads whether the act has ended. */
	readonly settled: (engine: TEngine) => boolean
}

/** Reports what one engine did through a render and an unmount. */
export interface VueEngineResult {
	/** Holds the page before the engine was built. */
	readonly authored: readonly string[]
	/** Holds the page after the act settled. */
	readonly written: readonly string[]
	/** Holds the page after the render. */
	readonly kept: readonly string[]
	/** Lists the tag of each element that the engine wrote beside its host. */
	readonly siblings: readonly string[]
	/** Holds whether the ref names the same live engine after the render. */
	readonly same: boolean
	/** Holds the text of Vue after the render. */
	readonly text: string
	/** Holds whether the engine has ended after the unmount, and its ref is empty. */
	readonly ended: boolean
	/** Lists what the unmount left on the document. */
	readonly residue: readonly string[]
	/** Lists every error of Vue and of the page. */
	readonly errors: readonly unknown[]
}

/** Reports what the teardown of one engine left of its markup, and what it fired. */
export interface EngineRelease {
	/** Holds the markup before the engine was built. */
	readonly authored: string
	/** Holds the markup after the act settled. */
	readonly written: string
	/** Holds the markup after the teardown. */
	readonly left: string
	/** Lists the value of each control before the teardown, then after it. */
	readonly values: readonly [before: readonly string[], after: readonly string[]]
	/** Lists each event of an engine that the page heard from the teardown on. */
	readonly heard: readonly string[]
}

/** Holds one row of the engine table, ready to run. */
export interface VueEngine {
	readonly name: string
	readonly execute: () => Promise<VueEngineResult>
	/** Runs the row without Vue, and ends the engine while its host stands in the page. */
	readonly release: () => Promise<EngineRelease>
}

/**
 * Builds one engine on its markup, acts, and ends it by its own teardown.
 * @param input - The markup, the construction, the act, and its settled condition.
 * @returns The markup before the engine, after the act, and after the teardown, and the events from the teardown on.
 */
export async function releaseEngine<
	TElement extends HTMLElement,
	TEngine extends ComponentContract,
>(input: VueEngineInput<TElement, TEngine>): Promise<EngineRelease> {
	const root = render(input.markup())
	const heard = createRecorder<readonly [string]>()
	const lifetime = new AbortController()
	try {
		const authored = root.innerHTML
		const engine = input.create(requireValue(root.querySelector<TElement>(input.host)))
		await input.act?.(engine)
		await waitForCondition(`${input.name} settles`, () => input.settled(engine), { budget: 5000 })
		const written = root.innerHTML
		for (const [name, events] of Object.entries(engines))
			for (const type of name.endsWith('_EVENTS') ? Object.values(events) : [])
				document.addEventListener(String(type), (event) => heard.handler(event.type), {
					capture: true,
					signal: lifetime.signal,
				})
		const controls = [
			...root.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select, textarea'),
		]
		const before = controls.map(({ value }) => value)
		destroyComponent(engine)
		const left = root.innerHTML
		const after = controls.map(({ value }) => value)
		// An event of the teardown can follow in a task of its own.
		await waitForDelay(50)
		return {
			authored,
			written,
			left,
			values: [before, after],
			heard: heard.calls.map(([type]) => type),
		}
	} finally {
		lifetime.abort()
		root.remove()
	}
}

/**
 * Drives one engine under Vue: mounts its markup, acts, changes the text inside the host and beside it, and unmounts.
 * @param input - The markup, the construction, the act, and its settled condition.
 * @returns The page before the engine, after the act, and after the render, and what the unmount left.
 */
export async function driveVueEngine<
	TElement extends HTMLElement,
	TEngine extends ComponentContract,
>(input: VueEngineInput<TElement, TEngine>): Promise<VueEngineResult> {
	const source = document.createElement('template')
	source.innerHTML = input.markup()
	const before = readResidue()
	const count = shallowRef(0)
	const { root, composed, errors, unmount } = mountVue(
		() => useEngine(useTemplateRef<TElement>('host'), input.create),
		() => [
			h('p', { 'data-vue-count': '' }, `Render ${count.value}`),
			...buildVueNodes(source.content, input, count.value),
		],
	)
	try {
		const authored = readVuePage(root, input.text)
		const parent = requireValue(root.querySelector(input.host)?.parentElement ?? undefined)
		const peers = new Set(parent.children)
		await nextTick()
		if (composed.value === undefined) throw new Error(describeVueErrors(errors))
		const engine = composed.value
		await input.act?.(engine)
		await waitForCondition(`${input.name} settles`, () => input.settled(engine), { budget: 5000 })
		const written = readVuePage(root, input.text)
		const siblings = Array.from(parent.children).flatMap((element) =>
			peers.has(element) ? [] : [element.localName],
		)
		count.value += 1
		await nextTick()
		// An engine that observes its markup answers the render before the next frame.
		await waitForFrame()
		const kept = readVuePage(root, input.text)
		const same = composed.value === engine && !matchesDestroyedComponent(engine)
		const text = `${root.querySelector('[data-vue-count]')?.textContent} ${root.querySelector(input.text)?.textContent}`
		unmount()
		return {
			authored,
			// The count beside the host is a text of Vue, so it leaves the comparison.
			written: written.map((part) => part.replace('Render 0', 'Render')),
			kept: kept.map((part) => part.replace('Render 1', 'Render')),
			siblings,
			same,
			text,
			ended: composed.value === undefined && matchesDestroyedComponent(engine),
			residue: readResidue().filter((line) => !before.includes(line)),
			errors: errors.calls.map(([error]) => error),
		}
	} finally {
		unmount()
	}
}

/**
 * Builds one row of the engine table from its typed input.
 * @param input - The markup, the construction, the act, and its settled condition.
 * @returns The name of the factory and its two runs.
 */
export function buildVueEngine<TElement extends HTMLElement, TEngine extends ComponentContract>(
	input: VueEngineInput<TElement, TEngine>,
): VueEngine {
	return Object.freeze({
		name: input.name,
		execute: () => driveVueEngine(input),
		release: () => releaseEngine(input),
	})
}

/**
 * Takes the markup of a connected fixture and removes the fixture.
 * @param root - The fixture.
 * @returns Its markup.
 */
export function takeMarkup(root: Element): string {
	root.remove()
	return root.outerHTML
}

/**
 * Presses a button of a rendered engine as a person does.
 * @param engine - The engine whose document holds the button.
 * @param command - The value of the `command` attribute of the button.
 */
export async function pressCommand(engine: ComponentContract, command: string): Promise<void> {
	await userEvent.click(
		requireValue(
			engine.element.ownerDocument.querySelector<HTMLButtonElement>(`[command="${command}"]`),
		),
	)
}

/**
 * Hands Alt+ArrowDown on the first item to a drag engine, as the plugin of a scope does.
 * @param drag - The engine.
 */
export function pressDrag(drag: VeneerDragInterface): void {
	const item = requireValue(drag.element.querySelector<HTMLElement>('li'))
	item.addEventListener('keydown', (event) => drag.receive(event, item), { once: true })
	item.focus()
	item.dispatchEvent(createKeyboardEvent('keydown', { key: 'ArrowDown', altKey: true }))
}

/** Lists one row for each engine factory of `src/browser`: what Vue renders, how the engine is built, and one act. */
export const VUE_ENGINES: readonly VueEngine[] = Object.freeze([
	buildVueEngine({
		name: 'createBootstrapPopover',
		markup: () => buildPopover().markup,
		host: '#popover',
		text: '#popover',
		create: (element: HTMLElement) => createBootstrapPopover(element),
		act: (popover) => popover.show(),
		settled: (popover) => popover.phase === 'shown',
	}),
	buildVueEngine({
		name: 'createBootstrapTooltip',
		markup: () => buildTooltip().markup,
		host: '#tooltip',
		text: '#tooltip',
		create: (element: HTMLElement) => createBootstrapTooltip(element),
		act: (tooltip) => tooltip.show(),
		settled: (tooltip) => tooltip.phase === 'shown',
	}),
	buildVueEngine({
		name: 'createBootstrapScrollspy',
		markup: () => buildScrollspy().markup,
		host: '#spy',
		text: '#hidden',
		create: (element: HTMLElement) => createBootstrapScrollspy(element),
		settled: (spy) => spy.current !== undefined,
	}),
	buildVueEngine({
		name: 'createBootstrapCarousel',
		markup: () => buildCarousel(false).markup,
		host: '#carousel',
		text: '.carousel-item:first-child',
		create: (element: HTMLElement) => createBootstrapCarousel(element),
		act: (carousel) => carousel.to(1),
		settled: (carousel) => carousel.index === 1 && !carousel.isSliding(),
	}),
	buildVueEngine({
		name: 'createBootstrapDropdown',
		markup: () => buildDropdown().markup,
		host: '.dropdown-toggle',
		text: '.dropdown-toggle',
		create: (element: HTMLElement) => createBootstrapDropdown(element),
		act: (dropdown) => dropdown.show(),
		settled: (dropdown) => dropdown.isShown(),
	}),
	buildVueEngine({
		name: 'createBootstrapTab',
		markup: () => buildTabs(true).markup,
		host: '#last',
		text: '#last',
		create: (element: HTMLElement) => createBootstrapTab(element),
		act: (tab) => tab.show(),
		settled: (tab) => tab.isActive(),
	}),
	buildVueEngine({
		name: 'createBootstrapCollapse',
		markup: () => buildCollapse().markup,
		host: '#panel',
		text: '#panel > div',
		create: (element: HTMLElement) => createBootstrapCollapse(element, { toggle: false }),
		act: (collapse) => collapse.show(),
		settled: (collapse) => collapse.phase === 'shown',
	}),
	buildVueEngine({
		name: 'createBootstrapAlert',
		// The long fade holds the alert in its closing state, because a closed alert ends its engine.
		markup: () =>
			'<div class="alert fade show" style="transition: opacity 60s"><p>Berth 7 opens</p></div>',
		host: '.alert',
		text: '.alert p',
		create: (element: HTMLElement) => createBootstrapAlert(element),
		act: (alert) => alert.close(),
		settled: (alert) => alert.phase === 'hiding',
	}),
	buildVueEngine({
		name: 'createBootstrapButton',
		markup: () => buildButton().markup,
		host: '#button',
		text: '#button span',
		create: (element: HTMLElement) => createBootstrapButton(element),
		act: (button) => button.toggle(),
		settled: (button) => button.isActive(),
	}),
	buildVueEngine({
		name: 'createBootstrapToast',
		markup: () => buildToast().markup,
		host: '#toast',
		text: '.toast-body',
		create: (element: HTMLElement) => createBootstrapToast(element),
		act: (toast) => toast.show(),
		settled: (toast) => toast.phase === 'shown',
	}),
	buildVueEngine({
		name: 'createBootstrapModal',
		markup: () => buildModal().markup,
		host: '#modal',
		text: '.modal-body',
		create: (element: HTMLElement) => createBootstrapModal(element),
		act: (modal) => modal.show(),
		settled: (modal) => modal.phase === 'shown',
	}),
	buildVueEngine({
		name: 'createBootstrapOffcanvas',
		markup: () => buildOverlayHolds().markup,
		host: '#hold-offcanvas',
		text: '#hold-opener',
		create: (element: HTMLElement) => createBootstrapOffcanvas(element),
		act: (offcanvas) => offcanvas.show(),
		settled: (offcanvas) => offcanvas.phase === 'shown',
	}),
	buildVueEngine({
		name: 'createVeneerCopier',
		markup: () =>
			'<pre id="copier">Dispatch note</pre><button type="button" command="--copy" commandfor="copier">Copy</button>',
		host: '#copier',
		text: '#copier',
		create: (element: HTMLElement) => createVeneerCopier(element, { duration: 60_000 }),
		act: async (copier) => {
			await pressCommand(copier, '--copy')
			await copier.copy(
				requireValue(document.querySelector('button[command="--copy"]') ?? undefined),
			)
		},
		settled: (copier) => copier.buttons.size === 1,
	}),
	buildVueEngine({
		name: 'createVeneerConfirm',
		markup: () => '<button id="confirm" type="button"><b>4116</b> Remove</button>',
		host: '#confirm',
		// An armed button shows its question in place of the content Vue renders.
		text: '[data-vue-count]',
		create: (element: HTMLButtonElement) => createVeneerConfirm(element, { duration: 0 }),
		act: (confirm) => confirm.element.click(),
		settled: (confirm) => confirm.armed,
	}),
	buildVueEngine({
		name: 'createVeneerFollow',
		markup: () =>
			'<div data-vn-follow style="height: 80px; overflow: auto"><p style="height: 300px">Earlier</p><div data-vn-follow-end></div></div>',
		host: '[data-vn-follow]',
		text: '[data-vn-follow] p',
		create: (element: HTMLElement) => createVeneerFollow(element),
		act: (follow) => follow.jump(),
		settled: (follow) => follow.element.scrollTop > 0 && follow.anchored,
	}),
	buildVueEngine({
		name: 'createVeneerSticky',
		markup: () => '<header style="height: 52px">Berths</header>',
		host: 'header',
		text: 'header',
		create: (element: HTMLElement) => createVeneerSticky(element),
		settled: (sticky) => sticky.size === 52,
	}),
	buildVueEngine({
		name: 'createVeneerDrag',
		markup: () =>
			'<ol data-vn-drag><li draggable="true" tabindex="0">First</li><li>Second</li></ol>',
		host: '[data-vn-drag]',
		text: '[data-vn-drag] li:last-child',
		create: (element: HTMLElement) =>
			createVeneerDrag(element, { on: { move: (event) => event.preventDefault() } }),
		act: (drag) => pressDrag(drag),
		settled: (drag) => drag.element.nextElementSibling?.localName === 'output',
	}),
	buildVueEngine({
		name: 'createVeneerTree',
		markup: () => takeMarkup(renderTreeFixture().host),
		host: '[data-vn-tree]',
		text: '[aria-level="3"]',
		// A tree writes its status output beside the host under `reorder` alone.
		create: (element: HTMLElement) => createVeneerTree(element, { reorder: {} }),
		act: (tree) => tree.expand(requireValue(tree.element.querySelector<HTMLElement>('div'))),
		settled: (tree) => tree.element.querySelector('div')?.ariaExpanded === 'true',
	}),
	buildVueEngine({
		name: 'createVeneerFullscreen',
		markup: () =>
			'<section id="preview"><p>Quay</p><button type="button" command="--fullscreen" commandfor="preview">Full screen</button></section>',
		host: '#preview',
		text: '#preview p',
		create: (element: HTMLElement) => createVeneerFullscreen(element),
		act: async (fullscreen) => {
			await userEvent.click(requireValue(fullscreen.element.querySelector('button')))
			await fullscreen.enter()
		},
		settled: (fullscreen) =>
			fullscreen.active && fullscreen.element.querySelector('[aria-pressed="true"]') !== null,
	}),
	buildVueEngine({
		name: 'createVeneerMode',
		markup: () => '<section id="mode"><p>Berth 7 opens at 14:30.</p></section>',
		host: '#mode',
		text: '#mode p',
		create: (element: HTMLElement) => createVeneerMode(element),
		act: (mode) => mode.select('dark'),
		settled: (mode) => mode.mode === 'dark',
	}),
	buildVueEngine({
		name: 'createVeneerForm',
		markup: () =>
			'<form id="dispatch"><label for="dispatch-title">Title</label><input id="dispatch-title" name="title"><button type="submit">Save</button></form>',
		host: '#dispatch',
		text: '#dispatch label',
		create: (element: HTMLFormElement) =>
			createVeneerForm(element, { document: createAdapterFormDocument() }),
		act: (form) => userEvent.fill(requireValue(form.element.querySelector('input')), 'Harbor'),
		settled: (form) => form.document.values['title'] === 'Harbor',
	}),
	buildVueEngine({
		name: 'createVeneerTable',
		markup: () =>
			'<table><caption>Ports</caption><thead><tr><th><button type="button">Name</button></th></tr></thead><tbody><tr><td>Tallinn</td></tr><tr><td>Kiel</td></tr></tbody></table>',
		host: 'table',
		text: 'caption',
		create: (element: HTMLTableElement) =>
			createVeneerTable(element, createAdapterTableDocument(element)),
		act: (table) => table.element.querySelector('button')?.click(),
		settled: (table) => table.element.tBodies[0]?.rows[0]?.textContent === 'Kiel',
	}),
	buildVueEngine({
		name: 'createVeneerTime',
		markup: () => '<p>Arrived <time datetime="2020-01-01"></time></p>',
		host: 'time',
		text: '[data-vue-count]',
		create: (element: HTMLElement) => createVeneerTime(element),
		settled: (time) => time.element.textContent !== '',
	}),
	buildVueEngine({
		name: 'createVeneerClock',
		markup: () => '<p>Rotterdam <time data-vn-clock></time></p>',
		host: 'time',
		text: '[data-vue-count]',
		create: (element: HTMLElement) => createVeneerClock(element),
		// The text of a clock changes at the minute, so the row starts after its write and clear of the next.
		settled: ({ element }) =>
			element.getAttribute('datetime') === new Date().toTimeString().slice(0, 5) &&
			new Date().getSeconds() < 57,
	}),
	buildVueEngine({
		name: 'createVeneerTimer',
		markup: () =>
			'<div data-vn-timer><p>Crane</p><span data-vn-timer-text></span><progress data-vn-timer-progress></progress></div>',
		host: '[data-vn-timer]',
		text: '[data-vn-timer] p',
		create: (element: HTMLElement) => createVeneerTimer(element),
		act: (timer) => {
			timer.start()
			timer.pause()
		},
		settled: (timer) => timer.phase === 'paused',
	}),
	buildVueEngine({
		name: 'createVeneerPassword',
		markup: () =>
			'<div data-vn-password><label for="secret">New password</label><input id="secret" type="password" minlength="4"><meter min="0" max="1" aria-label="Rules met" data-vn-password-meter></meter><ul><li data-vn-password-rule="length">4 characters <span data-vn-password-word></span></li></ul></div>',
		host: '[data-vn-password]',
		text: '[data-vn-password] label',
		create: (element: HTMLElement) => createVeneerPassword(element),
		act: (password) => userEvent.fill(password.input, 'Harbor'),
		settled: (password) => password.element.querySelector('meter')?.value === 1,
	}),
	buildVueEngine({
		name: 'createVeneerCalendar',
		markup: () =>
			'<div id="calendar" lang="en-GB" data-vn-calendar data-vn-calendar-month="2027-03"></div>',
		host: '#calendar',
		text: '[data-vue-count]',
		create: (element: HTMLElement) => createVeneerCalendar(element),
		act: (calendar) => calendar.select('2027-03-05'),
		settled: (calendar) => calendar.value !== undefined,
	}),
	buildVueEngine({
		name: 'createVeneerWizard',
		markup: () =>
			'<form id="booking" data-vn-wizard><p role="status" data-vn-wizard-status></p><fieldset name="parcel" data-vn-wizard-step><legend>Parcel</legend><input name="goods" aria-label="Goods"><button type="button" commandfor="booking" command="--next">Next</button></fieldset><fieldset name="terms" data-vn-wizard-step><legend>Terms</legend><button type="submit">Book</button></fieldset></form>',
		host: '#booking',
		text: '[name="parcel"] legend',
		create: (element: HTMLFormElement) => createVeneerWizard(element),
		act: (wizard) =>
			wizard.show(
				requireValue(wizard.element.querySelector<HTMLFieldSetElement>('[name="terms"]')),
			),
		settled: (wizard) => wizard.step.name === 'terms',
	}),
	buildVueEngine({
		name: 'createVeneerPlayer',
		markup: () =>
			`<section id="tones" data-vn-player><p>Dock calls</p><audio src="${buildSilence(20)}"></audio><span data-vn-player-elapsed></span><button type="button" commandfor="tones" command="--mute">Mute</button></section>`,
		host: '#tones',
		text: '#tones p',
		create: (element: HTMLElement) => createVeneerPlayer(element),
		act: (player) => pressCommand(player, '--mute'),
		settled: (player) => player.element.querySelector('[aria-pressed="true"]') !== null,
	}),
	buildVueEngine({
		name: 'createVeneerEditor',
		markup: () => EDITOR_MARKUP,
		host: '[data-vn-editor]',
		text: '[command="--bold"]',
		create: (element: HTMLElement) => createVeneerEditor(element),
		act: (editor) => {
			editor.region.focus()
			document.execCommand('insertText', false, 'Seal')
		},
		settled: (editor) => editor.value.includes('Seal'),
	}),
	buildVueEngine({
		name: 'createVeneerPopout',
		markup: () =>
			'<video id="camera" muted><span>No video</span></video><button type="button" commandfor="camera" command="--popout">Small window</button>',
		host: '#camera',
		text: '#camera span',
		create: (element: HTMLElement) => createVeneerPopout(element),
		act: async (popout) => {
			if (!(popout.element instanceof HTMLVideoElement)) return
			const video = popout.element
			video.src = await recordClip()
			await waitForCondition('the clip loads', () => video.readyState > 0)
			await pressCommand(popout, '--popout')
			await popout.enter()
			// A video outlives its host in the small window, as the guide rules, so the row brings it back.
			await popout.exit()
			URL.revokeObjectURL(video.src)
		},
		settled: (popout) =>
			!popout.active &&
			document.querySelector('[command="--popout"][aria-pressed="false"]') !== null,
	}),
	buildVueEngine({
		name: 'createVeneerWake',
		markup: () =>
			'<section id="checklist"><p>Seal the hold</p><button type="button" commandfor="checklist" command="--wake">Keep screen on</button></section>',
		host: '#checklist',
		text: '#checklist p',
		create: (element: HTMLElement) => createVeneerWake(element),
		act: (wake) => wake.acquire(),
		settled: (wake) => wake.active,
	}),
	buildVueEngine({
		name: 'createVeneerIntake',
		markup: () =>
			'<div data-vn-intake="manifest"><label for="manifest">Manifest</label><input id="manifest" type="file"></div>',
		host: '[data-vn-intake]',
		text: '[data-vn-intake] label',
		create: (element: HTMLElement) => createVeneerIntake(element),
		act: (intake) => {
			const transfer = new DataTransfer()
			transfer.items.add(new File(['seal'], 'seal.txt'))
			intake.element.dispatchEvent(
				new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: transfer }),
			)
		},
		settled: (intake) => intake.over,
	}),
	buildVueEngine({
		name: 'createVeneerAttach',
		markup: () =>
			'<form><div data-vn-intake="papers" data-vn-attach><label for="papers">Papers</label><input id="papers" name="papers" type="file" multiple><ul class="list-group" data-vn-files></ul></div></form>',
		host: '[data-vn-attach]',
		text: '[data-vn-attach] label',
		create: (element: HTMLElement) => createVeneerAttach(element),
		act: (attach) => dispatchIntakeSelection(attach.intake.input, [new File(['seal'], 'seal.txt')]),
		settled: (attach) => attach.files.length === 1,
	}),
	buildVueEngine({
		name: 'createVeneerSplitter',
		markup: () => takeMarkup(renderSplitterFixture().host),
		host: '[data-vn-splitter]',
		text: '[data-vn-pane="secondary"]',
		create: (element: HTMLElement) => createVeneerSplitter(element),
		act: (splitter) => splitter.resize(30),
		settled: (splitter) => splitter.size === 30,
	}),
	buildVueEngine({
		name: 'createVeneerFloater',
		markup: () =>
			'<div data-vn-floater style="position: absolute"><span>Tools</span><button type="button" aria-label="Move tools" data-vn-grip>Move</button></div>',
		host: '[data-vn-floater]',
		text: '[data-vn-floater] span',
		create: (element: HTMLElement) => createVeneerFloater(element),
		act: (floater) => floater.move('top-start'),
		settled: (floater) => floater.place === 'top-start',
	}),
	buildVueEngine({
		name: 'createVeneerInterval',
		markup: () =>
			'<p id="load">Load</p><div data-vn-interval><input type="range" name="low" aria-label="Lowest"><input type="range" name="high" aria-label="Highest"></div>',
		host: '[data-vn-interval]',
		text: '#load',
		create: (element: HTMLElement) => createVeneerInterval(element),
		act: (interval) => userEvent.fill(requireValue(interval.element.querySelector('input')), '40'),
		settled: (interval) => interval.low === 40,
	}),
	buildVueEngine({
		name: 'createVeneerResizer',
		markup: () => takeMarkup(renderResizerFixture().host),
		host: '[data-vn-resizer]',
		text: 'td:last-child',
		create: (element: HTMLTableElement) => createVeneerResizer(element),
		act: (resizer) => resizer.resize(0, 200),
		settled: (resizer) => resizer.sizes !== undefined,
	}),
	buildVueEngine({
		name: 'createVeneerAutocomplete',
		markup: () => takeMarkup(renderListboxFixture({ empty: true }).root),
		host: '[data-vn-autocomplete]',
		text: '[data-vn-empty]',
		create: (element: HTMLElement) => createVeneerAutocomplete(element),
		act: (autocomplete) => autocomplete.show(),
		settled: (autocomplete) => autocomplete.shown,
	}),
	buildVueEngine({
		name: 'createVeneerOverflow',
		markup: () =>
			'<div id="records" style="width: 100px"><p>Berth 7 opens at 14:30.</p><nav class="nav nav-pills" style="display: flex" aria-label="Records" data-vn-overflow><a class="nav-link text-nowrap" href="#parcels">Parcels</a><a class="nav-link text-nowrap" href="#claims">Claims</a><a class="nav-link text-nowrap" href="#carriers">Carriers</a><div class="dropdown" data-vn-overflow-more hidden><button class="nav-link dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">More</button><div class="dropdown-menu"></div></div></nav></div>',
		host: '[data-vn-overflow]',
		text: '#records p',
		create: (element: HTMLElement) => createVeneerOverflow(element),
		settled: (overflow) =>
			overflow.element.querySelector('[data-vn-overflow-more]:not([hidden])') !== null,
	}),
	buildVueEngine({
		name: 'createVeneerPalette',
		markup: () => takeMarkup(renderPaletteFixture().root),
		host: '[data-vn-palette]',
		text: '[data-vn-palette] h2',
		create: (element: HTMLElement) => createVeneerPalette(element),
		act: (palette) => palette.modal.show(),
		settled: (palette) => palette.modal.phase === 'shown' && palette.current !== undefined,
	}),
	buildVueEngine({
		name: 'createVeneerCombobox',
		markup: () => takeMarkup(renderComboboxFixture().root),
		host: '[data-vn-combobox]',
		text: '[data-vn-empty]',
		create: (element: HTMLElement) => createVeneerCombobox(element),
		act: (combobox) =>
			combobox.select(
				requireValue(combobox.listbox.querySelector<HTMLElement>('[data-vn-value="kiel"]')),
			),
		settled: (combobox) => combobox.value === 'kiel',
	}),
	buildVueEngine({
		name: 'createVeneerToaster',
		markup: () =>
			'<div data-vn-toaster><p>Receipts</p><template data-vn-toast><div class="toast" data-bs-animation="false"><span data-vn-toast-text></span></div></template></div>',
		host: '[data-vn-toaster]',
		text: '[data-vn-toaster] p',
		create: (element: HTMLElement) => createVeneerToaster(element),
		act: (toaster) => toaster.push({ text: 'Manifest saved', autohide: false, silent: true }),
		settled: (toaster) => toaster.element.querySelector('.toast.show') !== null,
	}),
	buildVueEngine({
		name: 'createVeneerTagger',
		markup: () => takeMarkup(renderTagsFixture().root),
		host: '[data-vn-tagger]',
		text: '[data-vn-empty]',
		create: (element: HTMLElement) => createVeneerTagger(element),
		act: (tagger) => tagger.add('ops@example.test'),
		settled: (tagger) => tagger.tokens.length === 2,
	}),
])

/** Names one binding of Vue on a node that an engine writes, as `vue.md` rules it. */
export interface VueBindingSubject {
	/** Names what the engine writes: its state, rendered children, an editable region, a borrowed document, a borrowed hidden control, the place of a node, or nothing on the root of a scope. */
	readonly kind: 'state' | 'rendered' | 'editable' | 'borrowed' | 'control' | 'mover' | 'scope'
	/** Names the binding of Vue. */
	readonly binding: string
	/** Tells what a render does to the bound value. */
	readonly change: 'same' | 'changed' | 'emptied'
	/** Names the comparison of Vue: every attribute and child, or the bound parts that a compiled template marks. */
	readonly path: 'full' | 'block'
	/** Tells whether the page prevents the event before the engine moves a node. */
	readonly event: 'prevented' | 'default'
}

/** Names whose write the page shows after a render: the engine's, that of Vue, or both. */
export type VueBindingOwner = 'both' | 'engine' | 'vue'

/** Pairs a binding with the run that observes it. */
export interface VueBinding extends VueBindingSubject {
	/** Observes whose write the page shows after the render. */
	readonly execute: () => Promise<VueBindingOwner>
}

/** Configures a run that renders one binding before and after a change. */
export interface VueBindingInput<TElement extends HTMLElement, TEngine extends ComponentContract> {
	/** Renders the host with the ref `host`; the count is 0 before the change and 1 after it. */
	readonly view: (count: number) => VNodeChild
	/** Constructs the engine. */
	readonly create: (element: TElement) => TEngine
	/** Makes the engine write. Default: the construction writes. */
	readonly act?: (engine: TEngine) => unknown
	/** Reads what the engine writes. */
	readonly read: (root: HTMLElement) => string
	/** Reads whether the page shows what the render changed. Default: the reader of the engine tells. */
	readonly shown?: (root: HTMLElement) => boolean
}

/**
 * Renders a binding of Vue over a node that an engine wrote, and reads whose write stands.
 * @param input - The view, the construction, the act, and the reader.
 * @returns `vue` where the render wrote over the engine, `engine` where the page shows no change of the render, and `both` elsewhere.
 * @throws Thrown when the engine writes nothing that the reader sees, or Vue reports an error.
 */
export async function driveVueBinding<
	TElement extends HTMLElement,
	TEngine extends ComponentContract,
>(input: VueBindingInput<TElement, TEngine>): Promise<VueBindingOwner> {
	const count = shallowRef(0)
	const { root, composed, errors, unmount } = mountVue(
		() => useEngine(useTemplateRef<TElement>('host'), input.create),
		() => input.view(count.value),
	)
	try {
		const authored = input.read(root)
		await nextTick()
		if (composed.value === undefined) throw new Error(describeVueErrors(errors))
		await input.act?.(composed.value)
		await waitForCondition('the engine writes', () => input.read(root) !== authored)
		const written = input.read(root)
		count.value += 1
		await nextTick()
		await waitForFrame()
		if (errors.count > 0) throw new Error(describeVueErrors(errors))
		if (input.read(root) !== written) return 'vue'
		return (input.shown?.(root) ?? true) ? 'both' : 'engine'
	} finally {
		unmount()
	}
}

/**
 * Drives a binding on a shown modal, which writes its state on its own host.
 * @param view - Renders the modal with the binding.
 * @param read - Reads one part of what the modal writes.
 * @param shown - Selects an element that stands only where the page shows the change of the render. Default: none is read.
 * @returns Whose write the page shows after the render.
 */
export function driveVueModal(
	view: (count: number) => VNodeChild,
	read: (modal: HTMLElement) => string,
	shown = 'main',
): Promise<VueBindingOwner> {
	return driveVueBinding({
		view,
		create: (element: HTMLElement) => createBootstrapModal(element),
		act: (modal) => modal.show(),
		read: (root) => read(requireValue(root.querySelector<HTMLElement>('.modal'))),
		shown: (root) => root.querySelector(shown) !== null || root.matches(shown),
	})
}

/**
 * Drives a binding on the meter that a password engine fills.
 * @param meter - Renders the meter, or the block that a compiled template makes of it.
 * @returns Whose write the page shows after the render.
 */
export function driveVueMeter(meter: (count: number) => VNodeChild): Promise<VueBindingOwner> {
	return driveVueBinding({
		view: (count) =>
			h('div', { ref: 'host', 'data-vn-password': '' }, [
				h('input', { type: 'password', minlength: 4, 'aria-label': 'Password' }),
				h('p', { 'data-vn-password-rule': 'length' }, `Render ${count}`),
				meter(count),
			]),
		create: (element: HTMLElement) => createVeneerPassword(element),
		act: (password) => userEvent.fill(password.input, 'Harbor'),
		read: (root) => String(root.querySelector('meter')?.value),
	})
}

/**
 * Drives a binding inside the list that a combobox renders its options into, or on the options of its select.
 * @param content - Returns the attributes and children of the list, and the labels of the select.
 * @returns Whose write the page shows after the render.
 */
export function driveVueCombobox(
	content: (count: number) => {
		readonly attributes?: Readonly<Record<string, string>>
		readonly children?: string
		readonly labels?: readonly string[]
	},
): Promise<VueBindingOwner> {
	return driveVueBinding({
		view: (count) => {
			const { attributes = {}, children, labels = ['Kiel', 'Tallinn'] } = content(count)
			return h('div', { ref: 'host', 'data-vn-combobox': '' }, [
				h(
					'select',
					{ 'aria-label': 'Port' },
					labels.map((label) => h('option', { key: label }, label)),
				),
				h('input', { type: 'text', autocomplete: 'off', 'aria-label': 'Port', hidden: true }),
				h('div', { class: 'dropdown-menu', popover: 'manual' }, [
					h('div', { role: 'listbox', 'aria-label': 'Ports', ...attributes }, children),
					h('p', { 'data-vn-empty': '' }, 'No matching ports'),
				]),
			])
		},
		create: (element: HTMLElement) => createVeneerCombobox(element),
		read: (root) => {
			const labels = Array.from(root.querySelectorAll('option'), ({ label }) => label)
			const options = Array.from(
				root.querySelectorAll('[role="option"]'),
				({ textContent }) => textContent,
			)
			return String(options.length > 0 && options.join() === labels.join())
		},
	})
}

/**
 * Drives a binding on the region of an editor, whose content the person writes.
 * @param content - Returns the attributes and children that Vue renders in the region.
 * @returns Whose write the page shows after the render.
 */
export function driveVueEditor(
	content: (count: number) => {
		readonly attributes?: Readonly<Record<string, string>>
		readonly children?: string
	},
): Promise<VueBindingOwner> {
	return driveVueBinding({
		view: (count) => {
			const { attributes = {}, children } = content(count)
			return h('div', { ref: 'host', 'data-vn-editor': '' }, [
				h(
					'div',
					{
						contenteditable: 'true',
						role: 'textbox',
						'aria-label': 'Note',
						'data-vn-editor-region': '',
						...attributes,
					},
					children,
				),
			])
		},
		create: (element: HTMLElement) => createVeneerEditor(element),
		act: (editor) => {
			editor.region.focus()
			document.execCommand('insertText', false, 'Seal')
		},
		read: (root) => String(root.querySelector('[role="textbox"]')?.textContent.includes('Seal')),
	})
}

/**
 * Drives a binding on a control that a form engine writes from its document.
 * @param control - Renders the control.
 * @param changed - The value that the render binds. Default: the render changes none.
 * @returns Whose write the page shows after the render.
 */
export function driveVueForm(
	control: (count: number) => VNodeChild,
	changed?: string,
): Promise<VueBindingOwner> {
	return driveVueBinding({
		view: (count) => h('form', { ref: 'host' }, [h('p', String(count)), control(count)]),
		create: (element: HTMLFormElement) =>
			createVeneerForm(element, { document: createAdapterFormDocument() }),
		read: (root) => requireValue(root.querySelector('input')).value,
		shown: (root) => changed === undefined || root.querySelector('input')?.value === changed,
	})
}

/**
 * Drives a list whose rows a drag engine moves, then inserts a row through the state of Vue.
 * @param event - `prevented` moves the rows through the state; `default` lets the engine move the nodes.
 * @returns `both` where the page shows the order of the state; `engine` where it does not.
 */
export async function driveVueDrag(event: VueBinding['event']): Promise<VueBindingOwner> {
	const rows = shallowRef<readonly string[]>(['Kiel', 'Tallinn', 'Antwerp'])
	const { composed, unmount } = mountVue(
		() =>
			useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
				createVeneerDrag(element, {
					on: {
						move: (move) => {
							if (event === 'default') return
							move.preventDefault()
							rows.value = ['Tallinn', 'Kiel', 'Antwerp']
						},
					},
				}),
			),
		() =>
			h(
				'ol',
				{ ref: 'host', 'data-vn-drag': '' },
				rows.value.map((row) => h('li', { key: row, draggable: true, tabindex: 0 }, row)),
			),
	)
	try {
		await nextTick()
		const drag = requireValue(composed.value)
		const host = drag.element
		pressDrag(drag)
		await nextTick()
		if (host.firstElementChild?.textContent !== 'Tallinn') throw new Error('No row moves')
		rows.value = rows.value.flatMap((row) => (row === 'Tallinn' ? ['Gdynia', row] : [row]))
		await nextTick()
		const shown = Array.from(host.children, ({ textContent }) => textContent)
		return shown.join() === rows.value.join() ? 'both' : 'engine'
	} finally {
		unmount()
	}
}

/**
 * Drives an alert that a person closes, then renders a node of Vue before its place.
 * @param event - `prevented` removes the alert through the state; `default` lets the engine remove the node.
 * @returns `both` where Vue renders the added node with no error; `engine` where it does not.
 */
export async function driveVueAlert(event: VueBinding['event']): Promise<VueBindingOwner> {
	const state = shallowReactive({ open: true, note: false })
	const { root, composed, errors, unmount } = mountVue(
		() =>
			useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
				createBootstrapAlert(element, {
					on: {
						close: (close) => {
							if (event === 'default') return
							close.preventDefault()
							state.open = false
						},
					},
				}),
			),
		() => [
			state.note ? h('p', { key: 'note' }, 'Berth 7 is free') : null,
			state.open ? h('div', { key: 'alert', ref: 'host', class: 'alert show' }) : null,
		],
	)
	try {
		await nextTick()
		requireValue(composed.value).close()
		await nextTick()
		if (root.querySelector('.alert') !== null) throw new Error('The alert stays')
		state.note = true
		await nextTick()
		return errors.count === 0 && root.querySelector('p') !== null ? 'both' : 'engine'
	} finally {
		unmount()
	}
}

/**
 * Drives a binding on the root of a scope, whose plugin then shows a panel.
 * @param bind - Returns the attributes of the root for a count.
 * @param shown - Selects the root after the render.
 * @returns `both` where the scope, its panel, and the binding stand after the render; `vue` where they do not.
 */
export async function driveVueScope(
	bind: (count: number) => Readonly<Record<string, unknown>>,
	shown: string,
): Promise<VueBindingOwner> {
	const count = shallowRef(0)
	const { root, composed, unmount } = mountVue(
		() =>
			useEngine(
				useTemplateRef<HTMLElement>('host'),
				(element) => new Veneer(element, { plugins: [createBootstrapCollapsePlugin()] }),
			),
		() =>
			h('section', { ref: 'host', ...bind(count.value) }, [
				h('button', { 'data-bs-toggle': 'collapse', 'data-bs-target': '#berths' }, 'Berths'),
				h('div', { id: 'berths', class: 'collapse' }, 'Berth 7'),
			]),
	)
	try {
		await nextTick()
		root.querySelector('button')?.click()
		await waitForCondition('the panel shows', () => root.querySelector('.show') !== null)
		count.value += 1
		await nextTick()
		const stands = composed.value?.destroyed === false && root.querySelector('.show') !== null
		return stands && root.querySelector(`section${shown}`) !== null ? 'both' : 'vue'
	} finally {
		unmount()
	}
}

/**
 * Drives `v-model` on the borrowed select or the engine-written input of a combobox.
 * @param target - `borrowed` skips refresh, `refreshed` calls refresh in the next tick, and `state` binds the engine input.
 * @returns Whose write the page shows after the model changes.
 */
export async function driveVueModel(
	target: 'borrowed' | 'refreshed' | 'state',
): Promise<VueBindingOwner> {
	const model = shallowRef('Kiel')
	const text = shallowRef('')
	const { composed, errors, unmount } = mountVue(
		() =>
			useEngine(useTemplateRef<HTMLElement>('host'), (element) => createVeneerCombobox(element)),
		() =>
			h('div', { ref: 'host', 'data-vn-combobox': '' }, [
				withDirectives(
					h(
						'select',
						{
							'aria-label': 'Port',
							'onUpdate:modelValue': (value: string) => {
								model.value = value
							},
						},
						['Kiel', 'Tallinn', 'Gdynia'].map((port) => h('option', port)),
					),
					[[vModelSelect, model.value]],
				),
				target === 'state'
					? withDirectives(
							h('input', {
								type: 'text',
								autocomplete: 'off',
								'aria-label': 'Port',
								hidden: true,
								'onUpdate:modelValue': (value: string) => {
									text.value = value
								},
							}),
							[[vModelText, text.value]],
						)
					: h('input', {
							type: 'text',
							autocomplete: 'off',
							'aria-label': 'Port',
							hidden: true,
						}),
				h('div', { class: 'dropdown-menu', popover: 'manual' }, [
					h('div', { role: 'listbox', 'aria-label': 'Ports' }),
					h('p', { 'data-vn-empty': '' }, 'No matching ports'),
				]),
			]),
	)
	try {
		await nextTick()
		const combobox = requireValue(composed.value)
		combobox.select(requireValue(combobox.listbox.querySelectorAll<HTMLElement>('[role]')[1]))
		if (target === 'state') {
			text.value = 'Draft'
			await nextTick()
			await waitForFrame()
			if (errors.count > 0) throw new Error(describeVueErrors(errors))
			return combobox.input.value !== 'Tallinn' ? 'vue' : 'both'
		}
		model.value = 'Gdynia'
		await nextTick()
		if (target === 'refreshed') combobox.refresh()
		await waitForFrame()
		if (errors.count > 0) throw new Error(describeVueErrors(errors))
		if (combobox.listbox.querySelectorAll('[role="option"]').length !== 3) return 'vue'
		return combobox.input.value === 'Gdynia' && combobox.value === 'Gdynia' ? 'both' : 'engine'
	} finally {
		unmount()
	}
}

/**
 * Drives a `v-for` mutation on the rows of a `VeneerTable` and waits for its document reconciliation.
 * @param action - Row mutation applied to the reactive list.
 * @param sorted - If `true`, the name column sorts the grid before the mutation; if `false`, no column sorts it. Default: `false`.
 * @returns `both` when DOM rows and document rows match the Vue list, or its order by name under a sort; `engine` when the table keeps its own order.
 */
export async function driveVueTableRows(
	action: 'append' | 'insert' | 'reorder' | 'remove' | 'cell',
	sorted = false,
): Promise<VueBindingOwner> {
	const rows = shallowRef<ReadonlyArray<{ readonly id: string; readonly name: string }>>([
		{ id: '1', name: 'Tallinn' },
		{ id: '2', name: 'Kiel' },
		{ id: '4', name: 'Antwerp' },
	])
	const grid = createGrid({
		key: 'id',
		columns: [
			{ key: 'id', cell: 'text' },
			{ key: 'name', cell: 'text' },
		],
	})
	const { composed, errors, unmount } = mountVue(
		() =>
			useEngine(useTemplateRef<HTMLTableElement>('host'), (element) => {
				grid.rows.remove()
				grid.rows.add(rows.value.map((row) => ({ id: row.id, name: row.name })))
				return createVeneerTable(element, grid)
			}),
		() =>
			h('table', { ref: 'host', 'data-vn-table': '', 'data-table-key': 'id' }, [
				h('thead', [
					h('tr', [
						h('th', { 'data-table-column': 'id', 'data-table-cell': 'text' }, 'ID'),
						h('th', { 'data-table-column': 'name', 'data-table-cell': 'text' }, 'Name'),
					]),
				]),
				h(
					'tbody',
					rows.value.map((row) =>
						h('tr', { key: row.id, 'data-table-key': row.id }, [
							h('td', { 'data-table-column': 'id' }, row.id),
							h('td', { 'data-table-column': 'name' }, row.name),
						]),
					),
				),
			]),
	)
	try {
		await nextTick()
		const table = requireValue(composed.value)
		if (sorted) grid.sort.set({ column: 'name', direction: 'ascending' })
		await waitForFrame()
		const renders = createRecorder<readonly []>()
		table.element.addEventListener(VENEER_TABLE_EVENTS.render, () => renders.handler())
		if (action === 'append') rows.value = [...rows.value, { id: '3', name: 'Gdynia' }]
		else if (action === 'insert') rows.value = [{ id: '0', name: 'Gdynia' }, ...rows.value]
		else if (action === 'reorder')
			rows.value = [...rows.value.slice(-1), ...rows.value.slice(0, -1)]
		else if (action === 'remove') rows.value = rows.value.filter(({ id }) => id !== '1')
		else rows.value = rows.value.map((row) => (row.id === '1' ? { ...row, name: 'Gdynia' } : row))
		await nextTick()
		await waitForCondition('the table reconciles', () => renders.count > 0)
		if (errors.count > 0) throw new Error(describeVueErrors(errors))
		const order = sorted
			? rows.value.toSorted((left, right) => left.name.localeCompare(right.name))
			: rows.value
		const expected = order.map(({ id, name }) => `${id}:${name}`)
		const shown = Array.from(
			table.element.tBodies[0]?.rows ?? [],
			(row) => `${row.getAttribute('data-table-key') ?? ''}:${row.cells[1]?.textContent ?? ''}`,
		)
		const stored = grid.view.map((row) => `${String(row['id'] ?? '')}:${String(row['name'] ?? '')}`)
		return shown.join() === expected.join() && stored.join() === expected.join() ? 'both' : 'engine'
	} finally {
		unmount()
		grid.destroy()
	}
}

/**
 * Drives a `v-for` mutation on the items of a `VeneerOverflow` row while trailing items are folded.
 * @param action - Item mutation applied to the reactive list or item class binding.
 * @returns Which writer's DOM state survives after the mutation and widen.
 */
export async function driveVueOverflowItem(
	action: 'reorder' | 'insert' | 'remove' | 'class',
): Promise<VueBindingOwner> {
	const items = shallowRef<readonly string[]>(['Parcels', 'Lanes', 'Drivers', 'Claims'])
	const stressed = shallowRef('')
	const width = shallowRef(250)
	const { root, composed, errors, unmount } = mountVue(
		() => {
			const row = useTemplateRef<HTMLElement>('host')
			const toggle = useTemplateRef<HTMLElement>('toggle')
			return {
				overflow: useEngine(row, (element) => createVeneerOverflow(element)),
				dropdown: useEngine(toggle, (element) => createBootstrapDropdown(element)),
			}
		},
		() =>
			h('div', { style: `width: ${width.value}px` }, [
				h(
					'style',
					'.vue-ov-row{display:flex;flex-wrap:nowrap;list-style:none;margin:0;padding:0}.vue-ov-item{box-sizing:border-box;width:80px;flex-shrink:0;display:block}.vue-ov-more{box-sizing:border-box;width:70px;flex-shrink:0}.vue-ov-row .dropdown-menu{display:none}.vue-ov-row .dropdown-menu.show{display:block}',
				),
				h('ul', { ref: 'host', class: 'nav vue-ov-row', 'data-vn-overflow': '' }, [
					items.value.map((label) =>
						h('li', { key: label, class: 'nav-item' }, [
							h(
								'a',
								{
									href: `#${label.toLowerCase()}`,
									class: ['nav-link', 'vue-ov-item', { 'fw-semibold': stressed.value === label }],
								},
								label,
							),
						]),
					),
					h('li', { class: 'nav-item dropdown', 'data-vn-overflow-more': '', hidden: true }, [
						h(
							'button',
							{
								ref: 'toggle',
								type: 'button',
								class: 'nav-link vue-ov-more dropdown-toggle',
								'data-bs-toggle': 'dropdown',
								'aria-expanded': 'false',
							},
							'More',
						),
						h('ul', { class: 'dropdown-menu' }),
					]),
				]),
			]),
	)
	try {
		await nextTick()
		await waitForFrame()
		const host = requireValue(composed.overflow.value).element
		if (action === 'reorder') items.value = ['Lanes', 'Parcels', 'Claims', 'Drivers']
		else if (action === 'insert') items.value = ['Parcels', 'Lanes', 'Drivers', 'Seal', 'Claims']
		else if (action === 'remove') items.value = ['Parcels', 'Lanes', 'Drivers']
		else stressed.value = 'Claims'
		await nextTick()
		await waitForFrame()
		await waitForFrame()
		if (errors.count > 0) return 'engine'
		if (action === 'class') {
			const claims = requireValue(root.querySelector<HTMLElement>('a[href="#claims"]'))
			if (
				!claims.classList.contains('dropdown-item') ||
				claims.classList.contains('nav-link') ||
				!claims.classList.contains('fw-semibold')
			)
				return 'vue'
			width.value = 420
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			return claims.classList.contains('nav-link') &&
				claims.classList.contains('fw-semibold') &&
				!claims.classList.contains('dropdown-item')
				? 'both'
				: 'engine'
		}
		width.value = 420
		await nextTick()
		await waitForFrame()
		await waitForFrame()
		const shown = readOverflow(host)
		return shown.menu.length === 0 && shown.row.join() === items.value.join() ? 'both' : 'engine'
	} finally {
		unmount()
	}
}

/**
 * Drives a `Teleport` target change around a `VeneerDrag` host alone or around a wrapper element.
 * @param wrapped - If true, wraps the host in an element inside the `Teleport`; if false, teleports the host alone.
 * @returns `both` when host and sibling output move together; `vue` when the sibling output stays behind.
 */
export async function driveVueTeleport(wrapped: boolean): Promise<VueBindingOwner> {
	const aside = document.body.appendChild(document.createElement('aside'))
	const footer = document.body.appendChild(document.createElement('footer'))
	const target = shallowRef<HTMLElement>(aside)
	const { composed, errors, unmount } = mountVue(
		() => useEngine(useTemplateRef<HTMLElement>('host'), (element) => createVeneerDrag(element)),
		() => {
			const list = h('ol', { ref: 'host', 'data-vn-drag': '' }, [
				h('li', { draggable: true, tabindex: 0 }, 'Kiel'),
				h('li', { draggable: true, tabindex: 0 }, 'Tallinn'),
			])
			return h(Teleport, { to: target.value }, [wrapped ? h('div', [list]) : list])
		},
	)
	try {
		await nextTick()
		const drag = requireValue(composed.value)
		if (drag.element.nextElementSibling?.localName !== 'output')
			throw new Error('Expected sibling output after drag host')
		target.value = footer
		await nextTick()
		if (errors.count > 0) throw new Error(describeVueErrors(errors))
		const moved = footer.contains(drag.element)
		const sibling =
			drag.element.nextElementSibling?.localName === 'output' &&
			aside.querySelector('output') === null
		if (!sibling) return 'vue'
		return moved ? 'both' : 'engine'
	} finally {
		unmount()
		aside.remove()
		footer.remove()
	}
}

/**
 * Drives a `Transition` on a shown `BootstrapModal` host as `v-if` hides it.
 * @returns `vue` when the transition keeps the disposed element with transition classes; `both` otherwise.
 */
export async function driveVueTransition(): Promise<VueBindingOwner> {
	const open = shallowRef(true)
	const { root, composed, errors, unmount } = mountVue(
		() =>
			useEngine(useTemplateRef<HTMLElement>('host'), (element) => createBootstrapModal(element)),
		() =>
			h(
				Transition,
				{ name: 'note' },
				{
					default: () =>
						open.value
							? h('div', { ref: 'host', class: 'modal', style: 'transition: opacity 200ms' }, [
									h('div', { class: 'modal-dialog' }, 'Note'),
								])
							: null,
				},
			),
	)
	try {
		await nextTick()
		const modal = requireValue(composed.value)
		modal.show()
		await waitForCondition('the modal shows', () => modal.phase === 'shown')
		open.value = false
		await nextTick()
		if (errors.count > 0) throw new Error(describeVueErrors(errors))
		const host = root.querySelector('.modal')
		return host !== null && modal.isDisposed() && host.classList.contains('note-leave-active')
			? 'vue'
			: 'both'
	} finally {
		unmount()
	}
}

/**
 * Drives `v-memo` on a shown `BootstrapModal` host with a bound class that changes on render.
 * @param changed - If true, the memo dependency changes with the render; if false, it stays equal.
 * @returns `both` when the memo skips the patch and preserves `show`; `vue` when the patch erases `show`.
 */
export async function driveVueMemo(changed: boolean): Promise<VueBindingOwner> {
	const count = shallowRef(0)
	const cache: unknown[] = []
	const { root, composed, errors, unmount } = mountVue(
		() =>
			useEngine(useTemplateRef<HTMLElement>('host'), (element) => createBootstrapModal(element)),
		() => [
			h('p', { 'data-vue-count': '' }, String(count.value)),
			withMemo(
				[changed ? count.value : 0],
				() => {
					openBlock()
					return createElementBlock(
						'div',
						{ ref: 'host', class: ['modal', { wide: count.value > 0 }] },
						null,
						2,
					)
				},
				cache,
				0,
			),
		],
	)
	try {
		await nextTick()
		const modal = requireValue(composed.value)
		modal.show()
		await waitForCondition('the modal shows', () => modal.phase === 'shown')
		count.value = 1
		await nextTick()
		await waitForFrame()
		if (errors.count > 0) throw new Error(describeVueErrors(errors))
		if (!modal.element.classList.contains('show')) return 'vue'
		return root.querySelector('[data-vue-count]')?.textContent === '1' ? 'both' : 'engine'
	} finally {
		unmount()
	}
}

/**
 * Drives a fallthrough attribute onto a single-root child component whose compiled block carries a static `value`.
 * @returns Whose write the meter shows after the render.
 */
export function driveVueFallthrough(): Promise<VueBindingOwner> {
	const child = defineComponent({
		render: () => {
			openBlock()
			return createElementBlock('meter', { 'data-vn-password-meter': '', value: '0.5' })
		},
	})
	return driveVueMeter((count) => h(child, { 'data-note': `Note ${count}` }))
}

// Drives a same-document Teleport target change on a self-contained modal host.
async function driveVueSelfTeleport(): Promise<VueBindingOwner> {
	const aside = document.body.appendChild(document.createElement('aside'))
	const footer = document.body.appendChild(document.createElement('footer'))
	const target = shallowRef<HTMLElement>(aside)
	const { composed, errors, unmount } = mountVue(
		() =>
			useEngine(useTemplateRef<HTMLElement>('host'), (element) => createBootstrapModal(element)),
		() => h(Teleport, { to: target.value }, [h('div', { ref: 'host', class: 'modal' })]),
	)
	try {
		await nextTick()
		const modal = requireValue(composed.value)
		modal.show()
		await waitForCondition('the modal shows', () => modal.phase === 'shown')
		target.value = footer
		await nextTick()
		if (errors.count > 0) throw new Error(describeVueErrors(errors))
		const kept =
			footer.contains(modal.element) &&
			aside.querySelector('.modal') === null &&
			modal.element.classList.contains('show') &&
			modal.element.getAttribute('aria-modal') === 'true' &&
			document.body.contains(modal.backdrop.element ?? null)
		return kept ? 'both' : 'vue'
	} finally {
		unmount()
		aside.remove()
		footer.remove()
	}
}

// Drives a cross-document Teleport target change on a wrapped modal host.
async function driveVueCrossDocumentTeleport(): Promise<VueBindingOwner> {
	const aside = document.body.appendChild(document.createElement('aside'))
	const frame = document.body.appendChild(document.createElement('iframe'))
	const target = shallowRef<HTMLElement>(aside)
	const { composed, errors, unmount } = mountVue(
		() =>
			useEngine(useTemplateRef<HTMLElement>('host'), (element) => createBootstrapModal(element)),
		() =>
			h(Teleport, { to: target.value }, [h('div', [h('div', { ref: 'host', class: 'modal' })])]),
	)
	try {
		await nextTick()
		const modal = requireValue(composed.value)
		modal.show()
		await waitForCondition('the modal shows', () => modal.phase === 'shown')
		const foreignBody = requireValue(frame.contentDocument?.body)
		target.value = foreignBody
		await nextTick()
		if (errors.count > 0) throw new Error(describeVueErrors(errors))
		if (modal.element.ownerDocument !== foreignBody.ownerDocument)
			throw new Error('Expected the modal in the document of the frame')
		return requireValue(modal.backdrop.element).ownerDocument === document ? 'vue' : 'both'
	} finally {
		unmount()
		// Moving a shown modal to another document leaves modal-open on the initial body after dispose.
		document.body.classList.remove('modal-open')
		aside.remove()
		frame.remove()
	}
}

// Drives a changed `v-memo` whose inner block binds only an allowed unowned attribute.
async function driveVueMemoAllowed(): Promise<VueBindingOwner> {
	const count = shallowRef(0)
	const cache: unknown[] = []
	const { composed, errors, unmount } = mountVue(
		() =>
			useEngine(useTemplateRef<HTMLElement>('host'), (element) => createBootstrapModal(element)),
		() =>
			withMemo(
				[count.value],
				() => {
					openBlock()
					return createElementBlock(
						'div',
						{ ref: 'host', class: 'modal', 'aria-label': `Modal ${count.value}` },
						null,
						8,
						['aria-label'],
					)
				},
				cache,
				0,
			),
	)
	try {
		await nextTick()
		const modal = requireValue(composed.value)
		modal.show()
		await waitForCondition('the modal shows', () => modal.phase === 'shown')
		count.value = 1
		await nextTick()
		await waitForFrame()
		if (errors.count > 0) throw new Error(describeVueErrors(errors))
		if (!modal.element.classList.contains('show')) return 'vue'
		return modal.element.getAttribute('aria-label') === 'Modal 1' ? 'both' : 'engine'
	} finally {
		unmount()
	}
}

// Drives a `v-once` cached VNode on a shown modal across a parent re-render.
async function driveVueOnce(): Promise<VueBindingOwner> {
	const count = shallowRef(0)
	const cache: VNodeChild[] = []
	const { root, composed, errors, unmount } = mountVue(
		() =>
			useEngine(useTemplateRef<HTMLElement>('host'), (element) => createBootstrapModal(element)),
		() => {
			if (cache[0] === undefined) {
				setBlockTracking(-1)
				cache[0] = h('div', { ref: 'host', class: ['modal', { wide: count.value > 0 }] })
				setBlockTracking(1)
			}
			return [h('p', { 'data-vue-count': '' }, String(count.value)), cache[0]]
		},
	)
	try {
		await nextTick()
		const modal = requireValue(composed.value)
		modal.show()
		await waitForCondition('the modal shows', () => modal.phase === 'shown')
		count.value = 1
		await nextTick()
		await waitForFrame()
		if (errors.count > 0) throw new Error(describeVueErrors(errors))
		if (!modal.element.classList.contains('show')) return 'vue'
		return root.querySelector('[data-vue-count]')?.textContent === '1' ? 'both' : 'engine'
	} finally {
		unmount()
	}
}

// Drives `v-model` on a control bound to a borrowed `VeneerForm` document.
async function driveVueFormModel(): Promise<VueBindingOwner> {
	const model = shallowRef('Kiel')
	const { composed, errors, unmount } = mountVue(
		() =>
			useEngine(useTemplateRef<HTMLFormElement>('host'), (element) =>
				createVeneerForm(element, {
					document: createForm(
						{ fields: [{ name: 'title', control: 'text' }] },
						{ values: { title: 'Kiel' } },
					),
				}),
			),
		() =>
			h('form', { ref: 'host' }, [
				withDirectives(
					h('input', {
						name: 'title',
						'onUpdate:modelValue': (value: string) => {
							model.value = value
						},
					}),
					[[vModelText, model.value]],
				),
			]),
	)
	try {
		await nextTick()
		const form = requireValue(composed.value)
		const input = requireValue(form.element.querySelector('input'))
		if (input.value !== 'Kiel') throw new Error('Expected initial form value')
		model.value = 'Gdynia'
		await nextTick()
		await waitForFrame()
		if (errors.count > 0) throw new Error(describeVueErrors(errors))
		const shown = requireValue(form.element.querySelector('input')).value
		if (shown === 'Gdynia' && form.document.values['title'] !== 'Gdynia') return 'vue'
		return form.document.values['title'] === 'Gdynia' ? 'both' : 'engine'
	} finally {
		unmount()
	}
}

// Drives an unchanged `v-model` on an engine-written text input across an unrelated re-render.
async function driveVueModelStateSame(): Promise<VueBindingOwner> {
	const model = shallowRef('Kiel')
	const text = shallowRef('')
	const count = shallowRef(0)
	const { composed, errors, unmount } = mountVue(
		() =>
			useEngine(useTemplateRef<HTMLElement>('host'), (element) => createVeneerCombobox(element)),
		() =>
			h('div', { ref: 'host', 'data-vn-combobox': '' }, [
				h('p', { 'data-vue-count': '' }, String(count.value)),
				withDirectives(
					h(
						'select',
						{
							'aria-label': 'Port',
							'onUpdate:modelValue': (value: string) => {
								model.value = value
							},
						},
						['Kiel', 'Tallinn', 'Gdynia'].map((port) => h('option', port)),
					),
					[[vModelSelect, model.value]],
				),
				withDirectives(
					h('input', {
						type: 'text',
						autocomplete: 'off',
						'aria-label': 'Port',
						hidden: true,
						'onUpdate:modelValue': (value: string) => {
							text.value = value
						},
					}),
					[[vModelText, text.value]],
				),
				h('div', { class: 'dropdown-menu', popover: 'manual' }, [
					h('div', { role: 'listbox', 'aria-label': 'Ports' }),
					h('p', { 'data-vn-empty': '' }, 'No matching ports'),
				]),
			]),
	)
	try {
		await nextTick()
		const combobox = requireValue(composed.value)
		combobox.select(requireValue(combobox.listbox.querySelectorAll<HTMLElement>('[role]')[1]))
		if (combobox.input.value !== 'Tallinn') throw new Error('Expected combobox write')
		count.value = 1
		await nextTick()
		await waitForFrame()
		if (errors.count > 0) throw new Error(describeVueErrors(errors))
		return combobox.input.value !== 'Tallinn' ? 'vue' : 'both'
	} finally {
		unmount()
	}
}

// Drives an unchanged boolean checkbox `v-model` on a checkable `VeneerTree` parent row.
async function driveVueCheckboxModelSame(): Promise<VueBindingOwner> {
	const checked = shallowRef(false)
	const count = shallowRef(0)
	const { root, composed, errors, unmount } = mountVue(
		() =>
			useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
				createVeneerTree(element, { checkable: true }),
			),
		() => [
			h('p', { 'data-vue-count': '' }, String(count.value)),
			h('div', { ref: 'host', role: 'tree', 'aria-label': 'Lanes', 'data-vn-tree': '' }, [
				h('div', { role: 'treeitem', 'aria-level': '1' }, [
					withDirectives(
						h('input', {
							type: 'checkbox',
							'aria-label': 'North',
							'onUpdate:modelValue': (value: boolean) => {
								checked.value = value
							},
						}),
						[[vModelCheckbox, checked.value]],
					),
					'North',
				]),
				h('div', { role: 'treeitem', 'aria-level': '2' }, [
					h('input', { type: 'checkbox', 'aria-label': 'Lane 1' }),
					'Lane 1',
				]),
			]),
		],
	)
	try {
		await nextTick()
		const tree = requireValue(composed.value)
		const boxes = tree.element.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')
		const parentBox = requireValue(boxes[0])
		const leafBox = requireValue(boxes[1])
		tree.expand(requireValue(tree.element.querySelector<HTMLElement>('[aria-level="1"]')))
		leafBox.click()
		if (!parentBox.checked) throw new Error('Expected tree to check parent box')
		count.value = 1
		await nextTick()
		await waitForFrame()
		if (errors.count > 0) throw new Error(describeVueErrors(errors))
		if (!parentBox.checked) return 'vue'
		return root.querySelector('[data-vue-count]')?.textContent === '1' ? 'both' : 'engine'
	} finally {
		unmount()
	}
}

// Drives a boolean DOM property (`hidden`) on a `VeneerWizard` step, unchanged or changed on render.
function driveVueBooleanProperty(changed: boolean): Promise<VueBindingOwner> {
	return driveVueBinding({
		view: (count) =>
			h('form', { ref: 'host', 'data-vn-wizard': '' }, [
				h('p', { 'data-vue-count': '' }, String(count)),
				h('fieldset', { name: 'first', 'data-vn-wizard-step': '' }, [h('legend', 'First')]),
				h(
					'fieldset',
					{
						name: 'second',
						'data-vn-wizard-step': '',
						hidden: changed ? (count > 0 ? false : undefined) : false,
					},
					[h('legend', 'Second')],
				),
			]),
		create: (element: HTMLFormElement) => createVeneerWizard(element),
		read: (root) => String(root.querySelector<HTMLFieldSetElement>('[name="second"]')?.hidden),
		shown: (root) => root.querySelector('[data-vue-count]')?.textContent === '1',
	})
}

// Drives a `TransitionGroup` list under `VeneerDrag` with default or prevented moves.
async function driveVueTransitionGroup(event: VueBinding['event']): Promise<VueBindingOwner> {
	const rows = shallowRef<readonly string[]>(['Kiel', 'Tallinn', 'Antwerp'])
	const { composed, errors, unmount } = mountVue(
		() => {
			const wrap = useTemplateRef<HTMLElement>('wrap')
			return useEngine(
				() => wrap.value?.querySelector<HTMLElement>('ol'),
				(element) =>
					createVeneerDrag(element, {
						on: {
							move: (move) => {
								if (event === 'default') return
								move.preventDefault()
								rows.value = ['Antwerp', 'Kiel']
							},
						},
					}),
			)
		},
		() =>
			h('div', { ref: 'wrap' }, [
				h(
					TransitionGroup,
					{ tag: 'ol', name: 'note', 'data-vn-drag': '' },
					{
						default: () =>
							rows.value.map((row) =>
								h(
									'li',
									{
										key: row,
										draggable: true,
										tabindex: 0,
										style: event === 'prevented' ? 'transition: opacity 200ms' : undefined,
									},
									row,
								),
							),
					},
				),
			]),
	)
	try {
		await nextTick()
		const drag = requireValue(composed.value)
		const host = drag.element
		pressDrag(drag)
		await nextTick()
		if (errors.count > 0) throw new Error(describeVueErrors(errors))
		if (event === 'prevented') {
			const kept = Array.from(
				host.querySelectorAll('li:not(.note-leave-active)'),
				({ textContent }) => textContent,
			)
			if (kept.join() !== rows.value.join()) return 'engine'
			return host.querySelector('.note-leave-active') === null ? 'both' : 'vue'
		}
		if (host.firstElementChild?.textContent !== 'Tallinn') throw new Error('No row moves')
		rows.value = rows.value.flatMap((row) => (row === 'Tallinn' ? ['Gdynia', row] : [row]))
		await nextTick()
		const shown = Array.from(host.children, ({ textContent }) => textContent)
		return shown.join() === rows.value.join() ? 'both' : 'engine'
	} finally {
		unmount()
	}
}

/** Lists each binding that `vue.md` rules, with the run that observes it. */
export const VUE_BINDINGS: readonly VueBinding[] = Object.freeze([
	{
		kind: 'state',
		binding: 'static class',
		change: 'same',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueModal(
				(count) => h('div', { ref: 'host', class: 'modal' }, String(count)),
				(modal) => modal.className,
			),
	},
	{
		kind: 'state',
		binding: 'bound class',
		change: 'same',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueModal(
				(count) => h('div', { ref: 'host', class: ['modal', { wide: count >= 0 }] }, String(count)),
				(modal) => modal.className,
			),
	},
	{
		kind: 'state',
		binding: 'bound class',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueModal(
				(count) => h('div', { ref: 'host', class: ['modal', { wide: count > 0 }] }),
				(modal) => String(modal.classList.contains('show')),
			),
	},
	{
		kind: 'state',
		binding: 'class of a wrapper',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueModal(
				(count) =>
					h('div', { class: { wide: count > 0 } }, [h('div', { ref: 'host', class: 'modal' })]),
				(modal) => modal.className,
				'.wide',
			),
	},
	{
		kind: 'state',
		binding: 'style object',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueModal(
				(count) =>
					h('div', { ref: 'host', class: 'modal', style: { color: count > 0 ? 'navy' : 'teal' } }),
				(modal) => modal.style.display,
				'[style*="navy"]',
			),
	},
	{
		kind: 'state',
		binding: 'style object',
		change: 'emptied',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueModal(
				(count) =>
					h('div', { ref: 'host', class: 'modal', style: count > 0 ? null : { color: 'teal' } }),
				(modal) => modal.style.display,
			),
	},
	{
		kind: 'state',
		binding: 'style text',
		change: 'same',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueModal(
				(count) => h('div', { ref: 'host', class: 'modal', style: 'color: teal' }, String(count)),
				(modal) => modal.style.display,
			),
	},
	{
		kind: 'state',
		binding: 'style text',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueModal(
				(count) =>
					h('div', {
						ref: 'host',
						class: 'modal',
						style: count > 0 ? 'color: navy' : 'color: teal',
					}),
				(modal) => modal.style.display,
			),
	},
	{
		kind: 'state',
		binding: 'style text',
		change: 'emptied',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueModal(
				(count) =>
					h('div', { ref: 'host', class: 'modal', style: count > 0 ? null : 'color: teal' }),
				(modal) => modal.style.display,
			),
	},
	{
		kind: 'state',
		binding: 'v-show',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueModal(
				(count) =>
					withDirectives(h('div', { ref: 'host', class: 'modal' }), [[vShow, count === 0]]),
				(modal) => modal.style.display,
			),
	},
	{
		kind: 'state',
		binding: 'attribute',
		change: 'same',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueModal(
				(count) => h('div', { ref: 'host', class: 'modal', 'aria-hidden': 'true' }, String(count)),
				(modal) => String(modal.ariaHidden),
			),
	},
	{
		kind: 'state',
		binding: 'attribute',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueModal(
				(count) =>
					h('div', { ref: 'host', class: 'modal', 'aria-hidden': count > 0 ? 'false' : 'true' }),
				(modal) => String(modal.ariaHidden),
			),
	},
	{
		kind: 'state',
		binding: 'static value',
		change: 'same',
		path: 'full',
		event: 'default',
		execute: () => driveVueMeter(() => h('meter', { 'data-vn-password-meter': '', value: '0.5' })),
	},
	{
		kind: 'state',
		binding: 'static value',
		change: 'same',
		path: 'block',
		event: 'default',
		execute: () =>
			driveVueMeter(() => {
				openBlock()
				return createElementBlock('meter', { 'data-vn-password-meter': '', value: '0.5' })
			}),
	},
	{
		kind: 'state',
		binding: 'bound value',
		change: 'same',
		path: 'block',
		event: 'default',
		execute: () =>
			driveVueMeter(() => {
				openBlock()
				const props = { 'data-vn-password-meter': '', value: '0.5' }
				return createElementBlock('meter', props, null, 8, ['value'])
			}),
	},
	{
		kind: 'rendered',
		binding: 'absent',
		change: 'same',
		path: 'full',
		event: 'default',
		execute: () => driveVueCombobox(() => ({})),
	},
	{
		kind: 'rendered',
		binding: 'text',
		change: 'same',
		path: 'full',
		event: 'default',
		execute: () => driveVueCombobox(() => ({ children: 'Ports' })),
	},
	{
		kind: 'rendered',
		binding: 'v-html',
		change: 'same',
		path: 'full',
		event: 'default',
		execute: () => driveVueCombobox(() => ({ attributes: { innerHTML: '<!-- Ports -->' } })),
	},
	{
		kind: 'rendered',
		binding: 'text',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueCombobox((count) => ({ children: `Ports ${count}` })),
	},
	{
		kind: 'rendered',
		binding: 'v-html',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueCombobox((count) => ({ attributes: { innerHTML: `<!-- Ports ${count} -->` } })),
	},
	{
		kind: 'rendered',
		binding: 'options',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueCombobox((count) => ({ labels: ['Kiel', count > 0 ? 'Gdynia' : 'Tallinn'] })),
	},
	{
		kind: 'editable',
		binding: 'absent',
		change: 'same',
		path: 'full',
		event: 'default',
		execute: () => driveVueEditor(() => ({})),
	},
	{
		kind: 'editable',
		binding: 'text',
		change: 'same',
		path: 'full',
		event: 'default',
		execute: () => driveVueEditor(() => ({ children: 'Note' })),
	},
	{
		kind: 'editable',
		binding: 'v-html',
		change: 'same',
		path: 'full',
		event: 'default',
		execute: () => driveVueEditor(() => ({ attributes: { innerHTML: '<p>Note</p>' } })),
	},
	{
		kind: 'editable',
		binding: 'text',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueEditor((count) => ({ children: `Note ${count}` })),
	},
	{
		kind: 'editable',
		binding: 'v-html',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueEditor((count) => ({ attributes: { innerHTML: `<p>Note ${count}</p>` } })),
	},
	{
		kind: 'borrowed',
		binding: 'absent',
		change: 'same',
		path: 'full',
		event: 'default',
		execute: () => driveVueForm(() => h('input', { name: 'title' })),
	},
	{
		kind: 'borrowed',
		binding: 'bound value',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueForm((count) => h('input', { name: 'title', value: `Draft ${count}` }), 'Draft 1'),
	},
	{
		kind: 'mover',
		binding: 'list',
		change: 'changed',
		path: 'full',
		event: 'prevented',
		execute: () => driveVueDrag('prevented'),
	},
	{
		kind: 'mover',
		binding: 'list',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueDrag('default'),
	},
	{
		kind: 'mover',
		binding: 'v-if',
		change: 'changed',
		path: 'full',
		event: 'prevented',
		execute: () => driveVueAlert('prevented'),
	},
	{
		kind: 'mover',
		binding: 'v-if',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueAlert('default'),
	},
	{
		kind: 'scope',
		binding: 'bound class',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueScope((count) => ({ class: { wide: count > 0 } }), '.wide'),
	},
	{
		kind: 'scope',
		binding: 'style text',
		change: 'emptied',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueScope(
				(count) => ({ style: count > 0 ? null : 'color: teal' }),
				':not([style*="teal"])',
			),
	},
	{
		kind: 'scope',
		binding: 'attribute',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueScope((count) => ({ 'data-screen': `Screen ${count}` }), '[data-screen="Screen 1"]'),
	},
	{
		kind: 'control',
		binding: 'v-model',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueModel('borrowed'),
	},
	{
		kind: 'control',
		binding: 'v-model with refresh',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueModel('refreshed'),
	},
	{
		kind: 'borrowed',
		binding: 'v-model',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueFormModel(),
	},
	{
		kind: 'state',
		binding: 'v-model',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueModel('state'),
	},
	{
		kind: 'state',
		binding: 'v-model',
		change: 'same',
		path: 'full',
		event: 'default',
		execute: () => driveVueModelStateSame(),
	},
	{
		kind: 'state',
		binding: 'checkbox v-model',
		change: 'same',
		path: 'full',
		event: 'default',
		execute: () => driveVueCheckboxModelSame(),
	},
	{
		kind: 'mover',
		binding: 'table row append',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueTableRows('append'),
	},
	{
		kind: 'mover',
		binding: 'table row insert',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueTableRows('insert'),
	},
	{
		kind: 'mover',
		binding: 'table row reorder',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueTableRows('reorder'),
	},
	{
		kind: 'mover',
		binding: 'table row remove',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueTableRows('remove'),
	},
	{
		kind: 'mover',
		binding: 'table cell',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueTableRows('cell'),
	},
	...(['append', 'insert', 'reorder', 'remove', 'cell'] as const).map((action): VueBinding => ({
		kind: 'mover',
		binding: `table row ${action} under a sort`,
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueTableRows(action, true),
	})),
	...(['reorder', 'insert', 'remove', 'class'] as const).map((action): VueBinding => ({
		kind: 'mover',
		binding: `overflow item ${action}`,
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueOverflowItem(action),
	})),
	{
		kind: 'mover',
		binding: 'TransitionGroup',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueTransitionGroup('default'),
	},
	{
		kind: 'mover',
		binding: 'TransitionGroup',
		change: 'changed',
		path: 'full',
		event: 'prevented',
		execute: () => driveVueTransitionGroup('prevented'),
	},
	{
		kind: 'state',
		binding: 'Teleport of a sibling host',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueTeleport(false),
	},
	{
		kind: 'state',
		binding: 'Teleport of a self-contained host',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueSelfTeleport(),
	},
	{
		kind: 'state',
		binding: 'cross-document Teleport',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueCrossDocumentTeleport(),
	},
	{
		kind: 'state',
		binding: 'Teleport of a wrapper',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueTeleport(true),
	},
	{
		kind: 'state',
		binding: 'Transition',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueTransition(),
	},
	{
		kind: 'state',
		binding: 'v-memo',
		change: 'same',
		path: 'block',
		event: 'default',
		execute: () => driveVueMemo(false),
	},
	{
		kind: 'state',
		binding: 'v-memo with refused binding',
		change: 'changed',
		path: 'block',
		event: 'default',
		execute: () => driveVueMemo(true),
	},
	{
		kind: 'state',
		binding: 'v-memo with allowed binding',
		change: 'changed',
		path: 'block',
		event: 'default',
		execute: () => driveVueMemoAllowed(),
	},
	{
		kind: 'state',
		binding: 'v-once',
		change: 'same',
		path: 'block',
		event: 'default',
		execute: () => driveVueOnce(),
	},
	{
		kind: 'state',
		binding: 'v-show',
		change: 'same',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueModal(
				(count) =>
					withDirectives(h('div', { ref: 'host', class: 'modal' }, String(count)), [[vShow, true]]),
				(modal) => modal.style.display,
			),
	},
	{
		kind: 'state',
		binding: 'false v-show beside style',
		change: 'same',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueModal(
				(count) =>
					withDirectives(
						h('div', {
							ref: 'host',
							class: 'modal',
							style: { color: count > 0 ? 'navy' : 'teal' },
						}),
						[[vShow, false]],
					),
				(modal) => modal.style.display,
			),
	},
	{
		kind: 'state',
		binding: 'bound class',
		change: 'emptied',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueBinding({
				view: (count) =>
					h('div', { ref: 'host', id: 'modal-empty-class', class: count > 0 ? null : 'modal' }),
				create: (element: HTMLElement) => createBootstrapModal(element),
				act: (modal) => modal.show(),
				read: (root) =>
					String(root.querySelector('#modal-empty-class')?.classList.contains('show')),
			}),
	},
	{
		kind: 'state',
		binding: 'owned style object',
		change: 'same',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueModal(
				(count) =>
					h('div', { ref: 'host', class: 'modal', style: { display: 'none' } }, String(count)),
				(modal) => modal.style.display,
			),
	},
	{
		kind: 'state',
		binding: 'owned style object',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueModal(
				(count) =>
					h('div', {
						ref: 'host',
						class: 'modal',
						style: count > 0 ? { color: 'navy' } : { color: 'teal', display: 'none' },
					}),
				(modal) => modal.style.display,
			),
	},
	{
		kind: 'state',
		binding: 'boolean property',
		change: 'same',
		path: 'full',
		event: 'default',
		execute: () => driveVueBooleanProperty(false),
	},
	{
		kind: 'state',
		binding: 'boolean property',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () => driveVueBooleanProperty(true),
	},
	{
		kind: 'state',
		binding: 'unowned attribute',
		change: 'changed',
		path: 'full',
		event: 'default',
		execute: () =>
			driveVueModal(
				(count) =>
					h('div', {
						ref: 'host',
						class: 'modal',
						'aria-label': count > 0 ? 'Second' : 'First',
					}),
				(modal) => modal.getAttribute('aria-modal') ?? '',
				'[aria-label="Second"]',
			),
	},
	{
		kind: 'state',
		binding: 'fallthrough beside static value',
		change: 'same',
		path: 'block',
		event: 'default',
		execute: () => driveVueFallthrough(),
	},
])

/**
 * Reads the options that one host with the given attributes declares, beside the elements a probe names.
 * @param read - The markup reader of an engine, or `undefined` for an engine without one.
 * @param attributes - The attributes the host carries.
 * @returns The options the reader returns, or none without a reader. The page keeps no element of the probe.
 */
export function readHostOptions(
	read: ((host: HTMLElement) => object) | undefined,
	attributes: Readonly<Record<string, string>>,
): Readonly<Record<string, unknown>> {
	if (read === undefined) return {}
	const root = render(`<div>${SKILL_PROBE_MARKUP}<div data-probe></div></div>`)
	try {
		const host = requireValue(root.querySelector<HTMLElement>('[data-probe]'))
		for (const [name, value] of Object.entries(attributes)) host.setAttribute(name, value)
		return { ...read(host) }
	} finally {
		root.remove()
	}
}

/**
 * Reads the one option of a file intake from its two attributes, as the engine takes them.
 * @param host - The intake host.
 * @returns The `limit` option with each declared leaf, or no option.
 */
export function readIntakeOptions(host: HTMLElement): object {
	const limit = readIntakeMarkup(host)
	return Object.keys(limit).length > 0 ? { limit } : {}
}

/** Configures a rendered floater test fixture. */
export interface FloaterFixtureOptions {
	readonly place?: VeneerFloaterPlace
	readonly places?: readonly VeneerFloaterPlace[]
	readonly inline?: number
	readonly block?: number
	readonly free?: boolean
	readonly step?: number
	readonly toolbar?: boolean
	readonly rove?: boolean
	readonly dropdown?: boolean
	readonly fixed?: boolean
	readonly static?: boolean
	readonly dir?: 'ltr' | 'rtl'
	readonly width?: number
	readonly height?: number
	readonly gripLabel?: string
	readonly gripInsideRove?: boolean
	readonly gripInsideFocusgroup?: boolean
	readonly gripCount?: number
	readonly sheet?: boolean
}

/**
 * Renders a floater host inside a sized containing box with optional Bootstrap and Veneer sheets.
 * @param options - Optional markup attributes, toolbar, dropdown, direction, size, and grip overrides.
 * @returns The mounted elements and a `cleanup` callback that removes the root and releases adopted sheets.
 */
export function renderFloaterFixture(options: FloaterFixtureOptions = {}) {
	const sheets =
		options.sheet === false
			? []
			: [adoptSheet(floaterBootstrapSheet), adoptSheet(floaterStylesSheet)]
	const position = options.static ? '' : options.fixed ? 'position-fixed' : 'position-absolute'
	const attrs = [
		'data-vn-floater',
		...(options.place === undefined ? [] : [`data-vn-place="${options.place}"`]),
		...(options.places === undefined ? [] : [`data-vn-places="${options.places.join(' ')}"`]),
		...(options.inline === undefined ? [] : [`data-vn-inline="${options.inline}"`]),
		...(options.block === undefined ? [] : [`data-vn-block="${options.block}"`]),
		...(options.free ? ['data-vn-free'] : []),
		...(options.step === undefined ? [] : [`data-vn-step="${options.step}"`]),
	].join(' ')
	const label = options.gripLabel ?? 'Move tools'
	const gripMarkup =
		label === ''
			? '<button type="button" class="btn btn-body" data-vn-grip><i aria-hidden="true"></i></button>'
			: `<button type="button" class="btn btn-body" data-vn-grip aria-label="${label}">Move</button>`
	const gripCount = options.gripCount ?? 1
	const grips = Array.from({ length: gripCount }, () => gripMarkup).join('')
	const insideGrip = options.gripInsideRove || options.gripInsideFocusgroup ? grips : ''
	const outsideGrip = options.gripInsideRove || options.gripInsideFocusgroup ? '' : grips
	const roveAttr = options.rove || options.gripInsideRove ? ' data-vn-rove' : ''
	const focusgroupAttr = options.gripInsideFocusgroup ? ' focusgroup' : ''
	const dropdownMarkup = options.dropdown
		? '<div class="dropdown"><button type="button" class="btn btn-body dropdown-toggle" data-bs-toggle="dropdown">Menu</button><div class="dropdown-menu"><button type="button" class="dropdown-item">Action</button></div></div>'
		: ''
	const toolbarMarkup =
		options.toolbar === false
			? ''
			: `<div class="btn-toolbar d-flex gap-1" role="toolbar" aria-label="Tools"${roveAttr}${focusgroupAttr}><div class="btn-group"><button type="button" class="btn btn-body">Smaller</button><button type="button" class="btn btn-body">Larger</button></div>${dropdownMarkup}${insideGrip}</div>`
	const dirAttr = options.dir ? ` dir="${options.dir}"` : ''
	const width = options.width ?? 360
	const height = options.height ?? 320
	const inlineStyle =
		options.sheet === false && !options.static
			? ` style="position: ${options.fixed ? 'fixed' : 'absolute'}"`
			: ''
	const root = render(
		`<div class="position-relative" data-floater-box${dirAttr} style="width: ${width}px; height: ${height}px"><div class="${position} d-flex gap-1 p-1 bg-body border rounded-3"${inlineStyle} ${attrs}>${toolbarMarkup}${outsideGrip}</div></div>`,
	)
	const box = requireValue(root.querySelector<HTMLElement>('[data-floater-box]'))
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-floater]'))
	const grip = host.querySelector<HTMLButtonElement>('[data-vn-grip]') ?? undefined
	const toolbar = host.querySelector<HTMLElement>('[role="toolbar"]') ?? undefined
	const group = toolbar?.querySelector<HTMLElement>('.btn-group') ?? undefined
	const dropdownToggle =
		host.querySelector<HTMLButtonElement>('[data-bs-toggle="dropdown"]') ?? undefined
	const dropdownMenu = host.querySelector<HTMLElement>('.dropdown-menu') ?? undefined
	return Object.freeze({
		root,
		box,
		host,
		grip,
		toolbar,
		group,
		dropdownToggle,
		dropdownMenu,
		cleanup: () => {
			root.remove()
			for (const adopted of sheets) adopted.release()
		},
	})
}

/**
 * Drives a real mouse, pen, or touch pointer drag on a floater grip through CDP input events.
 * @param grip - The floater grip button to press and drag.
 * @param mode - Input device kind (`mouse`, `pen`, or `touch`).
 * @param dx - Horizontal travel in protocol pixels, which a scaled test frame turns into other CSS pixels.
 * @param dy - Vertical travel in protocol pixels.
 * @param options - Optional release toggle and hook invoked after the drag move before release.
 * @returns The captured pointerId observed on `pointerdown` and start/end protocol coordinates.
 */
export async function dragFloaterPointer(
	grip: HTMLElement,
	mode: 'mouse' | 'pen' | 'touch',
	dx: number,
	dy: number,
	options: {
		readonly release?: boolean
		readonly beforeRelease?: (pointerId: number) => unknown
	} = {},
): Promise<{
	readonly pointerId: number
	readonly start: ProtocolPoint
	readonly end: ProtocolPoint
}> {
	const rect = grip.getBoundingClientRect()
	const start = readProtocolPoint(grip, { x: rect.width / 2, y: rect.height / 2 })
	const end = readProtocolPoint(grip, { x: rect.width / 2 + dx, y: rect.height / 2 + dy })
	const pressed = waitForPointerDown(grip, `floater ${mode} pointerdown`)
	if (mode === 'touch') {
		await sendProtocol('Input.dispatchTouchEvent', {
			type: 'touchStart',
			touchPoints: [{ x: start.x, y: start.y, id: 1 }],
		})
	} else {
		await sendProtocol('Input.dispatchMouseEvent', {
			type: 'mouseMoved',
			x: start.x,
			y: start.y,
			pointerType: mode,
		})
		await sendProtocol('Input.dispatchMouseEvent', {
			type: 'mousePressed',
			x: start.x,
			y: start.y,
			button: 'left',
			buttons: 1,
			clickCount: 1,
			pointerType: mode,
		})
	}
	const [{ pointerId }] = await pressed
	if (dx !== 0 || dy !== 0) {
		if (mode === 'touch') {
			await sendProtocol('Input.dispatchTouchEvent', {
				type: 'touchMove',
				touchPoints: [{ x: end.x, y: end.y, id: 1 }],
			})
		} else {
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseMoved',
				x: end.x,
				y: end.y,
				button: 'left',
				buttons: 1,
				pointerType: mode,
			})
		}
	}
	await options.beforeRelease?.(pointerId)
	if (options.release !== false) {
		if (mode === 'touch') {
			await sendProtocol('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
		} else {
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				x: end.x,
				y: end.y,
				button: 'left',
				buttons: 0,
				clickCount: 1,
				pointerType: mode,
			})
		}
	}
	return Object.freeze({ pointerId, start, end })
}

/**
 * Classifies a floater instance's live lifecycle state for matrix parity checks.
 * @param floater - Live or destroyed floater instance.
 * @param authored - The authored rest the host started at.
 * @returns `destroyed`, `captured`, `authored`, or `placed`.
 */
export function readFloaterState(
	floater: VeneerFloaterInterface,
	authored: VeneerFloaterPlace,
): 'authored' | 'placed' | 'captured' | 'destroyed' {
	if (floater.destroyed) return 'destroyed'
	if (floater.captured) return 'captured'
	return floater.place === authored ? 'authored' : 'placed'
}

/** Configures a rendered interval fixture for sheet and engine proofs. */
export interface IntervalFixtureOptions {
	readonly min?: number
	readonly max?: number
	readonly step?: string
	readonly low?: number
	readonly high?: number
	readonly gap?: number
	readonly start?: number
	readonly end?: number
	readonly dir?: 'ltr' | 'rtl'
	readonly disabled?: 'none' | 'low' | 'high' | 'both'
	readonly vertical?: boolean
	readonly form?: boolean
	readonly width?: number
	readonly mode?: 'light' | 'dark'
	readonly pack?: boolean
}

/**
 * Renders a two-range interval fixture in a bounded box for real pointer, touch, and engine proofs.
 * @param options - Limits, initial values, direction, disabled state, and optional form wrapper.
 * @returns The mounted root, optional form, interval host, and both native range inputs.
 */
export function renderIntervalFixture(options: IntervalFixtureOptions = {}) {
	const min = options.min ?? 0
	const max = options.max ?? 100
	const lowValue = options.low ?? 20
	const highValue = options.high ?? 80
	const step = options.step === undefined ? '' : ` step="${options.step}"`
	const gap = options.gap === undefined ? '' : ` data-vn-gap="${String(options.gap)}"`
	const start = options.start === undefined ? '' : ` data-vn-start="${String(options.start)}"`
	const end = options.end === undefined ? '' : ` data-vn-end="${String(options.end)}"`
	const dir = options.dir === undefined ? '' : ` dir="${options.dir}"`
	const vertical = options.vertical ? ' range-vertical' : ''
	const lowDisabled = options.disabled === 'low' || options.disabled === 'both' ? ' disabled' : ''
	const highDisabled = options.disabled === 'high' || options.disabled === 'both' ? ' disabled' : ''
	const width = options.width ?? 400
	const mode = options.mode === undefined ? '' : ` data-bs-theme="${options.mode}"`
	const pack = options.pack ? ' data-vn-theme="onehalf"' : ''
	const body = `<div data-vn-interval${gap}${start}${end} style="width: ${String(width)}px"><input type="range" class="form-range${vertical}" name="low" min="${String(min)}" max="${String(max)}"${step} value="${String(lowValue)}" aria-label="Lowest"${lowDisabled} /><input type="range" class="form-range${vertical}" name="high" min="${String(min)}" max="${String(max)}"${step} value="${String(highValue)}" aria-label="Highest"${highDisabled} /></div>`
	const wrapped = options.form ? `<form>${body}</form>` : body
	const root = render(`<div class="bg-body text-body p-5"${mode}${pack}${dir}>${wrapped}</div>`)
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-interval]'))
	const inputs = Array.from(host.querySelectorAll<HTMLInputElement>('input[type="range"]'))
	const low = requireValue(inputs[0])
	const high = requireValue(inputs[1])
	const form = root.querySelector('form') ?? undefined
	return Object.freeze({ root, form, host, low, high })
}

/**
 * Presses and releases one real mouse point at an offset inside an element through CDP.
 * @param element - Connected element locating the press.
 * @param point - Offset in CSS pixels from the element's top-left corner.
 */
export async function pressIntervalMouse(
	element: HTMLElement,
	point: ProtocolPoint,
): Promise<void> {
	const at = readProtocolPoint(element, point)
	await sendProtocol('Input.dispatchMouseEvent', {
		type: 'mouseMoved',
		x: at.x,
		y: at.y,
		button: 'none',
		buttons: 0,
	})
	await sendProtocol('Input.dispatchMouseEvent', {
		type: 'mousePressed',
		x: at.x,
		y: at.y,
		button: 'left',
		buttons: 1,
		clickCount: 1,
	})
	await sendProtocol('Input.dispatchMouseEvent', {
		type: 'mouseReleased',
		x: at.x,
		y: at.y,
		button: 'left',
		buttons: 0,
		clickCount: 1,
	})
}

/**
 * Presses and releases one real touch point at an offset inside an element through CDP.
 * @param element - Connected element locating the tap.
 * @param point - Offset in CSS pixels from the element's top-left corner.
 */
export async function pressIntervalTouch(
	element: HTMLElement,
	point: ProtocolPoint,
): Promise<void> {
	await sendTouch('touchStart', element, point)
	await sendTouch('touchEnd')
}

/**
 * Drags a real mouse pointer across an element in steps from one offset to another through CDP.
 * @param element - Connected element locating the drag.
 * @param from - Starting offset in CSS pixels from the element's top-left corner.
 * @param to - Ending offset in CSS pixels from the element's top-left corner.
 * @param steps - Intermediate move steps. Default: `6`.
 */
export async function dragIntervalMouse(
	element: HTMLElement,
	from: ProtocolPoint,
	to: ProtocolPoint,
	steps = 6,
): Promise<void> {
	const start = readProtocolPoint(element, from)
	const end = readProtocolPoint(element, to)
	await sendProtocol('Input.dispatchMouseEvent', {
		type: 'mouseMoved',
		x: start.x,
		y: start.y,
		button: 'none',
		buttons: 0,
	})
	await sendProtocol('Input.dispatchMouseEvent', {
		type: 'mousePressed',
		x: start.x,
		y: start.y,
		button: 'left',
		buttons: 1,
		clickCount: 1,
	})
	for (const step of Array.from({ length: steps }, (_, index) => index + 1)) {
		const ratio = step / steps
		await sendProtocol('Input.dispatchMouseEvent', {
			type: 'mouseMoved',
			x: start.x + (end.x - start.x) * ratio,
			y: start.y + (end.y - start.y) * ratio,
			button: 'left',
			buttons: 1,
		})
	}
	await sendProtocol('Input.dispatchMouseEvent', {
		type: 'mouseReleased',
		x: end.x,
		y: end.y,
		button: 'left',
		buttons: 0,
		clickCount: 1,
	})
}

/**
 * Computes the physical x offset from an interval host's left edge for a logical percentage.
 * @param width - Host width in CSS pixels.
 * @param percent - Logical percentage from 0 to 100 along the inline axis.
 * @param dir - Inline direction, `'ltr'` or `'rtl'`.
 * @param thumb - Thumb width in CSS pixels. Default: `16`.
 */
export function computeIntervalX(
	width: number,
	percent: number,
	dir: 'ltr' | 'rtl',
	thumb = 16,
): number {
	const logical = thumb / 2 + ((width - thumb) * percent) / 100
	return dir === 'rtl' ? width - logical : logical
}

/**
 * Loads a same-origin iframe containing a two-range form, mutates its low value, leaves the page and returns to it, and records the events Chromium fires during load and form restoration.
 * @returns The ordered event names observed after the return and the low input's restored value.
 */
export async function probeIntervalReload(): Promise<{
	readonly events: readonly string[]
	readonly value: string
}> {
	const html =
		'<!doctype html><form><input type="range" name="low" min="0" max="100" value="20"><input type="range" name="high" min="0" max="100" value="80"></form><script>window.__events=[];for(const t of ["input","change","reset"])document.addEventListener(t,()=>window.__events.push(t),true);window.addEventListener("pageshow",()=>{window.__events.push("pageshow");document.body.dataset.shown=""});</script>'
	const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
	const next = URL.createObjectURL(
		new Blob(['<!doctype html><body data-shown="">'], { type: 'text/html' }),
	)
	const frame = document.createElement('iframe')
	frame.src = url
	document.body.append(frame)
	try {
		await waitForCondition(
			'initial iframe pageshow',
			() => frame.contentDocument?.querySelectorAll('[data-shown] form').length === 1,
		)
		const firstWindow = requireValue(frame.contentWindow)
		const firstInput = requireValue(
			frame.contentDocument?.querySelector<HTMLInputElement>('input[name="low"]'),
		)
		firstInput.value = '42'
		// A script that reloads a page restores nothing, and a return to it does.
		firstWindow.location.href = next
		await waitForCondition(
			'the next page shows',
			() => frame.contentDocument?.querySelectorAll('body[data-shown]:empty').length === 1,
		)
		frame.contentWindow?.history.back()
		await waitForCondition(
			'returned iframe pageshow',
			() => frame.contentDocument?.querySelectorAll('[data-shown] form').length === 1,
		)
		const recorded = Reflect.get(requireValue(frame.contentWindow), '__events')
		const events = isArray(recorded) ? Array.from(recorded).filter(isString) : []
		const value = requireValue(
			frame.contentDocument?.querySelector<HTMLInputElement>('input[name="low"]'),
		).value
		return Object.freeze({ events: Object.freeze(events), value })
	} finally {
		frame.remove()
		URL.revokeObjectURL(url)
		URL.revokeObjectURL(next)
	}
}

/**
 * Executes one `Settlement` row scenario of `interval.md` against a live `VeneerInterval`.
 * @param source - One of `'reset'`, `'restore'`, `'boot'`, `'refresh'`, or `'destroyed'`.
 * @returns The observed `held` and `event` outcomes matching the matrix vocabulary.
 */
export async function driveIntervalSettlement(
	source: string,
): Promise<Readonly<Record<'held' | 'event', string>>> {
	const { root, form, host, low, high } = renderIntervalFixture({
		min: 40,
		max: 100,
		step: '5',
		low: source === 'boot' ? 80 : 50,
		high: source === 'boot' ? 60 : 80,
		gap: 10,
		form: true,
	})
	const seen = createRecorder<readonly [Event]>()
	host.addEventListener('input', seen.handler)
	host.addEventListener('change', seen.handler)
	const interval = createVeneerInterval(host)
	try {
		if (source === 'reset') {
			low.value = '65'
			interval.refresh()
			requireValue(form).reset()
			await waitForCondition('reset settles', () => interval.low === 50 && interval.high === 80)
			return Object.freeze({
				held: interval.low === 50 && interval.high === 80 ? 'restored' : 'other',
				event: seen.count === 0 ? 'nothing' : 'passes',
			})
		}
		if (source === 'boot')
			return Object.freeze({
				held: interval.low === 50 && interval.high === 60 ? 'high-holds' : 'other',
				event: seen.count === 0 ? 'nothing' : 'passes',
			})
		if (source === 'refresh' || source === 'restore') {
			low.value = '45'
			high.value = '45'
			if (source === 'refresh') interval.refresh()
			else window.dispatchEvent(new PageTransitionEvent('pageshow'))
			return Object.freeze({
				held: interval.low === 40 && interval.high === 50 ? 'high-holds' : 'other',
				event: seen.count === 0 ? 'nothing' : 'passes',
			})
		}
		interval.destroy()
		low.value = '95'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		return Object.freeze({
			held: low.value === '95' && !host.hasAttribute('data-vn-start') ? 'kept' : 'other',
			event: seen.count === 1 ? 'passes' : 'stopped',
		})
	} finally {
		interval.destroy()
		root.remove()
	}
}

/** Reports what a `blob:` module check observed inside a `sandbox="allow-scripts"` opaque-origin frame. */
export interface OpaqueBlobProbe {
	readonly origin: string
	readonly settled: 'error' | 'load' | 'syntax'
	readonly ran: boolean
	readonly message: string
	readonly line: number
}

/**
 * Records every `blob:` module script address appended under `root` until `destroy` runs.
 * @param root - The container to observe, such as `document.head`.
 * @param onBlob - Optional callback invoked as soon as each `blob:` script element is appended.
 * @returns The recorded blob URLs in insertion order and a teardown method.
 */
export function observeScriptBlobs(
	root: Element,
	onBlob?: (url: string) => void,
): {
	readonly urls: readonly string[]
	destroy(): void
} {
	const urls: string[] = []
	const observer = new MutationObserver((records) => {
		for (const record of records)
			for (const node of record.addedNodes)
				if (node instanceof HTMLScriptElement && node.src.startsWith('blob:')) {
					urls.push(node.src)
					onBlob?.(node.src)
				}
	})
	observer.observe(root, { childList: true })
	return Object.freeze({
		urls,
		destroy: () => observer.disconnect(),
	})
}

/**
 * Checks whether a `blob:` URL is revoked in the browser's Blob URL store.
 * @param url - The `blob:` URL to fetch.
 * @returns True if fetching the URL rejects; false if the blob still resolves.
 */
export async function isBlobRevoked(url: string): Promise<boolean> {
	try {
		const response = await fetch(url)
		return !response.ok
	} catch {
		return true
	}
}

/**
 * Probes a `blob:` module script check inside an opaque-origin `sandbox="allow-scripts"` iframe.
 * @param code - The JavaScript source text placed after `import 'playground:none';`.
 * @returns The frame's origin (`'null'`) and how the module script settled.
 */
export function probeOpaqueBlobScript(code: string): Promise<OpaqueBlobProbe> {
	const frame = document.createElement('iframe')
	frame.setAttribute('sandbox', 'allow-scripts')
	frame.style.display = 'none'
	const channel = `probe-${crypto.randomUUID()}`
	const payload = JSON.stringify(`import 'playground:none';${code}`)
	frame.srcdoc = [
		'<!doctype html><script>',
		`const channel = ${JSON.stringify(channel)};`,
		`const blob = new Blob([${payload}], { type: 'text/javascript' });`,
		'const url = URL.createObjectURL(blob);',
		'const script = document.createElement("script");',
		'script.type = "module";',
		'script.src = url;',
		'const done = (settled, message, line) => {',
		'  if (done.sent) return;',
		'  done.sent = true;',
		'  URL.revokeObjectURL(url);',
		'  parent.postMessage({ channel, origin: window.origin, settled, ran: Boolean(window.__probeRan), message, line }, "*");',
		'};',
		'window.addEventListener("error", (event) => {',
		'  if (event.filename === url) {',
		'    event.preventDefault();',
		'    const isSyntax = event.error instanceof SyntaxError || /\\bSyntaxError\\b/u.test(event.message);',
		'    done(isSyntax ? "syntax" : "error", event.error ? event.error.message : event.message, event.lineno);',
		'    return;',
		'  }',
		'  if (event.error instanceof TypeError && event.message.includes("Failed to resolve module specifier")) {',
		'    event.preventDefault();',
		'    done("error", "", 0);',
		'  }',
		'});',
		'script.addEventListener("error", () => done("error", "", 0));',
		'script.addEventListener("load", () => done("load", "", 0));',
		'document.head.append(script);',
		'</script>',
	].join('\n')
	return new Promise((resolve) => {
		const watch = new AbortController()
		window.addEventListener(
			'message',
			(event) => {
				if (!isRecord(event.data) || event.data.channel !== channel) return
				watch.abort()
				frame.remove()
				resolve({
					origin: isString(event.data.origin) ? event.data.origin : '',
					settled:
						event.data.settled === 'syntax' || event.data.settled === 'load'
							? event.data.settled
							: 'error',
					ran: event.data.ran === true,
					message: isString(event.data.message) ? event.data.message : '',
					line: isInteger(event.data.line) ? event.data.line : 0,
				})
			},
			{ signal: watch.signal },
		)
		document.body.append(frame)
	})
}

const JS_BUILTINS: ReadonlySet<string> = new Set([
	'Array',
	'ArrayBuffer',
	'Boolean',
	'DataView',
	'Date',
	'Error',
	'EvalError',
	'Function',
	'Infinity',
	'Intl',
	'JSON',
	'Map',
	'Math',
	'NaN',
	'Number',
	'Object',
	'Promise',
	'Proxy',
	'RangeError',
	'ReferenceError',
	'Reflect',
	'RegExp',
	'Set',
	'String',
	'Symbol',
	'SyntaxError',
	'TypeError',
	'URIError',
	'Uint8Array',
	'WeakMap',
	'WeakSet',
	'decodeURI',
	'decodeURIComponent',
	'encodeURI',
	'encodeURIComponent',
	'globalThis',
	'isFinite',
	'isNaN',
	'parseFloat',
	'parseInt',
	'undefined',
])

/** Reports one scripted example whose playground run differed from the showcase controller. */
export interface PlaygroundScriptDiff {
	readonly section: string
	readonly figure: string
	readonly status: string
	readonly beforeCount: number
	readonly afterCount: number
	readonly mismatchIndex: number
	readonly beforeLine: string
	readonly afterLine: string
}

/**
 * Runs every authored example that carries a script through `Playground` and compares its stage
 * against the showcase controller's rendered specimen.
 * @param options - Section descriptors, builders for sections and the showcase reference, and the
 * resting invitation text.
 * @returns Total scripted examples run, any script errors, any DOM differences, and any non-script
 * markup status warnings.
 */
export async function auditPlaygroundScripts(options: {
	readonly sections: readonly Section[]
	readonly buildSection: (section: Section) => HTMLElement
	readonly mountReference: (root: HTMLElement) => {
		reveal(root: HTMLElement): void
		destroy(): void
	}
	readonly invitation: string
	readonly sheet?: string
	readonly batchSize?: number
}): Promise<{
	readonly count: number
	readonly scriptErrors: readonly PlaygroundScriptDiff[]
	readonly domDifferences: readonly PlaygroundScriptDiff[]
	readonly statusWarnings: readonly PlaygroundScriptDiff[]
}> {
	const adopted = options.sheet === undefined ? undefined : adoptSheet(options.sheet)
	const batchSize = options.batchSize ?? 12
	const scriptErrors: PlaygroundScriptDiff[] = []
	const domDifferences: PlaygroundScriptDiff[] = []
	const statusWarnings: PlaygroundScriptDiff[] = []
	const counts: number[] = []
	try {
		for (let start = 0; start < options.sections.length; start += batchSize) {
			const batch = options.sections.slice(start, start + batchSize)
			const screen = document.createElement('main')
			screen.append(...batch.map((entry) => options.buildSection(entry)))
			document.body.append(screen)
			const reference = options.mountReference(screen)
			try {
				reference.reveal(screen)
				await waitForFrame()
				await waitForFrame()
				// A seek bar stays held until its sound has loaded.
				await waitForCondition(
					'the sounds of the batch load',
					() => [...screen.querySelectorAll('audio')].every((sound) => sound.readyState > 0),
					{ budget: 10_000 },
				).catch(() => undefined)
				const scripted = [...screen.querySelectorAll<HTMLElement>('figure[id]')].flatMap(
					(figure) => {
						const panel = figure.querySelector('figcaption > [id$="-playground"]')
						if (panel === null) return []
						panel.dispatchEvent(new CustomEvent('show.bs.collapse'))
						const editor = figure.querySelector<HTMLTextAreaElement>('textarea[id$="-editor"]')
						const program = figure.querySelector<HTMLTextAreaElement>(
							'textarea[id$="-script-editor"]',
						)
						const state = figure.querySelector<HTMLElement>('output[for$="-editor"]')
						const specimen = figure.querySelector<HTMLElement>(':scope > :not(figcaption)')
						if (
							editor === null ||
							program === null ||
							state === null ||
							specimen === null ||
							program.value.trim() === ''
						)
							return []
						const sectionId = figure.closest('section[id]')?.id ?? ''
						const whole =
							specimen.classList.contains('card') ||
							specimen.getAttributeNames().some((attribute) => attribute !== 'class')
						return [
							{
								section: sectionId,
								figure,
								editor,
								state,
								whole,
								before: readSpecimen(specimen, /\d+(?= changes)/u),
							},
						]
					},
				)
				counts.push(scripted.length)
				for (const entry of scripted) {
					entry.editor.value = `${entry.editor.value}\n`
					entry.editor.dispatchEvent(new Event('input'))
				}
				if (scripted.length > 0) {
					await waitForCondition(
						'all scripted examples in the batch settle',
						() => scripted.every(({ state }) => state.textContent !== options.invitation),
						{ budget: 10_000 },
					)
					await waitForCondition(
						'all scripted stages finish layout and media metadata',
						() =>
							scripted.every((entry) => {
								if (entry.section === 'clock') return true
								const stage = entry.figure.querySelector<HTMLElement>(':scope > :not(figcaption)')
								const target =
									stage === null
										? null
										: entry.whole
											? (stage.querySelector<HTMLElement>(':scope > :not(svg)') ?? stage)
											: stage
								const after = target === null ? [] : readSpecimen(target, /\d+(?= changes)/u)
								return after.join('\n') === entry.before.join('\n')
							}),
						{ budget: 2000 },
					).catch(() => undefined)
				}
				for (const entry of scripted) {
					const stage = entry.figure.querySelector<HTMLElement>(':scope > :not(figcaption)')
					const target =
						stage === null
							? null
							: entry.whole
								? (stage.querySelector<HTMLElement>(':scope > :not(svg)') ?? stage)
								: stage
					const status = entry.state.textContent
					const after = target === null ? [] : readSpecimen(target, /\d+(?= changes)/u)
					const limit = Math.max(entry.before.length, after.length)
					const mismatchIndex = Array.from({ length: limit }, (_, index) => index).find(
						(index) => entry.before[index] !== after[index],
					)
					const record: PlaygroundScriptDiff = {
						section: entry.section,
						figure: entry.figure.id,
						status,
						beforeCount: entry.before.length,
						afterCount: after.length,
						mismatchIndex: mismatchIndex ?? -1,
						beforeLine: mismatchIndex === undefined ? '' : (entry.before[mismatchIndex] ?? '<end>'),
						afterLine: mismatchIndex === undefined ? '' : (after[mismatchIndex] ?? '<end>'),
					}
					const isScriptError =
						status.startsWith('The JavaScript stopped:') ||
						status.startsWith('Line ') ||
						status.startsWith('The module ') ||
						status.startsWith('The playground has no ')
					if (isScriptError) scriptErrors.push(record)
					else if (status !== 'Updated.') statusWarnings.push(record)
					if (mismatchIndex !== undefined) domDifferences.push(record)
				}
			} finally {
				reference.destroy()
				screen.remove()
			}
		}
	} finally {
		adopted?.release()
	}
	return Object.freeze({
		count: counts.reduce((sum, value) => sum + value, 0),
		scriptErrors: Object.freeze(scriptErrors),
		domDifferences: Object.freeze(domDifferences),
		statusWarnings: Object.freeze(statusWarnings),
	})
}

/**
 * Collects the sorted browser-page global names read by authored specimen code outside its stage.
 * @param module - The build-cut specimen module (`SPECIMEN_MODULE`).
 * @returns Distinct sorted host global names present on `window` outside ECMAScript built-ins.
 */
export function collectSpecimenGlobals(module: SpecimenModule): readonly string[] {
	const chunks = [
		...Object.values(module.parts).map(({ text }) => text),
		...Object.values(module.classes).flatMap(({ fields, head, members, destroy, statements }) => [
			head.text,
			...Object.values(fields).map(({ text }) => text),
			...Object.values(members).map(({ text }) => text),
			...destroy.map(({ text }) => text),
			...statements.map(({ text }) => text),
		]),
	]
	const declared = new Set([
		...Object.keys(module.imports),
		...Object.keys(module.parts),
		...Object.keys(module.classes),
		'document',
	])
	const found = new Set<string>()
	for (const chunk of chunks) {
		const stripped = chunk
			.replaceAll(/`(?:[^`\\]|\\[\s\S])*`/gu, (literal) =>
				[...literal.matchAll(/\$\{([^}]*)\}/gu)].map(([, inner = '']) => ` ${inner} `).join(' '),
			)
			.replaceAll(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/gu, ' ')
		const locals = new Set<string>()
		for (const [, binding] of stripped.matchAll(
			/(?:const|let|var)\s+(\{[^}]*\}|\[[^\]]*\]|[A-Za-z_$][\w$]*)/gu,
		)) {
			if (binding === undefined) continue
			for (const [name] of binding.matchAll(/[A-Za-z_$][\w$]*/gu)) locals.add(name)
		}
		for (const [, name] of stripped.matchAll(/(?:function|class)\s+([A-Za-z_$][\w$]*)/gu))
			if (name !== undefined) locals.add(name)
		for (const [, name] of stripped.matchAll(/catch\s*\(\s*([A-Za-z_$][\w$]*)/gu))
			if (name !== undefined) locals.add(name)
		for (const [, params] of stripped.matchAll(/\(([^()]*)\)\s*(?:=>|\{)/gu)) {
			if (params === undefined) continue
			for (const [name] of params.matchAll(/(?<![\w.#$])([A-Za-z_$][\w$]*)\b(?!\s*:)/gu))
				locals.add(name)
		}
		for (const [, param] of stripped.matchAll(/\b([A-Za-z_$][\w$]*)\s*=>/gu))
			if (param !== undefined) locals.add(param)
		for (const [name] of stripped.matchAll(/(?<![\w.#$])([A-Za-z_$][\w$]*)\b(?!\s*:)/gu)) {
			if (
				declared.has(name) ||
				locals.has(name) ||
				JS_BUILTINS.has(name) ||
				!Object.hasOwn(window, name)
			)
				continue
			found.add(name)
		}
	}
	return [...found].toSorted((left, right) => left.localeCompare(right, 'en'))
}

/**
 * Reads every Sign in password and confirmation input with its host, reveal button, and Caps Lock hint presence.
 * @param stage - The mounted Sign in stage element.
 * @returns One frozen record per password or confirmation input in document order.
 * @example
 * readAccessPasswords(stage).every((entry) => entry.reveal) // true
 */
export function readAccessPasswords(stage: HTMLElement): ReadonlyArray<
	Readonly<{
		id: string
		type: string
		host: boolean
		reveal: boolean
		caps: boolean
	}>
> {
	return [
		...stage.querySelectorAll<HTMLInputElement>('input[name="password"], input[name="confirm"]'),
	].map((input) => {
		const host = input.closest('[data-vn-password]')
		return Object.freeze({
			id: input.id,
			type: input.type,
			host: host !== null,
			reveal: host?.querySelector('button[command="--reveal"]') !== null && host !== null,
			caps: host?.querySelector('[data-vn-password-caps]') !== null && host !== null,
		})
	})
}

/**
 * Reads the ids and trimmed texts referenced by a control's `aria-describedby` attribute.
 * @param field - The form control to inspect.
 * @returns The referenced ids and the nonempty trimmed text of each resolved element.
 * @example
 * readFieldDescription(input).texts // ['Enter a value for this field.']
 */
export function readFieldDescription(field: HTMLElement): Readonly<{
	ids: readonly string[]
	texts: readonly string[]
}> {
	const ids = (field.getAttribute('aria-describedby') ?? '').split(/\s+/u).filter(Boolean)
	const texts = ids
		.map(
			(id) =>
				field.ownerDocument.getElementById(id)?.textContent.replaceAll(/\s+/gu, ' ').trim() ?? '',
		)
		.filter(Boolean)
	return Object.freeze({ ids: Object.freeze(ids), texts: Object.freeze(texts) })
}

/**
 * Reads the inline room of a revealed password input beside its reveal button at the active viewport.
 * @param input - The visible password input to measure.
 * @returns The input width, client and scroll widths, fit flag, reveal button width, and page overflow.
 * @example
 * readPasswordRoom(input).fits // true
 */
export function readPasswordRoom(input: HTMLInputElement): Readonly<{
	width: number
	clientWidth: number
	scrollWidth: number
	fits: boolean
	buttonWidth: number
	pageOverflow: number
}> {
	const host = input.closest('[data-vn-password]')
	const button = host?.querySelector<HTMLElement>('button[command="--reveal"]') ?? null
	const root = input.ownerDocument.documentElement
	const view = input.ownerDocument.defaultView
	return Object.freeze({
		width: Math.round(input.getBoundingClientRect().width),
		clientWidth: input.clientWidth,
		scrollWidth: input.scrollWidth,
		fits: input.scrollWidth <= input.clientWidth + 1,
		buttonWidth: button === null ? 0 : Math.round(button.getBoundingClientRect().width),
		pageOverflow: root.scrollWidth - (view?.innerWidth ?? root.clientWidth),
	})
}

const CONFIRM_VARIANTS: Readonly<Record<string, string>> = Object.freeze({
	fill: 'btn btn-primary',
	outline: 'btn btn-outline-primary',
	body: 'btn btn-body',
	link: 'btn btn-link',
	danger: 'btn btn-danger',
	'outline-danger': 'btn btn-outline-danger',
	plain: 'btn',
	unknown: 'btn btn-custom',
	bare: 'btn-body',
})

/**
 * Drives one `confirm.md` Kept paint subject and observes the button's armed and restored classes.
 * @param subject - Matrix subject with `kept`, `variant`, `edited`, and `ending`.
 * @returns The observed `armed-paint` and `after-paint` outcomes.
 * @example
 * await driveConfirmPaint({ kept: 'option', variant: 'body', edited: false, ending: 'escape' })
 */
export async function driveConfirmPaint(
	subject: Readonly<Record<string, unknown>>,
): Promise<Readonly<Record<string, string>>> {
	const classes = requireValue(CONFIRM_VARIANTS[String(subject.variant)])
	const kept = subject.kept
	const cause = String(subject.ending)
	const edited = subject.edited === true
	const root = render(
		`<button type="button" class="${classes}"${kept === 'markup' ? ' data-vn-confirm-kept' : ''}>Remove</button><input aria-label="Elsewhere">`,
	)
	const button = requireValue(root.querySelector('button'))
	const input = requireValue(root.querySelector('input'))
	const confirm = createVeneerConfirm(button, {
		...(kept === 'option' ? { kept: true } : {}),
		duration: cause === 'elapse' ? 20 : 0,
	})
	try {
		button.click()
		const armedPaint =
			button.className === classes
				? 'untouched'
				: !button.classList.contains('btn-danger')
					? 'other'
					: subject.variant === 'plain' ||
						  (subject.variant === 'unknown' && button.classList.contains('btn-custom'))
						? 'added'
						: 'traded'
		if (edited) {
			if (button.classList.contains('btn-danger'))
				button.classList.replace('btn-danger', 'btn-success')
			else button.classList.add('btn-success')
		}
		const editedClasses = button.className
		if (cause === 'press') button.click()
		else if (cause === 'elapse') await waitForDelay(40)
		else if (cause === 'leave') input.focus()
		else if (cause === 'escape')
			button.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
		else confirm.destroy()
		const afterPaint =
			armedPaint === 'untouched'
				? button.className === (edited ? editedClasses : classes)
					? 'untouched'
					: 'other'
				: edited
					? button.className === editedClasses
						? 'page'
						: 'other'
					: button.className === classes
						? 'resting'
						: 'other'
		return Object.freeze({ 'armed-paint': armedPaint, 'after-paint': afterPaint })
	} finally {
		confirm.destroy()
		root.remove()
	}
}

/**
 * Drives one `confirm.md` Kept output subject and observes output text and `data-vn-tone` across arm and disarm.
 * @param subject - Matrix subject with `kept`, `output`, `toned`, `wording`, `written`, and `ending`.
 * @returns The observed `output-armed`, `tone-armed`, `output-after`, and `tone-after` outcomes.
 * @example
 * await driveConfirmOutput({ kept: true, output: 'one', toned: 'ancestor', wording: 'sentence', written: false, ending: 'press' })
 */
export async function driveConfirmOutput(
	subject: Readonly<Record<string, unknown>>,
): Promise<Readonly<Record<string, string>>> {
	const kept = subject.kept
	const target = String(subject.output)
	const toned = subject.toned
	const mode = String(subject.wording)
	const written = subject.written === true
	const cause = String(subject.ending)
	const restText = 'Resting status.'
	const armedText = 'Press again to confirm.'
	const pageText = 'Page update.'
	const toneAttr = toned === 'self' ? ' data-vn-tone="secondary"' : ''
	const wrapOpen = toned === 'ancestor' ? '<div data-vn-tone="secondary">' : ''
	const wrapClose = toned === 'ancestor' ? '</div>' : ''
	const outputsMarkup =
		target === 'absent'
			? ''
			: target === 'one'
				? `${wrapOpen}<output for="confirm-main"${toneAttr}>${restText}</output>${wrapClose}`
				: target === 'several'
					? `${wrapOpen}<output for="confirm-main"${toneAttr}>${restText}</output>${wrapClose}${wrapOpen}<output for="confirm-main"${toneAttr}>${restText}</output>${wrapClose}`
					: `${wrapOpen}<output for="confirm-peer confirm-main"${toneAttr}>${restText}</output>${wrapClose}`
	const peerMarkup =
		target === 'shared-click'
			? '<button id="confirm-peer" type="button" class="btn btn-body">First</button>'
			: ''
	const root = render(
		`${peerMarkup}<button id="confirm-main" type="button" class="btn btn-body"${kept === 'markup' ? ' data-vn-confirm-kept' : ''}>Remove</button><input aria-label="Elsewhere">${outputsMarkup}`,
	)
	const main = requireValue(root.querySelector<HTMLButtonElement>('#confirm-main'))
	const peer = root.querySelector<HTMLButtonElement>('#confirm-peer')
	const input = requireValue(root.querySelector('input'))
	const outputs = [...root.querySelectorAll<HTMLOutputElement>('output')]
	const tones = [...root.querySelectorAll<HTMLElement>('[data-vn-tone]')]
	const errors = createRecorder<readonly [ErrorEvent]>()
	const stopErrors = recordWindowErrors(window, errors.handler)
	const pressSeen: string[] = []
	main.addEventListener('click', () => {
		for (const output of outputs) pressSeen.push(output.textContent)
	})
	const peerConfirm =
		peer === null
			? undefined
			: createVeneerConfirm(peer, { kept: true, duration: 0, describe: () => 'Peer armed.' })
	const confirm =
		mode === 'absent'
			? createVeneerConfirm(main, {
					...(kept === 'option' ? { kept: true } : {}),
					duration: cause === 'elapse' ? 20 : 0,
				})
			: createVeneerConfirm(main, {
					...(kept === 'option' ? { kept: true } : {}),
					duration: cause === 'elapse' ? 20 : 0,
					describe: () => {
						if (mode === 'throws') throw new Error('describe failed')
						return mode === 'empty' ? '' : armedText
					},
				})
	try {
		if (peer !== null) peer.click()
		main.click()
		const expectedIdleText = peerConfirm?.armed ? 'Peer armed.' : restText
		const expectedIdleTone = peerConfirm?.armed && toned !== 'off' ? 'warning' : 'secondary'
		const outputArmed =
			outputs.length > 0 && outputs.every((output) => output.textContent === armedText)
				? 'sentence'
				: outputs.every((output) => output.textContent === expectedIdleText)
					? 'untouched'
					: 'other'
		const toneArmed =
			tones.length > 0 &&
			tones.every((carrier) => carrier.getAttribute('data-vn-tone') === 'warning') &&
			!(peerConfirm?.armed && mode === 'throws')
				? 'warning'
				: tones.every((carrier) => carrier.getAttribute('data-vn-tone') === expectedIdleTone)
					? 'untouched'
					: 'other'
		if (written) {
			for (const output of outputs) output.textContent = pageText
			for (const carrier of tones) carrier.setAttribute('data-vn-tone', 'success')
		}
		if (cause === 'press') main.click()
		else if (cause === 'elapse') await waitForDelay(40)
		else if (cause === 'leave') input.focus()
		else if (cause === 'escape')
			main.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
		else confirm.destroy()
		const idleAfterText = peerConfirm?.armed ? 'Peer armed.' : restText
		const idleAfterTone = peerConfirm?.armed && toned !== 'off' ? 'warning' : 'secondary'
		const outputAfter =
			outputArmed === 'untouched'
				? outputs.every((output) => output.textContent === (written ? pageText : idleAfterText))
					? 'untouched'
					: 'other'
				: written
					? outputs.every((output) => output.textContent === pageText)
						? 'page'
						: 'other'
					: outputs.every((output) => output.textContent === restText) &&
						  (cause !== 'press' || pressSeen.every((text) => text === restText))
						? 'resting'
						: 'other'
		const toneAfter =
			toneArmed === 'untouched'
				? tones.every(
						(carrier) =>
							carrier.getAttribute('data-vn-tone') === (written ? 'success' : idleAfterTone),
					)
					? 'untouched'
					: 'other'
				: written
					? tones.every((carrier) => carrier.getAttribute('data-vn-tone') === 'success')
						? 'page'
						: 'other'
					: tones.every((carrier) => carrier.getAttribute('data-vn-tone') === 'secondary')
						? 'resting'
						: 'other'
		return Object.freeze({
			'output-armed': outputArmed,
			'tone-armed': toneArmed,
			'output-after': outputAfter,
			'tone-after': toneAfter,
		})
	} finally {
		stopErrors()
		confirm.destroy()
		peerConfirm?.destroy()
		root.remove()
	}
}

/**
 * Drives one `confirm.md` Guarded close subject across modals, offcanvas drawers, nested modals, and responsive resize.
 * @param subject - Matrix subject with `guarded`, `surface`, `route`, `host`, and `verdict`.
 * @returns The observed `closes` and `host-after` outcomes.
 * @example
 * await driveConfirmGuard({ guarded: 'option', surface: 'modal', route: 'escape', host: 'resting', verdict: 'accepts' })
 */
export async function driveConfirmGuard(
	subject: Readonly<Record<string, unknown>>,
): Promise<Readonly<Record<string, string>>> {
	const guarded = subject.guarded
	const surface = String(subject.surface)
	const route = String(subject.route)
	const host = String(subject.host)
	const verdict = String(subject.verdict)
	const responsive = surface === 'responsive-drawer' || surface === 'responsive-inline'
	const isModal = surface === 'modal' || surface === 'nested-modal'
	const dismiss = isModal ? 'modal' : 'offcanvas'
	const surfaceClass = isModal
		? 'modal'
		: responsive
			? 'offcanvas-lg offcanvas-start'
			: 'offcanvas offcanvas-end'
	const targetAttr = responsive ? ' data-bs-target="#guard-surface"' : ''
	const nestedMarkup =
		surface === 'nested-modal'
			? '<div id="guard-nested" class="modal" tabindex="-1"><div class="modal-dialog"><div class="modal-content"><button type="button" data-bs-dismiss="modal">Inner</button></div></div></div>'
			: ''
	const root = render(
		`<div id="guard-surface" class="${surfaceClass}" tabindex="-1"><div class="modal-dialog"><div class="modal-content"><button type="button" class="btn-close" data-bs-dismiss="${dismiss}"${targetAttr} aria-label="Close"></button><input aria-label="Field"><button id="guard-host" type="button" class="btn btn-body" data-bs-dismiss="${dismiss}"${targetAttr}${guarded === 'markup' ? ' data-vn-confirm-guarded' : ''}>Cancel</button>${nestedMarkup}</div></div></div>`,
	)
	const adopted = responsive ? adoptSheet(floaterBootstrapSheet) : undefined
	const initialWidth = innerWidth
	const errors = createRecorder<readonly [ErrorEvent]>()
	const stopErrors = recordWindowErrors(window, errors.handler)
	const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
	const surfaceElement = requireValue(root.querySelector<HTMLElement>('#guard-surface'))
	const button = requireValue(root.querySelector<HTMLButtonElement>('#guard-host'))
	const other = requireValue(root.querySelector<HTMLButtonElement>('.btn-close'))
	const field = requireValue(root.querySelector<HTMLInputElement>('input'))
	const nestedElement = root.querySelector<HTMLElement>('#guard-nested')
	const overlay = isModal
		? createBootstrapModal(surfaceElement, {
				backdrop: route === 'static-backdrop' ? 'static' : true,
				focus: false,
			})
		: createBootstrapOffcanvas(surfaceElement, {
				backdrop: route === 'static-backdrop' ? 'static' : true,
				scroll: true,
			})
	const nested =
		nestedElement === null ? undefined : createBootstrapModal(nestedElement, { focus: false })
	const state = { verdict: 'accepts' }
	const confirm = createVeneerConfirm(button, {
		kept: true,
		duration: 0,
		...(guarded === 'option' ? { guarded: true } : {}),
		when: () => {
			if (state.verdict === 'throws') throw new Error('when failed')
			return state.verdict !== 'declines'
		},
	})
	try {
		if (responsive) await resizeWindow(800)
		overlay.show()
		await waitForCondition('the guarded surface rests shown', () => overlay.phase === 'shown')
		if (nested !== undefined) {
			nested.show()
			await waitForCondition('the nested modal rests shown', () => nested.phase === 'shown')
		}
		if (host === 'armed') button.click()
		else if (host === 'disabled') button.disabled = true
		else if (host === 'inert') button.inert = true
		else if (host === 'hidden') button.hidden = true
		else if (host === 'destroyed') confirm.destroy()
		state.verdict = verdict
		if (surface === 'nested-modal' && nested !== undefined) {
			nested.hide()
			await waitForCondition('the nested modal settles', () => nested.phase !== 'hiding')
		} else if (route === 'resize') {
			await resizeWindow(1200)
			window.dispatchEvent(new Event('resize'))
			await waitForCondition('the responsive offcanvas settles', () => overlay.phase !== 'hiding')
		} else if (route === 'escape') {
			if (host !== 'armed') field.focus()
			const target = host === 'armed' ? button : field
			target.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
		} else if (route === 'backdrop' || route === 'static-backdrop') {
			if (isModal) {
				surfaceElement.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
				surfaceElement.dispatchEvent(new MouseEvent('click', { bubbles: true }))
			} else {
				overlay.backdrop.element?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
			}
		} else if (route === 'other') {
			other.click()
		} else {
			overlay.hide()
		}
		const targetOverlay = surface === 'nested-modal' && nested !== undefined ? nested : overlay
		const closes = targetOverlay.isShown() ? 'no' : 'yes'
		const hostAfter = confirm.destroyed ? 'destroyed' : confirm.armed ? 'armed' : 'resting'
		return Object.freeze({ closes, 'host-after': hostAfter })
	} finally {
		stopErrors()
		confirm.destroy()
		nested?.dispose()
		overlay.dispose()
		scope.destroy()
		root.remove()
		adopted?.release()
		if (responsive) await resizeWindow(initialWidth)
	}
}

/**
 * Drives one `confirm.md` Guarded host press subject on a modal or an offcanvas across click, `button.click()`, Enter, Space, and double click.
 * @param subject - Matrix subject with `from`, `surface`, `press-kind`, `peers`, and `verdict`.
 * @returns The observed `press-closes` and `press-host` outcomes.
 * @example
 * await driveConfirmPress({ from: 'armed', surface: 'modal', 'press-kind': 'script', peers: 'two', verdict: 'accepts' })
 */
export async function driveConfirmPress(
	subject: Readonly<Record<string, unknown>>,
): Promise<Readonly<Record<string, string>>> {
	const from = String(subject.from)
	const surface = String(subject.surface)
	const press = String(subject['press-kind'])
	const peers = String(subject.peers)
	const verdict = String(subject.verdict)
	const surfaceClass = surface === 'modal' ? 'modal' : 'offcanvas offcanvas-end'
	const peerMarkup =
		peers === 'two'
			? `<button id="guard-peer" type="button" class="btn btn-body" data-bs-dismiss="${surface}">Discard</button>`
			: ''
	const root = render(
		`<div id="guard-press-surface" class="${surfaceClass}" tabindex="-1"><div class="modal-dialog"><div class="modal-content"><button id="guard-primary" type="button" class="btn btn-body" data-bs-dismiss="${surface}">Cancel</button>${peerMarkup}</div></div></div>`,
	)
	const errors = createRecorder<readonly [ErrorEvent]>()
	const stopErrors = recordWindowErrors(window, errors.handler)
	const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
	const surfaceElement = requireValue(root.querySelector<HTMLElement>('#guard-press-surface'))
	const primary = requireValue(root.querySelector<HTMLButtonElement>('#guard-primary'))
	const peer = root.querySelector<HTMLButtonElement>('#guard-peer')
	const overlay =
		surface === 'modal'
			? createBootstrapModal(surfaceElement, { focus: false })
			: createBootstrapOffcanvas(surfaceElement, { scroll: true })
	const state = { verdict: 'accepts' }
	const confirm = createVeneerConfirm(primary, {
		kept: true,
		guarded: true,
		duration: 0,
		when: () => {
			if (state.verdict === 'throws') throw new Error('when failed')
			return state.verdict !== 'declines'
		},
	})
	const peerConfirm =
		peer === null
			? undefined
			: createVeneerConfirm(peer, {
					kept: true,
					guarded: true,
					duration: 0,
					when: () => {
						if (state.verdict === 'throws') throw new Error('when failed')
						return state.verdict !== 'declines'
					},
				})
	try {
		overlay.show()
		await waitForCondition('the pressed surface rests shown', () => overlay.phase === 'shown')
		if (from === 'armed') primary.click()
		state.verdict = verdict
		if (press === 'click') await userEvent.click(primary)
		else if (press === 'script') primary.click()
		else if (press === 'enter') {
			primary.focus()
			await userEvent.keyboard('{Enter}')
		} else if (press === 'space') {
			primary.focus()
			await userEvent.keyboard(' ')
		} else {
			primary.dispatchEvent(
				new PointerEvent('click', { bubbles: true, cancelable: true, composed: true, detail: 2 }),
			)
		}
		return Object.freeze({
			'press-closes': overlay.isShown() ? 'no' : 'yes',
			'press-host': confirm.armed ? 'armed' : 'resting',
		})
	} finally {
		stopErrors()
		confirm.destroy()
		peerConfirm?.destroy()
		overlay.dispose()
		scope.destroy()
		root.remove()
		await parkPointer()
	}
}

/** Configures a remote token-field fixture for the `Sources` rows of `tagger.md`. */
export interface RemoteTaggerFixtureOptions {
	readonly strict?: boolean
	readonly min?: number
	readonly debounce?: number
	readonly filter?: boolean
	readonly held?: ReadonlyArray<readonly [value: string, label: string]>
	readonly rows?: ReadonlyArray<'short' | 'slow' | 'failed'>
}

/**
 * Renders a token-field host inside a form for the `Sources` rows of `tagger.md`.
 * @param options - Optional strict, minimum length, debounce, remote filter, initial tokens, and state rows.
 * @returns The attached form root and its live token-field parts.
 */
export function renderRemoteTaggerFixture(options: RemoteTaggerFixtureOptions = {}) {
	const attrs = [
		'data-vn-tagger',
		...(options.filter === false ? [] : ['data-vn-filter="none"']),
		...(options.strict ? ['data-vn-strict'] : []),
		...(options.min === undefined ? [] : [`data-vn-min="${options.min}"`]),
		...(options.debounce === undefined ? [] : [`data-vn-debounce="${options.debounce}"`]),
	].join(' ')
	const selected = (options.held ?? [])
		.map(([value, label]) => `<option value="${value}" selected>${label}</option>`)
		.join('')
	const rows = new Set(options.rows ?? ['slow', 'failed'])
	const shortMarkup = rows.has('short')
		? '<p class="dropdown-item-text mb-0" data-vn-short>Type 2 letters to search.</p>'
		: ''
	const slowMarkup = rows.has('slow')
		? '<p class="dropdown-item-text mb-0" data-vn-slow>Searching carriers…</p>'
		: ''
	const failedMarkup = rows.has('failed')
		? '<div class="dropdown-item-text" data-vn-failed><span>The search failed.</span><button type="button" class="btn btn-body" data-test-retry>Retry</button></div>'
		: ''
	const wrapper = render(
		`<form><label for="remote-carriers">Carriers</label><div ${attrs}><select class="form-select" id="remote-carriers" name="carriers" multiple autocomplete="off">${selected}</select><div class="form-control tags"><ul data-vn-tokens aria-label="Carriers"></ul><input class="tags-input" type="text" autocomplete="off" autocorrect="off"></div><div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Carriers"></div>${shortMarkup}${slowMarkup}<p class="dropdown-item-text mb-0" data-vn-empty>No matching carriers left</p>${failedMarkup}</div></div></form>`,
	)
	const root = requireValue(wrapper.querySelector('form'))
	document.body.append(root)
	wrapper.remove()
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-tagger]'))
	const control = requireValue(host.querySelector('select'))
	const input = requireValue(host.querySelector<HTMLInputElement>('.tags-input'))
	const frame = requireValue(host.querySelector<HTMLElement>('[popover]'))
	const listbox = requireValue(frame.querySelector<HTMLElement>('[role="listbox"]'))
	const empty = requireValue(frame.querySelector<HTMLElement>('[data-vn-empty]'))
	const short = frame.querySelector<HTMLElement>('[data-vn-short]') ?? undefined
	const slow = frame.querySelector<HTMLElement>('[data-vn-slow]') ?? undefined
	const failed = frame.querySelector<HTMLElement>('[data-vn-failed]') ?? undefined
	const retry = frame.querySelector<HTMLButtonElement>('[data-test-retry]') ?? undefined
	return Object.freeze({
		root,
		host,
		control,
		input,
		frame,
		listbox,
		empty,
		short,
		slow,
		failed,
		retry,
	})
}

/**
 * Builds one listbox option element for a remote token-field source answer.
 * @param value - Submitted option value.
 * @param label - Displayed option label.
 * @returns A detached `[role="option"]` element carrying `data-vn-value`.
 */
export function buildRemoteOption(value: string, label: string): HTMLDivElement {
	const option = document.createElement('div')
	option.setAttribute('role', 'option')
	option.className = 'dropdown-item'
	option.setAttribute('data-vn-value', value)
	option.textContent = label
	return option
}

/** Configures a mounted Yard page harness with optional sample overrides. */
export interface YardHarnessOptions {
	/** Optional dock overrides passed to `Yard`. */
	readonly docks?: YardOptions['docks']
	/** Optional queue overrides passed to `Yard`. */
	readonly queue?: YardOptions['queue']
}

/** Holds a mounted Yard page stage, its controller, and its teardown. */
export interface YardHarness {
	readonly stage: HTMLElement
	readonly yard: Yard
	readonly destroy: () => void
}

/**
 * Grants screen-wake-lock permission to the current origin through CDP.
 * @returns Completion after the browser updates permissions.
 */
export async function grantWakePermission(): Promise<void> {
	const browserContextId = readCDPField(await sendProtocol('Target.getTargetInfo'), [
		'targetInfo',
		'browserContextId',
	])
	await sendProtocol('Browser.grantPermissions', {
		permissions: ['wakeLockScreen'],
		origin: location.origin,
		browserContextId,
	})
}

/**
 * Denies screen-wake-lock permission for the current origin through CDP.
 * @returns Completion after the browser updates permissions.
 */
export async function denyWakePermission(): Promise<void> {
	const browserContextId = readCDPField(await sendProtocol('Target.getTargetInfo'), [
		'targetInfo',
		'browserContextId',
	])
	await sendProtocol('Browser.setPermission', {
		permission: { name: 'screen-wake-lock' },
		setting: 'denied',
		origin: location.origin,
		browserContextId,
	})
}

/**
 * Resets origin permissions granted or denied during screen-wake proofs.
 * @returns Completion after the browser resets permissions.
 */
export async function resetWakePermission(): Promise<void> {
	const browserContextId = readCDPField(await sendProtocol('Target.getTargetInfo'), [
		'targetInfo',
		'browserContextId',
	])
	await sendProtocol('Browser.resetPermissions', { browserContextId })
}

/**
 * Releases every live `WakeLockSentinel` in the host's realm through CDP, as the platform does when
 * a page hides.
 * @param host - Connected element inside the realm whose sentinels are released.
 * @returns Number of live sentinels released.
 * @throws An `Error` when CDP returns no sentinel object references.
 */
export async function releaseWakeSentinels(host: HTMLElement): Promise<number> {
	const objectGroup = crypto.randomUUID()
	try {
		const resolved = await sendProtocol('DOM.resolveNode', {
			nodeId: await readProtocolNode(host),
			objectGroup,
		})
		const hostId = readCDPField(resolved, ['object', 'objectId'])
		if (typeof hostId !== 'string') throw new Error('Missing wake host object')
		const prototype = await sendProtocol('Runtime.callFunctionOn', {
			objectId: hostId,
			objectGroup,
			functionDeclaration:
				'function () { return this.ownerDocument.defaultView.WakeLockSentinel.prototype }',
		})
		const prototypeObjectId = readCDPField(prototype, ['result', 'objectId'])
		if (typeof prototypeObjectId !== 'string') throw new Error('Missing wake sentinel prototype')
		const sentinels = await sendProtocol('Runtime.queryObjects', {
			prototypeObjectId,
			objectGroup,
		})
		const objectId = readCDPField(sentinels, ['objects', 'objectId'])
		if (typeof objectId !== 'string') throw new Error('Missing wake sentinel references')
		const released = await sendProtocol('Runtime.callFunctionOn', {
			objectId,
			functionDeclaration:
				'async function () { const live = this.filter(sentinel => !sentinel.released); await Promise.all(live.map(sentinel => sentinel.release())); return live.length }',
			awaitPromise: true,
			returnByValue: true,
		})
		const count = readCDPField(released, ['result', 'value'])
		return typeof count === 'number' ? count : 0
	} finally {
		await sendProtocol('Runtime.releaseObjectGroup', { objectGroup })
	}
}

/**
 * Mounts the Yard page stage with published stylesheets, Veneer plugins, and real browser time.
 * @param options - Optional dock and queue fixtures.
 * @returns Mounted Yard stage, controller, and teardown.
 */
export async function mountYardStage(options: YardHarnessOptions = {}): Promise<YardHarness> {
	const { PAGE_SECTIONS, Yard: YardController, createPage } = await import('@app/browser')
	const metadata = requireValue(PAGE_SECTIONS.find((section) => section.id === 'yard'))
	const adopted = adoptSheet(floaterBootstrapSheet + floaterStylesSheet)
	const wrapper = document.createElement('div')
	wrapper.className =
		'container-xxl px-3 px-lg-4 py-4 contrast-check contrast-outline contrast-field contrast-disabled contrast-progress'
	const stage = createPage(document, metadata)
	wrapper.append(stage)
	document.body.append(wrapper)
	const yard = new YardController(document, stage, {
		...(options.docks === undefined ? {} : { docks: options.docks }),
		...(options.queue === undefined ? {} : { queue: options.queue }),
	})
	const scope = createVeneer(stage, {
		plugins: [...createBootstrapPlugins(), createVeneerWakePlugin()],
	})
	return Object.freeze({
		stage,
		yard,
		destroy: () => {
			scope.destroy()
			yard.destroy()
			wrapper.remove()
			adopted.release()
		},
	})
}

/**
 * Lists the `Dock N` labels of every dock row whose `Late` badge is visible.
 * @param root - Stage or document holding the dock list.
 * @returns Dock labels in board order.
 */
export function readYardLateRows(root: ParentNode): readonly string[] {
	return [...root.querySelectorAll<HTMLElement>('[data-yard-dock]')]
		.filter((row) => {
			const badge = row.querySelector<HTMLElement>('[data-yard-late]')
			return badge !== null && !badge.hidden
		})
		.map((row) => row.querySelector('[data-yard-dock-label]')?.textContent?.trim() ?? '')
}

/**
 * Lists the `Dock N` labels of every free dock row.
 * @param root - Stage or document holding the dock list.
 * @returns Free dock labels in board order.
 */
export function readYardFreeRows(root: ParentNode): readonly string[] {
	return [...root.querySelectorAll<HTMLElement>('[data-yard-dock]')]
		.filter((row) => row.querySelector('[data-yard-depart]') === null)
		.map((row) => row.querySelector('[data-yard-dock-label]')?.textContent?.trim() ?? '')
}

/**
 * Reads the two-group layout of a taken dock row: dock and plate stay together, second group sits
 * below, button stands at the top end, and no descendant spills past the row edge.
 * @param row - Taken dock list item.
 * @returns Geometry summary for the taken dock row.
 */
export function readYardRowFit(row: Element): Readonly<{
	plateBelow: boolean
	slotBelow: boolean
	buttonTop: boolean
	apart: boolean
	fits: boolean
}> {
	const box = row.getBoundingClientRect()
	const label = requireValue(row.querySelector('[data-yard-dock-label]')).getBoundingClientRect()
	const plate = requireValue(row.querySelector('[data-yard-plate]')).getBoundingClientRect()
	const slot = requireValue(row.querySelector('[data-yard-slot]')).getBoundingClientRect()
	const button = requireValue(row.querySelector('[data-yard-depart]')).getBoundingClientRect()
	const plateBelow = plate.top >= label.bottom - 1
	const slotBelow = slot.top >= label.bottom - 1
	const apart = [label, plate, slot].every((text) => text.right <= button.left)
	const buttonTop = Math.abs(label.top - button.top) < 12 && button.right <= box.right + 1
	const fits = [...row.querySelectorAll('*')].every(
		(child) => child.getBoundingClientRect().right <= box.right + 1,
	)
	return Object.freeze({ plateBelow, slotBelow, buttonTop, apart, fits })
}

/**
 * Reads whether a free dock matches a taken dock's label size and places `Free` beside the dock name.
 * @param takenRow - Taken dock list item.
 * @param freeRow - Free dock list item.
 * @returns Parity and placement summary for the free dock row.
 */
export function readYardFreeFit(
	takenRow: Element,
	freeRow: Element,
): Readonly<{ sameLabelSize: boolean; freeBesideLabel: boolean }> {
	const takenLabel = requireValue(takenRow.querySelector('[data-yard-dock-label]'))
	const freeLabel = requireValue(freeRow.querySelector('[data-yard-dock-label]'))
	const freeWord = requireValue(freeLabel.nextElementSibling)
	const sameLabelSize = readStyle(takenLabel, 'font-size') === readStyle(freeLabel, 'font-size')
	const gap = freeWord.getBoundingClientRect().left - freeLabel.getBoundingClientRect().right
	const freeBesideLabel =
		freeWord.textContent?.trim() === 'Free' &&
		gap >= 0 &&
		gap < 24 &&
		Math.abs(freeWord.getBoundingClientRect().top - freeLabel.getBoundingClientRect().top) < 8
	return Object.freeze({ sameLabelSize, freeBesideLabel })
}

/**
 * Formats an epoch deadline in the same locale and Helsinki zone that `VeneerClock` uses on the stage.
 * @param stage - Yard stage containing `[data-vn-clock]`.
 * @param instant - Epoch timestamp in milliseconds.
 * @returns The expected `Slot ...` label text.
 */
export function formatYardSlot(stage: ParentNode, instant: number): string {
	const clock = requireValue(stage.querySelector('[data-vn-clock]'))
	const language =
		clock.closest('[lang]')?.getAttribute('lang') ||
		(clock.ownerDocument.defaultView ?? window).navigator.language
	return `Slot ${new Intl.DateTimeFormat(language, {
		hour: '2-digit',
		minute: '2-digit',
		timeZone: 'Europe/Helsinki',
	}).format(instant)}`
}

/**
 * Renders a real square image through canvas and wraps the encoded bytes in a `File`.
 * @param type - Encoded MIME type (`image/png`, `image/jpeg`, or `image/webp`).
 * @param name - File name carried by the returned `File`.
 * @param side - Length of each edge in pixels. Default: `8`.
 * @returns Real decodable image file of the requested format.
 * @throws An `Error` when the canvas fails to produce a blob.
 */
export async function createImageFile(
	type: 'image/png' | 'image/jpeg' | 'image/webp',
	name: string,
	side = 8,
): Promise<File> {
	const canvas = document.createElement('canvas')
	canvas.width = side
	canvas.height = side
	const context = canvas.getContext('2d')
	if (context !== null) {
		context.fillStyle = '#2563eb'
		context.fillRect(0, 0, side, side)
	}
	const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type))
	if (blob === null) throw new Error(`Could not encode ${type}`)
	return new File([blob], name, { type })
}

/**
 * Dispatches real `dragenter`, `dragover`, and `drop` events carrying the given files on a target.
 * @param target - Drop zone element receiving the file drop.
 * @param files - Files added to the `DataTransfer` payload.
 */
export function dispatchFileDrop(target: HTMLElement, files: readonly File[]): void {
	const transfer = new DataTransfer()
	for (const file of files) transfer.items.add(file)
	for (const kind of ['dragenter', 'dragover', 'drop'] as const)
		target.dispatchEvent(
			new DragEvent(kind, {
				bubbles: true,
				cancelable: true,
				dataTransfer: transfer,
			}),
		)
}

/**
 * Dispatches a real `ClipboardEvent` paste carrying the given files on a target element.
 * @param target - Element receiving the paste event.
 * @param files - Files added to the clipboard `DataTransfer` payload.
 */
export function dispatchFilePaste(target: HTMLElement, files: readonly File[]): void {
	const transfer = new DataTransfer()
	for (const file of files) transfer.items.add(file)
	target.dispatchEvent(
		new ClipboardEvent('paste', {
			bubbles: true,
			cancelable: true,
			clipboardData: transfer,
		}),
	)
}

/**
 * Reports whether a blob object URL has been revoked by probing it with a real `fetch`.
 * @param url - `blob:` object URL to check.
 * @returns True when fetching the URL rejects; false when the blob is still readable.
 */
export async function isObjectURLRevoked(url: string): Promise<boolean> {
	try {
		const response = await fetch(url)
		return !response.ok
	} catch {
		return true
	}
}

/**
 * Measures one API key list row to verify its text block stays clear of Revoke and inside the row.
 * @param row - API key `li.list-group-item` element.
 * @returns Geometry flags for button containment, separation, child fit, and horizontal scroll.
 */
export function readKeyRowFit(row: Element): Readonly<{
	buttonInside: boolean
	apart: boolean
	fits: boolean
	horizontal: boolean
}> {
	const box = row.getBoundingClientRect()
	const name = requireValue(row.querySelector('[data-key-name]')).getBoundingClientRect()
	const mask = requireValue(row.querySelector('[data-key-mask]')).getBoundingClientRect()
	const dates = requireValue(row.querySelector('[data-key-dates]')).getBoundingClientRect()
	const button = requireValue(row.querySelector('[data-key-revoke]')).getBoundingClientRect()
	const buttonInside = button.left >= box.left - 1 && button.right <= box.right + 1
	const apart = [name, mask, dates].every((part) => part.right <= button.left + 1)
	const fits = [...row.querySelectorAll('*')].every(
		(child) => child.getBoundingClientRect().right <= box.right + 1,
	)
	const horizontal = row.scrollWidth <= row.clientWidth + 1
	return Object.freeze({ buttonInside, apart, fits, horizontal })
}

/** Holds mounted Settings workspace markup for standalone `Portrait` and `Keychain` proofs. */
export interface WorkspaceCardHarness {
	readonly host: HTMLElement
	readonly portraitHost: HTMLElement
	readonly keysHost: HTMLElement
	readonly keyModal: HTMLElement
	readonly destroy: () => void
}

/**
 * Mounts the Settings HTML template with stylesheets, icons, and modal/copier plugins for isolated
 * `Portrait` and `Keychain` controller tests.
 * @returns Mounted host regions and teardown function.
 */
export async function mountWorkspaceCard(): Promise<WorkspaceCardHarness> {
	const [{ default: template }, { createIcon }, { createVeneerCopierPlugin }] = await Promise.all([
		import('../app/browser/sections/settings.html?raw'),
		import('../app/browser/factories.js'),
		import('../src/browser/index.js'),
	])
	const adopted = adoptSheet(floaterBootstrapSheet + floaterStylesSheet)
	const host = document.createElement('div')
	host.className = 'container-xxl px-3 px-lg-4 py-4'
	host.innerHTML = template
	for (const icon of host.querySelectorAll<HTMLElement>('[data-workbench-icon]'))
		icon.replaceWith(createIcon(document, icon.dataset.workbenchIcon ?? ''))
	document.body.append(host)
	const scope = createVeneer(host, {
		plugins: [createBootstrapModalPlugin(), createVeneerCopierPlugin()],
	})
	const portraitHost = requireValue(host.querySelector<HTMLElement>('[data-portrait]'))
	const keysHost = requireValue(host.querySelector<HTMLElement>('[data-keychain]'))
	const keyModal = requireValue(host.querySelector<HTMLElement>('[data-key-modal]'))
	return Object.freeze({
		host,
		portraitHost,
		keysHost,
		keyModal,
		destroy: () => {
			scope.destroy()
			host.remove()
			adopted.release()
		},
	})
}

/** Names the answer category a question takes in `inputs.md`. */
export type FieldAnswer =
	| 'text'
	| 'email'
	| 'emails'
	| 'phone'
	| 'url'
	| 'search'
	| 'digits'
	| 'code'
	| 'prose'
	| 'formatted'
	| 'secret'
	| 'number'
	| 'date'
	| 'time'
	| 'datetime'
	| 'color'
	| 'files'
	| 'flag'
	| 'choice'

/** Declares the non-markup facts of one showcase field for `inputs.md` and `fields.md`. */
export interface ShowcaseFieldFacts {
	readonly answer: FieldAnswer
	readonly unlisted?: 'stated' | 'free'
	readonly fetched?: true
	readonly place?: 'bar' | 'cell'
	readonly instant?: true
	readonly rough?: true
	readonly paired?: true
	readonly own?: boolean
	readonly account?: true
	readonly fresh?: boolean
	readonly reveal?: true
	readonly marked?: true
	readonly screened?: true
	readonly retained?: false
	readonly mark?: 'star' | 'color'
}

/** Holds the control, attributes, and option measurements read from one mounted showcase field. */
export interface ShowcaseFieldObservation {
	readonly screen: string
	readonly field: string
	readonly label: string
	readonly role: string | undefined
	readonly states: readonly string[]
	readonly control: string
	readonly task: string
	readonly type: string | undefined
	readonly inputmode: string | undefined
	readonly autocomplete: string | undefined
	readonly multiple: boolean
	readonly count: number | undefined
	readonly longest: number | undefined
}

/** Records one ruled field departure accepted by the showcase audit. */
export interface ShowcaseFieldDeparture {
	readonly line: string
	readonly state: 'ruled'
	readonly cause: 'page' | 'fact' | 'matrix'
	readonly reason: string
}

/** Summarizes one showcase field audit against `inputs.md`, `fields.md`, and accepted departures. */
export interface ShowcaseFieldAudit {
	readonly observed: readonly ShowcaseFieldObservation[]
	readonly departures: readonly string[]
	readonly unexpected: readonly string[]
	readonly stale: readonly string[]
	readonly unstated: readonly string[]
	readonly orphan: readonly string[]
}

/** Matches every interactive form-control element scanned on a showcase screen. */
export const SHOWCASE_FIELD_SELECTOR =
	'input, select, textarea, [contenteditable], [role="combobox"]'

/** Lists the HTML Living Standard autofill field name tokens accepted for `autocomplete=token`. */
export const HTML_AUTOFILL_TOKENS: ReadonlySet<string> = new Set([
	'name',
	'honorific-prefix',
	'given-name',
	'additional-name',
	'family-name',
	'honorific-suffix',
	'nickname',
	'username',
	'new-password',
	'current-password',
	'one-time-code',
	'organization-title',
	'organization',
	'street-address',
	'address-line1',
	'address-line2',
	'address-line3',
	'address-level4',
	'address-level3',
	'address-level2',
	'address-level1',
	'country',
	'country-name',
	'postal-code',
	'cc-name',
	'cc-given-name',
	'cc-additional-name',
	'cc-family-name',
	'cc-number',
	'cc-exp',
	'cc-exp-month',
	'cc-exp-year',
	'cc-csc',
	'cc-type',
	'transaction-currency',
	'transaction-amount',
	'language',
	'bday',
	'bday-day',
	'bday-month',
	'bday-year',
	'sex',
	'url',
	'photo',
	'tel',
	'tel-country-code',
	'tel-national',
	'tel-area-code',
	'tel-local',
	'tel-local-prefix',
	'tel-local-suffix',
	'tel-extension',
	'email',
	'impp',
])

const AUTOFILL_SECTIONS = new Set(['billing', 'shipping'])
const AUTOFILL_CONTACTS = new Set(['home', 'work', 'mobile', 'fax', 'pager'])
const BUTTON_INPUT_TYPES = new Set(['submit', 'reset', 'button', 'image'])
const SHOWCASE_INPUTS_MATRIX: Matrix = parseMatrix('inputs', inputsMatrixSource)
const SHOWCASE_FIELDS_MATRIX: Matrix = parseMatrix('fields', fieldsMatrixSource)
const SHOWCASE_INPUTS_DEFAULTS: MatrixSubject = readMatrixDefaults(inputsMatrixSource)
const SHOWCASE_FIELDS_DEFAULTS: MatrixSubject = readMatrixDefaults(fieldsMatrixSource)
const SHOWCASE_SELECTION_OPENS: ReadonlyMap<string, string> = new Map(
	readSkillTables(selectionMatrixSource)
		.flat()
		.flatMap((row): ReadonlyArray<readonly [string, string]> =>
			row.Task !== undefined && row.Open !== undefined ? [[row.Task.trim(), row.Open.trim()]] : [],
		),
)

/**
 * Checks whether an `autocomplete` attribute value names a valid HTML autofill field token.
 * @param value - The raw `autocomplete` attribute value.
 * @returns True if the attribute holds a valid HTML autofill field name token; false otherwise.
 */
export function matchesAutofillToken(value: string | undefined): boolean {
	if (value === undefined) return false
	const tokens = value.trim().toLowerCase().split(/\s+/u).filter(Boolean)
	if (tokens.length === 0) return false
	const tail = tokens.at(-1) === 'webauthn' ? tokens.slice(0, -1) : tokens
	if (tail.length === 0) return false
	const field = tail.at(-1)
	if (field === undefined || !HTML_AUTOFILL_TOKENS.has(field)) return false
	const prefixes = tail.slice(0, -1)
	const afterSection = prefixes[0]?.startsWith('section-') === true ? prefixes.slice(1) : prefixes
	const afterScope =
		afterSection[0] !== undefined && AUTOFILL_SECTIONS.has(afterSection[0])
			? afterSection.slice(1)
			: afterSection
	const afterContact =
		afterScope[0] !== undefined && AUTOFILL_CONTACTS.has(afterScope[0])
			? afterScope.slice(1)
			: afterScope
	return afterContact.length === 0
}

function readAttributeValue(element: Element, name: string): string | undefined {
	const value = element.getAttribute(name)
	return value === null ? undefined : value.trim().toLowerCase()
}

function readUniformAttribute(elements: readonly Element[], name: string): string | undefined {
	const values = [...new Set(elements.map((element) => readAttributeValue(element, name)))]
	if (values.length === 1) return values[0]
	return values.map((value) => value ?? '<absent>').join(', ')
}

function readOptionLength(labels: readonly string[]): number | undefined {
	if (labels.length === 0) return undefined
	return labels.reduce((longest, label) => Math.max(longest, label.length), 0)
}

function readSelectOptions(select: HTMLSelectElement): readonly string[] {
	return [...select.options]
		.filter((option) => !(option.value === '' && (option.disabled || select.required)))
		.map((option) => option.text.trim())
}

function readHostOptionLabels(host: Element): readonly string[] {
	return [...host.querySelectorAll<HTMLElement>('[role="option"]')].map(
		(option) => option.dataset.vnLabel?.trim() || option.textContent.trim(),
	)
}

function readCheckOptionLabel(input: HTMLInputElement): string {
	const wrapper = input.closest('.form-check')
	if (wrapper !== null) return wrapper.textContent.replaceAll(/\s+/gu, ' ').trim()
	return readName(input).trim()
}

function readSwitchFlag(input: HTMLInputElement): boolean {
	return readRole(input) === 'switch' || input.closest('.form-switch') !== null
}

function resolveCalendarHost(element: Element, root: Element): HTMLElement | undefined {
	if (!(element instanceof HTMLInputElement) || element.type !== 'hidden') return undefined
	const candidate = element.previousElementSibling?.matches('[data-vn-calendar]')
		? element.previousElementSibling
		: element.parentElement?.querySelector('[data-vn-calendar]')
	return candidate instanceof HTMLElement && root.contains(candidate) ? candidate : undefined
}

interface RawFieldGroup {
	readonly token: Element | string
	readonly primary: Element
	readonly carrier: Element
	readonly members: readonly Element[]
	readonly label: string
	readonly control: string
	readonly task: string
	readonly multiple: boolean
	readonly count: number | undefined
	readonly longest: number | undefined
	readonly split?: boolean
}

function readCheckboxOrRadioGroup(
	input: HTMLInputElement,
	root: Element,
): RawFieldGroup | undefined {
	if (input.type !== 'radio' && input.type !== 'checkbox') return undefined
	if (
		input.type === 'checkbox' &&
		input.closest('table') !== null &&
		input.closest('td, th') !== null
	) {
		const isSwitch = readSwitchFlag(input)
		return {
			token: input,
			primary: input,
			carrier: input,
			members: [input],
			label: readName(input),
			control: isSwitch ? 'switch' : 'checkbox',
			task: 'Answer yes or no',
			multiple: false,
			count: undefined,
			longest: undefined,
			split: true,
		}
	}
	const scope: ParentNode = input.form !== null && root.contains(input.form) ? input.form : root
	const members =
		input.name === ''
			? [input]
			: [
					...scope.querySelectorAll<HTMLInputElement>(
						`input[type="${input.type}"][name="${CSS.escape(input.name)}"]`,
					),
				]
	const first = requireValue(members[0])
	if (members.length === 1 && input.type === 'checkbox') {
		const isSwitch = readSwitchFlag(input)
		return {
			token: input,
			primary: input,
			carrier: input,
			members,
			label: readName(input),
			control: isSwitch ? 'switch' : 'checkbox',
			task: 'Answer yes or no',
			multiple: false,
			count: undefined,
			longest: undefined,
		}
	}
	const labels = members.map(readCheckOptionLabel)
	const rating = members.some((member) => member.closest('.form-rating') !== null)
	const swatch = members.some((member) => member.closest('.form-swatch') !== null)
	const segmented = members.every((member) => member.classList.contains('btn-check'))
	const inMenu = members.some((member) => member.closest('.dropdown-menu') !== null)
	const switched = input.type === 'checkbox' && members.some(readSwitchFlag)
	const control =
		input.type === 'radio'
			? segmented
				? 'segmented'
				: 'radios'
			: switched
				? 'switches'
				: segmented
					? 'segmented'
					: inMenu
						? 'multiselect'
						: 'checks'
	const task =
		input.type === 'radio'
			? rating
				? 'Take or show a star rating'
				: swatch
					? 'Pick a color from a set'
					: 'Pick one of a few'
			: switched
				? 'Answer yes or no'
				: 'Pick any of a few'
	return {
		token: first,
		primary: first,
		carrier: first,
		members,
		label: readName(first),
		control,
		task,
		multiple: input.type === 'checkbox',
		count: members.length,
		longest: readOptionLength(labels),
	}
}

function readFieldGroup(element: Element, root: Element): RawFieldGroup | undefined {
	if (element.getAttribute('contenteditable') === 'false') return undefined
	if (element instanceof HTMLInputElement && BUTTON_INPUT_TYPES.has(element.type.toLowerCase()))
		return undefined

	const comboboxHost = element.closest('[data-vn-combobox]')
	if (comboboxHost !== null && root.contains(comboboxHost)) {
		const select = comboboxHost.querySelector<HTMLSelectElement>('select')
		const primary =
			comboboxHost.querySelector<HTMLElement>('[role="combobox"], input') ?? comboboxHost
		const options =
			select !== null && select.options.length > 0
				? readSelectOptions(select)
				: readHostOptionLabels(comboboxHost)
		return {
			token: comboboxHost,
			primary,
			carrier: select ?? primary,
			members: [primary],
			label: readName(primary) || (select === null ? '' : readName(select)),
			control: 'combobox',
			task: 'Choose one of a long list',
			multiple: false,
			count: options.length,
			longest: readOptionLength(options),
		}
	}

	const taggerHost = element.closest('[data-vn-tagger]')
	if (taggerHost !== null && root.contains(taggerHost)) {
		const select = taggerHost.querySelector<HTMLSelectElement>('select')
		const primary =
			taggerHost.querySelector<HTMLElement>(
				'.tags-input, [role="combobox"], input:not([type="hidden"])',
			) ?? taggerHost
		const listboxOptions = readHostOptionLabels(taggerHost)
		const options =
			listboxOptions.length > 0 ? listboxOptions : select !== null ? readSelectOptions(select) : []
		return {
			token: taggerHost,
			primary,
			carrier: select ?? primary,
			members: [primary],
			label: readName(primary) || (select === null ? '' : readName(select)),
			control: taggerHost.hasAttribute('data-vn-strict') ? 'multiselect' : 'tags',
			task: 'Pick many values in one field',
			multiple: true,
			count: options.length,
			longest: readOptionLength(options),
		}
	}

	const autocompleteHost = element.closest('[data-vn-autocomplete]')
	if (autocompleteHost !== null && root.contains(autocompleteHost)) {
		const primary = autocompleteHost.querySelector<HTMLElement>('input, textarea') ?? element
		const listId = primary.getAttribute('list')
		const datalist = listId === null ? null : primary.ownerDocument.getElementById(listId)
		const datalistOptions =
			datalist instanceof HTMLDataListElement
				? [...datalist.options].map((option) => (option.label || option.value).trim())
				: []
		const listboxOptions = readHostOptionLabels(autocompleteHost)
		const options = datalistOptions.length > 0 ? datalistOptions : listboxOptions
		return {
			token: autocompleteHost,
			primary,
			carrier: primary,
			members: [primary],
			label: readName(primary),
			control: listId !== null ? 'datalist' : 'autocomplete',
			task: 'Suggest values as the reader types',
			multiple: false,
			count: options.length > 0 ? options.length : undefined,
			longest: readOptionLength(options),
		}
	}

	const editorHost = element.closest('[data-vn-editor]')
	if (editorHost !== null && root.contains(editorHost)) {
		const primary = editorHost.querySelector<HTMLElement>('[data-vn-editor-region]') ?? element
		const control = editorHost.querySelector<HTMLTextAreaElement>('[data-vn-editor-control]')
		return {
			token: editorHost,
			primary,
			carrier: control ?? primary,
			members: [primary],
			label: readName(primary),
			control: 'editor',
			task: 'Write a note with lists, links, and bold words',
			multiple: false,
			count: undefined,
			longest: undefined,
		}
	}

	const intervalHost = element.closest('[data-vn-interval]')
	if (intervalHost !== null && root.contains(intervalHost)) {
		const ranges = [...intervalHost.querySelectorAll<HTMLInputElement>('input[type="range"]')]
		const primary = ranges[0] ?? element
		return {
			token: intervalHost,
			primary,
			carrier: primary,
			members: ranges.length > 0 ? ranges : [primary],
			label: readName(primary),
			control: 'interval',
			task: 'Pick a lowest and a highest number in a span',
			multiple: false,
			count: undefined,
			longest: undefined,
		}
	}

	const calendarHost = resolveCalendarHost(element, root)
	if (calendarHost !== undefined) {
		return {
			token: calendarHost,
			primary: element,
			carrier: element,
			members: [element],
			label: readName(calendarHost) || readName(element),
			control: calendarHost.hasAttribute('data-vn-calendar-ranged') ? 'period' : 'date',
			task: 'Pick a range of days, or show a month',
			multiple: false,
			count: undefined,
			longest: undefined,
		}
	}

	if (element instanceof HTMLInputElement) {
		const checkGroup = readCheckboxOrRadioGroup(element, root)
		if (checkGroup !== undefined) return checkGroup
		const rawType = readAttributeValue(element, 'type')
		const effectiveType = rawType ?? 'text'
		const flush = element.classList.contains('form-control-flush')
		if (effectiveType === 'file') {
			const attached = element.closest('[data-vn-attach]') !== null
			const intake = element.closest('[data-vn-intake]') !== null
			return {
				token: element,
				primary: element,
				carrier: element,
				members: [element],
				label: readName(element),
				control: 'file',
				task: attached
					? 'Keep and list the files of a form until it is saved'
					: intake
						? 'Take files at once by a drop, or by a type, size, or count rule'
						: 'Take files in one pick',
				multiple: element.multiple,
				count: undefined,
				longest: undefined,
			}
		}
		if (effectiveType === 'password' || element.closest('[data-vn-password]') !== null) {
			return {
				token: element,
				primary: element,
				carrier: element,
				members: [element],
				label: readName(element),
				control: 'password',
				task:
					element.closest('[data-vn-password]') !== null
						? 'Set a password, or show it'
						: 'Take a password at a sign-in',
				multiple: false,
				count: undefined,
				longest: undefined,
			}
		}
		if (element.classList.contains('form-control-code')) {
			return {
				token: element,
				primary: element,
				carrier: element,
				members: [element],
				label: readName(element),
				control: 'code',
				task: 'Take a one-time code',
				multiple: false,
				count: undefined,
				longest: undefined,
			}
		}
		if (effectiveType === 'number') {
			return {
				token: element,
				primary: element,
				carrier: element,
				members: [element],
				label: readName(element),
				control: 'number',
				task: flush ? 'Take a value in a table cell' : 'Take a line, a number, or a date',
				multiple: false,
				count: undefined,
				longest: undefined,
			}
		}
		if (effectiveType === 'range') {
			return {
				token: element,
				primary: element,
				carrier: element,
				members: [element],
				label: readName(element),
				control: 'range',
				task: 'Pick a number in a span',
				multiple: false,
				count: undefined,
				longest: undefined,
			}
		}
		if (effectiveType === 'date') {
			return {
				token: element,
				primary: element,
				carrier: element,
				members: [element],
				label: readName(element),
				control: 'date',
				task: flush ? 'Take a value in a table cell' : 'Pick one day',
				multiple: false,
				count: undefined,
				longest: undefined,
			}
		}
		if (effectiveType === 'time' || effectiveType === 'datetime-local') {
			return {
				token: element,
				primary: element,
				carrier: element,
				members: [element],
				label: readName(element),
				control: effectiveType === 'time' ? 'time' : 'datetime',
				task: flush ? 'Take a value in a table cell' : 'Take a line, a number, or a date',
				multiple: false,
				count: undefined,
				longest: undefined,
			}
		}
		if (effectiveType === 'color') {
			return {
				token: element,
				primary: element,
				carrier: element,
				members: [element],
				label: readName(element),
				control: 'color',
				task: 'Pick any color',
				multiple: false,
				count: undefined,
				longest: undefined,
			}
		}
		if (element.hasAttribute('list')) {
			const listId = element.getAttribute('list')
			const datalist = listId === null ? null : element.ownerDocument.getElementById(listId)
			const options =
				datalist instanceof HTMLDataListElement
					? [...datalist.options].map((option) => (option.label || option.value).trim())
					: []
			return {
				token: element,
				primary: element,
				carrier: element,
				members: [element],
				label: readName(element),
				control: 'datalist',
				task: 'datalist without VeneerAutocomplete',
				multiple: false,
				count: options.length > 0 ? options.length : undefined,
				longest: readOptionLength(options),
			}
		}
		return {
			token: element,
			primary: element,
			carrier: element,
			members: [element],
			label: readName(element),
			control: 'text',
			task: flush ? 'Take a value in a table cell' : 'Take a line, a number, or a date',
			multiple: false,
			count: undefined,
			longest: undefined,
		}
	}

	if (element instanceof HTMLSelectElement) {
		const options = readSelectOptions(element)
		return {
			token: element,
			primary: element,
			carrier: element,
			members: [element],
			label: readName(element),
			control: element.multiple ? 'multiselect' : 'select',
			task: element.multiple ? 'select multiple' : 'Choose one of a short list',
			multiple: element.multiple,
			count: options.length,
			longest: readOptionLength(options),
		}
	}

	if (element instanceof HTMLTextAreaElement) {
		return {
			token: element,
			primary: element,
			carrier: element,
			members: [element],
			label: readName(element),
			control: 'textarea',
			task: element.classList.contains('field-sizing-content')
				? 'Take text over many lines'
				: 'textarea without field-sizing-content',
			multiple: false,
			count: undefined,
			longest: undefined,
		}
	}

	if (element.hasAttribute('contenteditable')) {
		return {
			token: element,
			primary: element,
			carrier: element,
			members: [element],
			label: readName(element),
			control: 'editor',
			task: 'contenteditable without VeneerEditor',
			multiple: false,
			count: undefined,
			longest: undefined,
		}
	}

	return {
		token: element,
		primary: element,
		carrier: element,
		members: [element],
		label: readName(element),
		control: 'combobox',
		task: 'combobox without VeneerCombobox',
		multiple: false,
		count: undefined,
		longest: undefined,
	}
}

function readCarrierName(carrier: Element): string {
	const name = carrier.getAttribute('name')
	return name === null ? '' : name.trim()
}

function readCarrierId(carrier: Element, primary: Element): string {
	return carrier.id.trim() || primary.id.trim()
}

/**
 * Collects every logical form field rendered inside one mounted showcase screen.
 * @param screen - The screen id (`EXAMPLE_SECTIONS` or `PAGE_SECTIONS`).
 * @param root - The mounted screen element holding its fields, dialogs, and drawers.
 * @returns Deduplicated field observations in document order.
 */
export function collectShowcaseFields(
	screen: string,
	root: Element,
): readonly ShowcaseFieldObservation[] {
	const raw = [...root.querySelectorAll(SHOWCASE_FIELD_SELECTOR)].flatMap((element) => {
		const group = readFieldGroup(element, root)
		return group === undefined ? [] : [group]
	})
	const groups = raw.filter(
		(entry, index) => raw.findIndex((other) => other.token === entry.token) === index,
	)
	const nameCounts = new Map<string, number>()
	for (const group of groups) {
		const name = readCarrierName(group.carrier)
		if (name !== '') nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1)
	}
	return Object.freeze(
		groups.map((group) => {
			const name = readCarrierName(group.carrier)
			const id = readCarrierId(group.carrier, group.primary)
			const field =
				group.split === true
					? group.label
					: name !== '' && nameCounts.get(name) === 1
						? name
						: id !== ''
							? id
							: group.label
			return Object.freeze({
				screen,
				field,
				label: group.label,
				role: readRole(group.primary),
				states: Object.freeze(readStates(group.primary)),
				control: group.control,
				task: group.task,
				type: readUniformAttribute(group.members, 'type'),
				inputmode: readUniformAttribute(group.members, 'inputmode'),
				autocomplete: readUniformAttribute(group.members, 'autocomplete'),
				multiple: group.multiple,
				count: group.count,
				longest: group.longest,
			})
		}),
	)
}

function resolveOutcomeRow(trace: MatrixTrace, key: string, fallback: string): string {
	return (
		trace.matched.find((row) => row.outcomes.some((outcome) => outcome.key === key))?.id ?? fallback
	)
}

function formatFieldDeparture(
	screen: string,
	field: string,
	row: string,
	outcome: string,
	actual: string | undefined,
): string {
	return `${screen} | ${field} | ${row} | ${outcome} | ${actual ?? '<absent>'}`
}

function buildFieldSubject(
	observation: ShowcaseFieldObservation,
	facts: ShowcaseFieldFacts,
): MatrixSubject {
	const entries: Array<readonly [string, MatrixValue]> = Object.entries(facts).filter(
		(entry): entry is [string, MatrixValue] => entry[1] !== undefined,
	)
	if (facts.answer === 'choice') {
		entries.push(['multiple', observation.multiple])
		if (facts.fetched !== true && observation.count !== undefined)
			entries.push(['count', observation.count])
		if (facts.fetched !== true && observation.longest !== undefined)
			entries.push(['longest', observation.longest])
	}
	return Object.freeze(Object.fromEntries(entries))
}

/**
 * Evaluates one observed showcase field against `inputs.md` and `fields.md` and returns its departure lines.
 * @param observation - The control, attributes, and option measurements read from the page.
 * @param facts - The declared non-markup facts of that field.
 * @returns Zero or more formatted departure lines (`screen | field | row | outcome | page`).
 */
export function evaluateShowcaseField(
	observation: ShowcaseFieldObservation,
	facts: ShowcaseFieldFacts,
): readonly string[] {
	const baseFacts = buildFieldSubject(observation, facts)
	const inputsSubject: MatrixSubject = Object.freeze({ ...SHOWCASE_INPUTS_DEFAULTS, ...baseFacts })
	const inputsTrace = traceMatrix(SHOWCASE_INPUTS_MATRIX, inputsSubject, 'today')
	const inputsOutcomes = resolveMatrix(SHOWCASE_INPUTS_MATRIX, inputsSubject, 'today')
	const controlOutcome = inputsOutcomes.control
	if (inputsTrace.conflicts.length > 0) {
		return Object.freeze(
			inputsTrace.conflicts.map((conflict) =>
				formatFieldDeparture(
					observation.screen,
					observation.field,
					conflict.entries.map(({ id }) => id).join(','),
					`conflict:${conflict.key}`,
					observation.control,
				),
			),
		)
	}
	if (controlOutcome === undefined) {
		return Object.freeze([
			formatFieldDeparture(
				observation.screen,
				observation.field,
				'inputs-none',
				'control=<absent>',
				observation.control,
			),
		])
	}
	const controlRow = resolveOutcomeRow(inputsTrace, 'control', 'inputs-none')
	if (controlOutcome === 'refused') {
		return Object.freeze([
			formatFieldDeparture(
				observation.screen,
				observation.field,
				controlRow,
				'control=refused',
				observation.control,
			),
		])
	}
	const chainedSubject: MatrixSubject = Object.freeze({
		...SHOWCASE_INPUTS_DEFAULTS,
		...SHOWCASE_FIELDS_DEFAULTS,
		...inputsOutcomes,
		...baseFacts,
	})
	const fieldsTrace = traceMatrix(SHOWCASE_FIELDS_MATRIX, chainedSubject, 'today')
	const fieldsOutcomes = resolveMatrix(SHOWCASE_FIELDS_MATRIX, chainedSubject, 'today')
	const taskOutcome = fieldsOutcomes.task
	const taskRow = resolveOutcomeRow(fieldsTrace, 'task', 'fields-none')
	const typeOutcome = inputsOutcomes.type === undefined ? undefined : String(inputsOutcomes.type)
	const inputmodeOutcome =
		inputsOutcomes.inputmode === undefined ? undefined : String(inputsOutcomes.inputmode)
	const autocompleteOutcome =
		inputsOutcomes.autocomplete === undefined ? undefined : String(inputsOutcomes.autocomplete)
	const typeRow = resolveOutcomeRow(inputsTrace, 'type', controlRow)
	const inputmodeRow = resolveOutcomeRow(inputsTrace, 'inputmode', controlRow)
	const autocompleteRow = resolveOutcomeRow(inputsTrace, 'autocomplete', controlRow)

	const lines: string[] = []
	if (observation.control !== String(controlOutcome))
		lines.push(
			formatFieldDeparture(
				observation.screen,
				observation.field,
				controlRow,
				`control=${String(controlOutcome)}`,
				observation.control,
			),
		)
	if (taskOutcome === undefined || observation.task !== String(taskOutcome))
		lines.push(
			formatFieldDeparture(
				observation.screen,
				observation.field,
				taskRow,
				`task=${taskOutcome === undefined ? '<absent>' : String(taskOutcome)}`,
				observation.task,
			),
		)
	const taskOpen =
		taskOutcome === undefined ? undefined : SHOWCASE_SELECTION_OPENS.get(String(taskOutcome))
	const comparesType = taskOpen !== undefined && /^Inputs\s+§/u.test(taskOpen)
	if (comparesType && observation.type !== typeOutcome)
		lines.push(
			formatFieldDeparture(
				observation.screen,
				observation.field,
				typeRow,
				`type=${typeOutcome ?? '<absent>'}`,
				observation.type,
			),
		)
	if (observation.inputmode !== inputmodeOutcome)
		lines.push(
			formatFieldDeparture(
				observation.screen,
				observation.field,
				inputmodeRow,
				`inputmode=${inputmodeOutcome ?? '<absent>'}`,
				observation.inputmode,
			),
		)
	const forbidsAutocomplete =
		observation.type === 'radio' ||
		observation.type === 'checkbox' ||
		observation.type === 'file' ||
		observation.type === 'hidden'
	const expectedAutocomplete = forbidsAutocomplete ? undefined : autocompleteOutcome
	const autocompleteOk =
		expectedAutocomplete === 'token'
			? matchesAutofillToken(observation.autocomplete)
			: observation.autocomplete === expectedAutocomplete
	if (!autocompleteOk)
		lines.push(
			formatFieldDeparture(
				observation.screen,
				observation.field,
				autocompleteRow,
				`autocomplete=${expectedAutocomplete ?? '<absent>'}`,
				observation.autocomplete,
			),
		)
	return Object.freeze(lines)
}

/**
 * Audits observed showcase fields against a facts table and accepted departures list.
 * @param observed - Field observations collected across one or more screens.
 * @param table - Frozen facts table keyed by screen id, then field key.
 * @param accepted - Accepted departure entries whose lines are checked for exact match and staleness.
 * @returns The departures, unexpected departures, stale accepted entries, unstated fields, and orphan facts.
 */
export function auditShowcaseFields(
	observed: readonly ShowcaseFieldObservation[],
	table: Readonly<Record<string, Readonly<Record<string, ShowcaseFieldFacts>>>>,
	accepted: readonly ShowcaseFieldDeparture[],
): ShowcaseFieldAudit {
	const seen = new Set(observed.map((entry) => `${entry.screen} | ${entry.field}`))
	const unstated = observed
		.filter((entry) => table[entry.screen]?.[entry.field] === undefined)
		.map((entry) => `${entry.screen} | ${entry.field}`)
	const orphan = Object.entries(table).flatMap(([screen, fields]) =>
		Object.keys(fields)
			.filter((field) => !seen.has(`${screen} | ${field}`))
			.map((field) => `${screen} | ${field}`),
	)
	const departures = observed.flatMap((entry) => {
		const facts = table[entry.screen]?.[entry.field]
		return facts === undefined ? [] : evaluateShowcaseField(entry, facts)
	})
	const acceptedSet = new Set(accepted.map((entry) => entry.line))
	const departureSet = new Set(departures)
	const unexpected = departures.filter((line) => !acceptedSet.has(line))
	const stale = accepted.filter((entry) => !departureSet.has(entry.line)).map((entry) => entry.line)
	return Object.freeze({
		observed: Object.freeze([...observed]),
		departures: Object.freeze(departures),
		unexpected: Object.freeze(unexpected),
		stale: Object.freeze(stale),
		unstated: Object.freeze(unstated),
		orphan: Object.freeze(orphan),
	})
}

/**
 * Mounts one Showcase instance, awaits Settings load, opens the Board card editor so its dynamic
 * checkboxes render, and collects every field across `EXAMPLE_SECTIONS` and `PAGE_SECTIONS`.
 * @returns The mounted showcase's observed fields across all 14 screens and its teardown function.
 */
export async function mountShowcaseForFields(): Promise<
	Readonly<{
		observed: readonly ShowcaseFieldObservation[]
		destroy: () => void
	}>
> {
	const { EXAMPLE_SECTIONS, PAGE_SECTIONS, Showcase } = await import('@app/browser')
	const showcase = new Showcase(document)
	try {
		showcase.start()
		await showcase.ready
		const editButton = requireValue(
			document.querySelector<HTMLButtonElement>('#board [data-board-edit="RB-1"]'),
			'Missing Board edit trigger for RB-1',
		)
		editButton.click()
		await waitForCondition(
			'Board card editor populates owners and needs checkboxes',
			() =>
				document.querySelectorAll('#board-editor input[name="owners"]').length > 0 &&
				document.querySelectorAll('#board-editor input[name="needs"]').length > 0,
		)
		const ids = [...EXAMPLE_SECTIONS, ...PAGE_SECTIONS].map((section) => section.id)
		const observed = ids.flatMap((id) => {
			const screen = requireValue(
				document.querySelector<HTMLElement>(`[data-workbench-screen="${CSS.escape(id)}"]`),
				`Missing showcase screen ${id}`,
			)
			return collectShowcaseFields(id, screen)
		})
		return Object.freeze({
			observed: Object.freeze(observed),
			destroy: () => showcase.destroy(),
		})
	} catch (error) {
		showcase.destroy()
		throw error
	}
}

/** Declares the non-markup facts of every field across `EXAMPLE_SECTIONS` and `PAGE_SECTIONS`. */
export const SHOWCASE_FIELD_FACTS: Readonly<
	Record<string, Readonly<Record<string, ShowcaseFieldFacts>>>
> = Object.freeze({
	board: Object.freeze({
		'board-filter': Object.freeze({ answer: 'choice', place: 'bar', own: false }),
		'board-quick-planned': Object.freeze({ answer: 'text', own: false }),
		'board-quick-progress': Object.freeze({ answer: 'text', own: false }),
		'board-quick-complete': Object.freeze({ answer: 'text', own: false }),
		'board-select-RB-1': Object.freeze({ answer: 'flag' }),
		'board-select-RB-2': Object.freeze({ answer: 'flag' }),
		'board-select-RB-3': Object.freeze({ answer: 'flag' }),
		'board-select-RB-4': Object.freeze({ answer: 'flag' }),
		'board-select-RB-5': Object.freeze({ answer: 'flag' }),
		'board-card-title': Object.freeze({ answer: 'text', own: false }),
		tag: Object.freeze({ answer: 'choice', own: false }),
		due: Object.freeze({ answer: 'date', own: false }),
		notes: Object.freeze({ answer: 'prose' }),
		owners: Object.freeze({ answer: 'choice', own: false }),
		needs: Object.freeze({ answer: 'choice', own: false }),
	}),
	settings: Object.freeze({
		'settings-name': Object.freeze({ answer: 'text', own: false }),
		email: Object.freeze({ answer: 'email', own: true }),
		summary: Object.freeze({ answer: 'prose' }),
		cadence: Object.freeze({ answer: 'choice', own: false }),
		notifications: Object.freeze({ answer: 'choice', own: false }),
		'Every message by email': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Every message by push': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Every message by text': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Arrivals by email': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Arrivals by push': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Arrivals by text': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Delays by email': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Delays by push': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Delays by text': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Invoices by email': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Invoices by push': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Invoices by text': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Security by email': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Security by push': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Security by text': Object.freeze({ answer: 'flag', place: 'cell' }),
		'settings-picture-input': Object.freeze({ answer: 'files', screened: true, retained: false }),
		'settings-key-name': Object.freeze({ answer: 'text', own: false }),
	}),
	records: Object.freeze({
		'records-search': Object.freeze({ answer: 'search', place: 'bar' }),
		'records-status': Object.freeze({ answer: 'choice', place: 'bar', own: false }),
		'records-page': Object.freeze({ answer: 'flag', place: 'bar' }),
		'Select Navigation labels': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Select Keyboard walkthrough': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Select Preference recovery': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Select Narrow layout review': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Select Empty state copy': Object.freeze({ answer: 'flag', place: 'cell' }),
		'records-limit': Object.freeze({ answer: 'choice', place: 'bar', own: false }),
	}),
	prices: Object.freeze({
		'prices-search': Object.freeze({ answer: 'search', place: 'bar' }),
		'prices-low': Object.freeze({ answer: 'number', rough: true, paired: true, place: 'bar' }),
		'PL-101.name': Object.freeze({ answer: 'text', place: 'cell', own: false }),
		'PL-101.category': Object.freeze({ answer: 'choice', place: 'cell', own: false }),
		'PL-101.price': Object.freeze({ answer: 'number', place: 'cell' }),
		'PL-101.pack': Object.freeze({ answer: 'number', place: 'cell' }),
		'PL-101.effective': Object.freeze({ answer: 'date', place: 'cell', own: false }),
		'PL-102.name': Object.freeze({ answer: 'text', place: 'cell', own: false }),
		'PL-102.category': Object.freeze({ answer: 'choice', place: 'cell', own: false }),
		'PL-102.price': Object.freeze({ answer: 'number', place: 'cell' }),
		'PL-102.pack': Object.freeze({ answer: 'number', place: 'cell' }),
		'PL-102.effective': Object.freeze({ answer: 'date', place: 'cell', own: false }),
		'PL-103.name': Object.freeze({ answer: 'text', place: 'cell', own: false }),
		'PL-103.category': Object.freeze({ answer: 'choice', place: 'cell', own: false }),
		'PL-103.price': Object.freeze({ answer: 'number', place: 'cell' }),
		'PL-103.pack': Object.freeze({ answer: 'number', place: 'cell' }),
		'PL-103.effective': Object.freeze({ answer: 'date', place: 'cell', own: false }),
		'PL-104.name': Object.freeze({ answer: 'text', place: 'cell', own: false }),
		'PL-104.category': Object.freeze({ answer: 'choice', place: 'cell', own: false }),
		'PL-104.price': Object.freeze({ answer: 'number', place: 'cell' }),
		'PL-104.pack': Object.freeze({ answer: 'number', place: 'cell' }),
		'PL-104.effective': Object.freeze({ answer: 'date', place: 'cell', own: false }),
		'PL-105.name': Object.freeze({ answer: 'text', place: 'cell', own: false }),
		'PL-105.category': Object.freeze({ answer: 'choice', place: 'cell', own: false }),
		'PL-105.price': Object.freeze({ answer: 'number', place: 'cell' }),
		'PL-105.pack': Object.freeze({ answer: 'number', place: 'cell' }),
		'PL-105.effective': Object.freeze({ answer: 'date', place: 'cell', own: false }),
		'prices-limit': Object.freeze({ answer: 'choice', place: 'bar', own: false }),
	}),
	files: Object.freeze({
		'files-input': Object.freeze({ answer: 'files', screened: true }),
	}),
	workspace: Object.freeze({
		query: Object.freeze({ answer: 'search', place: 'bar' }),
		text: Object.freeze({ answer: 'prose' }),
		'documents-new-name': Object.freeze({ answer: 'text', own: false }),
		'documents-rename-name': Object.freeze({ answer: 'text', own: false }),
	}),
	dispatch: Object.freeze({
		'dispatch-period': Object.freeze({ answer: 'choice', place: 'bar', own: false }),
		'dispatch-search': Object.freeze({ answer: 'search', place: 'bar' }),
		'dispatch-status': Object.freeze({ answer: 'choice', place: 'bar', own: false }),
		'dispatch-page-select': Object.freeze({ answer: 'flag', place: 'bar' }),
		'Select HL-24071': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Select HL-24072': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Select HL-24073': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Select HL-24074': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Select HL-24075': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Shipments per page': Object.freeze({ answer: 'choice', place: 'bar', own: false }),
	}),
	yard: Object.freeze({}),
	shipment: Object.freeze({
		account: Object.freeze({ answer: 'choice', own: false }),
		origin: Object.freeze({ answer: 'choice', unlisted: 'free', fetched: true, own: false }),
		destination: Object.freeze({ answer: 'choice', unlisted: 'free', fetched: true, own: false }),
		pallets: Object.freeze({ answer: 'number' }),
		weight: Object.freeze({ answer: 'number' }),
		hazardous: Object.freeze({ answer: 'flag' }),
		papers: Object.freeze({ answer: 'files', screened: true }),
		window: Object.freeze({ answer: 'date', paired: true, marked: true, own: false }),
		reference: Object.freeze({ answer: 'text', own: false }),
	}),
	mail: Object.freeze(
		Object.fromEntries<ShowcaseFieldFacts>([
			['query', Object.freeze({ answer: 'search', place: 'bar' })],
			['Select: Customs documents for Hamburg', Object.freeze({ answer: 'flag', place: 'cell' })],
			['Select: Revised Rotterdam arrival', Object.freeze({ answer: 'flag', place: 'cell' })],
			['Select: Morning load received', Object.freeze({ answer: 'flag', place: 'cell' })],
			['Select: Tracking for our delivery', Object.freeze({ answer: 'flag', place: 'cell' })],
			['Select: Warehouse handover', Object.freeze({ answer: 'flag', place: 'cell' })],
			['Select: Cold-chain instructions', Object.freeze({ answer: 'flag', place: 'cell' })],
			['reply', Object.freeze({ answer: 'prose' })],
			['to', Object.freeze({ answer: 'emails' })],
			['subject', Object.freeze({ answer: 'text', own: false })],
			['message', Object.freeze({ answer: 'prose' })],
		]),
	),
	accounts: Object.freeze({
		'accounts-search': Object.freeze({ answer: 'search', place: 'bar' }),
		'accounts-owner': Object.freeze({ answer: 'choice', place: 'bar', own: false }),
		'accounts-page': Object.freeze({ answer: 'flag', place: 'bar' }),
		'Select Northline Freight': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Select Baltic Reefer Lines': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Select Kestrel Produce': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Select Ostrava Steelworks': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Select Nordic Paper': Object.freeze({ answer: 'flag', place: 'cell' }),
		'Accounts per page': Object.freeze({ answer: 'choice', place: 'bar', own: false }),
		entry: Object.freeze({ answer: 'prose' }),
		name: Object.freeze({ answer: 'text', own: false }),
		region: Object.freeze({ answer: 'choice', own: false }),
		stage: Object.freeze({ answer: 'choice', own: false }),
		owner: Object.freeze({ answer: 'choice', own: false }),
		value: Object.freeze({ answer: 'number' }),
		notes: Object.freeze({ answer: 'prose' }),
	}),
	launch: Object.freeze({
		'launch-annual': Object.freeze({ answer: 'flag', instant: true }),
		name: Object.freeze({ answer: 'text', own: true }),
		email: Object.freeze({ answer: 'email', own: true }),
		company: Object.freeze({ answer: 'text', own: true }),
		fleet: Object.freeze({ answer: 'choice', own: false }),
		message: Object.freeze({ answer: 'prose' }),
	}),
	'sign-in': Object.freeze({
		'sign-in-email': Object.freeze({ answer: 'email', own: true, account: true }),
		'sign-in-password': Object.freeze({
			answer: 'secret',
			own: true,
			fresh: false,
			reveal: true,
		}),
		keep: Object.freeze({ answer: 'flag' }),
		'sign-in-steps-email': Object.freeze({ answer: 'email', own: true, account: true }),
		'sign-in-word-password': Object.freeze({
			answer: 'secret',
			own: true,
			fresh: false,
			reveal: true,
		}),
		phone: Object.freeze({ answer: 'phone', own: true }),
		'sign-in-phone-password': Object.freeze({
			answer: 'secret',
			own: true,
			fresh: false,
			reveal: true,
		}),
		'sign-in-link-email': Object.freeze({ answer: 'email', own: true, account: true }),
		'sign-in-reset-email': Object.freeze({ answer: 'email', own: true, account: true }),
		'sign-in-locked-email': Object.freeze({ answer: 'email', own: true, account: true }),
		'sign-in-locked-password': Object.freeze({
			answer: 'secret',
			own: true,
			fresh: false,
			reveal: true,
		}),
		name: Object.freeze({ answer: 'text', own: true }),
		'sign-in-create-email': Object.freeze({ answer: 'email', own: true, account: true }),
		'sign-in-create-password': Object.freeze({
			answer: 'secret',
			own: true,
			fresh: true,
			reveal: true,
		}),
		confirm: Object.freeze({ answer: 'secret', own: true, fresh: true, reveal: true }),
		'sign-in-expired-email': Object.freeze({ answer: 'email', own: true, account: true }),
		'sign-in-expired-password': Object.freeze({
			answer: 'secret',
			own: true,
			fresh: false,
			reveal: true,
		}),
	}),
	article: Object.freeze({}),
})

/**
 * Sends the context request of a secondary click or of the Menu key.
 * @param target - The element the request starts at.
 * @param button - The platform's button: 2 for a secondary click, −1 for a key.
 * @example
 * ```ts
 * requestMenu(card, -1)
 * ```
 */
export function requestMenu(target: Element, button: 2 | -1): void {
	target.dispatchEvent(
		new PointerEvent('contextmenu', { bubbles: true, cancelable: true, composed: true, button }),
	)
}

/** Holds the menus that a `peer` of `menu.md` stands among: the peer, the menu that opens, and a card. */
export const MENU_PEER_MARKUP =
	'<div><div class="dropdown"><button type="button" class="btn dropdown-toggle" data-bs-toggle="dropdown" data-peer><span data-label>Berths</span></button><div class="dropdown-menu"><button type="button" class="dropdown-item" data-item>Pin</button><div data-shade></div></div></div><div class="dropdown" data-home><button type="button" class="btn dropdown-toggle" data-bs-toggle="dropdown" data-vn-menu>Crate</button><div class="dropdown-menu"><button type="button" class="dropdown-item">Open</button></div></div><div data-card tabindex="0">Crate 12</div></div>'

/** Describes one `peer` of `menu.md` by what its Dropdown reads, what changes after it opens, and where the request starts. */
export interface MenuPeer {
	/** Options of the peer's Dropdown. Default: none. */
	readonly options?: BootstrapDropdownOptions
	/** Value of `data-bs-auto-close` on the peer's toggle. Default: no attribute. */
	readonly policy?: string
	/** Changes the page before the peer's Dropdown is made. Default: no change. */
	readonly prepare?: (root: HTMLElement) => unknown
	/** Changes the page after the peer opens. Default: no change. */
	readonly alter?: (root: HTMLElement) => unknown
	/** Finds the element that the request starts at. Default: the card. */
	readonly press?: (root: HTMLElement) => Element
}

/** Maps each `peer` that `menu.md` rules on to its page. */
export const MENU_PEERS: Readonly<Record<string, MenuPeer>> = Object.freeze({
	plain: {},
	outer: { options: { autoClose: 'outside' } },
	loose: { options: { autoClose: 'outside' }, policy: 'false' },
	inner: { options: { autoClose: 'inside' } },
	manual: { options: { autoClose: false } },
	within: { press: (root) => requireValue(root.querySelector('[data-item]')) },
	shadow: {
		press: (root) => {
			const button = build('button', { text: 'Weigh' })
			requireValue(root.querySelector('[data-shade]')).attachShadow({ mode: 'open' }).append(button)
			return button
		},
	},
	toggle: { press: (root) => requireValue(root.querySelector('[data-label]')) },
	ancestor: {
		alter: (root) =>
			requireValue(root.querySelector('.dropdown-menu')).append(
				requireValue(root.querySelector('[data-home]')),
			),
	},
	wrapped: {
		prepare: (root) => {
			const menu = requireValue(root.querySelector('.dropdown-menu'))
			const wrapper = build('div')
			menu.replaceWith(wrapper)
			wrapper.append(menu)
		},
	},
	vetoed: {
		alter: (root) =>
			root.addEventListener('hide.bs.dropdown', (event) => event.preventDefault(), { once: true }),
	},
	disabled: {
		alter: (root) => requireValue(root.querySelector('[data-peer]')).classList.add('disabled'),
	},
})

/** Holds the menus that an `act` of `menu.md` reaches, in the order the dismissal visits them. The last menu holds the card of the third. */
export const MENU_ACT_MARKUP =
	'<div><button type="button" data-page>Page</button><div class="dropdown"><button type="button" class="btn dropdown-toggle" data-bs-toggle="dropdown" data-peer>Berths</button><div class="dropdown-menu"><button type="button" class="dropdown-item">Pin</button></div></div><div class="dropdown"><button type="button" class="btn dropdown-toggle" data-bs-toggle="dropdown" data-vn-menu data-vn-detached data-vn-targets="act-card" data-own>Crate</button><div class="dropdown-menu"><button type="button" class="dropdown-item" data-item>Open</button></div></div><div class="dropdown"><button type="button" class="btn dropdown-toggle" data-bs-toggle="dropdown" data-vn-menu data-vn-targets="act-third" data-third>Pallet</button><div class="dropdown-menu"><button type="button" class="dropdown-item">Move</button></div></div><div class="dropdown"><button type="button" class="btn dropdown-toggle" data-bs-toggle="dropdown" data-next>Quays</button><div class="dropdown-menu"><div id="act-third" tabindex="0">Pallet 7</div></div></div><div id="act-card" tabindex="0">Crate 12</div></div>'

/** Carries what a `hide.bs.dropdown` handler of {@link MENU_ACTS} reaches. */
export interface MenuActInput {
	/** Dropdown whose event the handler hears. */
	readonly peer: BootstrapDropdownInterface
	/** Menu whose request sent the event. */
	readonly own: VeneerMenuInterface
	/** Menu that the handler can open. */
	readonly third: VeneerMenuInterface
	/** Target of the third menu. */
	readonly card: Element
}

/** Maps each `act` that `menu.md` rules on to the body of the handler. */
export const MENU_ACTS: Readonly<Record<string, (input: MenuActInput) => void>> = Object.freeze({
	idle: () => {},
	again: ({ peer }) => peer.hide(),
	request: ({ card }) => requestMenu(card, 2),
	show: ({ third }) => third.dropdown.show(),
	hide: ({ own }) => own.dropdown.hide(),
	dispose: ({ own }) => own.dropdown.dispose(),
	destroy: ({ own }) => own.destroy(),
})

/** Carries what the handlers of {@link MENU_MOVES} reach. */
export interface MenuMoveInput {
	/** Menu that a second request moves. */
	readonly own: VeneerMenuInterface
	/** Target of the menu that moves. */
	readonly card: Element
	/** Target of a third menu. */
	readonly other: Element
}

/** Describes one `act` of `menu.md` for a menu that moves by the body of each handler. */
export interface MenuMove {
	/** Answers the hide event of the menu that moves. */
	readonly own: (input: MenuMoveInput) => void
	/** Answers the hide event of the third menu. Default: nothing. */
	readonly third?: (input: MenuMoveInput) => void
}

/** Maps each `act` that `menu.md` rules on for a menu that moves to its handlers. */
export const MENU_MOVES: Readonly<Record<string, MenuMove>> = Object.freeze({
	idle: { own: () => {} },
	request: { own: ({ other }) => requestMenu(other, 2) },
	self: { own: ({ card }) => requestMenu(card, 2) },
	mutual: {
		own: ({ other }) => requestMenu(other, 2),
		third: ({ card }) => requestMenu(card, 2),
	},
	dispose: { own: ({ own }) => own.dropdown.dispose() },
	destroy: { own: ({ own }) => own.destroy() },
})

/**
 * Records the hide events of a Dropdown toggle and answers the first four, so a request that starts itself again ends.
 * @param toggle - The toggle whose events are recorded.
 * @param act - The answer to each event.
 * @returns The recorder of every event.
 * @example
 * ```ts
 * recordMenuHides(toggle, () => requestMenu(card, 2)).count // 0
 * ```
 */
export function recordMenuHides(
	toggle: HTMLElement,
	act: () => void,
): RecorderInterface<readonly [Event]> {
	const hides = createRecorder<readonly [Event]>()
	toggle.addEventListener('hide.bs.dropdown', (event) => {
		hides.handler(event)
		if (hides.count <= 4) act()
	})
	return hides
}

/** Lists every ruled showcase field departure accepted by the audit. */
export const SHOWCASE_FIELD_DEPARTURES: readonly ShowcaseFieldDeparture[] = Object.freeze([
	Object.freeze({
		line: 'workspace | text | fields-3 | task=Take text over many lines | textarea without field-sizing-content',
		state: 'ruled',
		cause: 'page',
		reason: 'The pane of the document sets the height of its text.',
	}),
	Object.freeze({
		line: 'records | records-limit | inputs-28 | control=segmented | select',
		state: 'ruled',
		cause: 'page',
		reason: '@orkestrel/table reads the page size from a select alone.',
	}),
	Object.freeze({
		line: 'records | records-limit | fields-25 | task=Pick one of a few | Choose one of a short list',
		state: 'ruled',
		cause: 'page',
		reason: '@orkestrel/table reads the page size from a select alone.',
	}),
	Object.freeze({
		line: 'records | records-limit | inputs-28 | type=radio | <absent>',
		state: 'ruled',
		cause: 'page',
		reason: '@orkestrel/table reads the page size from a select alone.',
	}),
	Object.freeze({
		line: 'prices | prices-limit | inputs-28 | control=segmented | select',
		state: 'ruled',
		cause: 'page',
		reason: '@orkestrel/table reads the page size from a select alone.',
	}),
	Object.freeze({
		line: 'prices | prices-limit | fields-25 | task=Pick one of a few | Choose one of a short list',
		state: 'ruled',
		cause: 'page',
		reason: '@orkestrel/table reads the page size from a select alone.',
	}),
	Object.freeze({
		line: 'prices | prices-limit | inputs-28 | type=radio | <absent>',
		state: 'ruled',
		cause: 'page',
		reason: '@orkestrel/table reads the page size from a select alone.',
	}),
	Object.freeze({
		line: 'dispatch | Shipments per page | inputs-29 | control=segmented | select',
		state: 'ruled',
		cause: 'page',
		reason: '@orkestrel/table reads the page size from a select alone.',
	}),
	Object.freeze({
		line: 'dispatch | Shipments per page | fields-25 | task=Pick one of a few | Choose one of a short list',
		state: 'ruled',
		cause: 'page',
		reason: '@orkestrel/table reads the page size from a select alone.',
	}),
	Object.freeze({
		line: 'dispatch | Shipments per page | inputs-29 | type=radio | <absent>',
		state: 'ruled',
		cause: 'page',
		reason: '@orkestrel/table reads the page size from a select alone.',
	}),
	Object.freeze({
		line: 'accounts | Accounts per page | inputs-29 | control=segmented | select',
		state: 'ruled',
		cause: 'page',
		reason: '@orkestrel/table reads the page size from a select alone.',
	}),
	Object.freeze({
		line: 'accounts | Accounts per page | fields-25 | task=Pick one of a few | Choose one of a short list',
		state: 'ruled',
		cause: 'page',
		reason: '@orkestrel/table reads the page size from a select alone.',
	}),
	Object.freeze({
		line: 'accounts | Accounts per page | inputs-29 | type=radio | <absent>',
		state: 'ruled',
		cause: 'page',
		reason: '@orkestrel/table reads the page size from a select alone.',
	}),
])

/** Holds the outcome of a bounded DOM walk over a subtree. */
export interface NodeWalkResult {
	/** Nodes visited in traversal order. */
	readonly visited: readonly Node[]
	/** True when no node was visited more than once. */
	readonly unique: boolean
	/** True when the walk stopped at the step bound instead of ending naturally. */
	readonly capped: boolean
}

function stepSiblingWalk(node: Node | null, visited: Node[], limit: number): boolean {
	if (node === null) return false
	if (visited.length >= limit) return true
	visited.push(node)
	if (stepSiblingWalk(node.firstChild, visited, limit)) return true
	return stepSiblingWalk(node.nextSibling, visited, limit)
}

function climbParentWalk(node: Node | null, root: Node, steps: number, limit: number): Node | null {
	if (node === null || node === root || steps >= limit) return null
	if (node.nextSibling !== null) return node.nextSibling
	return climbParentWalk(node.parentNode, root, steps + 1, limit)
}

function stepParentWalk(node: Node | null, root: Node, visited: Node[], limit: number): boolean {
	if (node === null) return false
	if (visited.length >= limit) return true
	visited.push(node)
	const next =
		node.firstChild ??
		(node === root ? null : (node.nextSibling ?? climbParentWalk(node.parentNode, root, 0, limit)))
	return stepParentWalk(next, root, visited, limit)
}

/**
 * Walks a subtree by `firstChild` and `nextSibling` within a step cap.
 * @param root - Subtree root to walk.
 * @param limit - Maximum nodes to visit before stopping. Default: 500.
 * @returns The visited nodes, whether each appeared once, and whether the cap was reached.
 */
export function walkBySibling(root: Node, limit = 500): NodeWalkResult {
	const visited: Node[] = [root]
	const capped = stepSiblingWalk(root.firstChild, visited, limit)
	return Object.freeze({
		visited: Object.freeze(visited),
		unique: new Set(visited).size === visited.length,
		capped,
	})
}

/**
 * Walks a subtree by `firstChild`, `nextSibling`, and climbing `parentNode` within a step cap.
 * @param root - Subtree root to walk.
 * @param limit - Maximum nodes to visit before stopping. Default: 500.
 * @returns The visited nodes, whether each appeared once, and whether the cap was reached.
 */
export function walkByParent(root: Node, limit = 500): NodeWalkResult {
	const visited: Node[] = []
	const capped = stepParentWalk(root, root, visited, limit)
	return Object.freeze({
		visited: Object.freeze(visited),
		unique: new Set(visited).size === visited.length,
		capped,
	})
}

/**
 * Collects every comment node reachable inside a subtree by a bounded sibling walk.
 * @param root - Subtree root to scan.
 * @returns All comment nodes visited inside `root`.
 */
export function collectComments(root: Node): readonly Comment[] {
	return walkBySibling(root).visited.filter((node): node is Comment => node instanceof Comment)
}

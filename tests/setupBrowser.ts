import type {
	CaptureCase,
	CaptureMeta,
	CaptureProvided,
	CaptureRules,
	CaptureSources,
} from '@orkestrel/capture'
import type { FormInterface } from '@orkestrel/form'
import * as browser from '@src/browser'
import type { Group, Owner, Section } from '../app/browser/types.js'
import type { createSection } from '../app/browser/factories.js'
import {
	createBootstrapButton,
	createBootstrapCarousel,
	createBootstrapCollapse,
	createBootstrapToast,
	createVeneerTable,
	readListboxAnatomy,
} from '@src/browser'
import type { GridInterface } from '@orkestrel/table'

import type {
	BootstrapButtonInterface,
	BootstrapAlertInterface,
	BootstrapCollapseInterface,
	BootstrapDropdownInterface,
	BootstrapTipInterface,
	BootstrapToastInterface,
	BootstrapCarouselInterface,
	BootstrapModalInterface,
	BootstrapOffcanvasInterface,
	ComponentInterface,
	PluginInput,
	PluginInterface,
	PluginInteraction,
	ComponentContext,
	FloatingPlacement,
	BootstrapPlacementOptions,
	VeneerTaggerOptions,
} from '../src/browser/types.js'
import type { JourneyVariant, RecorderInterface, StateScenario, WaitOptions } from '@orkestrel/test'
import type {
	HarnessInterface,
	PortfolioInterface,
	ProtocolPoint,
	ScopeHandler,
	parseColor,
} from '@orkestrel/test/browser'
import type { WorkspaceInterface } from '@orkestrel/workspace'
import type { Pack, Showcase, ShowcaseOptions, Template, Theme } from '@app/browser'
import type { EngineDeparture } from './setup.js'
import type { VeneerDragSlotInput, VeneerDragSlotResult } from '../src/browser/types.js'
import { createForm } from '@orkestrel/form'
import { promisifyRequest, promisifyTransaction } from '@orkestrel/indexeddb'
import { createGrid } from '@orkestrel/table'
import { readTable } from '@orkestrel/table/browser'
import { collectLeaves, createDepartureFamilies, matchesDepartureProof } from './setup.js'
import { attempt, isInteger, isObject, isRecord, resolveField } from '@orkestrel/contract'
import {
	createRecorder,
	requireValue,
	waitForCondition,
	waitForAbort,
	waitForDelay,
	waitForEvent,
	waitForText,
} from '@orkestrel/test'
import {
	CANVAS_COLOR,
	FOCUSABLE_SELECTOR,
	POINTER_HOLD,
	adoptSheet,
	blendColor,
	build,
	clickAccessible,
	clickAccessibleWithin,
	collectScrollRegions,
	createKeyboardEvent,
	createPointerEvent,
	describeFocus,
	describeScrollRegions,
	describeTree,
	driveHold,
	driveTraversal,
	hoverAccessible,
	isOutsideViewport,
	isReachable,
	isRendered,
	matchesColor,
	measureContrast,
	measureLuminance,
	paintImage,
	parkPointer,
	parseCSSColor,
	pressKeys,
	readBackdrop,
	readClasses,
	readColorContrast,
	readContrast,
	readHit,
	readName,
	readPerception,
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
	resolveAccessibleWithin,
	resolveRendered,
	sendProtocol,
	sendTouch,
	settleCapture,
	stageMedia,
	stepFocus,
	traverseAccessibleWithin,
	waitForAnimations,
	waitForFrame,
	waitForStability,
	waitForState,
	walkFocus,
} from '@orkestrel/test/browser'
import { page, userEvent } from 'vitest/browser'
import { TestRunner } from 'vitest'
import bundleURL from 'bootstrap/dist/js/bootstrap.bundle.js?url'
import sheetURL from 'bootstrap/dist/css/bootstrap.css?url'
import selectorURL from 'bootstrap/js/src/dom/selector-engine.js?url'
import manipulatorURL from 'bootstrap/js/src/dom/manipulator.js?url'
import templateURL from 'bootstrap/js/src/util/template-factory.js?url'
import { buildPlugin, resolveDropdownOptions, resolveTipOptions } from '../src/browser/helpers.js'
import { parseInput, parseTipInput } from '../src/browser/parsers.js'
import { BootstrapPlacement } from '../src/browser/bootstrap/BootstrapPlacement.js'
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
	BootstrapTip,
	VeneerRegistry,
	createBootstrapAlertPlugin,
	createBootstrapAlert,
	createBootstrapButtonPlugin,
	createBootstrapCarouselPlugin,
	createBootstrapCollapsePlugin,
	createBootstrapDropdownPlugin,
	createBootstrapModalPlugin,
	createBootstrapOffcanvasPlugin,
	createBootstrapScrollspyPlugin,
	createBootstrapTabPlugin,
	createBootstrapToastPlugin,
	createBootstrapTooltipPlugin,
	createBootstrapPopover,
	createBootstrapPopoverPlugin,
	createVeneer,
	createBootstrapPlugins,
	resolveTargets,
} from '../src/browser/index.js'
import { CLASS_NAMES } from '../src/core/constants.js'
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
export interface GeometryReading {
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

/** Holds a real database transaction until the test releases it. */
export interface PreferenceBlock {
	readonly done: Promise<void>
	release(): void
}

/** Records one selector's Chromium specificity in identifier, class, and tag order. */
export interface SelectorReading {
	readonly selector: string
	readonly specificity: readonly [number, number, number]
}

/** Pairs a reboot selector with its curated or scoped copy. */
export interface SelectorCopy {
	readonly original: string
	readonly compound: string | undefined
	readonly copy: string
	readonly context: string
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
	Object.freeze({ name: 'Mail', id: 'mail', state: 'mail-screen' }),
	Object.freeze({ name: 'Dispatch', id: 'dispatch', state: 'dispatch-screen' }),
	Object.freeze({ name: 'Accounts', id: 'accounts', state: 'accounts-screen' }),
	Object.freeze({ name: 'Sign in', id: 'sign-in', state: 'sign-in-screen' }),
	Object.freeze({ name: 'Files', id: 'files', state: 'files-empty' }),
	Object.freeze({ name: 'Workspace', id: 'workspace', state: 'workspace-clean' }),
	Object.freeze({ name: 'Launch', id: 'launch', state: 'launch-screen' }),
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
export const CAPTURE_CASE_VARIANTS: readonly string[] = Object.freeze([
	'light-390',
	'dark-390',
	'light-1280',
	'dark-1280',
])

/** Supplies a malformed foreign-state declaration to exercise defensive selector parking. */
export const CAPTURE_PARKING_CASES = Object.freeze([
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
	const missing = examples.filter(
		(id) => !Object.hasOwn(sources.examples, id) || !sources.examples[id]?.length,
	)
	const stray = Object.keys(sources.examples).filter((id) => !examples.includes(id))
	if (missing.length || stray.length)
		throw new Error(
			`Capture example sources disagree with registry: missing ${missing.join(', ')}; stray ${stray.join(', ')}`,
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
 * @param throwing - If true, throws from release after unregistering; if false, releases normally.
 * @returns Observable failure, release, restoration, and recovery results.
 */
export function exerciseConstructionRollback<T extends ComponentInterface>(
	element: HTMLElement,
	plugin: PluginInterface<T>,
	construct: (context: ComponentContext<T>, failure?: Error) => T,
	throwing: boolean,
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
						released.handler(component.destroyed)
						if (throwing) throw cleanup
					},
				},
				failure,
			),
		)
		const retained = registry.component(plugin, element)
		const restored = element.outerHTML === markup
		const recovered = attempt(() => construct(context))
		if (recovered.success) recovered.value.destroy()
		return Object.freeze({
			original: !result.success && result.error === failure,
			destroyed: Object.freeze(owned.calls.map(([component]) => component.destroyed)),
			released: released.calls,
			retained,
			restored,
			recovered: recovered.success,
		})
	} finally {
		for (const [component] of owned.calls) {
			attempt(() => component.destroy())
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
		return ['data-vn-dragging', 'data-vn-over', 'data-vn-insert']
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
	await waitForCondition('the touch session starts', () => !!grip.closest('[data-vn-dragging]'))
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
export const DRAG_CROSS_ENDINGS = Object.freeze([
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
export const DRAG_POINTER_ENDINGS = Object.freeze(['release', 'Escape', 'destroy'])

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
			const reading = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
			return DRAG_POINTER_EVENTS.map((name) => countCDPListeners(reading, name))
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

/** Names the stage and panels, which carry no accessible roles inside the named specimen. */
export const Z_INDEX_SELECTORS = Object.freeze({
	stage: '.card-body > .ratio',
	panels: '.z-3, .z-2, .z-1',
})

/** Carries a painted length and the length its announced geometry requires. */
export interface SpecimenLength {
	readonly subject: string
	readonly property: string
	readonly actual: number
	readonly expected: number
}

/**
 * Reads each z-index panel's half-stage dimensions and anchored position.
 * @param figure - The named z-index specimen or an independent control.
 * @returns Dimension and position readings for every panel.
 * @throws Thrown when the stage is absent.
 * @example
 * ```ts
 * readPanelLengths(resolveSpecimen('Index over source order'))
 * ```
 */
export function readPanelLengths(figure: Element): readonly SpecimenLength[] {
	const stage = requireValue(figure.querySelector(Z_INDEX_SELECTORS.stage)).getBoundingClientRect()
	return [...figure.querySelectorAll(Z_INDEX_SELECTORS.panels)].flatMap((panel) => {
		const box = panel.getBoundingClientRect()
		const centered = panel.classList.contains('z-2')
		const origin = panel.classList.contains('z-3')
		const subject = origin ? 'z-3' : centered ? 'z-2' : 'z-1'
		return [
			{ subject, property: 'width', actual: box.width, expected: stage.width / 2 },
			{ subject, property: 'height', actual: box.height, expected: stage.height / 2 },
			{
				subject,
				property: 'x',
				actual: centered ? box.x + box.width / 2 : origin ? box.left : box.right,
				expected: centered ? stage.x + stage.width / 2 : origin ? stage.left : stage.right,
			},
			{
				subject,
				property: 'y',
				actual: centered ? box.y + box.height / 2 : origin ? box.top : box.bottom,
				expected: centered ? stage.y + stage.height / 2 : origin ? stage.top : stage.bottom,
			},
		]
	})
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
 * `tests/fixtures/styles/one-half.json`, One Half Light's and One Half Dark's background.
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
 * is one `readContrast` reading. Text set only through descendants is read on those descendants.
 * A field's placeholder is painted by its `::placeholder` pseudo-element, which
 * `collectPlaceholderSubjects` collects and `readColorContrast` measures.
 *
 * @example
 * ```ts
 * collectTextSubjects(document.body).filter((element) => readContrast(element) < 4.5)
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
 * because the border paints over that fill. A pressed selector inside an active list row reads that row's fill, which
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

/** Carries how a badge in a table cell reads against the surface that cell paints. */
export interface BadgeReading {
	/** Holds the contrast of the badge's fill against the cell's surface. */
	readonly fill: number
	/** Holds the contrast of the badge's border against the cell's surface, or `1` where it draws none. */
	readonly border: number
	/** Holds the contrast of the badge's text against its own fill. */
	readonly text: number
}

/**
 * Reads a badge's fill, border, and text against the surface its table cell shows.
 *
 * @param badge - A rendered badge inside a table cell.
 * @returns The fill and border contrast against the cell's surface, and the text contrast against
 * the fill.
 * @throws Thrown when the badge sits in no table cell, the cell paints no inset state shadow, or a
 * color is unreadable.
 *
 * @remarks
 * Bootstrap paints a hover, active, or striped row as an inset `box-shadow` over the cell's own
 * background, and a background-only reading never sees it, so the surface is that shadow
 * composited over the cell's backdrop, which ends on the body's color.
 *
 * @example
 * ```ts
 * readBadgeReading(resolveRendered('cell', 'Open')).fill >= 1.2
 * ```
 */
export function readBadgeReading(badge: Element): BadgeReading {
	const cell = requireValue(badge.closest('td, th'))
	const floor = requireValue(parseCSSColor(readStyle(document.body, 'background-color')))
	const shadow = requireValue(
		parseCSSColor(
			requireValue(/^(.+\)) 0px 0px 0px 9999px inset$/u.exec(readStyle(cell, 'box-shadow'))?.[1]),
		),
	)
	const surface = blendColor(shadow, readBackdrop(cell, floor))
	const fill = readBackdrop(badge, floor)
	const rim = parseCSSColor(readStyle(badge, 'border-top-color'))
	const drawn = readPixels(badge, 'border-top-width') > 0
	return {
		fill: measureContrast(fill, surface),
		border:
			drawn && rim !== undefined && rim[3] > 0
				? measureContrast(blendColor(rim, fill), surface)
				: 1,
		text: readContrast(badge, floor),
	}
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
 * REFUSED_CONTROLS[0] // ['button', 'Submit order']
 * ```
 */
export const REFUSED_CONTROLS: ReadonlyArray<readonly [string, string]> = Object.freeze([
	Object.freeze<readonly [string, string]>(['button', 'Submit order']),
	Object.freeze<readonly [string, string]>(['textbox', 'Ship name']),
	Object.freeze<readonly [string, string]>(['combobox', 'Berth']),
	Object.freeze<readonly [string, string]>(['button', 'Request a berth']),
	Object.freeze<readonly [string, string]>(['button', 'Open invoice']),
	Object.freeze<readonly [string, string]>(['link', 'Manifest LF-0412']),
])

/** Carries one sortable Dispatch table column and the body row orders its sort terms produce. */
export interface DispatchOrder {
	readonly name: string
	/** Carries the authored body row indexes in ascending order. */
	readonly ascending: readonly number[]
	/** Carries the authored body row indexes in descending order. */
	readonly descending: readonly number[]
}

/**
 * Lists each sortable column of the showcase's Dispatch table with the row orders its terms produce.
 *
 * @remarks
 * The indexes name the authored Harbour, Coastal, and Northbound rows. Every order differs from the
 * authored order, so the first tap on any sortable header moves a row. Parcels holds one blank
 * cell, which sorts first ascending and last descending.
 *
 * @example
 * ```ts
 * DISPATCH_ORDERS[0] // { name: 'Reference', ascending: [1, 0, 2], descending: [2, 0, 1] }
 * ```
 */
export const DISPATCH_ORDERS: readonly DispatchOrder[] = Object.freeze([
	Object.freeze({
		name: 'Reference',
		ascending: Object.freeze([1, 0, 2]),
		descending: Object.freeze([2, 0, 1]),
	}),
	Object.freeze({
		name: 'Service',
		ascending: Object.freeze([0, 2, 1]),
		descending: Object.freeze([1, 2, 0]),
	}),
	Object.freeze({
		name: 'Parcels',
		ascending: Object.freeze([1, 2, 0]),
		descending: Object.freeze([0, 2, 1]),
	}),
	Object.freeze({
		name: 'Updated',
		ascending: Object.freeze([2, 0, 1]),
		descending: Object.freeze([1, 0, 2]),
	}),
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
 * FROZEN_CONTROLS[0] // ['Modal', 'Archive project', []]
 * ```
 */
export const FROZEN_CONTROLS: ReadonlyArray<readonly [string, string, readonly string[]]> =
	Object.freeze([
		Object.freeze<readonly [string, string, readonly string[]]>([
			'Modal',
			'Archive project',
			Object.freeze([]),
		]),
		Object.freeze<readonly [string, string, readonly string[]]>([
			'Modal',
			'Save and close',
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
 * await clickAccessible('button', 'Open the archive dialog')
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
 * collectContrastSubjects().map((element) => readContrast(element))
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
			'figure > figcaption > span',
			'figure > figcaption code',
		])
			subjects.push(...region.querySelectorAll(selector))
		if (region.hasAttribute('data-workbench-stage')) {
			const intro = requireValue(
				region.querySelector(`#${CSS.escape(region.id)}-title`)?.parentElement,
			)
			subjects.push(
				...intro.querySelectorAll(
					':scope > p, :scope > h1, :scope > h2, :scope > div > p, :scope > div > span',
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

/** Collects the On this page links owned by one named section region.
 * @param section - The section whose inline navigation is read.
 * @returns Its strip links in document order; no links when it has no strip.
 */
export function collectStripLinks(section: HTMLElement): readonly HTMLAnchorElement[] {
	return Object.freeze([
		...section.querySelectorAll<HTMLAnchorElement>(
			`:scope > nav[aria-labelledby="${CSS.escape(section.id)}-contents-title"] a[href]`,
		),
	])
}

/** Reads the current Contents edge composited over its secondary surface.
 * @returns The edge contrast against the declared secondary background.
 */
export function readEdgeContrast(): number {
	const region = page.getByRole('region', { name: 'Contents', exact: true }).element()
	const current = requireValue(region.querySelector('a[aria-current="location"]'))
	const background = requireValue(parseCSSColor(readStyle(current, '--bs-secondary-bg')))
	const edge = requireValue(parseCSSColor(readStyle(current, 'border-inline-start-color')))
	return measureContrast(blendColor(edge, background), background)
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
	if (summary === null || !isRendered(summary) || summary.getAttribute('aria-expanded') === 'true')
		return
	await clickAccessible('button', 'Contents')
	const panel = requireValue(document.getElementById('contents-panel'))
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
	const link = region.getByRole('link', { name, exact: true })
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
export interface DestinationReading {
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
export function readDestinations(): DestinationReading {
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
			await driveTraversal(() => control, 'Light color mode')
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

/** Enters a reference region through the visible navigation when its destination is inactive.
 * @param name - The specimen's accessible region name.
 */
export async function enterShowcaseRegion(name: string): Promise<void> {
	const { TITLE } = await import('@app/browser')
	if (document.title !== `${name} · ${TITLE}`) await clickContents(name)
}

/**
 * Reads the ids of the named sheets the document head holds, in document order.
 * @returns The id of every `style` element and stylesheet `link` in the head that carries an id.
 * @remarks
 * The test runner's own head elements carry no id, so a mounted showcase reads exactly its
 * `veneer-bootstrap`, `veneer-styles`, and `veneer-themes` sheets, and any other named sheet, an app
 * sheet among them, joins the reading where the head holds it.
 * @example
 * ```ts
 * await buildShowcase()
 * readShellSheets() // ['veneer-bootstrap', 'veneer-styles', 'veneer-themes']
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

/** Carries one reachable control of a page: its role, its accessible name, and the element. */
export interface PageControl {
	/** Holds the control's role, or its lowercased tag where it carries none. */
	readonly role: string
	readonly name: string
	readonly element: HTMLElement
}

// Resolves the one rendered page screen a Pages switcher title names.
function resolvePageScreen(title: string): HTMLElement {
	const screen = Array.from(document.querySelectorAll<HTMLElement>('[data-workbench-screen]')).find(
		(candidate) =>
			candidate.dataset.workbenchTitle === title &&
			candidate.querySelector('[data-workbench-frame]') !== null,
	)
	if (screen === undefined) throw new Error(`No page is titled "${title}"`)
	if (!isRendered(screen)) throw new Error(`The page "${title}" is not the current destination`)
	return screen
}

/**
 * Collects every control a person can reach on the current page, by role and accessible name.
 * @param title - The page's title, the name of its Pages switcher link, such as `Mail`.
 * @returns Each control inside the page's screen that `FOCUSABLE_SELECTOR` matches and that renders
 * and is reachable (laid out, in the sequential focus order, enabled, outside every inert subtree
 * and every other open modal dialog), in document order.
 * @throws Thrown when no page carries the title, or the page is not the current destination.
 * @remarks
 * The population is the page's whole screen: the task heading row with its disclosure and the
 * framed page under it. A control inside a folded menu, a closed drawer, or a hidden tab pane is
 * not rendered and stays out, so the reading follows the state the page is in.
 * @example
 * ```ts
 * await enterPage('Mail')
 * collectPageControls('Mail').map(({ role, name }) => `${role} ${name}`)
 * ```
 */
export function collectPageControls(title: string): readonly PageControl[] {
	const screen = resolvePageScreen(title)
	return Object.freeze(
		Array.from(screen.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
			.filter((element) => isRendered(element) && isReachable(element))
			.map((element) =>
				Object.freeze({
					role: readRole(element) ?? element.localName,
					name: readName(element),
					element,
				}),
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
 * Reads where a carrier sits under the viewport's top edge once an in-app arrival settles.
 * @param target - The carrier the arrival lands: the Examples or Pages switcher, the Overview
 * opening, a reference section's breadcrumb, or an element a link targets.
 * @returns The carrier's top edge in CSS pixels from the viewport's top, after the window's scroll
 * position holds across consecutive frames.
 * @throws Thrown when the carrier is not rendered, or the scroll does not settle within
 * `COMPONENT_WAIT`.
 * @remarks
 * The shell lands a carrier at the larger of the banner's height and the body container's rest
 * offset, so the reading equals the carrier's top at rest on the same destination; a carrier the
 * document's end stops short of that offset reads lower.
 * @example
 * ```ts
 * await enterPage('Mail')
 * await readArrivalOffset(page.getByRole('navigation', { name: 'Pages' }).element()) // 72 at 1280
 * ```
 */
export async function readArrivalOffset(target: Element): Promise<number> {
	if (!isRendered(target)) throw new Error('The arrival carrier is not rendered')
	await settleShowcaseScroll()
	return target.getBoundingClientRect().top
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
 * Lists the `input` types the HTML standard applies the `autocomplete` attribute to.
 * @remarks
 * Every `textarea` and `select` takes the attribute as well. Checkbox, radio, file, submit, image,
 * reset, and button inputs take none.
 * @example
 * ```ts
 * AUTOCOMPLETE_INPUT_TYPES.includes('search') // true
 * ```
 */
export const AUTOCOMPLETE_INPUT_TYPES: readonly string[] = Object.freeze([
	'hidden',
	'text',
	'search',
	'url',
	'tel',
	'email',
	'password',
	'date',
	'month',
	'week',
	'time',
	'datetime-local',
	'number',
	'range',
	'color',
])

/** Carries one form field of the autocomplete census. */
export interface AutocompleteReading {
	readonly element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
	/** Holds `textarea`, `select`, or the input's type as the platform resolves it. */
	readonly control: string
	/** Holds the field's `autocomplete` attribute, or `undefined` where it declares none. */
	readonly token: string | undefined
	/** Reports whether the HTML standard applies the `autocomplete` attribute to the field. */
	readonly applies: boolean
}

/**
 * Collects every `input`, `textarea`, and `select` under a root with its autocomplete reading.
 * @param root - The subtree to census. Default: the document.
 * @returns One reading per field in document order, rendered or not.
 * @example
 * ```ts
 * collectAutocompleteFields().filter(({ applies, token }) => applies && token === undefined) // []
 * ```
 */
export function collectAutocompleteFields(
	root: ParentNode = document,
): readonly AutocompleteReading[] {
	return Object.freeze(
		Array.from(
			root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
				'input, textarea, select',
			),
			(element) => {
				const control = element instanceof HTMLInputElement ? element.type : element.localName
				return Object.freeze({
					element,
					control,
					token: element.getAttribute('autocomplete') ?? undefined,
					applies:
						!(element instanceof HTMLInputElement) || AUTOCOMPLETE_INPUT_TYPES.includes(control),
				})
			},
		),
	)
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
export interface RequiredReading {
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
export function collectRequiredControls(root: ParentNode = document): readonly RequiredReading[] {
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

/**
 * Lists the id of every field the showcase's forms require, grouped by the page or example that holds it.
 * @example
 * ```ts
 * REQUIRED_FIELD_IDS.includes('sign-in-password') // true
 * ```
 */
export const REQUIRED_FIELD_IDS: readonly string[] = Object.freeze([
	'sign-in-email',
	'sign-in-password',
	'sign-in-create-name',
	'sign-in-create-email',
	'sign-in-create-password',
	'sign-in-create-confirm',
	'mail-compose-to',
	'mail-compose-subject',
	'mail-compose-message',
	'accounts-editor-name',
	'accounts-editor-value',
	'launch-contact-name',
	'launch-contact-email',
	'settings-name',
	'settings-email',
	'board-card-title',
	'documents-new-name',
	'documents-rename-name',
	'combobox-port',
	'validation-consignee',
	'validation-booking',
])

/**
 * Lists the data hook of every form summary destination the showcase mounts.
 * @example
 * ```ts
 * document.querySelector(`[${SUMMARY_HOOKS[0]}]`)?.getAttribute('aria-label') // 'Check your sign-in'
 * ```
 */
export const SUMMARY_HOOKS: readonly string[] = Object.freeze([
	'data-sign-in-summary',
	'data-sign-in-create-summary',
	'data-mail-summary',
	'data-accounts-summary',
	'data-launch-summary',
	'data-settings-summary',
])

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
 * PACK_SCREENS[0] // { id: 'overview', title: 'Overview', area: 'Overview', state: 'one-half-arrival' }
 * ```
 */
export const PACK_SCREENS: readonly PackScreen[] = Object.freeze([
	Object.freeze({ id: 'overview', title: 'Overview', area: 'Overview', state: 'one-half-arrival' }),
	Object.freeze({ id: 'board', title: 'Board', area: 'Examples', state: 'one-half-board' }),
	Object.freeze({ id: 'dispatch', title: 'Dispatch', area: 'Pages', state: 'one-half-dispatch' }),
	Object.freeze({
		id: 'settings',
		title: 'Settings',
		area: 'Examples',
		state: 'one-half-settings',
	}),
])

/** Declares canonical workflow names and their exact contiguous journal subsequences. */
export const WORKING_EXAMPLES = Object.freeze([
	Object.freeze({
		id: 'board',
		name: 'showcase journeys Board moves its session card through both stages',
		steps: Object.freeze([
			Object.freeze(['move', 'Next stage Review navigation labels']),
			Object.freeze(['move', 'Next stage Review navigation labels']),
			Object.freeze(['observe', 'Board accessibility']),
			Object.freeze(['observe', 'Board focus order']),
		]),
	}),
	Object.freeze({
		id: 'settings',
		name: 'showcase transport Settings rejects invalid preferences and restores its saved device values',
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
	Object.freeze({
		id: 'records',
		name: 'showcase journeys Records preserves selection, reviews, undoes, and clears an empty filter',
		steps: Object.freeze([
			Object.freeze(['select', 'Select Navigation labels']),
			Object.freeze(['page', 'Records Next']),
			Object.freeze(['select', 'Select Theme contrast']),
			Object.freeze(['review', 'Mark reviewed']),
			Object.freeze(['observe', 'Reviewed Records page 2']),
			Object.freeze(['observe', 'Reviewed Records page 1']),
			Object.freeze(['undo', 'Undo']),
			Object.freeze(['observe', 'Restored Records page 1']),
			Object.freeze(['observe', 'Restored Records page 2']),
			Object.freeze(['observe', 'Records empty accessibility']),
			Object.freeze(['observe', 'Records empty focus order']),
			Object.freeze(['filter', 'Find by title: no such sample']),
			Object.freeze(['clear', 'Clear']),
			Object.freeze(['observe', 'Records accessibility']),
			Object.freeze(['observe', 'Records focus order']),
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
 * @returns The four area destinations followed by the five explicit reference picks.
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
			state: `${id}-one-half`,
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
 * document.title // 'Board · Veneer showcase'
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
 * describeSubject(link, readContrast(link)) // 'a.nav-link "Features" rgba(56, 58, 66, 0.65) on 240,240,240,1 reads 3.78'
 * ```
 */
export function describeSubject(element: Element, ratio: number): string {
	const classes = (element.getAttribute('class') ?? '').trim().replaceAll(/\s+/gu, '.')
	const text = (element.textContent ?? '').trim().replaceAll(/\s+/gu, ' ').slice(0, 40)
	return `${element.localName}${classes === '' ? '' : `.${classes}`} "${text}" ${readStyle(element, 'color')} on ${readBackdrop(element, CANVAS_COLOR).join(',')} reads ${ratio.toFixed(2)}`
}

/** Supplies the document workspace's desktop and narrow layout proof widths. */
export const DOCUMENT_WIDTHS = Object.freeze([1280, 390, 320])

/** Supplies the visible pane hint's Contents discovery queries. */
export const PANE_TERMS = Object.freeze(['panes', 'resizable', 'collapsible'])

/** Supplies the trusted pointer routes that the grouped Board movement accepts. */
export const BOARD_INPUTS = Object.freeze(['mouse', 'touch', 'pen'] as const)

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
		for (const id of ['veneer-bootstrap', 'veneer-styles', 'veneer-themes']) {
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
 * Indexes the rendered role population by accessible name, refusing absent or repeated requests.
 * @param role - The role whose population is resolved.
 * @param options - The role options applied to that population.
 * @returns A lookup requiring exactly one element for each requested name.
 * @throws Thrown when the requested name has no match or has multiple matches.
 * @example
 * ```ts
 * indexByName('heading', { level: 3 })('Containers')
 * ```
 */
export function indexByName(
	role: Parameters<typeof page.getByRole>[0],
	options: Parameters<typeof page.getByRole>[1] = {},
): (name: string) => Element {
	const names = new Map<string, Element[]>()
	for (const element of page.getByRole(role, options).elements()) {
		const name = readName(element)
		const matches = names.get(name) ?? []
		matches.push(element)
		names.set(name, matches)
	}
	return (name) => {
		const matches = names.get(name) ?? []
		if (matches.length !== 1)
			throw new Error(`Role ${role} name "${name}" resolves to ${matches.length} elements`)
		return requireValue(matches[0])
	}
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
 * Reads the color mode the Color mode buttons announce as selected.
 *
 * @returns The theme whose button announces itself pressed.
 * @throws Thrown when both buttons, or neither, announce themselves pressed.
 *
 * @example
 * ```ts
 * readTheme() // 'light'
 * ```
 */
export function readTheme(): Theme {
	const light = readPressed(THEME_LABELS.light)
	if (light === readPressed(THEME_LABELS.dark)) {
		throw new Error(`The Color mode buttons announce ${light ? 'both' : 'neither'} as pressed`)
	}
	return light ? 'light' : 'dark'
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
 * Waits until no finite animation or transition runs anywhere in the document body.
 *
 * @returns A promise resolving after one frame and the settled paint.
 *
 * @example
 * ```ts
 * await clickAccessible('button', 'Dark')
 * await waitForPaint()
 * ```
 */
export async function waitForPaint(): Promise<void> {
	await waitForFrame()
	await waitForAnimations(document.body, COMPONENT_WAIT)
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
		await clickAccessible('button', THEME_LABELS[theme])
		await waitForState('button', THEME_LABELS[theme], 'pressed=true')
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

// Puts the showcase under the arranged color mode; a person reaches it by one button press.
async function arrangeTheme(_showcase: Showcase, theme: Theme): Promise<void> {
	if (readTheme() !== theme) await applyTheme(theme)
}

// Presses the Color mode button the event names, whatever the showcase already shows.
async function actOnTheme(_showcase: Showcase, theme: Theme): Promise<void> {
	await clickAccessible('button', THEME_LABELS[theme])
}

// Reads the pressed pair, the status sentence, and the body background the color mode paints.
async function assertTheme(_showcase: Showcase, theme: Theme): Promise<void> {
	const other: Theme = theme === 'light' ? 'dark' : 'light'
	await waitForState('button', THEME_LABELS[theme], 'pressed=true')
	await waitForState('button', THEME_LABELS[other], 'pressed=false')
	await waitForText(
		'the status names the selected color mode',
		() => readPerception('Showcase state'),
		`${THEME_LABELS[theme]} color mode`,
		{ exact: true },
	)
	await waitForPaint()
	const background = readStyle(document.body, 'background-color')
	const expected = BODY_BACKGROUNDS[theme]
	if (!matchesColor(background, expected)) {
		throw new Error(`The body paints ${background} where ${expected} is expected`)
	}
}

/**
 * Lists the color-mode transitions the Color mode buttons drive, one per button per theme.
 *
 * @remarks
 * The event is the color mode a pressed button selects, which is the value the showcase reads from
 * that button. Each row is named for the button it presses, and the two rows pressing the already
 * selected button leave the theme where they found it.
 *
 * @example
 * ```ts
 * await executeScenarios(THEME_SCENARIOS, () => buildShowcase())
 * ```
 */
export const THEME_SCENARIOS: ReadonlyArray<StateScenario<Theme, Theme, Showcase>> = Object.freeze([
	Object.freeze({
		transition: Object.freeze({
			name: 'light becomes dark through the Dark button',
			from: 'light',
			event: 'dark',
			to: 'dark',
		}),
		arrange: arrangeTheme,
		act: actOnTheme,
		assert: assertTheme,
	}),
	Object.freeze({
		transition: Object.freeze({
			name: 'light stays light through the Light button',
			from: 'light',
			event: 'light',
			to: 'light',
		}),
		arrange: arrangeTheme,
		act: actOnTheme,
		assert: assertTheme,
	}),
	Object.freeze({
		transition: Object.freeze({
			name: 'dark becomes light through the Light button',
			from: 'dark',
			event: 'light',
			to: 'light',
		}),
		arrange: arrangeTheme,
		act: actOnTheme,
		assert: assertTheme,
	}),
	Object.freeze({
		transition: Object.freeze({
			name: 'dark stays dark through the Dark button',
			from: 'dark',
			event: 'dark',
			to: 'dark',
		}),
		arrange: arrangeTheme,
		act: actOnTheme,
		assert: assertTheme,
	}),
])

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

/**
 * Reads the theme pack the Theme button announces as applied.
 *
 * @returns `one-half` when the One Half button announces itself pressed, and `undefined` when it
 * does not, which is Bootstrap's own look.
 * @throws Thrown when no reachable button, or more than one, carries `PACK_LABEL`.
 *
 * @example
 * ```ts
 * readPack() // undefined on a fresh mount with nothing remembered
 * ```
 */
export function readPack(): Pack | undefined {
	return readPressed(PACK_LABEL) ? 'one-half' : undefined
}

/**
 * Applies or removes the One Half pack through its Theme button and waits for the settled paint.
 *
 * @param selected - If `true`, leaves One Half applied; if `false`, leaves Bootstrap's own look.
 * @returns A promise resolving after the button announces the requested pressed state and the paint
 * settles. The button is pressed only when its state differs from the request.
 * @throws Thrown when the button is unreachable or never announces the requested state.
 *
 * @example
 * ```ts
 * await applyPack(true)
 * readPack() // 'one-half'
 * ```
 */
export async function applyPack(selected: boolean): Promise<void> {
	if (readPressed(PACK_LABEL) !== selected) await clickAccessible('button', PACK_LABEL)
	await waitForState('button', PACK_LABEL, `pressed=${selected}`)
	await waitForPaint()
}

// Puts the showcase under the arranged look; a person reaches it by at most one One Half press.
async function arrangePack(_showcase: Showcase, look: Pack | 'bootstrap'): Promise<void> {
	await applyPack(look === 'one-half')
}

// Presses the button the event names: One Half toggles the pack, and Dark selects the color mode.
async function actOnPack(_showcase: Showcase, event: Pack | Theme): Promise<void> {
	await clickAccessible('button', event === 'one-half' ? PACK_LABEL : THEME_LABELS[event])
}

// Reads the pressed state, the root attribute, the status sentence, and the body the look paints.
async function assertPack(_showcase: Showcase, look: Pack | 'bootstrap'): Promise<void> {
	const applied = look === 'one-half'
	await waitForState('button', PACK_LABEL, `pressed=${applied}`)
	const theme = readTheme()
	const attribute = document.documentElement.getAttribute('data-vn-theme')
	if (attribute !== (applied ? 'one-half' : null))
		throw new Error(`The root carries data-vn-theme ${String(attribute)} under ${look}`)
	await waitForText(
		'the status names the color mode and the theme',
		() => readPerception('Showcase state'),
		`${THEME_LABELS[theme]} color mode${applied ? ` with the ${PACK_LABEL} theme` : ''}`,
		{ exact: true },
	)
	await waitForPaint()
	const background = readStyle(document.body, 'background-color')
	const expected = (applied ? PACK_BACKGROUNDS : BODY_BACKGROUNDS)[theme]
	if (!matchesColor(background, expected))
		throw new Error(`The body paints ${background} where ${expected} is expected`)
}

/**
 * Lists the theme transitions the One Half and Dark buttons drive, one per look per button.
 *
 * @remarks
 * A state is the look in effect, Bootstrap's own or the One Half pack, and the event is the value of
 * the pressed button. One Half toggles the pack, and Dark leaves the look where it found it, because
 * the color mode and the theme are separate choices.
 *
 * @example
 * ```ts
 * await executeScenarios(PACK_SCENARIOS, () => buildShowcase())
 * ```
 */
export const PACK_SCENARIOS: ReadonlyArray<
	StateScenario<Pack | 'bootstrap', Pack | Theme, Showcase>
> = Object.freeze([
	Object.freeze({
		transition: Object.freeze({
			name: 'Bootstrap becomes One Half through the One Half button',
			from: 'bootstrap',
			event: 'one-half',
			to: 'one-half',
		}),
		arrange: arrangePack,
		act: actOnPack,
		assert: assertPack,
	}),
	Object.freeze({
		transition: Object.freeze({
			name: 'One Half becomes Bootstrap through the One Half button',
			from: 'one-half',
			event: 'one-half',
			to: 'bootstrap',
		}),
		arrange: arrangePack,
		act: actOnPack,
		assert: assertPack,
	}),
	Object.freeze({
		transition: Object.freeze({
			name: 'One Half stays through the Dark button',
			from: 'one-half',
			event: 'dark',
			to: 'one-half',
		}),
		arrange: arrangePack,
		act: actOnPack,
		assert: assertPack,
	}),
	Object.freeze({
		transition: Object.freeze({
			name: 'Bootstrap stays through the Dark button',
			from: 'bootstrap',
			event: 'dark',
			to: 'bootstrap',
		}),
		arrange: arrangePack,
		act: actOnPack,
		assert: assertPack,
	}),
])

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

/** Carries a component's specimen alongside its shared statechart phases. */
export interface ComponentScenario<S extends string = string> extends StateScenario<
	S,
	string,
	ComponentSpecimen
> {
	readonly specimen: ComponentSpecimen
}

/** Describes a component table and the variant that owns its interface readings. */
export interface ComponentTable {
	readonly family: string
	readonly section: string
	readonly variant: string
	/** If true, runs both motion preferences; if false, runs default motion alone. */
	readonly motion: boolean
	readonly scenarios: readonly ComponentScenario[]
	readonly state: (context: ComponentSpecimen) => string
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
		opener: 'Open the archive dialog',
	},
	{
		id: 'offcanvas-disabled-dismiss',
		region: 'Offcanvas',
		target: 'offcanvas-live-start',
		opener: 'Open the start panel',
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
		const hovered = readContrast(button)
		await driveHold(() => button, readName(button))
		await waitForAnimations(button, COMPONENT_WAIT)
		if (!button.matches(':active')) throw new Error('The outline press missed its button')
		const press = readStyle(button, 'color')
		const pressed = readContrast(button)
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

/** Reads engine tip panels outside the bound state, excluding nested static specimens.
 * @param panel - The panel owned by the bound state, if present.
 * @returns Direct body children carrying a tip base class other than the owned panel.
 */
export function readStrayTipPanels(panel: Element | undefined): readonly Element[] {
	return [...document.body.children].filter(
		(element) =>
			element !== panel &&
			(element.classList.contains(CLASS_NAMES.bootstrap.components.tooltip.base) ||
				element.classList.contains(CLASS_NAMES.bootstrap.components.popover.base)),
	)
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
	const pack = look.pack ? ' data-vn-theme="one-half"' : ''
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
	const pack = look.pack ? ' data-vn-theme="one-half"' : ''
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
		`<div class="dropdown-menu show position-static"><a class="dropdown-item ${state}" href="#" data-state="item-anchor" ${aria}>Archive</a><button type="button" class="dropdown-item" data-state="item-button" ${state}>Export</button></div>`,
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
 * Reads a disabled subject's text against the surface that paints behind it.
 *
 * @param subject - A rendered element that carries its own text, or a text control's value.
 * @returns The contrast ratio `readContrast` reports, except that a floating label reads against the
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
		? readContrast(subject)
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
 * Reads the contrast a painted color of the element with an id reads against a stage.
 *
 * @param root - The element that holds the element with that id.
 * @param stage - The element whose backdrop the paint sits on.
 * @param id - The `id` of the element whose own paint to read.
 * @param property - The resolved color property to read.
 * @returns The contrast `readPaintContrast` reads for that element.
 *
 * @example
 * ```ts
 * readPaintContrastById(root, stage, 'solid', 'background-color') // 21
 * ```
 */
export function readPaintContrastById(
	root: ParentNode,
	stage: Element,
	id: string,
	property: 'background-color' | 'border-top-color',
): number {
	return readPaintContrast(requireValue(root.querySelector(`#${id}`)), stage, property)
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
 * Reads the line boxes of the run a root holds under a `data-run` name.
 *
 * @param root - The element that holds the run.
 * @param name - The run's `data-run` value.
 * @returns The boxes `readLineBoxes` reads for that run.
 *
 * @example
 * ```ts
 * readRunBoxes(root, 'start').map((box) => box.left)
 * ```
 */
export function readRunBoxes(root: ParentNode, name: string): readonly DOMRect[] {
	return readLineBoxes(requireValue(root.querySelector(`[data-run="${name}"]`)))
}

/**
 * Builds a table-cell badge's markup.
 *
 * @param fill - The badge's background.
 * @param border - The badge's border shorthand.
 * @returns A `span` that paints that fill and border.
 *
 * @example
 * ```ts
 * buildBadgeMarkup('#e9ecef', '0 solid transparent')
 * ```
 */
export function buildBadgeMarkup(fill: string, border: string): string {
	return `<span style="display: inline-block; padding: 2px 6px; color: #212529; background: ${fill}; border: ${border}">Open</span>`
}

/**
 * Builds the markup of a table cell that paints a state shadow.
 *
 * @param shadow - The color of the cell's inset shadow.
 * @param content - The cell's inner markup.
 * @returns A `td` on a white fill whose inset shadow covers it.
 *
 * @example
 * ```ts
 * buildShadowCell('rgba(0, 0, 0, 0.1)', buildBadgeMarkup('#e9ecef', '0 solid transparent'))
 * ```
 */
export function buildShadowCell(shadow: string, content: string): string {
	return `<td style="background: #ffffff; box-shadow: inset 0 0 0 9999px ${shadow}">${content}</td>`
}

/**
 * Lists the token groups whose figure holds an empty catalog table last in its card body.
 *
 * @param root - The section that holds the figures, each under `tokens-{group}`.
 * @param groups - The token group names to look for.
 * @returns The groups whose figure holds such a catalog, in the order given.
 *
 * @example
 * ```ts
 * collectCatalogs(tokens, ['color', 'tree']) // ['color', 'tree']
 * ```
 */
export function collectCatalogs(root: ParentNode, groups: readonly string[]): readonly string[] {
	return groups.filter(
		(key) =>
			root.querySelector(`#tokens-${key} .card-body > table:last-child > tbody:empty`) !== null,
	)
}

/**
 * Lists the ids of the elements whose text or accessible labels use the word `frozen`.
 *
 * @param elements - The elements to read, each with its labelled descendants.
 * @returns The `id` of each element that speaks the word, in order.
 *
 * @example
 * ```ts
 * collectFrozenWordIds([section]) // []
 * ```
 */
export function collectFrozenWordIds(elements: readonly Element[]): readonly string[] {
	return elements.flatMap((element) => {
		const words = [
			element.textContent,
			...[...element.querySelectorAll('[aria-label]')].map((labelled) =>
				labelled.getAttribute('aria-label'),
			),
		]
		return words.some((word) => /\bfrozen\b/iu.test(word ?? '')) ? [element.id] : []
	})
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
 * Lists the class tokens of elements that are not display utilities.
 *
 * @param elements - The elements to read.
 * @returns Each class token that does not start with `d-`, in element then token order.
 *
 * @example
 * ```ts
 * collectNonDisplayTokens(marks) // []
 * ```
 */
export function collectNonDisplayTokens(elements: readonly Element[]): readonly string[] {
	return elements.flatMap((element) =>
		[...element.classList].filter((token) => !token.startsWith('d-')),
	)
}

/**
 * Reads the control type of every control the element with an id holds.
 *
 * @param root - The element that holds the controls.
 * @param id - The `id` of the element whose controls to read.
 * @returns The `type` of each input and the tag name of every other control, in order.
 *
 * @example
 * ```ts
 * readControlTypes(section, 'reboot-controls') // ['text', ..., 'select', 'textarea', 'button']
 * ```
 */
export function readControlTypes(root: ParentNode, id: string): readonly string[] {
	return [
		...requireValue(root.querySelector(`#${id}`)).querySelectorAll(
			'input, select, textarea, button',
		),
	].map((control) => (control instanceof HTMLInputElement ? control.type : control.localName))
}

/**
 * Lists the elements that carry a `class` attribute.
 *
 * @param elements - The elements to read.
 * @returns The elements that carry the attribute, in order.
 *
 * @example
 * ```ts
 * collectClassed(controls) // []
 * ```
 */
export function collectClassed(elements: readonly Element[]): readonly Element[] {
	return elements.filter((element) => element.hasAttribute('class'))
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
 * readFocusStops(region) // ['button "Customs status"']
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
 * Reads the accessible names of the dismiss controls an element exposes.
 *
 * @param region - The element that holds the controls.
 * @returns The name of each close button not hidden from the tree, in order.
 *
 * @example
 * ```ts
 * readDismissNames(region) // ['Close the notice']
 * ```
 */
export function readDismissNames(region: Element): readonly string[] {
	return [...region.querySelectorAll('.btn-close:not([aria-hidden="true"])')].map((control) =>
		readName(control),
	)
}

/**
 * Lists the dismiss controls whose name speaks of a state rather than an action.
 *
 * @param region - The element that holds the controls.
 * @returns The names that contain `frozen`, `disabled`, `preview`, or `dismissal`.
 *
 * @example
 * ```ts
 * readDismissStates(region) // []
 * ```
 */
export function readDismissStates(region: Element): readonly string[] {
	return readDismissNames(region).filter((name) => /frozen|disabled|preview|dismissal/iu.test(name))
}

/**
 * Lists the icons of an element that the accessibility tree still exposes.
 *
 * @param region - The element that holds the icons.
 * @returns Each `svg` that has no `aria-hidden` ancestor or itself.
 *
 * @example
 * ```ts
 * collectExposedIcons(region) // []
 * ```
 */
export function collectExposedIcons(region: Element): readonly Element[] {
	return [...region.querySelectorAll('svg')].filter(
		(svg) => svg.closest('[aria-hidden="true"]') === null,
	)
}

/**
 * Reads how a frame mirrors its disclosure marker, closed chevron, and link order.
 *
 * @param frame - The frame that holds a summary, a collapsed tree item, and navigation links.
 * @returns The summary's marker transform, the collapsed item's chevron transform, and whether the first link sits right of the last.
 *
 * @example
 * ```ts
 * readFrameMirror(frame)[2] // true inside a right-to-left frame
 * ```
 */
export function readFrameMirror(frame: Element): readonly [string, string, boolean] {
	const links = [...frame.querySelectorAll('.nav-link')]
	return [
		readStyle(requireValue(frame.querySelector('summary')), 'transform', '::before'),
		readStyle(
			requireValue(frame.querySelector('[role="treeitem"][aria-expanded="false"]')),
			'transform',
			'::before',
		),
		requireValue(links[0]).getBoundingClientRect().left >
			requireValue(links.at(-1)).getBoundingClientRect().left,
	]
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
 * readDisabledStates(section, ['Save dispatch preferences']) // [true]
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
 * Reports whether an element has a box in the layout.
 *
 * @param element - The element to read.
 * @returns `true` when the element has at least one client rectangle.
 *
 * @example
 * ```ts
 * hasBoxes(document.body) // true
 * ```
 */
export function hasBoxes(element: Element): boolean {
	return element.getClientRects().length > 0
}

/**
 * Lists the marks of a strip that render.
 *
 * @param strip - The element whose children are the marks.
 * @param rendered - Whether a mark counts as rendered, such as `hasBoxes` or `isRendered`.
 * @returns The trimmed text of each mark that renders.
 *
 * @example
 * ```ts
 * readActiveMarks(strip, hasBoxes) // ['sm, 576 px and up']
 * ```
 */
export function readActiveMarks(
	strip: Element,
	rendered: (mark: Element) => boolean,
): readonly string[] {
	return [...strip.children].filter(rendered).map((mark) => mark.textContent.trim())
}

/**
 * Builds the refusal text for a target that is not visible and focus-reachable.
 *
 * @param name - The accessible name of the target.
 * @returns The message the interaction helpers refuse with.
 *
 * @example
 * ```ts
 * buildUnreachableRefusal('Save') // 'Interactive target "Save" is not visible and focus-reachable'
 * ```
 */
export function buildUnreachableRefusal(name: string): string {
	return `Interactive target "${name}" is not visible and focus-reachable`
}

/**
 * Reads the theme pack the header announces, naming Bootstrap's own look.
 *
 * @returns `one-half` when that pack is applied, `bootstrap` otherwise.
 *
 * @example
 * ```ts
 * readPackName() // 'bootstrap' on a fresh mount
 * ```
 */
export function readPackName(): 'one-half' | 'bootstrap' {
	return readPack() ?? 'bootstrap'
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
 * Reads how far a log or the page has scrolled.
 *
 * @param log - The log element.
 * @param bounded - Whether the log is a bounded scroller; otherwise the page scrolls.
 * @returns The log's `scrollTop` when bounded, the page's `scrollY` otherwise.
 *
 * @example
 * ```ts
 * readFollowOffset(log, true) // 0
 * ```
 */
export function readFollowOffset(log: Element, bounded: boolean): number {
	return bounded ? log.scrollTop : scrollY
}

/**
 * Resolves the unit and signed value a relative-time element prints for an instant.
 *
 * @param instant - The instant the element shows.
 * @param clock - The present instant.
 * @returns The largest unit of year, month, week, day, hour, or minute that the gap fills, and the signed count; second and zero when none does.
 *
 * @example
 * ```ts
 * resolveRelativeTime(new Date(Date.now() - 3_600_000), new Date()) // { unit: 'hour', value: -1 }
 * ```
 */
export function resolveRelativeTime(
	instant: Date,
	clock: Date,
): { readonly unit: Intl.RelativeTimeFormatUnit; readonly value: number } {
	const difference = instant.getTime() - clock.getTime()
	const earlier = instant < clock ? instant : clock
	const later = instant < clock ? clock : instant
	const months =
		(later.getFullYear() - earlier.getFullYear()) * 12 +
		later.getMonth() -
		earlier.getMonth() -
		Number(later.getDate() < earlier.getDate())
	if (months >= 12) return { unit: 'year', value: Math.sign(difference) * Math.floor(months / 12) }
	if (months > 0) return { unit: 'month', value: Math.sign(difference) * months }
	const spans = [
		['week', 604800000],
		['day', 86400000],
		['hour', 3600000],
		['minute', 60000],
	] as const
	const reached = spans.find(([, span]) => Math.abs(difference) >= span)
	return reached === undefined
		? { unit: 'second', value: 0 }
		: { unit: reached[0], value: Math.trunc(difference / reached[1]) }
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
 * Reads the value, bounds, and orientation a separator announces.
 *
 * @param separator - The separator element.
 * @returns Its `aria-valuenow`, `aria-valuemin`, `aria-valuemax`, and `aria-orientation`.
 *
 * @example
 * ```ts
 * readSeparatorRange(separator) // ['50', '0', '90', 'vertical']
 * ```
 */
export function readSeparatorRange(separator: Element): ReadonlyArray<string | null> {
	return ['aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-orientation'].map((name) =>
		separator.getAttribute(name),
	)
}

/**
 * Lists the fields that are user-invalid and draw the invalid border.
 *
 * @param fields - The fields to read.
 * @param invalid - The invalid color the border must match.
 * @returns The fields that match `:user-invalid` and paint that top border color, in order.
 *
 * @example
 * ```ts
 * collectMarkedInvalid(fields, readToken(fields[0], '--bs-form-invalid-color')) // []
 * ```
 */
export function collectMarkedInvalid(
	fields: readonly HTMLElement[],
	invalid: string,
): readonly HTMLElement[] {
	return fields.filter(
		(field) =>
			field.matches(':user-invalid') && matchesColor(readStyle(field, 'border-top-color'), invalid),
	)
}

/**
 * Lists the controls an element with an id holds.
 *
 * @param id - The `id` of the element that holds the controls.
 * @returns Each input, select, textarea, and button under it, in document order.
 * @throws An `Error` when no element has that id.
 *
 * @example
 * ```ts
 * collectControlsById('reboot-disabled') // [input, select, ...]
 * ```
 */
export function collectControlsById(id: string): readonly HTMLElement[] {
	return [
		...requireValue(document.getElementById(id)).querySelectorAll<HTMLElement>(
			'input, select, textarea, button',
		),
	]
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
 * Lists the applicable form fields of the workbench that declare no `autocomplete`.
 *
 * @returns One `control#id` entry per field the HTML standard applies the attribute to and that declares none.
 *
 * @example
 * ```ts
 * readMissingAutocomplete() // []
 * ```
 */
export function readMissingAutocomplete(): readonly string[] {
	return collectAutocompleteFields(requireValue(document.querySelector('[data-workbench]')))
		.filter(({ applies, token }) => applies && token === undefined)
		.map(({ element, control }) => `${control}#${element.id}`)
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
	const pack = look.pack ? ' data-vn-theme="one-half"' : ''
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
	const pack = look.pack ? ' data-vn-theme="one-half"' : ''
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
export interface RingReading {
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
export function readFocusRing(control: Element, worn?: Element): RingReading {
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
 * const readings = await readFocusWalk(renderContrastLook(CONTRAST_LOOKS[0], '', FOCUS_CONTROLS))
 * ```
 */
export async function readFocusWalk(
	root: Element,
	start: HTMLElement | null = root.querySelector<HTMLElement>('[data-start]'),
): Promise<readonly RingReading[]> {
	if (start === null) throw new Error('The root holds no start element')
	start.focus()
	if (document.activeElement !== start) throw new Error('The start element cannot take focus')
	const readings: RingReading[] = []
	await walkFocus((focused) => {
		if (focused === start) return false
		if (!root.contains(focused) || focused.hasAttribute('data-end')) return true
		const label = focused.matches('.btn-check') ? focused.nextElementSibling : null
		readings.push(readFocusRing(focused, label instanceof HTMLElement ? label : undefined))
		return false
	})
	// The walk also returns on a revisit, which leaves focus on a stop inside the root.
	const landed = document.activeElement
	if (landed instanceof HTMLElement && root.contains(landed) && !landed.hasAttribute('data-end'))
		throw new Error('The focus walk did not end')
	return readings
}

/**
 * Collects the readings that show no focus at all: a control that does not match `:focus-visible`,
 * or one that paints neither an outline nor a shadow.
 *
 * @param readings - Ring readings taken after a keyboard focus.
 * @returns Each reading that is not visible, or whose outline is `none`, `hidden`, or zero wide while
 * its `box-shadow` is `none`. The browser's own `auto` outline counts as shown at any resolved width,
 * and `collectBrowserOutlines` is the reading that refuses it.
 *
 * @remarks
 * The pack's ring is a shadow on a component and the floor's outline elsewhere, translucent in the
 * default pack, so this reading asks only that focus shows, not that it reaches a contrast bar.
 *
 * @example
 * ```ts
 * collectBareFocus(await readShowcaseRings()).map(({ name, label }) => `${name} ${label}`)
 * ```
 */
export function collectBareFocus(readings: readonly RingReading[]): readonly RingReading[] {
	return Object.freeze(
		readings.filter(
			(reading) =>
				!reading.visible ||
				(reading.style !== 'auto' &&
					(reading.style === 'none' || reading.style === 'hidden' || reading.width === 0) &&
					reading.shadow === 'none'),
		),
	)
}

/**
 * Collects the readings that draw the heavy ring: one solid outline, of any width, in the control's
 * own emphasis color, near black on the light body and near white on the dark one.
 *
 * @param readings - Ring readings taken after a keyboard focus.
 * @returns Each visible reading whose outline is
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
export function collectHeavyRings(readings: readonly RingReading[]): readonly RingReading[] {
	return Object.freeze(
		readings.filter(
			(reading) =>
				reading.visible &&
				reading.style === 'solid' &&
				reading.width > 0 &&
				reading.emphasis !== '' &&
				matchesColor(reading.color, reading.emphasis),
		),
	)
}

// One ring of a resolved `box-shadow`: a color, no offset, no blur, and a spread.
const RING_SHADOW_PATTERN = /([a-z-]+\([^)]*\)) 0px 0px 0px ([0-9.]+)px/gu

/**
 * Collects the readings that draw a near-black ring: an outline, or a shadow of a spread with no
 * offset and no blur, over half opaque and under 3:1 against black.
 *
 * @param readings - Ring readings taken after a keyboard focus.
 * @returns Each visible reading that paints such a ring.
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
export function collectDarkRings(readings: readonly RingReading[]): readonly RingReading[] {
	return Object.freeze(
		readings.filter((reading) => {
			if (!reading.visible) return false
			const outlined = reading.style !== 'none' && reading.style !== 'hidden' && reading.width > 0
			const colors = [
				...(outlined ? [reading.color] : []),
				...Array.from(reading.shadow.matchAll(RING_SHADOW_PATTERN), ([, color, spread]) =>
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
export function collectBrowserOutlines(readings: readonly RingReading[]): readonly RingReading[] {
	return Object.freeze(readings.filter((reading) => reading.visible && reading.style === 'auto'))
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
export async function readShowcaseTargets(): Promise<readonly RingReading[]> {
	const targets = [...document.querySelectorAll<HTMLElement>('[tabindex^="-"]')].filter(
		(target) => isRendered(target) && target.closest('[inert]') === null,
	)
	const first = document.querySelector<HTMLElement>('button, a[href], input, select, textarea')
	if (first !== null) first.focus({ preventScroll: true })
	await pressKeys('{Tab}')
	const readings: RingReading[] = []
	for (const target of targets) {
		target.focus({ preventScroll: true })
		if (document.activeElement !== target)
			throw new Error(`The target ${readName(target)} did not take focus`)
		readings.push(readFocusRing(target))
	}
	return Object.freeze(readings)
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
 * on the label that follows it. The ring reads against the surface that the control's ancestors paint,
 * so a control that overlays a surface no ancestor paints needs its own reading.
 *
 * @example
 * ```ts
 * const readings = await readShowcaseRings()
 * readings.filter(({ ratio }) => ratio === undefined || ratio < 3)
 * ```
 */
export async function readShowcaseRings(
	excluded = OVERLAID_CONTROLS,
): Promise<readonly RingReading[]> {
	const controls = collectShowcaseControls().filter(
		(control) => isReachable(control) && !control.matches(excluded),
	)
	const first = requireValue(controls[0])
	first.focus({ preventScroll: true })
	await pressKeys('{Tab}')
	const readings: RingReading[] = []
	for (const control of controls) {
		control.focus({ preventScroll: true })
		if (document.activeElement !== control)
			throw new Error(`The control ${readName(control)} did not take focus`)
		const label = control.matches('.btn-check') ? control.nextElementSibling : null
		readings.push(readFocusRing(control, label instanceof HTMLElement ? label : undefined))
	}
	return Object.freeze(readings)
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
				: value.split(',').map((target) => target.trim().replace(/^#/u, ''))
			for (const target of targets)
				if (target && !ids.includes(target))
					findings.push(`${element.id || element.localName} ${attribute}: ${target}`)
		}
	}
	return findings
}

/** Reads absent registry leaves after a real dismissal or close. */
export async function collectMissingShowcaseClasses(): Promise<readonly string[]> {
	const tokens = readClasses(document.body)
	return collectLeaves(CLASS_NAMES.bootstrap)
		.map(([, name]) => name)
		.filter((name) => !tokens.has(name))
}

/** Derives frozen engine states from the shipped markup, including static active navigation.
 * @returns Frozen roots in document order, without live toggle or dismissal routes.
 */
export function collectFrozenShowcase(): readonly HTMLElement[] {
	return [
		...document.querySelectorAll<HTMLElement>(
			'#state-classes figure, figure .btn.active, figure .accordion, figure .carousel, figure .modal.show, figure .offcanvas.show, figure .offcanvas.showing, figure .offcanvas.hiding, figure .collapsing, figure .carousel-item-next, figure .carousel-item-prev, figure .tooltip.show, figure .popover.show, figure .dropdown-menu.show, figure .nav-link.active, figure .list-group-item.active, figure .alert-dismissible',
		),
	].filter(
		(element) =>
			!element.matches('[data-bs-toggle]') &&
			element.querySelector(
				'[data-bs-toggle], [data-bs-dismiss], [data-bs-slide], [data-bs-slide-to]',
			) === null,
	)
}

/** Serializes frozen classes and ARIA attributes byte for byte.
 * @param roots - The pre-boot population, retained through every interaction.
 * @returns The attributes of each root and descendant in markup order.
 */
export function readFrozenShowcase(roots: readonly HTMLElement[]): readonly string[] {
	return roots.flatMap((root) =>
		[root, ...root.querySelectorAll('*')].map(
			(element) =>
				`${element.isConnected}:` +
				[...element.attributes]
					.filter(({ name }) => name === 'class' || name.startsWith('aria-'))
					.map(({ name, value }) => `${name}=${value}`)
					.join('\n'),
		),
	)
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

/** Observes an unchanged row's specimen and checks its independent rendered state.
 * Tooltip and popover roots are the trigger and its ARIA-controlled and described elements;
 * a sibling inside the same figure is an independent specimen. Other families observe the
 * trigger's figure (or region) and its engine-resolved targets, including targets outside it.
 * @param scenario - The unchanged transition to observe.
 * @param context - The mounted specimen.
 * @param state - The independent rendered-state reader.
 * @param family - The component family whose lifecycle events are recorded.
 */
export async function observeShowcaseRefusal(
	scenario: ComponentScenario,
	context: ComponentSpecimen,
	state: ComponentTable['state'],
	family: string,
): Promise<void> {
	const profile =
		family === 'accordion' || family.startsWith('navbar')
			? 'collapse'
			: family.startsWith('responsive-offcanvas')
				? 'offcanvas'
				: requireValue(family.split('-')[0])
	const trigger = context.buttons?.get(context.control) ?? context.tabs?.get(context.control)
	const root =
		profile === 'tooltip' || profile === 'popover'
			? requireValue(trigger)
			: (trigger?.closest('figure') ??
				page.getByRole('region', { name: context.region, exact: true }).element())
	const roots = [root]
	if (profile === 'tooltip' || profile === 'popover') {
		for (const attribute of ['aria-controls', 'aria-describedby']) {
			for (const id of trigger?.getAttribute(attribute)?.split(/\s+/u) ?? []) {
				const target = document.getElementById(id)
				if (target && !root.contains(target)) roots.push(target)
			}
		}
	} else if (trigger)
		roots.push(...resolveTargets(trigger).filter((target) => !root.contains(target)))
	await observeShowcaseStability(roots, profile, () =>
		scenario.act(context, scenario.transition.event),
	)
	if (state(context) !== scenario.transition.to)
		throw new Error(`Refusal changed state: ${scenario.transition.name}`)
}

/** Wraps unchanged rows in a lifecycle stability observation without changing their acts.
 * @param table - The table and its independent state reader.
 * @returns Rows with the original arrangement and assertions.
 */
export function guardShowcaseScenarios(table: ComponentTable): readonly ComponentScenario[] {
	return table.scenarios.map((row) => {
		const scenario = row
		return {
			...scenario,
			act: async (context, event) => {
				if (scenario.transition.from === scenario.transition.to)
					await observeShowcaseRefusal(scenario, context, table.state, table.family)
				else await scenario.act(context, event)
			},
			assert: async (context, state) => {
				const repeated =
					scenario.transition.event === '{Enter}{Enter}' && disclosureBursts.get(context) === 2
				const destination = repeated
					? table.family === 'accordion'
						? scenario.transition.from === context.control
							? context.control
							: 'none'
						: scenario.transition.from
					: state
				await scenario.assert(context, destination)
				const references = collectShowcaseReferences()
				if (references.length > 0) throw new Error(`Showcase references: ${references.join(', ')}`)
				const missing = await collectMissingShowcaseClasses()
				if (missing.length > 0) throw new Error(`Showcase missing leaves: ${missing.join(', ')}`)
			},
		}
	})
}

/**
 * Executes a showcase table and retains the errors its announcer records for failing rows.
 * @param harness - The mounted table whose rows and announcer report the same run.
 * @returns The failing row names together with their recorded errors, in table order.
 */
export async function executeShowcaseHarness(
	harness: HarnessInterface,
): Promise<readonly string[]> {
	const announcements: string[] = []
	const logged = new Set<string>()
	const observer = new MutationObserver((records) => {
		for (const record of records)
			for (const node of record.addedNodes) announcements.push(node.textContent ?? '')
		for (const row of harness.failures) {
			if (logged.has(row)) continue
			const cause = requireValue(
				announcements.find((sentence) => sentence.startsWith(`${row}:`)),
				`No recorded error for ${row}`,
			)
			console.error('Statechart row failed', JSON.stringify({ row, cause }))
			logged.add(row)
		}
	})
	observer.observe(page.elementLocator(harness.root).getByRole('status').element(), {
		childList: true,
	})
	try {
		await harness.execute()
		return harness.failures.map((name) =>
			requireValue(
				announcements.find((sentence) => sentence.startsWith(`${name}:`)),
				`No recorded error for ${name}`,
			),
		)
	} finally {
		observer.disconnect()
	}
}

const componentRegions = new Map<string, Pick<ComponentSpecimen, 'buttons' | 'tabs'>>()
const disclosureBursts = new WeakMap<ComponentSpecimen, number>()

/** Dismisses preceding live dialogs through their visible controls before a specimen changes.
 * @param except - The current specimen dialog to leave in its declared state.
 */
export async function closeComponentDialogs(except?: Element): Promise<void> {
	for (const open of page.getByRole('dialog').elements()) {
		if (open === except || !isRendered(open)) continue
		const dismiss = page
			.getByRole('dialog', { name: readName(open), exact: true })
			.getByRole('button')
			.elements()
			.find((button) => button.hasAttribute('data-bs-dismiss') && isReachable(button))
		await clickDialogControl(readName(open), readName(requireValue(dismiss)))
		await waitForCondition('the preceding dialog closes', () => !isRendered(open), COMPONENT_WAIT)
		await waitForCondition(
			'the preceding backdrop closes',
			() => collectOverlays().length === 0,
			COMPONENT_WAIT,
		)
	}
}

/**
 * Reuses the mounted showcase, restoring a specimen removed by alert dismissal.
 * @param scenario - The table row whose specimen is required.
 * @param variant - The journey project's theme and viewport.
 * @returns The specimen shared by the row's phases.
 */
export async function buildComponent(
	scenario: ComponentScenario,
	variant: JourneyVariant,
): Promise<ComponentSpecimen> {
	if (SHOWCASE_MOUNT.mounted) {
		if (
			document
				.querySelector('[data-workbench-screen]:not([hidden])')
				?.getAttribute('data-workbench-title') !== scenario.specimen.region
		)
			await closeComponentDialogs()
		await enterShowcaseRegion(scenario.specimen.region)
	}
	if (
		!SHOWCASE_MOUNT.mounted ||
		((scenario.arrange === arrangeAlertVisibility ||
			(scenario.arrange === arrangeToastVisibility && scenario.specimen.opener === undefined)) &&
			scenario.specimen.text !== undefined &&
			!readPerception(scenario.specimen.region).includes(scenario.specimen.text))
	) {
		await buildJourney(variant, !matchMedia('(prefers-reduced-motion: reduce)').matches)
	}
	await enterShowcaseRegion(scenario.specimen.region)
	if (scenario.specimen.dialog !== undefined && scenario.specimen.opener !== undefined)
		await openComponentDialog(scenario.specimen)
	const regionKey = `${scenario.specimen.region}:${scenario.specimen.navigation ?? scenario.specimen.opener ?? ''}`
	const existing = componentRegions.get(regionKey)
	if (existing !== undefined) return { ...scenario.specimen, ...existing }
	const scope =
		scenario.specimen.navigation === undefined
			? page.getByRole('region', { name: scenario.specimen.region, exact: true })
			: page.getByRole('navigation', { name: scenario.specimen.navigation, exact: true })
	const controls = {
		buttons: new Map(
			scope
				.getByRole('button', { includeHidden: true })
				.elements()
				.filter((element): element is HTMLElement => element instanceof HTMLElement)
				// Retain hidden dismissal controls, but let a reachable namesake own the reading.
				.toSorted((left, right) => Number(isReachable(left)) - Number(isReachable(right)))
				.map((element) => [readName(element), element]),
		),
		tabs: new Map(
			scope
				.getByRole('tab', { includeHidden: true })
				.elements()
				.filter((element): element is HTMLElement => element instanceof HTMLElement)
				.map((element) => [readName(element), element]),
		),
	}
	componentRegions.set(regionKey, controls)
	return { ...scenario.specimen, ...controls }
}

/**
 * Reads a toggle button's announced pressed state inside its named section.
 * @param context - The specimen's region and accessible control name.
 * @returns The state announced by aria-pressed.
 */
export function readButtonSelection(
	context: ComponentSpecimen,
): `pressed=${BootstrapButtonInterface['active']}` {
	return readStates(resolveAccessibleWithin(context.region, 'button', context.control)).includes(
		'pressed=true',
	)
		? 'pressed=true'
		: 'pressed=false'
}

async function arrangeButtonSelection(
	context: ComponentSpecimen,
	state: `pressed=${BootstrapButtonInterface['active']}`,
): Promise<void> {
	if (document.activeElement !== context.buttons?.get(context.control))
		await clickAccessibleWithin(context.region, 'button', context.control)
	if (readButtonSelection(context) !== state)
		await clickAccessibleWithin(context.region, 'button', context.control)
	await assertButtonSelection(context, state)
}

async function actOnComponentButton(context: ComponentSpecimen, event: string): Promise<void> {
	if (event === 'click' && context.navigation !== undefined)
		await clickNavigationControl(context.navigation, context.control)
	else if (event === 'click') await clickAccessibleWithin(context.region, 'button', context.control)
	else await pressKeys(event)
}

async function assertButtonSelection(
	context: ComponentSpecimen,
	state: `pressed=${BootstrapButtonInterface['active']}`,
): Promise<void> {
	await waitForCondition(
		`${context.region} ${context.control} announces ${state}`,
		() => readButtonSelection(context) === state,
		COMPONENT_WAIT,
	)
}

/** Lists click, keyboard activation, and unchanged Escape doors on every live toggle button. */
export const BUTTON_SCENARIOS: ReadonlyArray<
	ComponentScenario<`pressed=${BootstrapButtonInterface['active']}`>
> = Object.freeze(
	[
		{ region: 'Buttons', control: 'Email updates' },
		{ region: 'Buttons', control: 'Desktop alerts' },
		{ region: 'JavaScript', control: 'Toggle selection' },
	]
		.flatMap((specimen) =>
			[false, true].flatMap((pressed) =>
				['click', '{Enter}', ' ', '{Escape}'].map(
					(event): ComponentScenario<`pressed=${BootstrapButtonInterface['active']}`> => ({
						specimen,
						transition: {
							name: `${specimen.control} ${pressed} through ${event}`,
							from: `pressed=${pressed}`,
							event,
							to: `pressed=${event === '{Escape}' ? pressed : !pressed}`,
						},
						arrange: arrangeButtonSelection,
						act: actOnComponentButton,
						assert: assertButtonSelection,
					}),
				),
			),
		)
		.filter(
			({ specimen, transition }) =>
				specimen.control === 'Email updates' ||
				transition.from === transition.to ||
				transition.event === 'click',
		),
)

/**
 * Reads alert visibility from the sentence painted in its containing region.
 * @param context - The specimen and its alert sentence.
 * @returns The settled alert state.
 */
export function readAlertVisibility(
	context: ComponentSpecimen,
): Extract<BootstrapAlertInterface['phase'], 'shown' | 'hidden'> {
	return readPerception(context.region).includes(requireValue(context.text)) ? 'shown' : 'hidden'
}

async function arrangeAlertVisibility(context: ComponentSpecimen, state: string): Promise<void> {
	await clickContents(context.region === 'Alerts' ? 'Alerts' : 'JavaScript')
	await traverseAccessibleWithin(context.region, 'button', context.control)
	await assertAlertVisibility(context, state)
}

async function assertAlertVisibility(context: ComponentSpecimen, state: string): Promise<void> {
	await waitForCondition(
		`${context.region} alert reads ${state}`,
		() => readAlertVisibility(context) === state,
		COMPONENT_WAIT,
	)
}

async function actOnAlertDismissal(context: ComponentSpecimen, event: string): Promise<void> {
	// The section alert has no role; its dismiss control identifies the Bootstrap event host.
	const host = requireValue(
		resolveAccessibleWithin(context.region, 'button', context.control).closest('.alert'),
	)
	const recorder = createRecorder<readonly [Event]>()
	for (const name of ['close.bs.alert', 'closed.bs.alert'])
		host.addEventListener(name, recorder.handler)
	try {
		await actOnComponentButton(context, event)
		if (event !== '{Escape}')
			await waitForCondition(
				'the dismissed alert is detached',
				() => !host.isConnected,
				COMPONENT_WAIT,
			)
		await waitForFrame()
		const expected = event === '{Escape}' ? '' : 'close.bs.alert,closed.bs.alert'
		const actual = recorder.calls.map(([recorded]) => recorded.type).join(',')
		if (actual !== expected)
			throw new Error(`Alert events: expected ${expected}; received ${actual}`)
	} finally {
		for (const name of ['close.bs.alert', 'closed.bs.alert'])
			host.removeEventListener(name, recorder.handler)
	}
}

/** Lists the dismiss and unchanged Escape doors on both live alerts. */
export const ALERT_SCENARIOS: ReadonlyArray<
	ComponentScenario<Extract<BootstrapAlertInterface['phase'], 'shown' | 'hidden'>>
> = Object.freeze(
	[
		{ region: 'Alerts', control: 'Close', text: 'Unsaved changes.' },
		{ region: 'JavaScript', control: 'Dismiss notice', text: 'This is an example notice.' },
	]
		.flatMap((specimen) =>
			['{Escape}', 'click', '{Enter}', ' '].map(
				(
					event,
				): ComponentScenario<Extract<BootstrapAlertInterface['phase'], 'shown' | 'hidden'>> => ({
					specimen,
					transition: {
						name: `${specimen.control} through ${event}`,
						from: 'shown',
						event,
						to: event === '{Escape}' ? 'shown' : 'hidden',
					},
					arrange: arrangeAlertVisibility,
					act: actOnAlertDismissal,
					assert: assertAlertVisibility,
				}),
			),
		)
		.filter(
			({ specimen, transition }) =>
				specimen.control === 'Close' ||
				transition.from === transition.to ||
				transition.event === 'click',
		),
)

/**
 * Reads the expanded state a collapse trigger announces.
 * @param context - The named trigger.
 * @returns The settled Bootstrap visibility state.
 */
export function readDisclosureVisibility(
	context: ComponentSpecimen,
): Extract<BootstrapCollapseInterface['phase'], 'shown' | 'hidden'> {
	return readStates(requireValue(context.buttons?.get(context.control))).includes('expanded')
		? 'shown'
		: 'hidden'
}

async function assertDisclosureVisibility(
	context: ComponentSpecimen,
	state: string,
): Promise<void> {
	await waitForCondition(
		`${context.control} announces ${state}`,
		() => readDisclosureVisibility(context) === state,
		COMPONENT_WAIT,
	)
	const trigger = requireValue(context.buttons?.get(context.control))
	const panel = requireValue(
		document.getElementById(requireValue(trigger.getAttribute('aria-controls'))),
	)
	await waitForAnimations(panel, COMPONENT_WAIT)
	await waitForCondition(
		`${context.control} panel paints ${state}`,
		() => isRendered(panel) === (state === 'shown'),
		COMPONENT_WAIT,
	)
	if (
		state === 'shown' &&
		!panel.innerText.replaceAll(/\s+/g, ' ').includes(requireValue(context.text))
	)
		throw new Error(`${context.control} lost its panel sentence`)
}

async function arrangeDisclosureVisibility(
	context: ComponentSpecimen,
	state: string,
): Promise<void> {
	if (document.activeElement !== context.buttons?.get(context.control)) {
		await actOnDisclosureControl(context, 'click')
		await assertDisclosureVisibility(context, readDisclosureVisibility(context))
	}
	if (readDisclosureVisibility(context) !== state) {
		await actOnDisclosureControl(context, 'click')
		await assertDisclosureVisibility(context, state)
	}
}

async function actOnDisclosureControl(context: ComponentSpecimen, event: string): Promise<void> {
	const trigger = requireValue(context.buttons?.get(context.control))
	const panel = requireValue(
		document.getElementById(requireValue(trigger.getAttribute('aria-controls'))),
	)
	const shown = readDisclosureVisibility(context) === 'shown'
	const expected =
		event === '{Escape}'
			? []
			: shown
				? ['hide.bs.collapse', 'hidden.bs.collapse']
				: ['show.bs.collapse', 'shown.bs.collapse']
	const recorder = createRecorder<readonly [Event]>()
	const inputs = createRecorder<readonly [Event]>()
	const listening = new AbortController()
	const names = ['show.bs.collapse', 'shown.bs.collapse', 'hide.bs.collapse', 'hidden.bs.collapse']
	for (const name of names) panel.addEventListener(name, recorder.handler)
	trigger.addEventListener('click', inputs.handler, {
		capture: true,
		signal: listening.signal,
	})
	try {
		await actOnComponentButton(context, event)
		if (event === '{Enter}{Enter}') {
			if (inputs.count !== 2)
				throw new Error(`${context.control} did not receive both burst activations`)
			// The engine emits show.bs.collapse or hide.bs.collapse only for an activation it accepts.
			const accepted = recorder.calls.filter(
				([recorded]) =>
					recorded.type === 'show.bs.collapse' || recorded.type === 'hide.bs.collapse',
			).length
			disclosureBursts.set(context, accepted)
			if (accepted === 2)
				expected.push(
					...(shown
						? ['show.bs.collapse', 'shown.bs.collapse']
						: ['hide.bs.collapse', 'hidden.bs.collapse']),
				)
		}
		await waitForCondition(
			`${context.control} completes ${event}`,
			() => recorder.count === expected.length,
			COMPONENT_WAIT,
		)
		if (recorder.calls.map(([recorded]) => recorded.type).join(',') !== expected.join(','))
			throw new Error(`${context.control} emitted collapse events out of order`)
	} finally {
		for (const name of names) panel.removeEventListener(name, recorder.handler)
		listening.abort()
	}
}

/** Lists both directions and Escape on vertical, horizontal, and live-example disclosures. */
export const COLLAPSE_SCENARIOS: ReadonlyArray<
	ComponentScenario<Extract<BootstrapCollapseInterface['phase'], 'shown' | 'hidden'>>
> = Object.freeze(
	[
		{
			region: 'Collapse',
			control: 'Depot hours',
			text: 'Deliveries to the Riverside depot arrive between 07:00 and 09:00 and need a signature at the gate.',
		},
		{
			region: 'Collapse',
			control: 'Delivery details',
			text: 'Deliveries to the Riverside depot arrive between 07:00 and 09:00.',
		},
		{ region: 'Collapse', control: 'Order filters', text: 'Filters: open orders, this month.' },
		{
			region: 'JavaScript',
			control: 'Expand details',
			text: 'This panel opens and closes without replacing its content.',
		},
	]
		.flatMap((specimen) =>
			[false, true].flatMap((shown) =>
				['click', '{Enter}', ' ', '{Escape}', '{Enter}{Enter}'].map(
					(
						event,
					): ComponentScenario<
						Extract<BootstrapCollapseInterface['phase'], 'shown' | 'hidden'>
					> => ({
						specimen,
						transition: {
							name: `${specimen.control} ${shown ? 'shown' : 'hidden'} through ${event}`,
							from: shown ? 'shown' : 'hidden',
							event,
							to: event === '{Escape}' ? (shown ? 'shown' : 'hidden') : shown ? 'hidden' : 'shown',
						},
						arrange: arrangeDisclosureVisibility,
						act: actOnDisclosureControl,
						assert: assertDisclosureVisibility,
					}),
				),
			),
		)
		.filter(
			({ specimen, transition }) =>
				specimen.control === 'Depot hours' ||
				transition.from === transition.to ||
				transition.event === '{Enter}{Enter}' ||
				transition.event === 'click',
		),
)

/**
 * Reads the expanded header in an accordion, refusing simultaneous expanded siblings.
 * @param context - The accordion's accessible header names.
 * @returns The expanded header name, or none.
 */
export function readAccordionSelection(context: ComponentSpecimen): string {
	const expanded = requireValue(context.siblings).filter(
		(control) => readDisclosureVisibility({ ...context, control }) === 'shown',
	)
	if (expanded.length > 1)
		throw new Error(`Accordion has expanded siblings: ${expanded.join(', ')}`)
	return expanded[0] ?? 'none'
}

async function assertAccordionSelection(context: ComponentSpecimen, state: string): Promise<void> {
	await waitForCondition(
		`Accordion selects ${state}`,
		() => readAccordionSelection(context) === state,
		COMPONENT_WAIT,
	)
	for (const control of requireValue(context.siblings)) {
		const trigger = requireValue(context.buttons?.get(control))
		const panel = requireValue(
			document.getElementById(requireValue(trigger.getAttribute('aria-controls'))),
		)
		await waitForAnimations(panel, COMPONENT_WAIT)
		await waitForCondition(
			`${control} panel visibility`,
			() => isRendered(panel) === (control === state),
			COMPONENT_WAIT,
		)
		if (control === state && panel.innerText.trim() === '')
			throw new Error(`${control} renders an empty panel`)
	}
}

async function arrangeAccordionSelection(context: ComponentSpecimen, state: string): Promise<void> {
	const selected = readAccordionSelection(context)
	if (selected !== state) {
		await clickAccessibleWithin(context.region, 'button', state === 'none' ? selected : state)
		await assertAccordionSelection(context, state)
	}
	if (document.activeElement !== context.buttons?.get(context.control)) {
		const siblings = requireValue(context.siblings)
		const focused = siblings.findIndex(
			(name) => document.activeElement === context.buttons?.get(name),
		)
		const distance = siblings.indexOf(context.control) - focused
		if (focused < 0) {
			await clickContents('Accordion')
			await traverseAccessibleWithin(context.region, 'button', context.control)
		} else {
			await pressKeys(
				distance < 0 ? `{Shift>}${'{Tab}'.repeat(-distance)}{/Shift}` : '{Tab}'.repeat(distance),
			)
			if (document.activeElement !== context.buttons?.get(context.control))
				throw new Error(`Accordion traversal did not reach ${context.control}`)
		}
	}
	await assertAccordionSelection(context, state)
}

/** Lists each accordion header's open, close, sibling-switch, and unchanged Escape doors. */
export const ACCORDION_SCENARIOS: readonly ComponentScenario[] = Object.freeze(
	[
		['Shipping and delivery', 'Returns and exchanges', 'Warranty coverage'],
		['Billing cycle', 'Adding seats', 'Cancelling a plan'],
	]
		.flatMap((siblings) =>
			['none', ...siblings].flatMap((from) =>
				siblings.flatMap((control) =>
					['click', '{Enter}', ' ', '{Escape}', '{Enter}{Enter}'].map((event) => ({
						specimen: { region: 'Accordion', control, siblings },
						transition: {
							name: `${from} through ${control} ${event}`,
							from,
							event,
							to: event === '{Escape}' ? from : from === control ? 'none' : control,
						},
						arrange: arrangeAccordionSelection,
						act: actOnDisclosureControl,
						assert: assertAccordionSelection,
					})),
				),
			),
		)
		.filter(
			({ specimen, transition }) =>
				specimen.siblings?.[0] === 'Shipping and delivery' ||
				transition.from === transition.to ||
				transition.event === '{Enter}{Enter}' ||
				(transition.event === 'click' &&
					specimen.control === 'Billing cycle' &&
					(transition.from === 'none' || transition.from === specimen.control)),
		),
)

/**
 * Reads the selected tab within one tab, pill, or list specimen.
 * @param context - The specimen's tab names and rendered controls.
 * @returns The selected tab's accessible name.
 * @throws Thrown when the specimen announces no selected tab or several.
 */
export function readTabSelection(context: ComponentSpecimen): string {
	const selected = requireValue(context.siblings).filter((name) =>
		readStates(requireValue(context.tabs?.get(name))).includes('selected=true'),
	)
	if (selected.length !== 1) throw new Error(`Tabs announce ${selected.length} selected controls`)
	return requireValue(selected[0])
}

async function assertTabSelection(context: ComponentSpecimen, state: string): Promise<void> {
	await waitForCondition(
		`Tabs select ${state}`,
		() => readTabSelection(context) === state,
		COMPONENT_WAIT,
	)
	for (const name of requireValue(context.siblings)) {
		const tab = requireValue(context.tabs?.get(name))
		const panel = requireValue(
			document.getElementById(requireValue(tab.getAttribute('aria-controls'))),
		)
		await waitForCondition(
			`${name} panel and selection agree`,
			() =>
				isRendered(panel) === (name === state) &&
				(name !== state || panel.checkVisibility({ checkOpacity: true })) &&
				readStates(tab).includes(`selected=${name === state}`),
			COMPONENT_WAIT,
		)
		await waitForAnimations(panel, COMPONENT_WAIT)
	}
	const sentence = requireValue(context.content?.[state])
	if (!readPerception(state).includes(sentence))
		throw new Error(`${state} does not paint ${sentence}`)
}

async function arrangeTabSelection(context: ComponentSpecimen, state: string): Promise<void> {
	const selected = readTabSelection(context)
	if (document.activeElement !== context.tabs?.get(selected))
		await clickAccessibleWithin(context.region, 'tab', selected)
	const siblings = requireValue(context.siblings)
	const steps =
		(siblings.indexOf(state) - siblings.indexOf(selected) + siblings.length) % siblings.length
	for (const _ of Array.from({ length: steps })) await pressKeys('{ArrowRight}')
	await assertTabSelection(context, state)
}

async function actOnTabSelection(context: ComponentSpecimen, event: string): Promise<void> {
	const selected = readTabSelection(context)
	const host = requireValue(requireValue(context.tabs?.get(selected)).closest('[role="tablist"]'))
	const names = ['hide.bs.tab', 'show.bs.tab', 'hidden.bs.tab', 'shown.bs.tab']
	const recorder = createRecorder<readonly [Event]>()
	for (const name of names) host.addEventListener(name, recorder.handler)
	try {
		if (event === 'click') await clickAccessibleWithin(context.region, 'tab', selected)
		else await pressKeys(event)
		await waitForFrame()
		const expected = readTabSelection(context) === selected ? [] : names
		await waitForCondition(
			'tab transition completes',
			() => recorder.count === expected.length,
			COMPONENT_WAIT,
		)
		if (recorder.calls.map(([recorded]) => recorded.type).join(',') !== expected.join(','))
			throw new Error('Tab events depart from hide, show, hidden, shown order')
	} finally {
		for (const name of names) host.removeEventListener(name, recorder.handler)
	}
}

/** Lists arrow, boundary, selected-click, and Escape doors for tab, pill, list, and live-example panes. */
export const TAB_SCENARIOS: readonly ComponentScenario[] = Object.freeze(
	[
		{
			region: 'Navs and tabs',
			content: {
				Shipment: 'Order 7731 ships from Rotterdam on 2026-10-06 in two parcels.',
				History: 'Created on 2026-09-29 and paid on 2026-09-30.',
			},
		},
		{
			region: 'Navs and tabs',
			content: {
				Route: 'Rotterdam to Lisbon by sea, then by road to the Évora depot.',
				Customs: 'Cleared at Rotterdam on 2026-10-04 under declaration CD-55120.',
			},
		},
		{
			region: 'List group',
			content: {
				Stock: '1,240 pallets on hand across aisles A to F.',
				Inbound: 'Three trucks arrive at Gate 3 before noon.',
				Outbound: 'Order 7731 leaves on the Tuesday sailing.',
			},
		},
		{
			region: 'JavaScript',
			content: {
				Details: 'Expand details',
				Notes: 'Tab selection keeps the panel and its accessible state together.',
			},
		},
	]
		.flatMap(({ region, content }) =>
			Object.keys(content).flatMap((from, index, siblings) =>
				[
					'click',
					'{ArrowLeft}',
					'{ArrowRight}',
					'{ArrowUp}',
					'{ArrowDown}',
					'{Home}',
					'{End}',
					'{Escape}',
				].map((event) => ({
					specimen: { region, control: from, siblings, content },
					transition: {
						name: `${region} ${from} through ${event}`,
						from,
						event,
						to:
							event === 'click' || event === '{Escape}'
								? from
								: requireValue(
										siblings[
											event === '{Home}'
												? 0
												: event === '{End}'
													? siblings.length - 1
													: (index +
															(event === '{ArrowLeft}' || event === '{ArrowUp}' ? -1 : 1) +
															siblings.length) %
														siblings.length
										],
									),
					},
					arrange: arrangeTabSelection,
					act: actOnTabSelection,
					assert: assertTabSelection,
				})),
			),
		)
		.filter(
			({ specimen, transition }) =>
				specimen.region === 'List group' ||
				transition.from === transition.to ||
				transition.event === '{ArrowRight}',
		),
)

/**
 * Reads the dropdown toggle's announced expansion.
 * @param context - The named menu toggle and its rendered control.
 * @returns The expansion announced by aria-expanded.
 */
export function readDropdownExpansion(
	context: ComponentSpecimen,
): `expanded=${BootstrapDropdownInterface['visible']}` {
	return readStates(requireValue(context.buttons?.get(context.control))).includes('expanded')
		? 'expanded=true'
		: 'expanded=false'
}

async function assertDropdownExpansion(context: ComponentSpecimen, state: string): Promise<void> {
	await waitForCondition(
		`${context.control} announces ${state}`,
		() => readDropdownExpansion(context) === state,
		COMPONENT_WAIT,
	)
	// Bootstrap places this roleless list next to the toggle; the control owns its DOM contract.
	const menu = requireValue(requireValue(context.buttons?.get(context.control)).nextElementSibling)
	await waitForCondition(
		`${context.control} menu visibility`,
		() => isRendered(menu) === (state === 'expanded=true'),
		COMPONENT_WAIT,
	)
	if (state === 'expanded=true' && menu instanceof HTMLElement) {
		for (const choice of requireValue(context.options))
			if (!menu.innerText.includes(choice)) throw new Error(`${context.control} lost ${choice}`)
	}
}

async function arrangeDropdownExpansion(context: ComponentSpecimen, state: string): Promise<void> {
	if (context.opener !== undefined) await openComponentDialog(context)
	if (document.activeElement !== context.buttons?.get(context.control))
		await clickAccessibleWithin(context.region, 'button', context.control)
	if (readDropdownExpansion(context) !== state)
		await clickAccessibleWithin(context.region, 'button', context.control)
	await assertDropdownExpansion(context, state)
}

async function actOnDropdownControl(context: ComponentSpecimen, event: string): Promise<void> {
	const host = requireValue(context.buttons?.get(context.control))
	const names = ['show.bs.dropdown', 'shown.bs.dropdown', 'hide.bs.dropdown', 'hidden.bs.dropdown']
	const recorder = createRecorder<readonly [Event]>()
	const before = readDropdownExpansion(context)
	for (const name of names) host.addEventListener(name, recorder.handler)
	try {
		if (event === 'outside') {
			if (context.dialog !== undefined) await clickDialogControl(context.dialog, 'Done')
			else await page.getByRole('heading', { name: context.region, exact: true, level: 1 }).click()
		} else if (requireValue(context.options).includes(event))
			await clickAccessibleWithin(context.region, context.role ?? 'link', event)
		else await actOnComponentButton(context, event)
		await waitForFrame()
		const after = readDropdownExpansion(context)
		const expected =
			before === after ? [] : after === 'expanded=true' ? names.slice(0, 2) : names.slice(2)
		if (recorder.calls.map(([recorded]) => recorded.type).join(',') !== expected.join(','))
			throw new Error(`${context.control} emitted unexpected dropdown events`)
		if (event.startsWith('{Arrow')) {
			const focused = document.activeElement
			const destination =
				event === '{ArrowUp}'
					? context.options?.at(-1)
					: context.options?.[event === '{ArrowDown}{ArrowDown}' ? 1 % context.options.length : 0]
			if (!(focused instanceof HTMLElement) || readName(focused) !== requireValue(destination))
				throw new Error(`${context.control} arrow did not reach a menu option`)
		}
	} finally {
		for (const name of names) host.removeEventListener(name, recorder.handler)
	}
}

/** Lists each live section menu's opening, closing, item, outside-click, and keyboard refusal doors. */
export const DROPDOWN_SCENARIOS: ReadonlyArray<
	ComponentScenario<`expanded=${BootstrapDropdownInterface['visible']}`>
> = Object.freeze(
	[
		{
			region: 'Dropdowns',
			control: 'Export',
			options: ['CSV file', 'Excel workbook', 'PDF summary'],
		},
		{
			region: 'Dropdowns',
			control: 'More publishing options',
			options: ['Schedule', 'Publish to staging', 'Save as template'],
		},
		{ region: 'Dropdowns', control: 'Status', options: ['Available', 'In a meeting', 'Away'] },
		{ region: 'Dropdowns', control: 'Move to', options: ['Backlog', 'In progress', 'Done'] },
		{ region: 'Dropdowns', control: 'Assign', options: ['Mira Patel', 'Jonas Berg', 'Ana Ruiz'] },
		{ region: 'Dropdowns', control: 'Sort', options: ['Recent first', 'Oldest first'] },
		{ region: 'Dropdowns', control: 'Zoom', options: ['Fit to width', 'Actual size'] },
		{ region: 'Dropdowns', control: 'Columns', options: ['Owner', 'Due date'] },
		{ region: 'Dropdowns', control: 'Density', options: ['Compact', 'Comfortable'] },
		{ region: 'Navbar', control: 'Notebooks', options: ['Birds', 'Wildflowers'] },
	]
		.flatMap((specimen) =>
			[false, true].flatMap((expanded) =>
				[
					'click',
					'{Enter}',
					'{ArrowDown}',
					'{ArrowUp}',
					'{ArrowDown}{ArrowDown}',
					'{Escape}',
					'outside',
					...(expanded ? specimen.options : []),
				].map((event): ComponentScenario<`expanded=${BootstrapDropdownInterface['visible']}`> => ({
					specimen,
					transition: {
						name: `${specimen.control} ${expanded} through ${event}`,
						from: `expanded=${expanded}`,
						event,
						to: `expanded=${event === 'click' || event === '{Enter}' ? !expanded : event.startsWith('{Arrow')}`,
					},
					arrange: arrangeDropdownExpansion,
					act: actOnDropdownControl,
					assert: assertDropdownExpansion,
				})),
			),
		)
		.filter(
			({ specimen, transition }) =>
				specimen.control === 'Export' ||
				transition.from === transition.to ||
				transition.event === 'click',
		),
)

/**
 * Reads whether a tooltip or popover trigger announces a description.
 * @param context - The trigger's named specimen.
 * @returns The tip's settled visibility state.
 */
export function readTipVisibility(
	context: ComponentSpecimen,
): Extract<BootstrapTipInterface['phase'], 'shown' | 'hidden'> {
	return readStates(requireValue(context.buttons?.get(context.control))).includes('described')
		? 'shown'
		: 'hidden'
}

async function assertTipVisibility(context: ComponentSpecimen, state: string): Promise<void> {
	const host = requireValue(context.buttons?.get(context.control))
	const registry = new VeneerRegistry(document)
	const component =
		host.getAttribute('data-bs-toggle') === 'popover'
			? registry.component(createBootstrapPopoverPlugin(), host)
			: registry.component(createBootstrapTooltipPlugin(), host)
	await waitForCondition(
		`${context.control} description is ${state}`,
		() => readTipVisibility(context) === state && component?.phase === state,
		COMPONENT_WAIT,
	)
	if (state === 'hidden') return
	const trigger = requireValue(context.buttons?.get(context.control))
	const tip = requireValue(
		document.getElementById(requireValue(trigger.getAttribute('aria-describedby'))),
	)
	await waitForAnimations(tip, COMPONENT_WAIT)
	await waitForCondition(
		`${context.control} paints its description`,
		() =>
			isRendered(tip) && tip.innerText.replaceAll(/\s+/g, ' ').includes(requireValue(context.text)),
		COMPONENT_WAIT,
	)
	if (readRole(tip) !== 'tooltip')
		throw new Error(`${context.control} description has no tooltip role`)
}

async function arrangeTooltipVisibility(context: ComponentSpecimen, state: string): Promise<void> {
	await page.getByRole('heading', { name: context.region, exact: true, level: 1 }).click()
	await assertTipVisibility(context, 'hidden')
	if (state === 'shown') {
		if (context.focused) {
			await clickContents('Tooltips')
			await traverseAccessibleWithin(context.region, 'button', context.control)
		} else await hoverAccessible('button', context.control)
		await assertTipVisibility(context, state)
	}
}

async function actOnTipControl(context: ComponentSpecimen, event: string): Promise<void> {
	const trigger = requireValue(context.buttons?.get(context.control))
	const profile = requireValue(trigger.getAttribute('data-bs-toggle'))
	const names = ['show', 'inserted', 'shown', 'hide', 'hidden'].map(
		(name) => `${name}.bs.${profile}`,
	)
	const before = readTipVisibility(context)
	const recorder = createRecorder<readonly [Event]>()
	for (const name of names) trigger.addEventListener(name, recorder.handler)
	try {
		if (event === 'hover') await hoverAccessible('button', context.control)
		else if (event === 'leave')
			await page.getByRole('heading', { name: context.region, exact: true, level: 1 }).hover()
		else if (event === 'focus') {
			await clickContents('Tooltips')
			await traverseAccessibleWithin(context.region, 'button', context.control)
		} else if (event === 'blur') await pressKeys('{Tab}')
		else await actOnComponentButton(context, event)
		await waitForFrame()
		const changes =
			event === 'hover' || event === 'focus'
				? before === 'hidden'
				: event === 'leave' || event === 'blur'
					? before === 'shown'
					: event !== '{Escape}'
		const expected = !changes ? [] : before === 'hidden' ? names.slice(0, 3) : names.slice(3)
		await waitForCondition(
			`${context.control} finishes its ${event} events`,
			() => recorder.count === expected.length,
			COMPONENT_WAIT,
		)
		if (recorder.calls.map(([recorded]) => recorded.type).join(',') !== expected.join(','))
			throw new Error(`${context.control} emitted unexpected tip events`)
	} finally {
		for (const name of names) trigger.removeEventListener(name, recorder.handler)
	}
}

/** Lists hover, focus, leave, blur, and unchanged doors on each live section tooltip. */
export const TOOLTIP_SCENARIOS: ReadonlyArray<
	ComponentScenario<Extract<BootstrapTipInterface['phase'], 'shown' | 'hidden'>>
> = Object.freeze(
	[
		{ control: 'Hint above', text: 'Tooltip on top' },
		{ control: 'Hint to the right', text: 'Tooltip on the right' },
		{ control: 'Hint below', text: 'Tooltip below' },
		{ control: 'Hint to the left', text: 'Tooltip on the left' },
	]
		.flatMap((specimen) =>
			['hover', 'focus', 'leave', 'blur', '{Escape}', 'hover again'].map(
				(door): ComponentScenario<Extract<BootstrapTipInterface['phase'], 'shown' | 'hidden'>> => ({
					specimen: {
						...specimen,
						region: 'Tooltips',
						focused: door === 'blur' || door === '{Escape}',
					},
					transition: {
						name: `${specimen.control} through ${door}`,
						from: door === 'hover' || door === 'focus' ? 'hidden' : 'shown',
						event: door === 'hover again' ? 'hover' : door,
						to: door === 'leave' || door === 'blur' ? 'hidden' : 'shown',
					},
					arrange: arrangeTooltipVisibility,
					act: actOnTipControl,
					assert: assertTipVisibility,
				}),
			),
		)
		.filter(
			({ specimen, transition }) =>
				specimen.control === 'Hint above' ||
				transition.from === transition.to ||
				transition.event === 'hover' ||
				transition.event === 'leave',
		),
)

/** Dismisses other specimens' popovers through their named controls before the next click.
 * @param context - The specimen whose own popover must remain untouched.
 * @returns Resolves after every other popover panel leaves the document.
 */
export async function dismissOtherPopovers(context: ComponentSpecimen): Promise<void> {
	const host = requireValue(context.buttons?.get(context.control))
	const panel = document.getElementById(host.getAttribute('aria-describedby') ?? '') ?? undefined
	const base = CLASS_NAMES.bootstrap.components.popover.base
	for (const other of readStrayTipPanels(panel)) {
		if (!other.classList.contains(base) || !other.classList.contains('show')) continue
		const trigger = requireValue(
			document.querySelector(`[aria-describedby~="${CSS.escape(other.id)}"]`),
		)
		const region = requireValue(
			page
				.getByRole('region')
				.elements()
				.find((element) => element.contains(trigger)),
		)
		await clickAccessibleWithin(readName(region), 'button', readName(trigger))
		await waitForCondition(
			`${readName(trigger)} popover leaves the document`,
			() => !other.isConnected,
			COMPONENT_WAIT,
		)
	}
	await waitForCondition(
		`${context.control} has no other popover panel`,
		() => !readStrayTipPanels(panel).some((element) => element.classList.contains(base)),
		COMPONENT_WAIT,
	)
}

async function arrangePopoverVisibility(context: ComponentSpecimen, state: string): Promise<void> {
	await dismissOtherPopovers(context)
	const shown = readTipVisibility(context) === 'shown'
	if (document.activeElement !== context.buttons?.get(context.control)) {
		await clickAccessibleWithin(context.region, 'button', context.control)
		await assertTipVisibility(context, shown ? 'hidden' : 'shown')
	}
	if (readTipVisibility(context) !== state) {
		await clickAccessibleWithin(context.region, 'button', context.control)
		await assertTipVisibility(context, state)
	}
}

/** Lists pointer and keyboard toggles and unchanged Escape on every live popover. */
export const POPOVER_SCENARIOS: ReadonlyArray<
	ComponentScenario<Extract<BootstrapTipInterface['phase'], 'shown' | 'hidden'>>
> = Object.freeze(
	[
		{
			region: 'Popovers',
			control: 'Customs status',
			text: 'Held at customs Upload a commercial invoice before 2026-10-09 to release the parcel.',
		},
		{
			region: 'Popovers',
			control: 'Delivery status',
			text: 'Out for delivery The courier expects to arrive between 14:00 and 16:00.',
		},
		{
			region: 'Popovers',
			control: 'Billing status',
			text: 'Invoice paid Payment for invoice INV-2048 cleared on 2026-09-30.',
		},
		{
			region: 'JavaScript',
			control: 'More context',
			text: 'More context Click this button again to close the example.',
		},
	]
		.flatMap((specimen) =>
			[false, true].flatMap((shown) =>
				['click', '{Enter}', ' ', '{Escape}'].map(
					(
						event,
					): ComponentScenario<Extract<BootstrapTipInterface['phase'], 'shown' | 'hidden'>> => ({
						specimen,
						transition: {
							name: `${specimen.control} ${shown} through ${event}`,
							from: shown ? 'shown' : 'hidden',
							event,
							to: event === '{Escape}' ? (shown ? 'shown' : 'hidden') : shown ? 'hidden' : 'shown',
						},
						arrange: arrangePopoverVisibility,
						act: actOnTipControl,
						assert: assertTipVisibility,
					}),
				),
			),
		)
		.filter(
			({ specimen, transition }) =>
				specimen.control === 'Customs status' ||
				transition.from === transition.to ||
				transition.event === 'click',
		),
)

/**
 * Reads a toast through its dismiss control and the box the page paints.
 * @param context - The toast's named dismiss control.
 * @returns The rendered toast visibility.
 */
export function readToastVisibility(
	context: ComponentSpecimen,
): Extract<BootstrapToastInterface['phase'], 'shown' | 'hidden'> {
	// The dismiss-only specimens have no role; their named controls identify the toast host.
	const host = requireValue(requireValue(context.buttons?.get(context.control)).closest('.toast'))
	return isRendered(host) ? 'shown' : 'hidden'
}

async function assertToastVisibility(context: ComponentSpecimen, state: string): Promise<void> {
	const host = requireValue(requireValue(context.buttons?.get(context.control)).closest('.toast'))
	await waitForAnimations(host, COMPONENT_WAIT)
	await waitForCondition(
		`${context.control} toast is ${state}`,
		() => readToastVisibility(context) === state && !host.classList.contains('showing'),
		COMPONENT_WAIT,
	)
	if (state === 'shown' && !readPerception(context.region).includes(requireValue(context.text)))
		throw new Error(`${context.control} lost its toast sentence`)
	if (context.opener !== undefined) {
		const trigger = requireValue(context.buttons?.get(context.opener))
		if (trigger.getAttribute('aria-controls') !== host.id || readRole(host) !== 'status')
			throw new Error(`${context.opener} does not control its toast status`)
	}
}

async function arrangeToastVisibility(context: ComponentSpecimen, state: string): Promise<void> {
	if (readToastVisibility(context) !== state) {
		await clickAccessibleWithin(
			context.region,
			'button',
			state === 'shown' ? requireValue(context.opener) : context.control,
		)
	}
	await assertToastVisibility(context, state)
}

async function actOnToastControl(context: ComponentSpecimen, event: string): Promise<void> {
	const [door, keys] = event.split(':')
	const control =
		door === 'show' || readToastVisibility(context) === 'hidden'
			? requireValue(context.opener)
			: context.control
	if (keys !== 'click' && document.activeElement !== context.buttons?.get(control)) {
		await clickContents(context.region === 'Toasts' ? 'Toasts' : 'JavaScript')
		await traverseAccessibleWithin(context.region, 'button', control)
	}
	const host = requireValue(requireValue(context.buttons?.get(context.control)).closest('.toast'))
	const names = ['show.bs.toast', 'shown.bs.toast', 'hide.bs.toast', 'hidden.bs.toast']
	const recorder = createRecorder<readonly [Event]>()
	for (const name of names) host.addEventListener(name, recorder.handler)
	try {
		if (keys === 'click') await clickAccessibleWithin(context.region, 'button', control)
		else await pressKeys(requireValue(keys))
		const expected = door === 'escape' ? [] : door === 'show' ? names.slice(0, 2) : names.slice(2)
		await waitForAnimations(host, COMPONENT_WAIT)
		await waitForFrame()
		await waitForCondition(
			`${control} completes its toast events`,
			() => recorder.count === expected.length,
			COMPONENT_WAIT,
		)
		if (recorder.calls.map(([recorded]) => recorded.type).join(',') !== expected.join(','))
			throw new Error(
				`${control} emitted unexpected toast events: ${recorder.calls.map(([recorded]) => recorded.type).join(',')}`,
			)
	} finally {
		for (const name of names) host.removeEventListener(name, recorder.handler)
	}
}

/** Lists show, repeated-show, dismiss, and Escape doors on the page's toasts. */
export const TOAST_SCENARIOS: ReadonlyArray<
	ComponentScenario<Extract<BootstrapToastInterface['phase'], 'shown' | 'hidden'>>
> = Object.freeze([
	...[
		{
			region: 'Toasts',
			control: 'Close the upload toast',
			opener: 'Show the upload toast',
			text: 'The customs invoice finished uploading.',
		},
		{
			region: 'JavaScript',
			control: 'Dismiss notification',
			opener: 'Show notification',
			text: 'The notification stays until you dismiss it.',
		},
	].flatMap((specimen) =>
		[false, true].flatMap((shown) =>
			[
				'show:click',
				...(specimen.region === 'Toasts' ? ['show:{Enter}', 'show: '] : []),
				'escape:{Escape}',
				...(shown
					? [
							'dismiss:click',
							...(specimen.region === 'Toasts' ? ['dismiss:{Enter}', 'dismiss: '] : []),
						]
					: []),
			].map(
				(
					event,
				): ComponentScenario<Extract<BootstrapToastInterface['phase'], 'shown' | 'hidden'>> => ({
					specimen,
					transition: {
						name: `${specimen.control} ${shown ? 'shown' : 'hidden'} through ${event}`,
						from: shown ? 'shown' : 'hidden',
						event,
						to: event.startsWith('escape')
							? shown
								? 'shown'
								: 'hidden'
							: event.startsWith('show')
								? 'shown'
								: 'hidden',
					},
					arrange: arrangeToastVisibility,
					act: actOnToastControl,
					assert: assertToastVisibility,
				}),
			),
		),
	),
	...[
		{
			control: 'Close the build pipeline toast',
			text: 'Release 4.2.0 deployed to the staging cluster.',
		},
		{ control: 'Close the invoice toast', text: 'Invoice INV-2048 sent to the client.' },
		{ control: 'Close the Mira Patel toast', text: 'The draft contract is ready for your review.' },
		{ control: 'Close the calendar toast', text: 'Design review starts at 14:00 in room 3.' },
	].flatMap((specimen) =>
		['escape:{Escape}', 'dismiss:click'].map(
			(
				event,
			): ComponentScenario<Extract<BootstrapToastInterface['phase'], 'shown' | 'hidden'>> => ({
				specimen: { ...specimen, region: 'Toasts' },
				transition: {
					name: `${specimen.control} through ${event}`,
					from: 'shown',
					event,
					to: event.startsWith('escape') ? 'shown' : 'hidden',
				},
				arrange: arrangeToastVisibility,
				act: actOnToastControl,
				assert: assertToastVisibility,
			}),
		),
	),
])

/**
 * Reads the roleless slide boxes controlled by a named carousel button.
 * @param context - The next button and its rendered region.
 * @returns The slide boxes in the page's declared order.
 */
export function readCarouselItems(context: ComponentSpecimen): readonly HTMLElement[] {
	const trigger = requireValue(context.buttons?.get(context.control))
	const host = requireValue(
		document.querySelector(requireValue(trigger.getAttribute('data-bs-target'))),
	)
	// Bootstrap's slide wrappers have no role; the named button owns their target and order.
	return [...host.querySelectorAll<HTMLElement>('.carousel-item')]
}

/**
 * Reads the painted active slide's index from the carousel's DOM contract.
 * @param context - The named carousel specimen.
 * @returns The index of its rendered active slide.
 */
export function readCarouselSelection(
	context: ComponentSpecimen,
): `${Exclude<BootstrapCarouselInterface['index'], undefined>}` {
	const selected = readCarouselItems(context).findIndex(
		(slide) => slide.classList.contains('active') && isRendered(slide),
	)
	if (selected < 0) throw new Error(`${context.control} has no painted active slide`)
	return `${selected}`
}

async function assertCarouselSelection(context: ComponentSpecimen, state: string): Promise<void> {
	await waitForCondition(
		`${context.control} selects slide ${state}`,
		() => readCarouselSelection(context) === state,
		COMPONENT_WAIT,
	)
	const slides = readCarouselItems(context)
	for (const [index, slide] of slides.entries()) {
		await waitForAnimations(slide, COMPONENT_WAIT)
		if (isRendered(slide) !== (String(index) === state))
			throw new Error(`${context.control} paints the wrong slide population`)
	}
	for (const [index, name] of (context.indicators ?? []).entries()) {
		if (
			readStates(requireValue(context.buttons?.get(name))).includes('current') !==
			(String(index) === state)
		)
			throw new Error(`${name} disagrees with the painted slide`)
	}
	const slide = requireValue(slides[Number(state)])
	const sentence = requireValue(context.siblings?.[Number(state)])
	if (
		!slide.innerText.includes(sentence) &&
		!page
			.getByRole('img', { name: sentence, exact: true })
			.elements()
			.some((image) => slide.contains(image) && isRendered(image))
	)
		throw new Error(`${context.control} lost the slide content ${sentence}`)
}

async function arrangeCarouselSelection(context: ComponentSpecimen, state: string): Promise<void> {
	const slides = readCarouselItems(context)
	const host = requireValue(slides[0]?.parentElement?.parentElement)
	// The focusing click starts a slide too; each click settles before the selection is read again.
	if (!host.contains(document.activeElement)) {
		await clickAccessibleWithin(context.region, 'button', context.control)
		await waitForAnimations(host, COMPONENT_WAIT)
		await waitForCondition(
			'carousel focusing slide settles',
			() => slides.filter(isRendered).length === 1,
			COMPONENT_WAIT,
		)
		await waitForFrame()
	}
	for (const _ of slides) {
		if (readCarouselSelection(context) === state) break
		await clickAccessibleWithin(context.region, 'button', context.control)
		await waitForAnimations(host, COMPONENT_WAIT)
		await waitForCondition(
			'carousel arrangement slide settles',
			() => slides.filter(isRendered).length === 1,
			COMPONENT_WAIT,
		)
		await waitForFrame()
	}
	await assertCarouselSelection(context, state)
}

async function actOnCarouselControl(context: ComponentSpecimen, event: string): Promise<void> {
	const host = requireValue(readCarouselItems(context)[0]?.parentElement?.parentElement)
	const before = readCarouselSelection(context)
	const names = ['slide.bs.carousel', 'slid.bs.carousel']
	const recorder = createRecorder<readonly [Event]>()
	const frames = createRecorder<readonly [number, boolean]>()
	const listening = new AbortController()
	for (const name of names) host.addEventListener(name, recorder.handler)
	// Bootstrap's slide keeps the outgoing item painted beside the incoming one until the transition ends.
	host.addEventListener(
		'slide.bs.carousel',
		() =>
			requestAnimationFrame(() => {
				const slides = readCarouselItems(context)
				frames.handler(
					slides.filter((slide) => isRendered(slide)).length,
					!recorder.calls.some(([recorded]) => recorded.type === 'slid.bs.carousel'),
				)
			}),
		{ signal: listening.signal },
	)
	try {
		if (event.startsWith('{')) await pressKeys(event)
		else if (context.indicators?.includes(event))
			await clickAccessibleWithin(context.region, 'button', event)
		else {
			const [direction, keys] = event.split(':')
			const control = requireValue(context.options?.[direction === 'previous' ? 0 : 1])
			if (keys === 'click') await clickAccessibleWithin(context.region, 'button', control)
			else {
				const controls = [...(context.indicators ?? []), ...requireValue(context.options)]
				const focused = controls.findIndex(
					(name) => document.activeElement === context.buttons?.get(name),
				)
				if (focused < 0) throw new Error(`${context.control} has no focused carousel control`)
				const distance = controls.indexOf(control) - focused
				if (distance !== 0)
					await pressKeys(
						distance < 0
							? `{Shift>}${'{Tab}'.repeat(-distance)}{/Shift}`
							: '{Tab}'.repeat(distance),
					)
				if (document.activeElement !== context.buttons?.get(control))
					throw new Error(`Carousel traversal did not reach ${control}`)
				await pressKeys(requireValue(keys))
			}
		}
		await waitForAnimations(host, COMPONENT_WAIT)
		await waitForFrame()
		const expected =
			event === '{Escape}' || context.indicators?.indexOf(event) === Number(before) ? [] : names
		await waitForCondition(
			`${context.control} completes its carousel events`,
			() => recorder.count === expected.length,
			COMPONENT_WAIT,
		)
		if (recorder.calls.map(([recorded]) => recorded.type).join(',') !== expected.join(','))
			throw new Error(`${context.control} emitted unexpected carousel events`)
		if (
			expected.length > 0 &&
			(frames.count !== 1 || frames.calls.some(([painted, moving]) => painted !== (moving ? 2 : 1)))
		)
			throw new Error(
				`${context.control} painted the wrong slide count in the first frame of a slide`,
			)
	} finally {
		for (const name of names) host.removeEventListener(name, recorder.handler)
		listening.abort()
	}
}

/** Lists carousel wrapping, directional keys, indicators, and unchanged selection doors. */
export const CAROUSEL_SCENARIOS: ReadonlyArray<
	ComponentScenario<`${Exclude<BootstrapCarouselInterface['index'], undefined>}`>
> = Object.freeze(
	[
		{
			region: 'Carousel',
			control: 'Next route',
			options: ['Previous route', 'Next route'],
			siblings: ['Grey hills under a pale sun', 'Green hills', 'Blue hills'],
			indicators: ['Route 1', 'Route 2', 'Route 3'],
		},
		{
			region: 'Carousel',
			control: 'Next photo',
			options: ['Previous photo', 'Next photo'],
			siblings: ['Green hills', 'Blue hills'],
			indicators: [],
		},
		{
			region: 'Carousel',
			control: 'Next sketch',
			options: ['Previous sketch', 'Next sketch'],
			siblings: ['Pale grey hills', 'Pale grey hills'],
			indicators: ['Sketch 1', 'Sketch 2'],
		},
		{
			region: 'JavaScript',
			control: 'Next slide',
			options: ['Previous slide', 'Next slide'],
			siblings: ['Navigation starts with a clear next step.', 'Go back whenever you need to.'],
			indicators: [],
		},
	].flatMap((specimen) =>
		specimen.siblings.flatMap((_sentence, from) =>
			[
				...(specimen.control === 'Next route'
					? [
							'previous:click',
							'next:click',
							'previous:{Enter}',
							'next:{Enter}',
							'previous: ',
							'next: ',
							'{ArrowLeft}',
							'{ArrowRight}',
							...specimen.indicators,
						]
					: [
							from === 0 ? 'next:click' : 'previous:click',
							...specimen.indicators.filter((_name, index) => index === from),
						]),
				'{Escape}',
			].map(
				(
					event,
				): ComponentScenario<`${Exclude<BootstrapCarouselInterface['index'], undefined>}`> => ({
					specimen,
					transition: {
						name: `${specimen.control} slide ${from} through ${event}`,
						from: `${from}`,
						event,
						to: `${event === '{Escape}' ? from : specimen.indicators.includes(event) ? specimen.indicators.indexOf(event) : (from + (event.startsWith('previous') || event === '{ArrowLeft}' ? -1 : 1) + specimen.siblings.length) % specimen.siblings.length}`,
					},
					arrange: arrangeCarouselSelection,
					act: actOnCarouselControl,
					assert: assertCarouselSelection,
				}),
			),
		),
	),
)

/**
 * Clicks one reachable button inside the named presented dialog.
 * @param dialog - The dialog's accessible name.
 * @param name - The button's exact accessible name.
 * @returns Completion of the trusted pointer activation.
 */
export async function clickDialogControl(dialog: string, name: string): Promise<void> {
	const matches = page
		.getByRole('dialog', { name: dialog, exact: true })
		.getByRole('button', { name, exact: true })
		.elements()
		.filter(isReachable)
	if (matches.length !== 1)
		throw new Error(`Dialog "${dialog}" has ${matches.length} reachable buttons named "${name}"`)
	await userEvent.click(requireValue(matches[0]))
}

/**
 * Clicks a painted backdrop point outside the named dialog's panel.
 * @param dialog - The presented dialog's accessible name.
 * @returns Completion of the trusted backdrop activation.
 */
export async function clickDialogBackdrop(dialog: string): Promise<void> {
	const host = page.getByRole('dialog', { name: dialog, exact: true }).element()
	const modal = host.classList.contains('modal')
	// The backdrop and modal-content wrappers have no role; the named dialog scopes these boxes.
	const panel = modal ? requireValue(host.querySelector('.modal-content')) : host
	const surface = modal
		? host
		: requireValue(
				collectOverlays().find((overlay) => overlay.classList.contains('offcanvas-backdrop')),
			)
	const box = panel.getBoundingClientRect()
	const cover = surface.getBoundingClientRect()
	const point = [
		{ x: cover.width / 4, y: cover.height / 2 },
		{ x: (cover.width * 3) / 4, y: cover.height / 2 },
		{ x: 2, y: 2 },
		{ x: cover.width - 2, y: 2 },
		{ x: 2, y: cover.height - 2 },
		{ x: cover.width - 2, y: cover.height - 2 },
	].find(
		({ x, y }) =>
			cover.left + x < box.left ||
			cover.left + x > box.right ||
			cover.top + y < box.top ||
			cover.top + y > box.bottom,
	)
	if (point === undefined) throw new Error(`Dialog "${dialog}" exposes no backdrop point`)
	await userEvent.click(surface, { position: point })
}

/**
 * Reads the dialog host controlled by a named modal or offcanvas opener.
 * @param context - The opener's named specimen.
 * @returns Its Bootstrap target element.
 */
export function readOverlayHost(context: ComponentSpecimen): HTMLElement {
	const target = requireValue(
		requireValue(context.buttons?.get(context.control)).getAttribute('data-bs-target'),
	)
	return requireValue(document.getElementById(target.slice(1)))
}

/**
 * Reads whether the page presents the controlled dialog.
 * @param context - The named overlay specimen.
 * @returns Its settled rendered visibility.
 */
export function readOverlayVisibility(
	context: ComponentSpecimen,
): Extract<
	BootstrapModalInterface['phase'] | BootstrapOffcanvasInterface['phase'],
	'shown' | 'hidden'
> {
	const host = readOverlayHost(context)
	return readRole(host) === 'dialog' && isRendered(host) ? 'shown' : 'hidden'
}

async function assertOverlayVisibility(context: ComponentSpecimen, state: string): Promise<void> {
	const host = readOverlayHost(context)
	const registry = new VeneerRegistry(document)
	const component = host.classList.contains('modal')
		? registry.component(createBootstrapModalPlugin(), host)
		: registry.component(createBootstrapOffcanvasPlugin(), host)
	await waitForCondition(
		`${context.control} is ${state}`,
		() =>
			readOverlayVisibility(context) === state &&
			(component === undefined || component.phase === state),
		COMPONENT_WAIT,
	)
	await waitForAnimations(host, COMPONENT_WAIT)
	await waitForCondition(
		`${context.control} backdrop settles`,
		() => collectOverlays().length === (state === 'shown' ? 1 : 0),
		COMPONENT_WAIT,
	)
	if (
		state === 'shown' &&
		(host.getAttribute('aria-modal') !== 'true' ||
			!readPerception(requireValue(context.dialog)).includes(requireValue(context.text)))
	)
		throw new Error(`${context.control} lost its modal announcement or content`)
}

async function arrangeOverlayVisibility(context: ComponentSpecimen, state: string): Promise<void> {
	const host = readOverlayHost(context)
	await closeComponentDialogs(host)
	if (readOverlayVisibility(context) !== state) {
		if (state === 'shown') await clickAccessibleWithin(context.region, 'button', context.control)
		else await clickDialogControl(requireValue(context.dialog), requireValue(context.options?.[0]))
	}
	await assertOverlayVisibility(context, state)
}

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

async function actOnOverlayControl(context: ComponentSpecimen, event: string): Promise<void> {
	const host = readOverlayHost(context)
	const profile = requireValue(
		requireValue(context.buttons?.get(context.control)).getAttribute('data-bs-toggle'),
	)
	const before = readOverlayVisibility(context)
	const [door, keys] = event.split(':')
	if (
		before === 'hidden' &&
		keys !== 'click' &&
		document.activeElement !== context.buttons?.get(context.control)
	) {
		await clickContents(context.region)
		await traverseAccessibleWithin(context.region, 'button', context.control)
	}
	const names = ['show', 'shown', 'hide', 'hidden', 'hidePrevented'].map(
		(name) => `${name}.bs.${profile}`,
	)
	const recorder = createRecorder<readonly [Event]>()
	for (const name of names) host.addEventListener(name, recorder.handler)
	try {
		if (door === 'open') {
			if (keys === 'click') await clickAccessibleWithin(context.region, 'button', context.control)
			else await pressKeys(requireValue(keys))
		} else if (door === 'backdrop') await clickDialogBackdrop(requireValue(context.dialog))
		else if (door === 'escape') await pressKeys('{Escape}')
		else if (door === 'tab') {
			await pressKeys('{Tab}')
			if (!host.contains(document.activeElement))
				throw new Error(`${context.dialog} lost trapped focus`)
		} else {
			const control = requireValue(context.options?.[Number(door)])
			if (keys === 'click') await clickDialogControl(requireValue(context.dialog), control)
			else {
				if (
					!(document.activeElement instanceof HTMLElement) ||
					readName(document.activeElement) !== control
				)
					await traverseFocus('button', control)
				if (!host.contains(document.activeElement))
					throw new Error(`${control} is outside its dialog`)
				await pressKeys(requireValue(keys))
			}
		}
		const refused =
			(door === 'escape' && host.getAttribute('data-bs-keyboard') === 'false') ||
			(door === 'backdrop' && host.getAttribute('data-bs-backdrop') === 'static')
		const expected =
			door === 'open'
				? names.slice(0, 2)
				: before === 'hidden' || door === 'tab'
					? []
					: refused
						? names.slice(4)
						: names.slice(2, 4)
		await waitForCondition(
			`${context.control} completes ${event}`,
			() => recorder.count === expected.length,
			COMPONENT_WAIT,
		)
		if (refused)
			await waitForCondition('the modal bounce settles', () => isModalSettled(host), COMPONENT_WAIT)
		await waitForAnimations(host, COMPONENT_WAIT)
		await waitForFrame()
		if (recorder.calls.map(([recorded]) => recorded.type).join(',') !== expected.join(','))
			throw new Error(`${context.control} emitted unexpected overlay events`)
		if (before === 'shown' && !refused && door !== 'tab') {
			await waitForCondition(
				'the dialog restores opener focus',
				() => document.activeElement === context.buttons?.get(context.control),
				COMPONENT_WAIT,
			)
		}
	} finally {
		for (const name of names) host.removeEventListener(name, recorder.handler)
	}
}

/** Lists edge panel activation, dismissal, focus trapping, and hidden Escape doors. */
export const OFFCANVAS_SCENARIOS: ReadonlyArray<
	ComponentScenario<Extract<BootstrapOffcanvasInterface['phase'], 'shown' | 'hidden'>>
> = Object.freeze(
	[
		{
			region: 'Offcanvas',
			control: 'Open the start panel',
			dialog: 'Shipment filters',
			text: 'Region: Europe',
			options: ['Close'],
		},
		{
			region: 'Offcanvas',
			control: 'Open the end panel',
			dialog: 'Order summary',
			text: 'Order 7731 holds two parcels bound for Rotterdam.',
			options: ['Close'],
		},
		{
			region: 'Offcanvas',
			control: 'Open the top panel',
			dialog: 'Service notice',
			text: 'The Rotterdam terminal closes early on 2026-10-18.',
			options: ['Close'],
		},
		{
			region: 'Offcanvas',
			control: 'Open the bottom panel',
			dialog: 'Recent activity',
			text: 'Mira Patel updated the customs invoice 5 minutes ago.',
			options: ['Close'],
		},
		{
			region: 'JavaScript',
			control: 'Open side panel',
			dialog: 'Side panel example',
			text: 'Supporting information stays within reach.',
			options: ['Close side panel'],
		},
	].flatMap((specimen) =>
		[
			'open:click',
			'0:click',
			'escape:hidden',
			'tab:shown',
			...(specimen.control === 'Open the start panel'
				? ['open:{Enter}', 'open: ', '0:{Enter}', '0: ', 'escape:shown', 'backdrop:shown']
				: []),
		].map(
			(
				event,
			): ComponentScenario<Extract<BootstrapOffcanvasInterface['phase'], 'shown' | 'hidden'>> => ({
				specimen,
				transition: {
					name: `${specimen.control} through ${event}`,
					from: event.startsWith('open') || event === 'escape:hidden' ? 'hidden' : 'shown',
					event,
					to: event.startsWith('open') || event === 'tab:shown' ? 'shown' : 'hidden',
				},
				arrange: arrangeOverlayVisibility,
				act: actOnOverlayControl,
				assert: assertOverlayVisibility,
			}),
		),
	),
)

/** Lists modal activation, each dismiss control, static refusals, and trapped Tab doors. */
export const MODAL_SCENARIOS: ReadonlyArray<
	ComponentScenario<Extract<BootstrapModalInterface['phase'], 'shown' | 'hidden'>>
> = Object.freeze(
	[
		{
			region: 'Modal',
			control: 'Open the archive dialog',
			dialog: 'Archive the harbor project?',
			text: 'Archiving moves the 42 project files to cold storage.',
			options: ['Close', 'Keep the project', 'Archive the project'],
		},
		{
			region: 'Modal',
			control: 'Open the static dialog',
			dialog: 'Save your changes?',
			text: 'A click on the backdrop and the Escape key leave this dialog open;',
			options: ['Save the changes'],
		},
		{
			region: 'Modal',
			control: 'Open the centered dialog',
			dialog: 'Session ending',
			text: 'Your session ends in 2 minutes.',
			options: ['Close', 'Stay signed in to the workspace'],
		},
		{
			region: 'Modal',
			control: 'Open the scrollable dialog',
			dialog: 'Workspace terms',
			text: 'These terms cover your use of the Veneer demo workspace.',
			options: ['Close', 'Accept the terms'],
		},
		{
			region: 'JavaScript',
			control: 'Open dialog',
			dialog: 'Dialog example',
			text: 'The menu and hint share this dialog.',
			options: ['Close dialog', 'Done'],
		},
	].flatMap((specimen) =>
		[
			'open:click',
			...specimen.options.map((_control, index) => `${index}:click`),
			'escape:hidden',
			'tab:shown',
			...(specimen.control === 'Open the archive dialog'
				? [
						'open:{Enter}',
						'open: ',
						'open:{Enter}{Enter}',
						'0:{Enter}',
						'0: ',
						'escape:shown',
						'backdrop:shown',
					]
				: []),
			...(specimen.control === 'Open the static dialog' ? ['escape:shown', 'backdrop:shown'] : []),
		].map(
			(
				event,
			): ComponentScenario<Extract<BootstrapModalInterface['phase'], 'shown' | 'hidden'>> => ({
				specimen,
				transition: {
					name: `${specimen.control} through ${event}`,
					from: event.startsWith('open') || event === 'escape:hidden' ? 'hidden' : 'shown',
					event,
					to:
						event.startsWith('open') ||
						event === 'tab:shown' ||
						(specimen.control === 'Open the static dialog' &&
							(event === 'escape:shown' || event === 'backdrop:shown'))
							? 'shown'
							: 'hidden',
				},
				arrange: arrangeOverlayVisibility,
				act: actOnOverlayControl,
				assert: assertOverlayVisibility,
			}),
		),
	),
)

/**
 * Opens the live dialog containing a nested component and waits for its presented state.
 * @param context - The nested control's named dialog and opener.
 * @returns Completion after the dialog's paint settles.
 */
export async function openComponentDialog(context: ComponentSpecimen): Promise<void> {
	const dialog = requireValue(context.dialog)
	if (countDialogs(dialog) === 0)
		await clickAccessibleWithin(context.region, 'button', requireValue(context.opener))
	await waitForCondition(
		`${dialog} presents its nested controls`,
		() => countDialogs(dialog) === 1,
		COMPONENT_WAIT,
	)
	await waitForAnimations(
		page.getByRole('dialog', { name: dialog, exact: true }).element(),
		COMPONENT_WAIT,
	)
}

/** Lists the nested menu's wiring, button item, singleton arrow boundaries, and Escape refusal. */
export const DIALOG_DROPDOWN_SCENARIOS: ReadonlyArray<
	ComponentScenario<`expanded=${BootstrapDropdownInterface['visible']}`>
> = Object.freeze(
	[
		{ from: false, event: 'click', to: true },
		{ from: true, event: 'click', to: false },
		{ from: false, event: '{Escape}', to: false },
		{ from: true, event: '{ArrowDown}', to: true },
		{ from: true, event: '{ArrowUp}', to: true },
		{ from: true, event: '{ArrowDown}{ArrowDown}', to: true },
		{ from: true, event: 'Close menu', to: false },
		{ from: true, event: 'outside', to: false },
	].map(
		({
			from,
			event,
			to,
		}): ComponentScenario<`expanded=${BootstrapDropdownInterface['visible']}`> => ({
			specimen: {
				region: 'JavaScript',
				control: 'Example menu',
				opener: 'Open dialog',
				dialog: 'Dialog example',
				options: ['Close menu'],
				role: 'button',
			},
			transition: {
				name: `Example menu ${from} through ${event}`,
				from: `expanded=${from}`,
				event,
				to: `expanded=${to}`,
			},
			arrange: arrangeDropdownExpansion,
			act: actOnDropdownControl,
			assert: assertDropdownExpansion,
		}),
	),
)

async function arrangeDialogHint(context: ComponentSpecimen, state: string): Promise<void> {
	await openComponentDialog(context)
	if (readTipVisibility(context) === 'shown') {
		await clickDialogControl(requireValue(context.dialog), 'Close dialog')
		await waitForCondition(
			'the hint dialog closes',
			() => countDialogs(requireValue(context.dialog)) === 0,
			COMPONENT_WAIT,
		)
		await openComponentDialog(context)
	}
	await hoverAccessible('button', 'Close dialog')
	await assertTipVisibility(context, 'hidden')
	if (state === 'hidden') return
	if ((context.clicks ?? 0) > 0) {
		for (const _ of Array.from({ length: requireValue(context.clicks) }))
			await clickDialogControl(requireValue(context.dialog), context.control)
		if (context.focused) await hoverAccessible('button', 'Close dialog')
		else await pressKeys('{Tab}')
	} else if (context.focused) await traverseFocus('button', context.control)
	else await hoverAccessible('button', context.control)
	await assertTipVisibility(context, state)
}

async function actOnDialogHint(context: ComponentSpecimen, event: string): Promise<void> {
	const host = requireValue(context.buttons?.get(context.control))
	const names = ['show', 'inserted', 'shown', 'hide', 'hidden'].map((name) => `${name}.bs.tooltip`)
	const before = readTipVisibility(context)
	const recorder = createRecorder<readonly [Event]>()
	for (const name of names) host.addEventListener(name, recorder.handler)
	try {
		if (event === 'hover') await hoverAccessible('button', context.control)
		else if (event === 'focus') await traverseFocus('button', context.control)
		else if (event === 'leave') await hoverAccessible('button', 'Close dialog')
		else if (event === 'blur') await pressKeys('{Tab}')
		else if (event === 'click')
			await clickDialogControl(requireValue(context.dialog), context.control)
		else if (event === 'dismiss')
			await clickDialogControl(requireValue(context.dialog), 'Close dialog')
		else await pressKeys(event)
		await waitForFrame()
		const expected =
			before === readTipVisibility(context)
				? []
				: before === 'hidden'
					? names.slice(0, 3)
					: names.slice(3)
		await waitForCondition(
			'the dialog hint completes its events',
			() => recorder.count === expected.length,
			COMPONENT_WAIT,
		)
		if (recorder.calls.map(([recorded]) => recorded.type).join(',') !== expected.join(','))
			throw new Error('The dialog hint emitted unexpected events')
	} finally {
		for (const name of names) host.removeEventListener(name, recorder.handler)
	}
}

/** Lists the dialog hint's combined hover, focus, click latch, and modal-dismissal doors. */
export const DIALOG_TOOLTIP_SCENARIOS: ReadonlyArray<
	ComponentScenario<Extract<BootstrapTipInterface['phase'], 'shown' | 'hidden'>>
> = Object.freeze(
	[
		{ door: 'hover', event: 'hover', from: false, to: true, focused: false, clicks: 0 },
		{ door: 'focus', event: 'focus', from: false, to: true, focused: false, clicks: 0 },
		{ door: 'leave', event: 'leave', from: true, to: false, focused: false, clicks: 0 },
		{ door: 'blur', event: 'blur', from: true, to: false, focused: true, clicks: 0 },
		{
			door: 'Escape closes the dialog',
			event: '{Escape}',
			from: true,
			to: false,
			focused: true,
			clicks: 0,
		},
		{ door: 'hover again', event: 'hover', from: true, to: true, focused: false, clicks: 0 },
		{ door: 'click', event: 'click', from: false, to: true, focused: false, clicks: 0 },
		{ door: 'click again', event: 'click', from: true, to: true, focused: true, clicks: 1 },
		{ door: 'blur after click', event: 'blur', from: true, to: true, focused: true, clicks: 1 },
		{ door: 'leave after click', event: 'leave', from: true, to: true, focused: false, clicks: 1 },
		{
			door: 'blur after two clicks',
			event: 'blur',
			from: true,
			to: false,
			focused: true,
			clicks: 2,
		},
		{ door: 'modal dismissal', event: 'dismiss', from: true, to: false, focused: true, clicks: 1 },
	].map(
		({
			door,
			event,
			from,
			to,
			focused,
			clicks,
		}): ComponentScenario<Extract<BootstrapTipInterface['phase'], 'shown' | 'hidden'>> => ({
			specimen: {
				region: 'JavaScript',
				control: 'Show hint',
				opener: 'Open dialog',
				dialog: 'Dialog example',
				text: 'A short example hint',
				focused,
				clicks,
			},
			transition: {
				name: `Dialog hint through ${door}`,
				from: from ? 'shown' : 'hidden',
				event,
				to: to ? 'shown' : 'hidden',
			},
			arrange: arrangeDialogHint,
			act: actOnDialogHint,
			assert: assertTipVisibility,
		}),
	),
)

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

/** Lists responsive navigation controls only at widths where their togglers render. */
export const NAVBAR_SCENARIOS: ReadonlyArray<
	ComponentScenario<Extract<BootstrapCollapseInterface['phase'], 'shown' | 'hidden'>>
> = Object.freeze(
	[
		{ navigation: 'Field notes', text: 'Today', widths: [390, 1280] },
		{ navigation: 'Harborline', text: 'Shipments', widths: [390] },
		...['sm', 'md', 'lg', 'xl', 'xxl'].map((breakpoint) => ({
			navigation: `Expands from ${breakpoint}`,
			text: 'Orders',
			widths: breakpoint === 'xxl' ? [390, 1280] : [390],
		})),
	].flatMap((specimen) =>
		[false, true].flatMap((shown) =>
			(specimen.navigation === 'Field notes'
				? ['click', '{Enter}', ' ', '{Escape}', '{Enter}{Enter}']
				: ['click', '{Escape}']
			).map(
				(
					event,
				): ComponentScenario<Extract<BootstrapCollapseInterface['phase'], 'shown' | 'hidden'>> => ({
					specimen: { ...specimen, region: 'Navbar', control: 'Toggle navigation' },
					transition: {
						name: `${specimen.navigation} ${shown ? 'shown' : 'hidden'} through ${event}`,
						from: shown ? 'shown' : 'hidden',
						event,
						to: event === '{Escape}' ? (shown ? 'shown' : 'hidden') : shown ? 'hidden' : 'shown',
					},
					arrange: arrangeDisclosureVisibility,
					act: actOnDisclosureControl,
					assert: assertDisclosureVisibility,
				}),
			),
		),
	),
)

/** Lists the responsive drawer wiring, hidden Escape, and trapped Tab at each rendered width. */
export const RESPONSIVE_OFFCANVAS_SCENARIOS: ReadonlyArray<
	ComponentScenario<Extract<BootstrapOffcanvasInterface['phase'], 'shown' | 'hidden'>>
> = Object.freeze(
	['sm', 'md', 'lg', 'xl', 'xxl'].flatMap((breakpoint) =>
		['open:click', '0:click', 'escape:hidden', 'tab:shown'].map(
			(
				event,
			): ComponentScenario<Extract<BootstrapOffcanvasInterface['phase'], 'shown' | 'hidden'>> => ({
				specimen: {
					region: 'Offcanvas',
					control: `Open the ${breakpoint} drawer`,
					dialog: 'Sections',
					text: 'Summary',
					options: ['Close'],
					widths: breakpoint === 'xxl' ? [390, 1280] : [390],
				},
				transition: {
					name: `${breakpoint} drawer through ${event}`,
					from: event.startsWith('open') || event === 'escape:hidden' ? 'hidden' : 'shown',
					event,
					to: event.startsWith('open') || event === 'tab:shown' ? 'shown' : 'hidden',
				},
				arrange: arrangeOverlayVisibility,
				act: actOnOverlayControl,
				assert: assertOverlayVisibility,
			}),
		),
	),
)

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

/**
 * Presses a scroll key and waits for its scroll completion and the engine's intersection delivery.
 * @param region - The region that must contain focus while it, or the document, can scroll.
 * @param key - The keyboard input to send.
 * @param navigation - The accessible name of the navigation whose first link names a spied section.
 * @returns A promise that resolves after an intersection notification following the input.
 * @throws Thrown when a movable region lacks focus or a completion exceeds the component budget.
 */
export async function pressScrollKey(
	region: HTMLElement,
	key: string,
	navigation: string,
): Promise<void> {
	// A bounded region scrolls itself and emits scrollend on itself; an unbounded one scrolls the page.
	const bounded = region.scrollHeight > region.clientHeight
	const scroller = bounded ? region : requireValue(document.scrollingElement)
	const emitter = bounded ? region : document
	const down = key === '{ArrowDown}' || key === '{End}' || key === '{PageDown}'
	const up = key === '{ArrowUp}' || key === '{Home}' || key === '{PageUp}'
	if (down || up) {
		const movable = up
			? scroller.scrollTop > 0
			: Math.ceil(scroller.scrollTop + scroller.clientHeight) < scroller.scrollHeight
		if (movable) {
			if (!region.contains(document.activeElement))
				throw new Error(
					`Scroll key ${key} has focus outside its region: ${document.activeElement?.outerHTML ?? 'none'}`,
				)
			await Promise.all([
				waitForEvent<readonly [Event]>(
					(listener) => {
						emitter.addEventListener('scrollend', listener)
						return () => emitter.removeEventListener('scrollend', listener)
					},
					'the scrolling element emits scrollend',
					COMPONENT_WAIT,
				),
				pressKeys(key),
			])
		} else {
			await pressKeys(key)
			await settleShowcaseScroll()
		}
	} else await pressKeys(key)
	const link = requireValue(
		page.getByRole('navigation', { name: navigation, exact: true }).getByRole('link').elements()[0],
	)
	const section = requireValue(
		document.getElementById(requireValue(link.getAttribute('href')).slice(1)),
	)
	const recorder = createRecorder<readonly [readonly IntersectionObserverEntry[]]>()
	const observer = new IntersectionObserver(recorder.handler)
	try {
		observer.observe(section)
		await waitForCondition(
			'the document viewport delivers intersections',
			() => recorder.count > 0,
			COMPONENT_WAIT,
		)
	} finally {
		observer.disconnect()
	}
}

function requireScrollspyRegion(context: ComponentSpecimen): HTMLElement {
	const region = page.getByRole('region', { name: context.control, exact: true }).element()
	if (!(region instanceof HTMLElement)) throw new Error('Scrollspy region is not an HTML element')
	return region
}

/**
 * Resolves the element a spied region scrolls through: the region from the breakpoint that bounds it, the document below it.
 * @param region - The spied region.
 * @returns The region while it scrolls itself, otherwise the document's scrolling element.
 * @example
 * `	s
 * readScrollspyScroller(region).scrollTop // 0
 * `
 */
export function readScrollspyScroller(region: Element): Element {
	return region.scrollHeight > region.clientHeight
		? region
		: requireValue(document.scrollingElement)
}

function describeScrollspyReach(
	context: ComponentSpecimen,
	destination: string,
	key: string,
	scroller: Element,
): string {
	return `Scrolling ${key} cannot reach ${destination}: active=${readScrollspySelection(context)}, top=${scroller.scrollTop}, height=${scroller.clientHeight}, extent=${scroller.scrollHeight}`
}

async function scrollComponentTo(
	context: ComponentSpecimen,
	destination: string,
	key: '{ArrowUp}' | '{ArrowDown}',
): Promise<void> {
	const region = requireScrollspyRegion(context)
	const scroller = readScrollspyScroller(region)
	while (readScrollspySelection(context) !== destination) {
		const movable =
			key === '{ArrowUp}'
				? scroller.scrollTop > 0
				: Math.ceil(scroller.scrollTop + scroller.clientHeight) < scroller.scrollHeight
		if (!movable) throw new Error(describeScrollspyReach(context, destination, key, scroller))
		const before = scroller.scrollTop
		await pressScrollKey(region, key, requireValue(context.navigation))
		if (scroller.scrollTop === before)
			throw new Error(describeScrollspyReach(context, destination, key, scroller))
	}
}

async function assertScrollspySelection(context: ComponentSpecimen, state: string): Promise<void> {
	await waitForCondition(
		`Scrollspy selects ${state}`,
		() => readScrollspySelection(context) === state,
		COMPONENT_WAIT,
	)
	const link = page
		.getByRole('navigation', { name: requireValue(context.navigation), exact: true })
		.getByRole('link', { name: state, exact: true })
		.element()
	const section = requireValue(
		document.getElementById(requireValue(link.getAttribute('href')).slice(1)),
	)
	// A boundary key at the region edge scrolls the page past it, so bring the region back before reading.
	const region = requireScrollspyRegion(context)
	if (isOutsideViewport(region.getBoundingClientRect())) {
		region.scrollIntoView({ block: 'center', behavior: 'instant' })
		await settleShowcaseScroll()
	}
	const box = section.getBoundingClientRect()
	const frame = region.getBoundingClientRect()
	if (
		box.bottom <= frame.top ||
		box.top >= frame.bottom ||
		box.bottom <= 0 ||
		box.top >= innerHeight
	)
		throw new Error(
			`Scrollspy selects ${state} outside its scroll viewport: section ${box.top}-${box.bottom}, region ${frame.top}-${frame.bottom}, window ${innerHeight}`,
		)
}

async function revealScrollspy(context: ComponentSpecimen): Promise<void> {
	if (document.activeElement !== requireScrollspyRegion(context)) {
		await enterShowcaseRegion(context.region)
		await traverseAccessibleWithin(context.region, 'region', context.control)
		await settleShowcaseScroll()
	}
	// A boundary key at the region edge scrolls the page past it; bring the focused region back.
	const region = requireScrollspyRegion(context)
	if (isOutsideViewport(region.getBoundingClientRect())) {
		region.scrollIntoView({ block: 'center', behavior: 'instant' })
		await settleShowcaseScroll()
	}
}

async function arrangeScrollspySelection(context: ComponentSpecimen, state: string): Promise<void> {
	await revealScrollspy(context)
	const region = requireScrollspyRegion(context)
	const scroller = readScrollspyScroller(region)
	const navigation = requireValue(context.navigation)
	// Active-link identity alone does not capture the observer's direction and intersection history.
	// Restore the same boundary and approach for every row, including an already selected section.
	// A key at the region edge would scroll the page, so a region already at its boundary stays put.
	const settled =
		state === 'Berthed'
			? Math.ceil(scroller.scrollTop + scroller.clientHeight) >= scroller.scrollHeight
			: scroller.scrollTop === 0
	if (!settled) await pressScrollKey(region, state === 'Berthed' ? '{End}' : '{Home}', navigation)
	if (state !== 'Booked' && state !== 'Berthed')
		await scrollComponentTo(context, state, '{ArrowDown}')
	await assertScrollspySelection(context, state)
}

async function actOnScrollspyControl(context: ComponentSpecimen, event: string): Promise<void> {
	const region = requireScrollspyRegion(context)
	const recorder = createRecorder<readonly [Event]>()
	const scroller = readScrollspyScroller(region)
	const before = readScrollspySelection(context)
	const top = scroller.scrollTop
	region.addEventListener('activate.bs.scrollspy', recorder.handler)
	try {
		const [door, destination] = event.split(':')
		if (door === 'down' || door === 'up')
			await scrollComponentTo(
				context,
				requireValue(destination),
				door === 'down' ? '{ArrowDown}' : '{ArrowUp}',
			)
		else await pressScrollKey(region, event, requireValue(context.navigation))
		await waitForCondition(
			'scrollspy completes the input',
			() =>
				readScrollspySelection(context) ===
				(destination ?? (event === '{Home}' ? 'Booked' : event === '{End}' ? 'Berthed' : before)),
			COMPONENT_WAIT,
		)
		if (readScrollspySelection(context) !== before && recorder.count === 0)
			throw new Error('Scrollspy changed without an activation event')
		if (readScrollspySelection(context) !== before && top === scroller.scrollTop)
			throw new Error('Scrollspy changed without keyboard scrolling')
		if (event === '{Escape}' && (recorder.count !== 0 || top !== scroller.scrollTop))
			throw new Error('Escape changed scrollspy')
	} finally {
		region.removeEventListener('activate.bs.scrollspy', recorder.handler)
	}
}

/**
 * Lists the observer paths, boundary keys, and unchanged Escape through the voyage log.
 * From lg the log is a bounded scroller and every stage is reachable by its keys. Below lg it takes its natural height and the page scrolls, so Home and End leave the log and several stages sit in the observer band at once; only the unchanged Escape from the first stage stays deterministic there.
 */
export const SCROLLSPY_SCENARIOS: readonly ComponentScenario[] = Object.freeze(
	[390, 1280].flatMap((width) =>
		['Booked', 'Loaded', 'At sea', 'Berthed']
			.filter((from) => width === 1280 || from === 'Booked')
			.flatMap((from, index, stages) =>
				[
					...(width === 1280
						? [
								{ event: '{Home}', to: 'Booked' },
								{ event: '{End}', to: 'Berthed' },
							]
						: []),
					{ event: '{Escape}', to: from },
					...(width === 1280 && index < stages.length - 1 && index > 0
						? [{ event: 'down', to: requireValue(stages[index + 1]) }]
						: []),
					// The bounded log scrolls 159 px or less, so an upward step from At sea passes Loaded straight to Booked; only the step from Loaded is a single stage.
					...(width === 1280 && index === 1
						? [{ event: 'up', to: requireValue(stages[index - 1]) }]
						: []),
				].map(({ event, to }): ComponentScenario => ({
					specimen: {
						region: 'Scrollspy',
						control: 'Voyage log',
						navigation: 'Voyage stages',
						widths: [width],
					},
					transition: {
						name: `Scrollspy ${from} through ${event}`,
						from,
						event: event === 'down' || event === 'up' ? `${event}:${to}` : event,
						to,
					},
					arrange: arrangeScrollspySelection,
					act: actOnScrollspyControl,
					assert: assertScrollspySelection,
				})),
			),
	),
)

/**
 * Chains rows whose destination supplies the next row's starting state on the same specimen.
 * @param scenarios - The complete table, retained without dropping or copying a row.
 * @returns Every row in an order that reduces fixture restoration through the controls.
 */
export function sequenceComponentScenarios(
	scenarios: readonly ComponentScenario[],
): readonly ComponentScenario[] {
	const remaining = [...scenarios]
	const ordered: ComponentScenario[] = []
	while (remaining.length > 0) {
		const previous = ordered.at(-1)
		const continuation = remaining.findIndex(
			(row) =>
				previous !== undefined &&
				row.transition.from === previous.transition.to &&
				row.specimen.region === previous.specimen.region &&
				row.specimen.navigation === previous.specimen.navigation &&
				(row.specimen.siblings?.join('\n') ?? row.specimen.control) ===
					(previous.specimen.siblings?.join('\n') ?? previous.specimen.control),
		)
		ordered.push(requireValue(remaining.splice(Math.max(0, continuation), 1)[0]))
	}
	return ordered
}

/** Places the header statechart and the interaction claims in their required variants. */
export const JOURNEY_PLACEMENTS = Object.freeze({
	// Theme rows set the theme from a fresh mount and read no width or variant theme, so one variant runs them.
	theme: Object.freeze(['light-390']),
	// Pack rows press One Half and Dark from a fresh mount and read no width, so one variant runs them.
	pack: Object.freeze(['light-390']),
	shared: Object.freeze(['dark-1280', 'light-390']),
	touch: Object.freeze(['light-390']),
	// Reachability uses the passed light-390 durations from the 2026-10-24 run, which commit 3cc2391
	// (Spread the reachability rows across the four journey variants) records.
	// Sort longest first (destination id breaks ties), then assign to the lighter pair
	// (light-390/dark-1280 breaks equal totals). All destinations have measurements:
	// 618394.4 ms and 614872.2 ms respectively. Keep these assignments static between runs.
	// Assign destinations without measurements to alternating pairs in GROUPS order.
	reachability: Object.freeze([
		Object.freeze({
			variants: Object.freeze(['light-390', 'dark-1280']),
			sections: Object.freeze([
				'accordion',
				'accounts',
				'alerts',
				'article',
				'avatars',
				'board',
				'borders',
				'breadcrumb',
				'button-group',
				'card',
				'clear-button',
				'clipboard-copy',
				'close-button',
				'collapse',
				'color-background',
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
				'focus-ring',
				'form-controls',
				'javascript',
				'keycaps',
				'log-tail',
				'modal',
				'object-fit',
				'options',
				'pagination',
				'position-utilities',
				'progress',
				'ratio',
				'reboot',
				'records',
				'reference',
				'relative-time',
				'remote-suggestions',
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
			variants: Object.freeze(['dark-390', 'light-1280']),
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
				'color-modes',
				'columns',
				'combobox',
				'command-palette',
				'details',
				'dispatch',
				'events',
				'flex',
				'float',
				'floating-labels',
				'flush-controls',
				'focus-management',
				'form-layout',
				'form-state',
				'fullscreen',
				'grid',
				'gutters',
				'icon-link',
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
				'offcanvas',
				'opacity',
				'overflow',
				'overview',
				'placeholders',
				'popovers',
				'position-helpers',
				'prices',
				'range',
				'resize',
				'scrollspy',
				'select',
				'shadows',
				'sizing',
				'sticky-offset',
				'stretched-link',
				'stylesheets',
				'suggestion-lists',
				'tables',
				'text',
				'themes',
				'toasts',
				'tokens',
				'tree',
				'vertical-align',
				'visually-hidden',
				'workspace',
			]),
		}),
	]),
})

/** Distributes invariant component tables over the journey projects. */
export const COMPONENT_TABLES: readonly ComponentTable[] = Object.freeze([
	// Keep the j0c-phase3 component assignments; reachability is balanced separately in JOURNEY_PLACEMENTS.
	{
		family: 'button',
		section: 'buttons',
		motion: false,
		variant: 'dark-1280',
		scenarios: sequenceComponentScenarios(BUTTON_SCENARIOS),
		state: readButtonSelection,
	},
	{
		family: 'alert',
		section: 'alerts',
		motion: true,
		variant: 'light-1280',
		scenarios: sequenceComponentScenarios(ALERT_SCENARIOS),
		state: readAlertVisibility,
	},
	{
		family: 'tooltip',
		section: 'tooltips',
		motion: true,
		variant: 'dark-390',
		scenarios: [...TOOLTIP_SCENARIOS, ...DIALOG_TOOLTIP_SCENARIOS],
		state: readTipVisibility,
	},
	{
		family: 'popover',
		section: 'popovers',
		motion: true,
		variant: 'light-1280',
		scenarios: sequenceComponentScenarios(POPOVER_SCENARIOS),
		state: readTipVisibility,
	},
	{
		family: 'tab',
		section: 'navs-tabs',
		motion: true,
		variant: 'dark-1280',
		scenarios: sequenceComponentScenarios(TAB_SCENARIOS),
		state: readTabSelection,
	},
	{
		family: 'dropdown',
		section: 'dropdowns',
		motion: false,
		variant: 'dark-1280',
		scenarios: sequenceComponentScenarios([...DROPDOWN_SCENARIOS, ...DIALOG_DROPDOWN_SCENARIOS]),
		state: readDropdownExpansion,
	},
	{
		family: 'collapse',
		section: 'collapse',
		motion: true,
		variant: 'dark-390',
		scenarios: sequenceComponentScenarios(COLLAPSE_SCENARIOS),
		state: readDisclosureVisibility,
	},
	{
		family: 'accordion',
		section: 'accordion',
		motion: true,
		variant: 'light-390',
		scenarios: sequenceComponentScenarios(ACCORDION_SCENARIOS),
		state: readAccordionSelection,
	},
	{
		family: 'toast',
		section: 'toasts',
		motion: true,
		variant: 'dark-390',
		scenarios: TOAST_SCENARIOS,
		state: readToastVisibility,
	},
	{
		family: 'carousel',
		section: 'carousel',
		motion: true,
		variant: 'light-1280',
		scenarios: sequenceComponentScenarios(CAROUSEL_SCENARIOS),
		state: readCarouselSelection,
	},
	{
		family: 'offcanvas',
		section: 'offcanvas',
		motion: true,
		variant: 'dark-1280',
		scenarios: sequenceComponentScenarios(OFFCANVAS_SCENARIOS),
		state: readOverlayVisibility,
	},
	{
		family: 'modal',
		section: 'modal',
		motion: true,
		variant: 'light-1280',
		scenarios: sequenceComponentScenarios(MODAL_SCENARIOS),
		state: readOverlayVisibility,
	},
	...['light-390', 'light-1280'].flatMap((variant) => [
		{
			family: `scrollspy-${variant.split('-')[1]}`,
			section: 'scrollspy',
			motion: true,
			variant,
			scenarios: sequenceComponentScenarios(
				SCROLLSPY_SCENARIOS.filter(({ specimen }) =>
					specimen.widths?.includes(Number(variant.split('-')[1])),
				),
			),
			state: readScrollspySelection,
		},
		{
			family: `navbar-${variant.split('-')[1]}`,
			section: 'navbar',
			motion: true,
			variant: variant.replace('light', 'dark'),
			scenarios: sequenceComponentScenarios(
				// Field notes carries no navbar-expand class and 1280 sits under the xxl breakpoint, so 1280 keeps availability and 390 keeps every door.
				NAVBAR_SCENARIOS.filter(
					({ specimen, transition }) =>
						specimen.widths?.includes(Number(variant.split('-')[1])) &&
						(variant.endsWith('-390') ||
							transition.event === 'click' ||
							transition.name === 'Field notes hidden through {Escape}'),
				),
			),
			state: readDisclosureVisibility,
		},
		{
			family: `responsive-offcanvas-${variant.split('-')[1]}`,
			section: 'offcanvas',
			motion: true,
			variant: variant.replace('light', 'dark'),
			scenarios: sequenceComponentScenarios(
				RESPONSIVE_OFFCANVAS_SCENARIOS.filter(
					({ specimen, transition }) =>
						specimen.widths?.includes(Number(variant.split('-')[1])) &&
						(variant.endsWith('-390') || transition.event !== 'tab:shown'),
				),
			),
			state: readOverlayVisibility,
		},
	]),
])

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
				readings: [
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
		content: { title: 'Written' },
		shown: false,
	},
	{
		name: 'empty written title on a titled host',
		attributes: 'title="Configured"',
		content: { title: '' },
		shown: true,
	},
	{
		name: 'partial write after configured slots',
		attributes: 'title="Configured" data-bs-content="Body"',
		content: { title: 'Written' },
		shown: true,
	},
	{
		name: 'body-only write on an untitled host',
		attributes: '',
		content: { body: 'Written body' },
		shown: false,
	},
])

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
			const during = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
			controller.abort()
			const after = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
			const control = [before, during, after].map((reading) => countCDPListeners(reading, key))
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
): readonly TranscriptReading[] {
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
			get errors(): readonly TranscriptReading[] {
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

/** Reads compensation styles and saved attributes for a body and its fixed content.
 * @param root - Document whose lock state is observed.
 * @returns Inline, computed, and saved values at each compensation target.
 */
export function readLockStyles(root: Document): readonly TranscriptReading[] {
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
export interface TranscriptReading {
	readonly path: string
	readonly property: string
	readonly value: string | undefined
}

/** Carries ordered writes, events, state, and focus for one checkpoint. */
export interface TranscriptCheckpoint {
	readonly label: string
	readonly readings: readonly TranscriptReading[]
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
			alert.destroy()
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

/** Lists tip trigger, rendering, and completion comparisons against Bootstrap. */
export const TIP_AUDIT_SCENARIOS = Object.freeze([
	'hover click popover',
	'SVG child hover',
	'delegated SVG child hover',
	'inside HTML relatedTarget',
	'inside SVG relatedTarget',
	'external panel removal',
	'reentry during hide transition',
	'update shown placement',
	'update never shown',
	'write hidden',
	'whitespace trigger text',
	'author aria-label',
	'write disabled',
	'write vetoed',
	'leave during show transition',
	'tooltip panel ID prefix',
	'popover panel ID prefix',
	'destroyed delegator',
] as const)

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
	readonly placement: FloatingPlacement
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
		const input = dropdown ? parseInput(toggle) : parseTipInput(toggle)
		const position = dropdown
			? resolveDropdownOptions(input).position
			: resolveTipOptions(input, {}, scenario.plugin === 'Tooltip' ? 'tooltip' : 'popover').position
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
		const fallback = dropdown
			? undefined
			: resolveTipOptions(input, {}, scenario.plugin === 'Tooltip' ? 'tooltip' : 'popover').position
					?.fallback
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
			...(fallback ? { fallback } : {}),
			...(position?.offset ? { offset: position.offset } : {}),
			...(position?.config ? { config: position.config } : {}),
			...(scenario.boundary ? { boundary: wrapper } : {}),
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
	checkpoint(label: string, extra: readonly TranscriptReading[] = []): void {
		this.#collect(this.#observer.takeRecords())
		this.#relationships()
		const readings: TranscriptReading[] = []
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
				readings.push(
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
						readings.push({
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
				readings.push({ path: captured.path, property: `events[${index}].${property}`, value })
		}
		for (const element of [this.#root, ...this.#root.querySelectorAll('*')]) {
			const path = this.#path(element)
			readings.push(
				{ path, property: 'tag', value: element.localName },
				{ path, property: 'class', value: this.#attribute('class', element.getAttribute('class')) },
			)
			for (const attribute of Array.from(element.attributes).sort((left, right) =>
				left.name.localeCompare(right.name),
			)) {
				if (attribute.name !== 'class')
					readings.push({
						path,
						property: attribute.name,
						value: this.#attribute(attribute.name, attribute.value),
					})
			}
			if (element.scrollTop || element.scrollLeft)
				readings.push({
					path,
					property: 'scroll',
					value: `${element.scrollTop},${element.scrollLeft}`,
				})
		}
		// Chromium clears focus from an element that stopped rendering in a later task, so the reading settles it.
		const active = this.#root.ownerDocument.activeElement
		readings.push({
			path: '$',
			property: 'focus',
			value: this.#path(
				active && active.getClientRects().length === 0 ? this.#root.ownerDocument.body : active,
			),
		})
		readings.push(...extra)
		this.#checkpoints.push({ label, readings })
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
		checkpoint: (label: string, extra?: readonly TranscriptReading[]) => void,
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
			const extra: TranscriptReading[] = []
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
		boot: undefined,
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
		readings: [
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

/** Renders presence separately from a recorded reading with no value.
 * @param reading - Observation, or undefined when the transcript omitted it.
 * @returns The recorded value, `<unset>` for a valueless observation, or `<absent>` for omission.
 */
export function renderTranscriptReading(reading: TranscriptReading | undefined): string {
	return reading ? (reading.value ?? '<unset>') : '<absent>'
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
			[...(left?.readings ?? []), ...(right?.readings ?? [])].map((reading) =>
				JSON.stringify([reading.path, reading.property]),
			),
		)
		for (const key of keys) {
			const before = left?.readings.find(
				(reading) => JSON.stringify([reading.path, reading.property]) === key,
			)
			const after = right?.readings.find(
				(reading) => JSON.stringify([reading.path, reading.property]) === key,
			)
			if (before?.value === after?.value && Boolean(before) === Boolean(after)) continue
			const reading = requireValue(before ?? after)
			const row = departures.find(
				(departure) =>
					!matched.has(departure) &&
					departure.scenario === checkpoint &&
					departure.path === `${reading.path}::${reading.property}` &&
					departure.bootstrap === renderTranscriptReading(before) &&
					departure.engine === renderTranscriptReading(after),
			)
			if (row) matched.add(row)
			else
				differences.push({
					checkpoint,
					path: reading.path,
					property: reading.property,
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
		const readings = checkpoint.readings.filter(
			(reading) =>
				reading.property !== 'style' && !/^writes\[\d+\]\.style\./u.test(reading.property),
		)
		return {
			...checkpoint,
			readings: readings.map((reading) => ({
				...reading,
				property: reading.property.replace(/^writes\[(\d+)\]/u, (_match, index: string) => {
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
			const readings = checkpoint.readings
			const writes = new Map<string, TranscriptReading[]>()
			for (const reading of readings) {
				const index = /^writes\[(\d+)\]/u.exec(reading.property)?.[1]
				if (index === undefined) continue
				const group = writes.get(index)
				if (group) group.push(reading)
				else writes.set(index, [reading])
			}
			const written = [...writes.values()]
			const groups = written.filter((group, index) => {
				const current = group.find((reading) =>
					reading.property.endsWith('.data-popper-placement.after'),
				)
				const previous = written[index - 1]?.find((reading) =>
					reading.property.endsWith('.data-popper-placement.after'),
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
				const side = group.find((reading) =>
					reading.property.endsWith('.data-popper-placement.after'),
				)
				if (!side || paths.has(side.path)) continue
				paths.add(side.path)
				const show = groups.find((candidate) =>
					candidate.some(
						(reading) =>
							reading.path === side.path &&
							reading.property.endsWith('.class.after') &&
							reading.value?.includes('"show"'),
					),
				)
				if (show && groups.indexOf(group) > groups.indexOf(show)) {
					groups.splice(groups.indexOf(group), 1)
					groups.splice(groups.indexOf(show), 0, group)
				}
			}
			return {
				...checkpoint,
				readings: [
					...groups.flat(),
					...readings.filter((reading) => !/^writes\[/u.test(reading.property)),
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
			readings: checkpoint.readings.filter(
				(reading) => !/^writes\[\d+\]\.data-popper-placement\./u.test(reading.property),
			),
		})),
	)
}

/** Builds a real abortable DOM lifetime at the plugin factory boundary.
 * @param element - Host whose listeners the lifetime owns.
 * @returns A component contract that releases its native event listener on destroy.
 */
export function buildComponentLifetime(element: HTMLElement): ComponentInterface {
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
			controller.abort()
		},
	}
}

/** Builds a factory-boundary recorder without implementing plugin behavior.
 * @param input - Consumer plugin construction and routing overrides.
 * @returns The plugin and records of creation, dispatch, and clearing.
 */
export function buildEnginePlugin(input: Partial<PluginInput<ComponentInterface>> = {}) {
	const creations = createRecorder<readonly [HTMLElement, ComponentContext<ComponentInterface>]>()
	const dispatches =
		createRecorder<readonly [ComponentInterface, PluginInteraction<ComponentInterface>]>()
	const clears = createRecorder<readonly [Event, ComponentContext<ComponentInterface>]>()
	const lifetimes = new WeakSet<object>()
	const plugin = buildPlugin<ComponentInterface>({
		name: input.name ?? 'notice',
		is: (value): value is ComponentInterface => isObject(value) && lifetimes.has(value),
		create(element, registry, originating) {
			creations.handler(element, registry)
			const component =
				input.create?.(element, registry, originating) ?? buildComponentLifetime(element)
			lifetimes.add(component)
			registry.own(component)
			return component
		},
		routes: input.routes ?? [
			{ event: 'mechanics-route', selector: '[data-notice]', execute: dispatches.handler },
		],
		...(input.boot ? { boot: input.boot } : {}),
		clear: input.clear ?? { events: ['mechanics-clear'], execute: clears.handler },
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
): ComponentInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	const on = { show: hook, hide: hook, close: hook, toggle: hook, slide: hook, activate: hook }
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
			return new BootstrapTip(
				element,
				registry.context(createBootstrapTooltipPlugin()),
				{ on },
				'tooltip',
			)
		case 'popover':
			return new BootstrapTip(
				element,
				registry.context(createBootstrapPopoverPlugin()),
				{ on },
				'popover',
			)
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

/** Keeps one real transaction active by queuing requests until its release signal. */
export function pulsePreferenceFixture(store: IDBObjectStore, signal: AbortSignal): void {
	if (signal.aborted) return
	store.get('workspace').addEventListener('success', () => pulsePreferenceFixture(store, signal))
}

/** Acquires an actual write lock before returning the test-controlled release. */
export async function holdPreferenceFixture(name: string): Promise<PreferenceBlock> {
	const database = await openPreferenceFixture(name)
	const transaction = database.transaction('preferences', 'readwrite')
	const release = new AbortController()
	const done = promisifyTransaction(transaction).finally(() => database.close())
	const store = transaction.objectStore('preferences')
	await promisifyRequest(store.get('workspace'))
	pulsePreferenceFixture(store, release.signal)
	return { done, release: () => release.abort() }
}

/** Lists the Settings states the slot geometry proof drives, each from its own isolated store. */
export const SETTINGS_SCENARIOS: readonly string[] = Object.freeze([
	'clean',
	'invalid',
	'invalid-both',
	'pending',
	'failed',
	'unavailable',
	'conflict',
	'recovery',
])

/**
 * Reads the text the Settings slot under the control bar shows.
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

/**
 * Names the pane of a tab content that holds each element.
 * @param content - The `tab-content` element whose children are the panes.
 * @param elements - The elements to place, such as the stops of a Tab walk or the buttons the
 * accessibility tree presents.
 * @param names - The name of each pane in child order.
 * @returns The name of the pane that holds each element, in the order given; an element outside
 * every pane is left out.
 * @throws Thrown when a pane that holds an element has no name.
 * @example
 * ```ts
 * readPaneNames(content, [retry], ['rest', 'failure']) // ['failure']
 * ```
 */
export function readPaneNames(
	content: Element,
	elements: readonly Element[],
	names: readonly string[],
): readonly string[] {
	const panes = Array.from(content.children)
	return elements.flatMap((element) => {
		const pane = panes.find((candidate) => candidate.contains(element))
		return pane === undefined
			? []
			: [requireValue(names[panes.indexOf(pane)], 'A pane that holds an element has no name')]
	})
}

/**
 * Lists each form summary that follows one of its form's fields, or whose form holds fewer than two.
 * @param hooks - The data hooks of the summary destinations to read, each of which must be mounted.
 * @returns One reading per finding, empty when every summary leads its form's fields.
 * @example
 * ```ts
 * listTrailingSummaries(['data-mail-summary']) // []
 * ```
 */
export function listTrailingSummaries(hooks: readonly string[]): readonly string[] {
	return hooks.flatMap((hook) => {
		const host = requireValue(document.querySelector<HTMLElement>(`[${hook}]`))
		const form = requireValue(host.closest('form'))
		const fields = Array.from(form.elements).filter(
			(control) =>
				control instanceof HTMLInputElement ||
				control instanceof HTMLSelectElement ||
				control instanceof HTMLTextAreaElement,
		)
		return [
			...(fields.length > 1 ? [] : [`${hook} holds fewer than two fields`]),
			...fields
				.filter(
					(field) => (host.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING) === 0,
				)
				.map((field) => `${hook} follows ${field.id}`),
		]
	})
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

/** Names the application actions that retire an active native pane capture: the Files Reset button and an axis change. */
export const FILE_CAPTURE_ACTIONS = Object.freeze(['Reset', 'axis change'] as const)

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
	/** Names the host attribute. Default: `data-vn-autocomplete`. */
	readonly marker?: string
}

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
	root.innerHTML = `<label class="form-label" for="port-${key}">Destination port</label><div ${options.marker ?? 'data-vn-autocomplete'}><input class="form-control" id="port-${key}" name="port" type="text" autocomplete="off"><div class="dropdown-menu"${options.popup === false ? '' : ' popover="manual"'}><div role="listbox" aria-label="Ports">${list}</div>${options.empty === true ? '<p class="dropdown-item-text mb-0" data-vn-empty>No matching ports</p>' : ''}</div></div>`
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
		factory: { maximum: 9 },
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
 * @returns Whether the frame is an open popover, the input's `aria-expanded`, and whether the host carries `data-vn-expanded`.
 */
export function readListboxState(fixture: ListboxFixture): readonly unknown[] {
	return [
		fixture.frame.matches(':popover-open'),
		fixture.input.getAttribute('aria-expanded'),
		fixture.host.hasAttribute('data-vn-expanded'),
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
						? `<a role="option" class="dropdown-item" href="#${key}-${slug}">${label}</a>`
						: path === 'command'
							? `<button role="option" type="button" class="dropdown-item" command="--copy" commandfor="${key}-reference">${label}</button>`
							: `<div role="option" class="dropdown-item"${path === 'disabled' ? ' aria-disabled="true"' : ''} data-vn-value="${slug}">${label}</div>`,
				)
				.join('')
			return `<div role="group" aria-labelledby="${key}-group-${index}"><div role="presentation" id="${key}-group-${index}" class="small fw-semibold text-uppercase text-body-secondary px-3 pt-2 pb-1">${group}</div>${items}</div>`
		})
		.join('')
	const recent =
		options.recent === false
			? ''
			: `<div role="group" aria-labelledby="${key}-recent" data-vn-recent><div role="presentation" id="${key}-recent" class="small fw-semibold text-uppercase text-body-secondary px-3 pt-2 pb-1">Recent</div></div>`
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
 * Selects every frame whose height a capture's viewport change moves: Bootstrap's `vh-100` and each
 * Veneer `svh-KEY` height.
 */
export const VIEWPORT_FRAMES: string = [
	CLASS_NAMES.bootstrap.utilities.vh['100'],
	...collectLeaves(CLASS_NAMES.veneer.utilities.svh).map(([, name]) => name),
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
		variant: 'light-1280',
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
 * restages the tester to the framed height and a viewport-relative height follows it. A whole page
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
	const frames = Array.from(document.querySelectorAll<HTMLElement>(VIEWPORT_FRAMES))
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
	const release = await settleCapture({ ...COMPONENT_WAIT, pointer })
	try {
		for (const entry of frames)
			entry.frame.style.setProperty('height', `${entry.height}px`, 'important')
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
	const release = await settleCapture(COMPONENT_WAIT)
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

/** Holds the block sizes a resize observer reports for the elements it watches. */
export interface BlockSizeRecording {
	readonly sizes: readonly number[]
	disconnect(): void
}

/**
 * Records every border-box block size the browser reports for the elements, rounded to a pixel.
 * @param elements - The elements to observe.
 * @returns The live record of sizes in report order, and a `disconnect` that stops the observer.
 * @remarks A resize observer reports each element once when it starts observing and again on every
 * size change, so a change between two awaited steps cannot pass unseen. An entry without a border
 * box records `NaN`.
 * @example
 * ```ts
 * const recording = recordBlockSizes([frame, region])
 * await waitForFrame()
 * recording.disconnect()
 * ```
 */
export function recordBlockSizes(elements: readonly Element[]): BlockSizeRecording {
	const sizes: number[] = []
	const observer = new ResizeObserver((entries) => {
		for (const entry of entries)
			sizes.push(Math.round(entry.borderBoxSize[0]?.blockSize ?? Number.NaN))
	})
	for (const element of elements) observer.observe(element, { box: 'border-box' })
	return Object.freeze({
		sizes,
		disconnect() {
			observer.disconnect()
		},
	})
}

/** Holds the readings a mutation observer collects from one attribute of one element. */
export interface AttributeRecording<T> {
	readonly calls: readonly T[]
	readonly count: number
	disconnect(): void
}

/**
 * Records one reading each time the named attribute of an element changes.
 * @param element - The element whose attribute is observed.
 * @param name - The attribute name that triggers a reading.
 * @param read - Reads the value to record; it runs once for each batch of changes.
 * @returns The live readings in change order, their count, and a `disconnect` that stops the
 * observer.
 * @remarks Changes made in one task arrive as one batch, so a toggle that sets and clears an
 * attribute before the task ends records once. A change to any other attribute records nothing.
 * @example
 * ```ts
 * const busy = recordAttribute(form, 'aria-busy', () => form.getAttribute('aria-busy'))
 * await page.getByRole('button', { name: 'Save' }).click()
 * busy.disconnect()
 * ```
 */
export function recordAttribute<T>(
	element: Element,
	name: string,
	read: () => T,
): AttributeRecording<T> {
	const calls: T[] = []
	const observer = new MutationObserver(() => {
		calls.push(read())
	})
	observer.observe(element, { attributes: true, attributeFilter: [name] })
	return {
		calls,
		get count() {
			return calls.length
		},
		disconnect() {
			observer.disconnect()
		},
	}
}

/** Names the padding utilities that move a bar column's content inside the bar's edges. */
export const BAR_INSETS: readonly string[] = Object.freeze(['ps-5', 'ps-lg-5', 'pe-5', 'pe-lg-5'])

/** Carries how far a bar's controls sit from the leading and trailing edges they must meet. */
export interface BarEdges {
	readonly lead: number
	readonly trail: number
}

/**
 * Reads how far a bar's brand and its right-most control sit from the window's content edges.
 * @param bar - The app bar; its first anchor is the brand.
 * @param lead - The x position of the leading content edge the brand must meet.
 * @param trail - The x position of the trailing content edge the right-most control must meet.
 * @returns The brand's left edge less `lead`, and the right-most rendered control's right edge less
 * `trail`.
 * @throws Thrown when the bar holds no anchor.
 * @example
 * ```ts
 * readBarOffsets(bar, region.getBoundingClientRect().left, region.getBoundingClientRect().right)
 * ```
 */
export function readBarOffsets(bar: Element, lead: number, trail: number): BarEdges {
	const brand = requireValue(bar.querySelector('a'))
	const controls = Array.from(bar.querySelectorAll<HTMLElement>('a, button, input')).filter(
		isRendered,
	)
	return {
		lead: brand.getBoundingClientRect().left - lead,
		trail: Math.max(...controls.map((control) => control.getBoundingClientRect().right)) - trail,
	}
}

/**
 * Reads a bar against its window's content edges as laid out, then again with extra padding on
 * every column.
 * @param bar - The app bar; its first element child is the row and that row's children are the columns.
 * @param lead - The x position of the leading content edge the brand must meet.
 * @param trail - The x position of the trailing content edge the right-most control must meet.
 * @returns The aligned reading and the reading with every column padded by `BAR_INSETS`, which is
 * the control that moves the controls inside the edges.
 * @remarks The padding is removed before the function returns, so the bar reads as it did.
 * @throws Thrown when the bar holds no row or no anchor.
 * @example
 * ```ts
 * const [aligned, padded] = readBarEdges(bar, lead, trail)
 * ```
 */
export function readBarEdges(
	bar: Element,
	lead: number,
	trail: number,
): readonly [BarEdges, BarEdges] {
	const columns = Array.from(requireValue(bar.firstElementChild).children)
	const aligned = readBarOffsets(bar, lead, trail)
	for (const column of columns) column.classList.add(...BAR_INSETS)
	try {
		return [aligned, readBarOffsets(bar, lead, trail)]
	} finally {
		for (const column of columns) column.classList.remove(...BAR_INSETS)
	}
}

/**
 * Reads whether a placed panel sits whole inside the viewport's height with every control in it
 * reachable by pointer.
 * @param panel - The placed menu or tooltip.
 * @returns True if the panel's top and bottom are inside the viewport and the point at the center
 * of each of its buttons, or of the panel when it holds none, hits that target; false otherwise.
 * @example
 * ```ts
 * readPanelReach(menu) // true
 * ```
 */
export function readPanelReach(panel: HTMLElement): boolean {
	const box = panel.getBoundingClientRect()
	const buttons = Array.from(panel.querySelectorAll<HTMLElement>('button'))
	const targets = buttons.length > 0 ? buttons : [panel]
	return (
		box.top >= 0 &&
		box.bottom <= innerHeight &&
		targets.every((target) => {
			const hit = readHit(target)
			return hit !== undefined && target.contains(hit)
		})
	)
}

/**
 * Reads the alpha of an element's own resolved background color.
 * @param element - The rendered element to read.
 * @returns The alpha from 0, transparent, to 1, opaque.
 * @remarks The reading is the element's own layer: a transparent element over an opaque parent
 * reads 0, because the parent shows through it.
 * @throws Thrown when the resolved value is not a color.
 * @example
 * ```ts
 * readBackgroundAlpha(toast) // 1
 * ```
 */
export function readBackgroundAlpha(element: Element): number {
	const color = parseCSSColor(readStyle(element, 'background-color'))
	if (color === undefined) throw new Error('The resolved background color is not a color')
	return color[3]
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
 * readRowKeys(stage, '[data-price-unsaved]') // ['PL-101']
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
 * Reads where a control's text starts, or where it ends, inside its border and padding.
 * @param control - The rendered control to read.
 * @param end - If `true`, reads the inline end edge; if `false`, reads the inline start edge.
 * @returns The viewport x coordinate of the edge of the control's content box, in CSS pixels.
 * @example
 * ```ts
 * Math.abs(label.getBoundingClientRect().left - readTextEdge(control, false)) <= 1
 * ```
 */
export function readTextEdge(control: Element, end: boolean): number {
	const box = control.getBoundingClientRect()
	return end
		? box.right - readPixels(control, 'border-right-width') - readPixels(control, 'padding-right')
		: box.left + readPixels(control, 'border-left-width') + readPixels(control, 'padding-left')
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
export function readButtonReadings(element: Element): readonly TranscriptReading[] {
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
				else if (method === 'cycle') carousel.start()
				else if (method === 'pause') carousel.pause()
				else if (method === 'to' && typeof args[0] === 'number') carousel.select(args[0])
				else if (method === 'dispose') carousel.destroy()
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
			visible: actual.visible,
			panels: oracle.root.querySelectorAll('.popover.show').length,
		}
	} finally {
		expectedHost.removeEventListener('shown.bs.popover', shown.handler)
		expected.call('dispose')
		actual.destroy()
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
	readonly resizing: boolean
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
	resizer: { readonly resizing: boolean },
	table: HTMLTableElement,
	column: Element,
	ended: { readonly calls: ReadonlyArray<readonly [{ readonly detail: unknown }]> },
): ResizerRollback {
	return {
		name,
		resizing: resizer.resizing,
		marked: table.hasAttribute('data-vn-resizing'),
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
		registry: Parameters<NonNullable<PluginInterface['clear']>['execute']>[1],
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
export function buildFailingComponent(
	element: HTMLElement,
	releases: { readonly handler: () => void },
	failure: Error,
): ComponentInterface {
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
 * @returns A hidden overlay in the shape `activateOverlay` reads.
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
		destroyed: false,
		returning: false,
		visible: false,
		phase: 'hidden' as const,
		show: () => undefined,
		hide: () => undefined,
		toggle: (related?: Element) => toggles.handler(related),
		update: () => undefined,
		destroy: () => undefined,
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

/**
 * Builds a placement offset whose distance and skid reads throw, distance first.
 * @returns A record whose `distance` getter throws a `TypeError` and whose `skid` getter throws a `RangeError`.
 */
export function buildThrowingOffset(): { readonly distance: number; readonly skid: number } {
	return {
		get distance(): number {
			throw new TypeError('distance')
		},
		get skid(): number {
			throw new RangeError('skid')
		},
	}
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
 * Reads a frame's height after its transitions settle and appends the step to the two logs.
 *
 * @param frame - The frame whose height to read.
 * @param names - The log the step name is appended to.
 * @param heights - The log the frame height is appended to.
 * @param name - The step's name.
 */
export async function recordFrameStep(
	frame: HTMLElement,
	names: string[],
	heights: number[],
	name: string,
): Promise<void> {
	await waitForAnimations(document.body)
	names.push(name)
	heights.push(frame.getBoundingClientRect().height)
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
 * Reads the header cells that wrap their text onto more than one line.
 *
 * @param head - The table head whose first row to read.
 * @returns The text of each wrapping cell, skipping cells that hold only visually hidden text.
 */
export function readWrappedHeaders(head: HTMLTableSectionElement): readonly string[] {
	return Array.from(requireValue(head.rows[0]).cells)
		.filter((cell) => cell.querySelector('.visually-hidden') === null)
		.filter((cell) => countLineRows(cell) > 1)
		.map((cell) => readText(cell))
}

/**
 * Reads the data cells of a table's first body that wrap their text onto more than one line.
 *
 * @param table - The table to read.
 * @returns The text of each wrapping cell between the first and last cell of its row.
 */
export function readWrappedCells(table: HTMLTableElement): readonly string[] {
	return Array.from(requireValue(table.tBodies[0]).rows)
		.flatMap((row) => Array.from(row.cells).slice(1, -1))
		.filter((cell) => countLineRows(cell) > 1)
		.map((cell) => readText(cell))
}

/**
 * Reads the gap between the last line of a figure and the first line of the cell after it.
 *
 * @param actions - The cell whose first line box starts the gap's far side.
 * @param figure - The cell whose last line box ends the gap's near side.
 * @returns The distance in pixels.
 */
export function readGutter(actions: Element, figure: Element): number {
	return (
		requireValue(readLineBoxes(actions).at(0)).left -
		requireValue(readLineBoxes(figure).at(-1)).right
	)
}

/**
 * Reads how many lines the ETA cell of each body row lays out.
 *
 * @param table - The shipments table.
 * @returns The line count of the seventh cell of each row, in row order.
 */
export function readEtaLines(table: HTMLTableElement): readonly number[] {
	return Array.from(requireValue(table.tBodies[0]).rows, (entry) =>
		countLineRows(requireValue(entry.cells[6])),
	)
}

/**
 * Reads the Dispatch status sentence and the place the panes hold under it, once animations settle.
 *
 * @param panes - The Dispatch panes.
 * @param frame - The window whose top the panes are measured from, so a page scroll moves neither.
 * @param sentences - The log the status sentence is appended to.
 * @param tops - The log the panes' offset is appended to.
 */
export async function recordPaneStep(
	panes: HTMLElement,
	frame: HTMLElement,
	sentences: string[],
	tops: number[],
): Promise<void> {
	await waitForAnimations(document.body)
	sentences.push(readPerception('Dispatch status'))
	tops.push(panes.getBoundingClientRect().top - frame.getBoundingClientRect().top)
}

/**
 * Opens the Dispatch sidebar through the Views button when the sidebar is a drawer.
 *
 * @param drawn - Whether the sidebar is drawn as a drawer at this width.
 * @param sidebar - The sidebar element.
 */
export async function openViewsDrawer(drawn: boolean, sidebar: HTMLElement): Promise<void> {
	if (!drawn) return
	await page.getByRole('button', { name: 'Views', exact: true }).click()
	await waitForAnimations(sidebar)
}

/**
 * Opens the Actions menu of the last shipment row, scrolled into view, and answers its menu panel.
 *
 * @param panes - The Dispatch panes, scrolled to their end first.
 * @returns The shown dropdown menu.
 */
export async function openRowActionsMenu(panes: HTMLElement): Promise<HTMLElement> {
	await page.getByRole('tab', { name: 'Shipments', exact: true }).click()
	panes.scrollTop = panes.scrollHeight
	const trigger = requireValue(
		page
			.getByRole('button', { name: /^Actions for HL-/u })
			.elements()
			.at(-1),
	)
	trigger.scrollIntoView({ block: 'center', behavior: 'instant' })
	await waitForCondition(
		'the page scroll holds',
		() => trigger.getBoundingClientRect().bottom <= innerHeight,
		COMPONENT_WAIT,
	)
	await page.elementLocator(trigger).click()
	const panel = requireValue(
		trigger.closest('.dropdown')?.querySelector<HTMLElement>('.dropdown-menu'),
	)
	await waitForCondition('the menu shows', () => panel.classList.contains('show'), COMPONENT_WAIT)
	return panel
}

/**
 * Hovers the About shipments out control and answers its shown tooltip.
 *
 * @param panes - The Dispatch panes, scrolled into view and under their first metric first.
 * @returns The shown tooltip.
 */
export async function openMetricTooltip(panes: HTMLElement): Promise<HTMLElement> {
	const trigger = page.getByRole('button', { name: 'About shipments out', exact: true })
	panes.scrollIntoView({ block: 'center', behavior: 'instant' })
	panes.scrollTop = 30
	await waitForCondition(
		'the page scroll holds',
		() => trigger.element().getBoundingClientRect().bottom <= innerHeight,
		COMPONENT_WAIT,
	)
	await trigger.hover()
	await waitForCondition(
		'the tooltip shows',
		() => trigger.element().hasAttribute('aria-describedby'),
		COMPONENT_WAIT,
	)
	const panel = requireValue(
		document.getElementById(requireValue(trigger.element().getAttribute('aria-describedby'))),
	)
	await waitForCondition(
		'the tooltip fades in',
		() => panel.classList.contains('show'),
		COMPONENT_WAIT,
	)
	return panel
}

/**
 * Lists the ids of the rendered first-level headings of the page's main region.
 *
 * @returns The ids, in document order.
 */
export function readRenderedHeadings(): readonly string[] {
	return [...document.querySelectorAll('main h1')]
		.filter((heading) => isRendered(heading))
		.map((heading) => heading.id)
}

/**
 * Reads the first text node an element holds as a direct child.
 *
 * @param element - The element whose children to search.
 * @returns The text node.
 * @throws An `Error` when the element has no text child.
 */
export function readFirstTextNode(element: Element): Node {
	return requireValue(
		Array.from(element.childNodes).find((node) => node.nodeType === Node.TEXT_NODE),
	)
}

/**
 * Lists the contents rows of a list: its nav links and list-group items.
 *
 * @param host - The list's element.
 * @returns The rows, in document order.
 */
export function collectListRows(host: Element): readonly HTMLElement[] {
	return [...host.querySelectorAll<HTMLElement>(':is(.nav-link, .list-group-item)')]
}

/**
 * Reads an element's background color while it wears the `active` class, then puts the class back
 * as it stood.
 *
 * @param target - The element to read.
 * @param selected - Whether the element wore `active` at rest.
 * @returns The resolved `background-color`.
 */
export async function readActiveBackground(
	target: HTMLElement,
	selected: boolean,
): Promise<string> {
	try {
		target.classList.add('active')
		await waitForAnimations(target, COMPONENT_WAIT)
		return readStyle(target, 'background-color')
	} finally {
		target.classList.toggle('active', selected)
		await waitForAnimations(target, COMPONENT_WAIT)
	}
}

/**
 * Tests an element against a selector, reading a selector this engine cannot match as no match.
 *
 * @param node - The element to test.
 * @param selector - The selector, blank selectors included.
 * @returns Whether the selector is non-blank, parses, and matches the element.
 */
export function matchesSelectorSafely(node: Element, selector: string): boolean {
	try {
		return selector.trim() !== '' && node.matches(selector)
	} catch {
		return false
	}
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
 * Names the block-axis scroll regions a frame holds.
 *
 * @param frame - The frame to search.
 * @returns Each region's `aria-label`, or its class name when it carries none.
 */
export function readScrollerLabels(frame: Element): readonly string[] {
	return collectScrollRegions(frame, 'block').map(
		(box) => box.getAttribute('aria-label') ?? box.className,
	)
}

/**
 * Lists the Accounts header and name, region, and owner cells whose text wraps onto more than one line.
 *
 * @param head - The Accounts table's head.
 * @returns The text of each wrapping cell.
 */
export function readWrappedAccounts(head: HTMLTableSectionElement): readonly string[] {
	return [
		...readWrappedHeaders(head),
		...Array.from(
			document.querySelectorAll(
				'[data-accounts-cell="name"], [data-accounts-cell="region"], [data-accounts-cell="owner"]',
			),
		)
			.filter((cell) => countLineRows(cell) > 1)
			.map((cell) => readText(cell)),
	]
}

/**
 * Reads the space between a list's top and the last line of the output above it.
 *
 * @param list - The list below the output.
 * @param output - The output whose last line box ends the gap's near side.
 * @returns The distance in pixels.
 */
export function readOutputGap(list: Element, output: Element): number {
	return list.getBoundingClientRect().top - requireValue(readLineBoxes(output).at(-1)).bottom
}

/**
 * Measures how far the columns moved between two readings of their edges.
 *
 * @param from - The earlier edges.
 * @param to - The later edges.
 * @returns The largest absolute move, or `NaN` where a column has no earlier edge.
 */
export function measureColumnDrift(from: readonly number[], to: readonly number[]): number {
	return Math.max(...to.map((edge, index) => Math.abs(edge - (from[index] ?? Number.NaN))))
}

/**
 * Opens an account's editor, renames the account, and saves it, logging the region's scroll offset.
 *
 * @param region - The scrolling region that holds the accounts table.
 * @param reached - The log the region's scroll offset after the Open click is appended to.
 * @param from - The account's current name.
 * @param to - The name to save.
 */
export async function renameAccount(
	region: Element,
	reached: number[],
	from: string,
	to: string,
): Promise<void> {
	await page.getByRole('button', { name: `Open ${from}`, exact: true }).click()
	// The click reveals the Open column, which lies off the start of a table that scrolls sideways.
	reached.push(region.scrollLeft)
	const drawer = page.getByRole('dialog', { name: from, exact: true })
	await waitForCondition('the drawer shows', () =>
		drawer.elements().some((element) => element.checkVisibility()),
	)
	await waitForAnimations(drawer.element())
	await drawer.getByRole('button', { name: `Edit ${from}`, exact: true }).click()
	const editor = page.getByRole('dialog', { name: 'Edit account', exact: true })
	await waitForCondition('the editor shows', () =>
		editor.elements().some((element) => element.checkVisibility()),
	)
	await page.getByRole('textbox', { name: 'Name (required)', exact: true }).fill(to)
	await page.getByRole('button', { name: 'Save', exact: true }).click()
	await waitForCondition(
		'the editor closes',
		() => page.getByRole('dialog').elements().length === 0,
	)
}

/**
 * Reads the width of the thinnest rule each pair of adjacent rows draws between them.
 *
 * @param rows - The table rows, in order.
 * @returns For each row, the larger of its bottom rule and the next row's top rule, in pixels.
 */
export function readRowRules(rows: readonly HTMLTableRowElement[]): readonly number[] {
	return rows.map((row, index) =>
		Math.max(
			...Array.from(row.cells, (cell) => readPixels(cell, 'border-bottom-width')),
			...Array.from(rows[index + 1]?.cells ?? [], (cell) => readPixels(cell, 'border-top-width')),
		),
	)
}

/**
 * Reads the first line box of the element a row holds under a selector.
 *
 * @param row - The row to search.
 * @param selector - The selector of the element to read.
 * @returns The element's first line box.
 */
export function readFirstLineBox(row: Element, selector: string): DOMRect {
	return requireValue(readLineBoxes(requireValue(row.querySelector(selector))).at(0))
}

/**
 * Reads the line boxes of a table's sort header.
 *
 * @param table - The table to search.
 * @param key - The header's `data-table-sort` key.
 * @returns The header's line boxes.
 */
export function readHeaderLines(table: Element, key: string): readonly DOMRect[] {
	return readLineBoxes(requireValue(table.querySelector(`[data-table-sort="${key}"]`)))
}

/**
 * Lists the headers whose lines sit off the edge their cells align to.
 *
 * @param table - The table to search.
 * @param edges - Each header's key, the side it aligns on, and the edge its cells hold.
 * @returns One sentence for each header line more than a pixel off its edge.
 */
export function collectMisplacedHeaders(
	table: Element,
	edges: ReadonlyArray<readonly [string, 'left' | 'right', number]>,
): readonly string[] {
	return edges.flatMap(([key, side, edge]) =>
		readHeaderLines(table, key)
			.filter((line) => Math.abs(line[side] - edge) > 1)
			.map((line) => `${key} ${side} ${String(line[side])} against ${String(edge)}`),
	)
}

/**
 * Reads the text of an accounts table cell for a named account.
 *
 * @param name - The account name.
 * @param column - The `data-accounts-cell` key.
 * @returns The cell's text content.
 */
export function readAccountCell(name: string, column: string): string {
	return requireValue(
		page
			.getByRole('button', { name: `Open ${name}`, exact: true })
			.element()
			.closest('tr')
			?.querySelector(`[data-accounts-cell="${column}"]`),
	).textContent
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
export function readWrapReading(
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
export function readShadowDarkening(element: Element): number {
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
	for await (const landing of stepFocus(count)) {
		const focused = requireValue(landing)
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
 * Computes the channel a color takes when tinted halfway to white.
 *
 * @param channel - The channel, 0 through 255.
 * @returns The tinted channel.
 */
export function computeTint(channel: number): number {
	return Math.round((255 + channel) / 2)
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
		alert.destroy()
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
		missing: ledger.compare(expected, actual, []),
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
			missing: ledger.compare(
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
		button.destroy()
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
								else if (operation === 'dispose') toast.destroy()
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
		toast.destroy()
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
					else if (method === 'prev') carousel.previous()
					else if (method === 'to' && typeof args[0] === 'number') carousel.select(args[0])
					else if (method === 'pause') carousel.pause()
					else if (method === 'cycle') carousel.start()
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
		carousel.destroy()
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
export function readSection(
	id: string,
	create: typeof createSection,
	sections: readonly Section[],
	families: ReadonlyMap<Owner, readonly string[]>,
): HTMLElement {
	return create(document, requireValue(sections.find((section) => section.id === id)), families)
}

/** Checks whether the named fragment declares a scrollspy host. */
export function holdsScrollSpy(id: string, fragments: Readonly<Record<string, string>>): boolean {
	return (fragments[id] ?? '').includes('data-bs-spy="scroll"')
}

/** Reads the ordered section identifiers of the named group. */
export function readGroupSections(id: string, groups: readonly Group[]): readonly string[] {
	return requireValue(groups.find((group) => group.id === id)).sections.map((section) => section.id)
}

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
export function readHostOverrun(host: HTMLElement): {
	readonly block: number
	readonly inline: number
} {
	const { input } = readListboxAnatomy(host)
	const group = input.closest('.input-group')
	const box = input.closest('.form-control, .form-select')
	const field = [group, box].find((candidate) => candidate !== null && host.contains(candidate))
	const outer = host.getBoundingClientRect()
	const inner = (field ?? input).getBoundingClientRect()
	return { block: outer.bottom - inner.bottom, inline: outer.right - inner.right }
}

/** Reads the first button inside a scope whose accessible name is the given name. */
export function readButton(scope: HTMLElement, name: string): HTMLElement {
	return requireValue(
		[...scope.querySelectorAll<HTMLElement>('button')].find((button) => readName(button) === name),
	)
}

/** Reads the menu that sits beside a dropdown toggle. */
export function readMenu(toggle: HTMLElement): HTMLElement {
	return requireValue(
		toggle.parentElement?.querySelector<HTMLElement>('.dropdown-menu') ?? undefined,
	)
}

/** Reports whether an overlay is open and has finished sliding or fading in. */
export function readShown(element: HTMLElement): boolean {
	return (
		element.classList.contains('show') &&
		!element.classList.contains('showing') &&
		!element.classList.contains('hiding')
	)
}

/** Reads the backdrop the engine inserted; a static preview draws its own with `position-absolute`. */
export function findOverlayBackdrop(): HTMLElement | undefined {
	return (
		document.querySelector<HTMLElement>(
			'.modal-backdrop:not(.position-absolute), .offcanvas-backdrop:not(.position-absolute)',
		) ?? undefined
	)
}

/** Reads the tip or popover panel that a trigger names as its description. */
export function readPanel(trigger: HTMLElement): HTMLElement | undefined {
	const id = trigger.getAttribute('aria-describedby')
	return id === null ? undefined : (document.getElementById(id) ?? undefined)
}

/** Reads the text of the active slide of a carousel. */
export function readSlide(carousel: HTMLElement): string {
	return requireValue(carousel.querySelector('.carousel-item.active')).textContent.trim()
}

/** Joins the resolved properties that tell a current mark from its siblings. */
export function readLook(element: Element): string {
	return SECTION_LOOK.map((property) => readStyle(element, property)).join('|')
}

/** Reads the siblings of a mark that share its selector and carry no `aria-current`. */
export function readOthers(mark: HTMLElement, selector: string): readonly Element[] {
	const group = requireValue(mark.parentElement?.parentElement ?? undefined)
	return [...group.querySelectorAll(selector)].filter(
		(other) => other !== mark && !other.hasAttribute('aria-current'),
	)
}

/** Opens a dropdown through its toggle and waits for the engine to mark it expanded. */
export async function openMenu(name: string, toggle: HTMLElement): Promise<void> {
	await clickAccessible('button', name)
	await waitForCondition(
		`${name} opens`,
		() => toggle.getAttribute('aria-expanded') === 'true',
		COMPONENT_WAIT,
	)
}

/** Closes the open dropdown with Escape from its toggle and waits for the engine to collapse it. */
export async function closeMenu(toggle: HTMLElement): Promise<void> {
	toggle.focus()
	await pressKeys('{Escape}')
	await waitForCondition(
		'the menu closes',
		() => toggle.getAttribute('aria-expanded') === 'false',
		COMPONENT_WAIT,
	)
}

/** Clicks the center of an element with the pointer. */
export async function clickElement(element: HTMLElement): Promise<void> {
	await page.elementLocator(element).click({ timeout: COMPONENT_WAIT.budget })
}

/** Waits for an overlay to finish opening and, when it takes focus, to hold it. */
export async function waitForOpen(element: HTMLElement, focused: boolean): Promise<void> {
	await waitForCondition(
		`${element.id} opens`,
		() => readShown(element) && (!focused || element.contains(document.activeElement)),
		COMPONENT_WAIT,
	)
	await waitForAnimations(document.body, COMPONENT_WAIT)
}

/** Waits for an overlay to lose `show` and for its backdrop to leave. */
export async function waitForClosed(element: HTMLElement): Promise<void> {
	await waitForCondition(
		`${element.id} closes`,
		() => !element.classList.contains('show') && findOverlayBackdrop() === undefined,
		COMPONENT_WAIT,
	)
}

/** Waits for a hovered or clicked trigger to name a shown panel and returns it. */
export async function waitForPanel(trigger: HTMLElement): Promise<HTMLElement> {
	await waitForCondition(
		`the panel of ${trigger.textContent.trim()} shows`,
		() => readPanel(trigger)?.classList.contains('show') === true,
		{ budget: 5000 },
	)
	return requireValue(readPanel(trigger))
}

/** Waits for a trigger to drop its panel. */
export async function waitForNoPanel(trigger: HTMLElement): Promise<void> {
	await waitForCondition(
		`the panel of ${trigger.textContent.trim()} goes`,
		() => readPanel(trigger) === undefined,
		{ budget: 5000 },
	)
}

/** Sizes the viewport the figures are read in. */
export async function sizeFigures(): Promise<void> {
	await page.viewport(1280, 800)
}

/** Tears the showcase down and restores the viewport and the address the figures changed. */
export async function restoreFigures(viewport: {
	readonly width: number
	readonly height: number
}): Promise<void> {
	destroyShowcase()
	history.replaceState(null, '', `${location.pathname}${location.search}`)
	await page.viewport(viewport.width, viewport.height)
}

/** Lists what in one subtree only Veneer provides: classes, attributes, tokens, commands, exports, and element defaults. */
export function readVeneer(
	root: Element,
	names: ReadonlySet<string>,
	tokens: readonly string[],
	attributes: ReadonlySet<string>,
	selectors: readonly string[],
): readonly string[] {
	const found = new Set<string>()
	// A caption that names a browser export, such as `returnFocus` or `BootstrapTrap`, shows Veneer's engine API.
	for (const code of root.querySelectorAll(':scope > figcaption code')) {
		const name = code.textContent.trim()
		if (name in browser) found.add(`${name}()`)
	}
	for (const node of [root, ...root.querySelectorAll('*')]) {
		for (const name of node.classList) if (names.has(name)) found.add(`.${name}`)
		for (const attribute of node.attributes) {
			if (attribute.name.startsWith('data-vn-') || attributes.has(attribute.name))
				found.add(`[${attribute.name}]`)
			if (attribute.name === 'command' && attribute.value.startsWith('--'))
				found.add(`[command="${attribute.value}"]`)
		}
		for (const selector of selectors) {
			// A state pseudo-class this engine cannot match stands for a state the rest rule covers.
			if (matchesSelectorSafely(node, selector)) found.add(node.localName)
		}
	}
	for (const token of tokens) if (root.textContent.includes(token)) found.add(token)
	return [...found]
}

/** Reads whether a figure's caption carries the Veneer badge. */
export function readBadge(figure: Element): boolean {
	return [...(figure.querySelector(':scope > figcaption')?.querySelectorAll('.badge') ?? [])].some(
		(badge) => badge.textContent.trim() === 'Veneer',
	)
}

/** Reads the words a field is known by: its labels, its own name, and its placeholder. */
export function readWords(field: HTMLInputElement): string {
	return [
		...[...(field.labels ?? [])].map((label) => label.textContent),
		field.getAttribute('aria-label') ?? '',
		field.placeholder,
	]
		.map((words) => words.replaceAll(/\s+/gu, ' ').trim())
		.filter((words) => words !== '')
		.join(' | ')
}

/** Collects the mounted showcase's search and filter fields. */
export function collectQueries(root: Element): readonly HTMLInputElement[] {
	return [...root.querySelectorAll('input')].filter(
		(field) =>
			field.type === 'search' ||
			field.getAttribute('role') === 'searchbox' ||
			readWords(field)
				.split(' | ')
				.some((words) => SHOWCASE_QUERY.test(words)),
	)
}

/**
 * Opens a destination through Contents and captures one of its figures at rest.
 * @param title - The destination's title in Contents.
 * @param id - The id of the figure to capture.
 * @param state - The capture state the figure places.
 */
export async function frameFigure(
	portfolio: PortfolioInterface,
	capture: boolean,
	title: string,
	id: string,
	state: string,
): Promise<string> {
	await clickContents(title)
	await parkPointer()
	await placeShowcaseCapture(portfolio, state, capture, requireValue(document.getElementById(id)))
	return state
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

/** Reads the visible page headers and their resolved framing styles. */
export function readPageHeaders() {
	return [...document.querySelectorAll<HTMLElement>('[data-workbench-frame] header')]
		.filter((header) => header.querySelector('h1') !== null && header.checkVisibility())
		.map((header) => ({
			heading: header.querySelector('h1')?.textContent,
			border: readStyle(header, 'border-bottom-width'),
			background: readStyle(header, 'background-color'),
			shadow: readStyle(header, 'box-shadow'),
		}))
}

/** Declares the resolved properties distinguishing a current navigation mark. */
export const SECTION_LOOK = Object.freeze([
	'color',
	'background-color',
	'font-weight',
	'border-bottom-color',
	'border-top-color',
])
/** Matches the words identifying a search or filter field. */
export const SHOWCASE_QUERY = /^(find|search|filter)\b/iu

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

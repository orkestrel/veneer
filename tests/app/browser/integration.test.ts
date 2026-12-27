import { readPaintedContrast, readPriceFeedback, selectText } from '../../setupBrowser.js'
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
import { requireValue, waitForCondition, waitForText } from '@orkestrel/test'
import {
	CANVAS_COLOR,
	MEDIA_STAGE,
	buildCensus,
	buildContrast,
	buildEscapes,
	chooseAccessible,
	collectScrollRegions,
	createJournal,
	createPortfolio,
	describeFocus,
	describeTree,
	driveTraversal,
	expandCaptures,
	extractStyles,
	hoverAccessible,
	isReachable,
	isRendered,
	matchesColor,
	mount,
	parkPointer,
	pressKeys,
	readCensus,
	readColorContrast,
	readFocus,
	readHit,
	readName,
	readPage,
	readPerception,
	readProtocolPoint,
	readRefusal,
	readRole,
	readRootToken,
	readStates,
	readStyle,
	readText,
	readToken,
	readControlValue,
	releaseMedia,
	removeDatabase,
	resolveAccessible,
	resolveAccessibleWithin,
	resolveFileInput,
	resolveRendered,
	sendFileDrag,
	sendProtocol,
	stageMedia,
	traverseAccessible,
	traverseAccessibleWithin,
	waitForAnimations,
	waitForFrame,
	waitForState,
	walkFocus,
} from '@orkestrel/test/browser'
import { UNDECLARED_CLASS_NAMES, createVeneer } from '@src/browser'
import { CLASS_NAMES, TOKEN_NAMES } from '@src/core'
import { commands, page } from 'vitest/browser'
import { afterAll, afterEach, assert, beforeEach, describe, expect, inject, it } from 'vitest'
import {
	BEHAVIORS,
	ENGINE_SECTION,
	FRAGMENTS,
	FULLSCREEN_STATUS,
	GROUPS,
	OWNERSHIP,
	VERSIONS,
	PACK_STORAGE,
	PAGE_FRAGMENTS,
	PREFERENCES_DATABASE,
	SECTIONS,
	TITLE,
} from '../../../app/browser/constants.js'
import { createScreen } from '../../../app/browser/factories.js'
import { collectFamilies, collectNames } from '../../../app/browser/helpers.js'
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
	BODY_BACKGROUNDS,
	COMPONENT_WAIT,
	DISABLED_SPECIMENS,
	GEOMETRY_ARRIVALS,
	JOURNEY_PLACEMENTS,
	LEAKED_VALUES,
	PACK_BACKGROUNDS,
	PAGE_BACKGROUNDS,
	PACK_LABEL,
	REFUSED_CONTROLS,
	THEME_LABELS,
	WORKING_EXAMPLES,
	buildPackedScreens,
	createRecordedPortfolio,
	deriveCaptureOwners,
	resolveRegistryOwner,
	resolveCapturePart,
	applyPack,
	applyTheme,
	buildContendedWorkspace,
	buildJourney,
	buildShowcase,
	clickContents,
	clickNavigationControl,
	collectContrastSubjects,
	collectMissingShowcaseClasses,
	collectOverlays,
	collectShowcaseTabStops,
	collectStateMarks,
	collectTextSubjects,
	countDialogs,
	describePage,
	describeSubject,
	destroyShowcase,
	enterPage,
	enterShowcaseRegion,
	fillScreens,
	observeShowcaseStability,
	openArticleContents,
	openContents,
	openGoTo,
	parseTheme,
	placeShowcaseCapture,
	placeViewportCapture,
	readCDPField,
	readDestinations,
	readDisabledSpecimen,
	readLogEntries,
	readMarkContrast,
	readModeBackgrounds,
	readOpenGroups,
	readPack,
	readReferenceIsolation,
	readRowKeys,
	readScrollspySelection,
	readSettingsSlot,
	readShellSheets,
	readShowcasePointer,
	readStageOverflow,
	readTheme,
	readTokenCatalog,
	SUMMONED_CLASS_NAMES,
	settleShowcaseScroll,
	traverseFocus,
	visitPackScreen,
	waitForPaint,
} from '../../setupBrowser.js'

const VARIANT = inject('variant')
const VARIANTS = inject('variants')
const CAPTURE = inject('capture')
const TAGS = inject('tags')
const SELECTION = inject('request')
// The families that `Reference.mount` hands to each screen.
const SCREEN_FAMILIES = collectFamilies(
	[...collectNames(CLASS_NAMES.bootstrap), ...collectNames(CLASS_NAMES.veneer.utilities)],
	OWNERSHIP,
)
const RULES = buildCaptureRules(GROUPS, {
	fragments: Object.keys(FRAGMENTS),
	pages: Object.keys(PAGE_FRAGMENTS),
	examples: EXAMPLE_SOURCES,
	shared: CAPTURE_SHARED,
	tests: CAPTURE_TESTS,
})
const SCOPE = buildCaptureScope(GROUPS)
// These screens are registered in the application and judged nowhere, so no case owns them.
const STOPPED: readonly string[] = Object.freeze([
	'examples:board',
	'examples:records',
	'pages:dispatch',
	'pages:mail',
	'pages:accounts',
	'pages:launch',
])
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
const PRICES_UNSAVED = '[data-vn-changed]'
const STATES: readonly string[] = Object.freeze([
	'arrival',
	'overview-stack',
	'page-footer',
	'contents-panel',
	'go-to-open',
	'go-to-filtered',
	'go-to-empty',
	'go-to-recent',
	'reference-composition',
	'settings-invalid',
	'settings-screen',
	'settings-conflict',
	'settings-reloaded',
	...GEOMETRY_ARRIVALS.map(({ state }) => state),
	'files-over',
	'files-selected',
	'files-rejected',
	'files-collapsed',
	'files-restored',
	'files-full',
	'workspace-expanded',
	'workspace-dirty',
	'workspace-saved',
	'workspace-failed',
	'article-handover',
	'article-copied',
	'article-end',
	'sign-in-invalid',
	'sign-in-refused',
	'sign-in-accepted',
	'sign-in-created',
	'events-rest',
	'events-logged',
	'commands-rest',
	'commands-copied',
	'splitter-rest',
	'splitter-resizing',
	'splitter-collapsed',
	'splitter-vertical',
	'splitter-disabled',
	'data-tables-selected',
	'file-drop-rest',
	'file-drop-over',
	'file-drop-accepted',
	'file-drop-refused',
	'form-state-invalid',
	'combobox-refused',
	'tags-input-maximum',
	'clear-button-combobox',
	'clear-button-guard',
	'toast-queue-refused',
	'tree-reordered',
	'focus-ring-focused',
	'clipboard-copy-unavailable',
	'fullscreen-refused',
	'wake-lock-refused',
	...SECTIONS.map(({ id }) => id),
	...PRICES_STATES,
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
const caseStart = { count: 0, placed: new Set<string>(), paths: 0 }
const ARTICLE_CONTENTS = { navigation: 'In this article' }
const FAMILIES: ReadonlySet<string> = new Set([
	'Journey',
	'Transport',
	'Refusal',
	...(VARIANTS.length > 1 ? ['Matrix'] : []),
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

// Vitest parses an object pattern here; the lint gate requires a nonempty one.
it.beforeAll(async ({ constructor: _constructor }, file) => {
	requireCaptureCases(collectCaptureCases(file), RULES, SELECTION)
	JOURNAL.start()
	if (!CAPTURE) assert.deepEqual(await commands.readCaptureFrames(), [])
	return () => JOURNAL.stop()
})

// Phone-only cases register on the 390 px variants alone.
const PHONES = VARIANTS.filter(({ name, width }) => name === VARIANT && width === 390)
const LOOKS = Object.freeze([
	Object.freeze({
		name: 'Bootstrap',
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
])

// Cases that leave each other's sections alone share one mount, which `held` names. `opened` holds
// the Contents groups the reference sweep has opened on its mount.
const MOUNT = { held: '', opened: new Set<string>() }
const MOUNTS = Object.freeze({
	release: async () => {
		MOUNT.held = ''
		MOUNT.opened.clear()
		destroyShowcase()
		if (document.documentElement.hasAttribute(MEDIA_STAGE)) await releaseMedia()
		history.replaceState(null, '', `${location.pathname}${location.search}`)
	},
	build: async (name: string, motion: boolean) => {
		await MOUNTS.release()
		await buildJourney(OWN, motion, {}, true)
		MOUNT.held = name
	},
	matrix: async () => {
		if (MOUNT.held !== 'matrix') await MOUNTS.build('matrix', CAPTURE)
	},
	section: async () => {
		if (MOUNT.held !== 'section') await MOUNTS.build('section', CAPTURE)
	},
	sweep: async (motion: boolean) => {
		await MOUNTS.build('sweep', motion)
		createVeneer(requireValue(document.querySelector<HTMLElement>('[data-workbench]')))
	},
})
const REFERENCE_ARRIVALS = Object.freeze({
	shared: async () => {
		if (MOUNT.held !== 'sweep') await MOUNTS.sweep(CAPTURE)
	},
	// The last registry section retains the default-motion landing.
	fresh: async () => MOUNTS.sweep(true),
})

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
						page
							.getByRole('banner')
							.getByRole('button', { name: 'Contents', exact: true })
							.element(),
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
		caseStart.paths = PORTFOLIO.paths.length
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
				assert.deepEqual(
					new Set([...placed].filter((state) => !caseStart.placed.has(state))),
					new Set(observations.map(({ state }) => state)),
					`${task.name}: placed delta`,
				)
				for (const observation of observations) {
					assert.strictEqual(
						observation.portfolio,
						PORTFOLIO,
						`${task.name}: ${observation.state} portfolio`,
					)
					assert.equal(observation.variant, VARIANT)
				}
				const written = PORTFOLIO.paths
					.slice(caseStart.paths)
					.map((path) => readCaptureName(path, DIRECTORY))
				assert.deepEqual(
					written.sort(),
					CAPTURE
						? [
								...expandCaptures(
									observations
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
				if (MOUNT.held === '' || task.result?.state === 'fail') await MOUNTS.release()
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
			await page
				.getByRole('region', { name: 'Workspace preferences', exact: true })
				.getByRole('button', { name: 'Save', exact: true })
				.click()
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
			await page
				.getByRole('region', { name: 'Workspace preferences', exact: true })
				.getByRole('button', { name: 'Save', exact: true })
				.click()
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
				await page
					.getByRole('region', { name: 'Workspace preferences', exact: true })
					.getByRole('button', { name: 'Save', exact: true })
					.click()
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
				await page
					.getByRole('region', { name: 'Workspace preferences', exact: true })
					.getByRole('button', { name: 'Reload', exact: true })
					.click()
				expect(document.querySelector('[data-settings-status]')?.textContent).toBe(
					'Press Reload again to replace your draft.',
				)
				await page
					.getByRole('region', { name: 'Workspace preferences', exact: true })
					.getByRole('button', { name: 'Reload', exact: true })
					.click()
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
				await page
					.getByRole('textbox', { name: 'Document text', exact: true })
					.fill('Retry this text')
				await page
					.getByRole('region', { name: 'Write session documents', exact: true })
					.getByRole('button', { name: 'Save', exact: true })
					.click()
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
				await page
					.getByRole('region', { name: 'Write session documents', exact: true })
					.getByRole('button', { name: 'Save', exact: true })
					.click()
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
				await buildJourney(OWN, false)
				createVeneer(requireValue(document.querySelector<HTMLElement>('[data-workbench]')))
				for (const specimen of DISABLED_SPECIMENS) {
					await enterShowcaseRegion(specimen.region)
					await page
						.getByRole('button', {
							name: 'opener' in specimen ? specimen.opener : THEME_LABELS[THEME],
							exact: true,
						})
						.click()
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
				// Six Contents visits at phone width run past the default cap on a loaded host.
				timeout: 60_000,
			},
			RULES,
		),
		async () => {
			await buildJourney(OWN, false)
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
			expect(readRefusal('button', 'Light')).toBeUndefined()
			expect(readRefusal('button', 'Dark')).toBeUndefined()
			await clickContents('Form controls')
			expect(readRefusal('textbox', 'Email address')).toBeUndefined()
			proven.add('Refusal')
		},
	)
})

describe('showcase matrix', () => {
	afterAll(MOUNTS.release)
	beforeEach(CASE_HOOKS.open)
	afterEach(CASE_HOOKS.close)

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
			await MOUNTS.matrix()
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
				matchesColor(readStyle(document.body, 'background-color'), PAGE_BACKGROUNDS.pack[theme]),
			).toBe(true)
			expect(
				matchesColor(readStyle(document.body, 'background-color'), PAGE_BACKGROUNDS.pack[other]),
			).toBe(false)

			// The control for the sweep reads the same way and refuses a pair under the bar.
			const contrast = buildContrast(4.5)
			mount(contrast.root)
			try {
				expect(readPaintedContrast(contrast.refused, CANVAS_COLOR)).toBeLessThan(4.5)
				expect(readPaintedContrast(contrast.accepted, CANVAS_COLOR)).toBeGreaterThanOrEqual(4.5)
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
				matchesColor(readStyle(document.body, 'background-color'), PAGE_BACKGROUNDS.default[theme]),
			).toBe(true)
		},
	)

	it(
		'compares the One Half reference with the same published theme and detects inherited leaks',
		buildCaptureTest({ owner: resolveRegistryOwner(GROUPS, 'themes'), variant: VARIANT }, RULES),
		async () => {
			await MOUNTS.matrix()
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
				await MOUNTS.matrix()
				const theme = THEME
				const root = requireValue(document.querySelector<HTMLElement>('[data-workbench]'))
				await applyPack(true)
				await visitPackScreen(screen)
				// The destination is the one screen showing, its heading renders, and the pack still applies.
				const heading = requireValue(document.getElementById(`${screen.id}-title`))
				expect(isRendered(heading)).toBe(true)
				expect(document.querySelectorAll('[data-workbench-screen]:not([hidden])')).toHaveLength(1)
				expect(readPack()).toBe('one-half')
				// The pack's body token applies, and the body paints the pack's page color one step under it.
				expect(matchesColor(readRootToken('--bs-body-bg'), PACK_BACKGROUNDS[theme])).toBe(true)
				expect(
					matchesColor(readStyle(document.body, 'background-color'), readRootToken('--vn-page-bg')),
				).toBe(true)
				const subjects = collectTextSubjects(root)
				// The population holds the destination's own heading, so an empty or misplaced sweep fails.
				expect(subjects).toContain(heading)
				const readings = subjects.map((element) => ({
					element,
					ratio: readPaintedContrast(element, CANVAS_COLOR),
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
			await MOUNTS.matrix()
			await applyPack(false)
			// Every section with a Splitter host starts its engine; the others stand for the census alone.
			for (const { title } of SECTIONS.filter(({ id }) =>
				FRAGMENTS[id]?.includes('data-vn-splitter'),
			))
				await enterShowcaseRegion(title)
			fillScreens(document.body, createScreen, SECTIONS, SCREEN_FAMILIES)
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
				matchesColor(readStyle(document.body, 'background-color'), PAGE_BACKGROUNDS.default[theme]),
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
								![...collectNames(CLASS_NAMES.veneer.modifiers), ...SUMMONED_CLASS_NAMES].includes(
									name,
								) || census.tokens.includes(name),
						),
						...undeclared,
						'language-ts',
						...ICON_TOKENS.filter((token) => census.tokens.includes(token)),
						'bi',
						control.mark,
						control.token,
					]),
				)
				expect(census.undeclared).toEqual(
					[
						...undeclared,
						'language-ts',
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
			// Splitter projects its size on every host it runs: the Splitter specimens, the Environments
			// split-pane specimen the Reference scope's plugin boots, and the Files panes from 768 px.
			// Under that width the Files panes stack, carry no marker, and so run no engine.
			const splitters = [...document.querySelectorAll<HTMLElement>('[data-vn-splitter]')]
			const panes = requireValue(document.querySelector<HTMLElement>('#files [data-files-panes]'))
			expect(splitters.length).toBeGreaterThan(1)
			expect(splitters.map((host) => [...host.style])).toEqual(
				splitters.map(() => ['--vn-splitter-size']),
			)
			expect(splitters.includes(panes)).toBe(OWN.width >= 768)
			expect(panes.style.getPropertyValue('--vn-splitter-size')).toBe(OWN.width >= 768 ? '45' : '')
			expect(splitters.map((host) => host.style.getPropertyPriority('--vn-splitter-size'))).toEqual(
				splitters.map(() => ''),
			)
			// Bootstrap leaves `display: none` on each dialog the walk opened and closed.
			const dialogs = [...document.querySelectorAll('.modal[style]')]
			expect(dialogs).toContain(document.getElementById('go-to'))
			expect(dialogs.map((dialog) => dialog.getAttribute('style'))).toEqual(
				dialogs.map(() => 'display: none;'),
			)
			const styled = [...document.querySelectorAll('[data-vn-splitter], .modal[style]')].map(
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
			const ratios = subjects.map((subject) => readPaintedContrast(subject))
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
				expect(readPaintedContrast(contrast.refused)).toBeLessThan(4.5)
				expect(readPaintedContrast(contrast.accepted)).toBeGreaterThanOrEqual(4.5)
			} finally {
				contrast.root.remove()
			}
			proven.add('Matrix')
		},
	)
})

describe('getting started journeys', () => {
	beforeEach(CASE_HOOKS.open)
	afterEach(CASE_HOOKS.close)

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
			await traverseAccessibleWithin('Events', 'button', 'Dialog')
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
			await traverseAccessibleWithin('Events', 'button', 'Menu')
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
			await page.getByRole('switch', { name: 'Cancel show events', exact: true }).click()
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
			// Both command buttons show Copy, so each traversal resolves its own by id.
			const [copy, missing] = ['commands-copy', 'commands-missing'].map((id) =>
				requireValue(document.getElementById(id)),
			)
			await driveTraversal(() => requireValue(copy), 'Copy')
			await pressKeys('{Enter}')
			await waitForText('the copy result', () => requireValue(working).value, 'Copied', {
				exact: true,
			})
			assert.equal(readPerception('Reference copy status'), 'Copied')
			await driveTraversal(() => requireValue(missing), 'Copy')
			await pressKeys('{Enter}')
			await waitForFrame()
			assert.equal(requireValue(refused).value, '')
			assert.equal(document.activeElement, missing)
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'commands-copied', CAPTURE, region)
			placed.add('commands-copied')
		},
	)
})

describe('showcase journeys', () => {
	beforeEach(CASE_HOOKS.open)
	afterEach(CASE_HOOKS.close)
	afterAll(MOUNTS.release)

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
			await walkFocus((focused) => readName(focused) === 'Archive list size')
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
			await traverseAccessibleWithin('Toast queue', 'switch', 'Refuse new receipts')
			await pressKeys(' ')
			await waitForState('switch', 'Refuse new receipts', 'checked')
			expect(readPerception('Toast queue')).not.toContain('Receipt refused.')
			const waiting = stack.element().getAttribute('data-vn-toaster-waiting')
			await page.getByRole('button', { name: 'Push', exact: true }).click()
			await waitForText(
				'the refusal line reads',
				() => readPerception('Toast queue'),
				'Receipt refused.',
			)
			expect(stack.getByRole('button').elements()).toHaveLength(0)
			expect(stack.element().getAttribute('data-vn-toaster-waiting')).toBe(waiting)
			expect(readPerception('Toast queue')).not.toContain('Receipt saved.')
			expect(Number(waiting ?? 0)).toBe(0)
			await placeShowcaseCapture(PORTFOLIO, 'toast-queue-refused', CAPTURE, region)
			placed.add('toast-queue-refused')
			await page.getByRole('switch', { name: 'Refuse new receipts', exact: true }).click()
			await waitForState('switch', 'Refuse new receipts', 'checked', { absent: true })
			await page.getByRole('button', { name: 'Push', exact: true }).click()
			await waitForText(
				'the next receipt is admitted',
				() => readPerception('Toast queue'),
				'Receipt saved.',
			)
			expect(readPerception('Toast queue')).not.toContain('Receipt refused.')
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
		async () => {
			await buildJourney(OWN, CAPTURE)
			await openContents()
			await pressKeys('{Control>}k{/Control}')
			assert.equal(countDialogs('Go to'), 0)
			assert.isTrue(
				isRendered(page.getByRole('button', { name: 'Close contents', exact: true }).element()),
			)
			await page.getByRole('button', { name: 'Close contents', exact: true }).click()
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
					states: ['go-to-open', 'go-to-empty', 'go-to-filtered', 'go-to-recent'],
					owner: resolveRegistryOwner(GROUPS, 'go-to'),
					variant: VARIANT,
					timeout: 120_000,
				},
				RULES,
			),
			async (look) => {
				await buildJourney(OWN, CAPTURE)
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
							.filter((element) => readPaintedContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) =>
								describeSubject(element, readPaintedContrast(element, CANVAS_COLOR)),
							),
					).toEqual([])
				}
				await look.view('go-to-open')
				await pressKeys('unmatched-destination')
				expect(readDestinations().palette).toEqual([])
				await expect
					.element(palette.getByText('No matching sections', { exact: true }))
					.toBeVisible()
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
							.filter((element) => readPaintedContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) =>
								describeSubject(element, readPaintedContrast(element, CANVAS_COLOR)),
							),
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
					expect(readPaintedContrast(contrast.refused, CANVAS_COLOR)).toBeLessThan(4.5)
					expect(readPaintedContrast(contrast.accepted, CANVAS_COLOR)).toBeGreaterThanOrEqual(4.5)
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
			'reads Article sections, dismisses footnotes, and copies only the requested snippet under $name',
			buildCaptureTest(
				{
					states: ['article-handover', 'article-copied', 'article-end'],
					owner: resolveRegistryOwner(GROUPS, 'article'),
					variant: VARIANT,
					timeout: 120_000,
				},
				RULES,
			),
			async (look) => {
				await buildJourney(OWN, CAPTURE, {}, true)
				await enterPage('Article')
				const toc = page.getByRole('navigation', { name: 'In this article', exact: true })
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readPaintedContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) =>
								describeSubject(element, readPaintedContrast(element, CANVAS_COLOR)),
							),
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
				await openArticleContents()
				expect(toc.getByRole('link', { name: 'Handover', exact: true }).elements()).toHaveLength(1)
				expect(
					toc.getByRole('link', { name: 'Missing section', exact: true }).elements(),
				).toHaveLength(0)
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
				// link closed the drawer that holds the same list.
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
							.filter((element) => readPaintedContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) =>
								describeSubject(element, readPaintedContrast(element, CANVAS_COLOR)),
							),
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
				const success = copied.hasAttribute('data-vn-copier-copied')
					? readPaintedContrast(copied)
					: undefined
				expect(success ?? 4.5, 'the success label reads on its paint').toBeGreaterThanOrEqual(4.5)
				// The sweep reads the page at rest, so no paint is caught between the success and resting fills.
				await waitForCondition(
					'the snippet copy rests again',
					() =>
						readName(copied) === 'Copy snippet' && !copied.hasAttribute('data-vn-copier-copied'),
					COMPONENT_WAIT,
				)
				expect(copied.classList.contains('btn-body')).toBe(true)
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readPaintedContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) =>
								describeSubject(element, readPaintedContrast(element, CANVAS_COLOR)),
							),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => describeSubject(element, readMarkContrast(element))),
					).toEqual([])
				}
				await page.getByRole('button', { name: '1, footnote', exact: true }).click()
				await expect
					.element(
						page.getByRole('tooltip').getByRole('heading', { name: 'Footnote 1', exact: true }),
					)
					.toHaveTextContent('Footnote 1')
				expect(
					page
						.getByRole('button', { name: '2, footnote', exact: true })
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
				await enterPage('Sign in')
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
					expect(readPaintedContrast(contrast.refused, CANVAS_COLOR)).toBeLessThan(4.5)
					expect(readPaintedContrast(contrast.accepted, CANVAS_COLOR)).toBeGreaterThanOrEqual(4.5)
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
					states: ['sign-in-invalid', 'sign-in-refused', 'sign-in-accepted', 'sign-in-created'],
					owner: resolveRegistryOwner(GROUPS, 'sign-in'),
					variant: VARIANT,
					timeout: 120_000,
				},
				RULES,
			),
			async (look) => {
				await buildJourney(OWN, CAPTURE, {}, true)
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
							.filter((element) => readPaintedContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) =>
								describeSubject(element, readPaintedContrast(element, CANVAS_COLOR)),
							),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => element.id),
					).toEqual([])
					assert.equal(frame.getBoundingClientRect().height, arrival)
					look.outline('Sign in')
				}
				await page.getByRole('button', { name: 'Sign in', exact: true }).click()
				expect(readPerception('Check your sign-in')).toContain(
					'Email: Enter a value for this field. Password: Enter a value for this field.',
				)
				{
					await waitForAnimations(document.body)
					const subjects = collectTextSubjects(document.body)
					expect(subjects.length).toBeGreaterThan(0)
					expect(
						subjects
							.filter((element) => readPaintedContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) =>
								describeSubject(element, readPaintedContrast(element, CANVAS_COLOR)),
							),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => element.id),
					).toEqual([])
					assert.isTrue(OWN.width < 992 || frame.getBoundingClientRect().height === arrival)
					await look.place('sign-in-invalid')
				}
				await page.getByRole('button', { name: 'Fill', exact: true }).click()
				expect(readFocus()).toBe('Sign in')
				await page
					.getByRole('textbox', { name: 'Email (required)', exact: true })
					.fill('unknown@harborline.test')
				await page.getByRole('button', { name: 'Sign in', exact: true }).click()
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
							.filter((element) => readPaintedContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) =>
								describeSubject(element, readPaintedContrast(element, CANVAS_COLOR)),
							),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => element.id),
					).toEqual([])
					assert.isTrue(OWN.width < 992 || frame.getBoundingClientRect().height === arrival)
					await look.place('sign-in-refused')
				}
				await page.getByRole('button', { name: 'Fill', exact: true }).click()
				await page.getByRole('button', { name: 'Sign in', exact: true }).click()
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
							.filter((element) => readPaintedContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) =>
								describeSubject(element, readPaintedContrast(element, CANVAS_COLOR)),
							),
					).toEqual([])
					expect(
						collectStateMarks(document.body)
							.filter((element) => readMarkContrast(element) < 3)
							.map((element) => element.id),
					).toEqual([])
					assert.isTrue(OWN.width < 992 || frame.getBoundingClientRect().height === arrival)
					await look.place('sign-in-accepted')
				}
				await enterPage('Article')
				await enterPage('Sign in')
				await expect
					.element(page.getByRole('button', { name: 'Sign out', exact: true }))
					.toBeVisible()
				await page.getByRole('button', { name: 'Sign out', exact: true }).click()
				await page.getByRole('tab', { name: 'Register', exact: true }).click()
				await waitForCondition('Register fields settle', () =>
					page
						.getByRole('textbox', { name: 'Name (required)', exact: true })
						.elements()
						.some(isReachable),
				)
				await page
					.getByRole('textbox', { name: 'Name (required)', exact: true })
					.fill('Journey reader')
				await page
					.getByRole('textbox', { name: 'Work email (required)', exact: true })
					.fill('journey-reader@harborline.test')
				const credential = crypto.randomUUID()
				await page
					.getByRole('form', { name: 'Register', exact: true })
					.getByLabelText('Password (required)', { exact: true })
					.fill(credential)
				await page
					.getByRole('form', { name: 'Register', exact: true })
					.getByLabelText('Confirm password (required)', { exact: true })
					.fill(credential)
				await page.getByRole('button', { name: 'Register', exact: true }).click()
				await expect
					.element(
						page.getByText('Account created for this session. Sign in to continue.', {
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
							.filter((element) => readPaintedContrast(element, CANVAS_COLOR) < 4.5)
							.map((element) =>
								describeSubject(element, readPaintedContrast(element, CANVAS_COLOR)),
							),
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
					expect(readPaintedContrast(contrast.refused, CANVAS_COLOR)).toBeLessThan(4.5)
					expect(readPaintedContrast(contrast.accepted, CANVAS_COLOR)).toBeGreaterThanOrEqual(4.5)
				} finally {
					contrast.root.remove()
				}
			},
		)
	}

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
			const status = page.getByRole('status', { name: 'Workspace status', exact: true }).element()
			await page.getByRole('button', { name: 'About', exact: true }).click()
			await waitForState('button', 'About', 'expanded')
			expect(readPerception('Write session documents')).toContain(
				'Documents live in this page session. Closing the page clears them.',
			)
			await page.getByRole('button', { name: 'About', exact: true }).click()
			await waitForCondition(
				'Workspace details finish closing',
				() => !isRendered(requireValue(document.getElementById('workspace-runs'))),
			)
			expect(readPerception('Workspace status')).toBe('No unsaved changes.')
			await traverseAccessibleWithin('Write session documents', 'searchbox', 'Find in saved text')
			await traverseAccessibleWithin('Write session documents', 'textbox', 'Document text')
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
			await page
				.getByRole('region', { name: 'Write session documents', exact: true })
				.getByRole('button', { name: 'Expand', exact: true })
				.click()
			await waitForState('button', 'Reduce', 'expanded')
			expect(resolveRendered('textbox', 'Document text').getAttribute('rows')).toBe(
				OWN.width >= 992 ? '28' : '16',
			)
			await placeShowcaseCapture(PORTFOLIO, 'workspace-expanded', CAPTURE)
			placed.add('workspace-expanded')
			await page.getByRole('button', { name: 'Reduce', exact: true }).click()
			await waitForState('button', 'Expand', 'collapsed')
			await page
				.getByRole('textbox', { name: 'Document text', exact: true })
				.fill('Acknowledged release\nRepeated text and repeated text.\nLiteral [release].')
			await waitForText(
				'dirty document recovery',
				() => readText(status),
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
			await clickContents('Files')
			await clickContents('Workspace')
			expect(readControlValue('textbox', 'Document text')).toBe(
				'Acknowledged release\nRepeated text and repeated text.\nLiteral [release].',
			)
			await traverseAccessibleWithin('Write session documents', 'button', 'Save')
			await pressKeys('{Enter}')
			await waitForText(
				'session text saved',
				() => readText(status),
				'Changes saved for this page session.',
				{ exact: true },
			)
			await placeShowcaseCapture(PORTFOLIO, 'workspace-saved', CAPTURE)
			placed.add('workspace-saved')
			expect(readRefusal('button', 'Discard')).toBe(
				'Interactive target "Discard" is not visible and focus-reachable',
			)
			await page
				.getByRole('textbox', { name: 'Document text', exact: true })
				.fill('Second acknowledged baseline')
			await page
				.getByRole('region', { name: 'Write session documents', exact: true })
				.getByRole('button', { name: 'Save', exact: true })
				.click()
			await waitForText(
				'repeated save acknowledged',
				() => readText(status),
				'Changes saved for this page session.',
				{ exact: true },
			)
			await page
				.getByRole('textbox', { name: 'Document text', exact: true })
				.fill('Discard this later draft')
			// Discard drops the draft, so its first press arms it and names the document in the status.
			await page
				.getByRole('region', { name: 'Write session documents', exact: true })
				.getByRole('button', { name: 'Discard', exact: true })
				.click()
			expect(readControlValue('textbox', 'Document text')).toBe('Discard this later draft')
			expect(readText(status)).toBe(
				'Press Discard again to drop your changes to release-notes.txt. Its saved text stays.',
			)
			await page
				.getByRole('region', { name: 'Write session documents', exact: true })
				.getByRole('button', { name: 'Discard', exact: true })
				.click()
			expect(readControlValue('textbox', 'Document text')).toBe('Second acknowledged baseline')
			expect(readText(status)).toBe('Changes discarded.')
			await page.getByRole('textbox', { name: 'Document text', exact: true }).fill('')
			await page
				.getByRole('region', { name: 'Write session documents', exact: true })
				.getByRole('button', { name: 'Save', exact: true })
				.click()
			await waitForText(
				'empty save acknowledged',
				() => readText(status),
				'Changes saved for this page session.',
				{ exact: true },
			)
			await page
				.getByRole('textbox', { name: 'Document text', exact: true })
				.fill('Discard to empty')
			await page
				.getByRole('region', { name: 'Write session documents', exact: true })
				.getByRole('button', { name: 'Discard', exact: true })
				.click()
			await page
				.getByRole('region', { name: 'Write session documents', exact: true })
				.getByRole('button', { name: 'Discard', exact: true })
				.click()
			expect(readControlValue('textbox', 'Document text')).toBe('')
			await page.getByRole('button', { name: 'handoff.txt', exact: true }).click()
			await page.getByRole('button', { name: 'release-notes.txt', exact: true }).click()
			expect(readControlValue('textbox', 'Document text')).toBe('')
			const workspace = page
				.getByRole('region', { name: 'Write session documents', exact: true })
				.element()
			JOURNAL.record('observe', 'Workspace accessibility', describeTree(workspace))
			JOURNAL.record('observe', 'Workspace focus order', describeFocus(workspace))
			JOURNAL.record('save', 'Workspace repeated and empty saved text', readText(status))
		},
	)

	it.each([OWN].filter(({ width }) => width >= 768))(
		'sizes the Files panes by key, by button, and by Enter on the separator at $width px',
		buildCaptureTest(
			{
				states: [],
				owner: resolveRegistryOwner(GROUPS, 'files'),
				variant: VARIANT,
				timeout: 120_000,
			},
			RULES,
		),
		async (variant) => {
			await buildJourney(variant, false)
			await clickContents('Files')
			await traverseAccessibleWithin('Files', 'separator', 'File list size')
			const separator = resolveRendered('separator', 'File list size')
			expect(separator.getAttribute('aria-valuenow')).toBe('45')
			await pressKeys('{ArrowRight}')
			expect(separator.getAttribute('aria-valuenow')).toBe('50')
			await pressKeys('{Home}')
			expect(separator.getAttribute('aria-valuenow')).toBe('25')
			expect(readRefusal('button', 'Smaller')).toBe(
				'Interactive target "Smaller" is not visible and focus-reachable',
			)
			await page.getByRole('button', { name: 'Larger', exact: true }).click()
			await page.getByRole('button', { name: 'Smaller', exact: true }).click()
			expect(separator.getAttribute('aria-valuenow')).toBe('25')
			expect(readName(requireValue(document.activeElement))).toBe('Smaller')
			await pressKeys('{Enter}')
			expect(separator.getAttribute('aria-valuenow')).toBe('25')
			await traverseAccessibleWithin('Files', 'separator', 'File list size')
			await pressKeys('{End}')
			expect(separator.getAttribute('aria-valuenow')).toBe('55')
			expect(readRefusal('button', 'Larger')).toBe(
				'Interactive target "Larger" is not visible and focus-reachable',
			)
			await page.getByRole('button', { name: 'Smaller', exact: true }).click()
			expect(separator.getAttribute('aria-valuenow')).toBe('50')
			expect(readName(requireValue(document.activeElement))).toBe('Smaller')
			await page.getByRole('button', { name: 'Larger', exact: true }).click()
			expect(separator.getAttribute('aria-valuenow')).toBe('55')
			expect(readName(requireValue(document.activeElement))).toBe('Larger')
			await pressKeys('{Enter}')
			expect(separator.getAttribute('aria-valuenow')).toBe('55')
			await page.getByRole('button', { name: 'Hide', exact: true }).click()
			await waitForState('button', 'Show', 'collapsed')
			expect(separator.getAttribute('aria-valuetext')).toBe('Collapsed')
			expect(separator.getAttribute('aria-valuenow')).toBe('0')
			await page.getByRole('button', { name: 'Show', exact: true }).click()
			await waitForState('button', 'Hide', 'expanded')
			expect(separator.getAttribute('aria-valuenow')).toBe('55')
			await traverseAccessibleWithin('Files', 'separator', 'File list size')
			await pressKeys('{Enter}')
			expect(separator.getAttribute('aria-valuenow')).toBe('0')
			await pressKeys('{Enter}')
			expect(separator.getAttribute('aria-valuenow')).toBe('55')
		},
	)

	it(
		'marks the Files window under a dragged file, chooses local attachments through the native pointer picker, and hides and shows the list',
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
			const status = page.getByRole('status', { name: 'Files status', exact: true }).element()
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
				page.getByRole('group', { name: 'List pane', exact: true }).element().parentElement,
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
				expect(readText(status)).toBe('No files added.')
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
			expect(readText(status)).toBe('No files added.')
			await chooseAccessible('Add files', [
				{ name: 'planning.txt', mime: 'text/plain', bytes: [80, 108, 97, 110] },
			])
			await waitForText(
				'Files native pointer choice',
				() => readText(status),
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
				() => readText(status),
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
			// The panes stack at their natural height under 768 px, so the page shows no size control there.
			const stacked = OWN.width < 768
			const panes = requireValue(
				document.querySelector<HTMLElement>('[data-files-frame] > [data-files-panes]'),
			)
			expect(
				page.getByRole('separator', { name: 'File list size', exact: true }).elements(),
			).toHaveLength(stacked ? 0 : 1)
			await page.getByRole('button', { name: 'Hide', exact: true }).click()
			await waitForState('button', 'Show', 'collapsed')
			expect(readRefusal('button', 'Select planning.txt, file-1')).toBe(
				'Interactive target "Select planning.txt, file-1" is not visible and focus-reachable',
			)
			expect(readRefusal('button', 'Smaller')).toBe(
				'Interactive target "Smaller" is not visible and focus-reachable',
			)
			expect(readRefusal('button', 'Larger')).toBe(
				'Interactive target "Larger" is not visible and focus-reachable',
			)
			await pressKeys('{Shift>}{Tab}{/Shift}')
			expect(document.activeElement).toBe(input)
			await placeShowcaseCapture(PORTFOLIO, 'files-collapsed', CAPTURE)
			placed.add('files-collapsed')
			await page.getByRole('button', { name: 'Show', exact: true }).click()
			await waitForState('button', 'Hide', 'expanded')
			const frame = requireValue(panes.closest<HTMLElement>('[data-vn-intake]'))
			expect(frame.clientHeight).toBeCloseTo(
				innerWidth >= 992 ? innerHeight * 0.75 - 2 : frame.scrollHeight,
				0,
			)
			await placeShowcaseCapture(PORTFOLIO, 'files-restored', CAPTURE)
			placed.add('files-restored')
			const screen = page.getByRole('region', { name: 'Files', exact: true }).element()
			const content = page.getByRole('region', { name: 'File details', exact: true }).element()
			expect(readStyle(panes, 'flex-direction')).toBe(stacked ? 'column' : 'row')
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
					subjects.map((subject) => readPaintedContrast(subject)).filter((ratio) => ratio < 4.5),
				).toEqual([])
				expect(readPaintedContrast(contrast.refused)).toBeLessThan(4.5)
				expect(readPaintedContrast(contrast.accepted)).toBeGreaterThanOrEqual(4.5)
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
				() => readText(status),
				'5 files added. 10 held on this page.',
				{ exact: true },
			)
			await chooseAccessible('Add files', [
				{ name: 'over-capacity.txt', mime: 'text/plain', bytes: [78] },
			])
			await waitForText(
				'Files refuses an eleventh file',
				() => readText(status),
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
			// The destination case places `files-empty`; this case emits the other six.
			const emitted = CAPTURE
				? files.filter(
						(name) =>
							name !== `examples/files-empty--${VARIANT}.png` &&
							(SELECTION?.state === undefined ||
								name === `examples/${SELECTION.state}--${VARIANT}.png`),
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
							`${readName(subject)} color=${readStyle(subject, 'color')} background=${readStyle(subject, 'background-color')} contrast=${readPaintedContrast(subject).toFixed(2)}`,
					),
					`paths=${PORTFOLIO.paths.filter((path) => path.includes('files-')).join(',')}`,
				].join('\n'),
			)
			proven.add('Journey')
			proven.add('Refusal')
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
				await page.getByRole('switch', { name: 'Keep screen on', exact: true }).click()
				await waitForText(
					'the denied screen lock is announced',
					() => readPerception('Screen lock status'),
					'Screen lock refused',
					{ exact: true, absent: 'Screen can sleep' },
				)
				const button = resolveAccessible('switch', 'Keep screen on')
				expect(readStates(button)).not.toContain('checked')
				expect(button.getAttribute('aria-describedby')).toBe('dispatch-screen-lock-status')
				const detail = requireValue(document.getElementById('dispatch-checklist-detail'))
				await waitForCondition('the permission answer joins the detail', () =>
					detail.textContent.includes('permission screen-wake-lock:'),
				)
				// The facts wait in a closed disclosure under the sentence, and a press opens them.
				const disclosure = requireValue(detail.closest('details'))
				const summary = requireValue(disclosure.querySelector('summary'))
				expect([disclosure.open, summary.textContent]).toEqual([false, 'Reading'])
				expect(detail.checkVisibility()).toBe(false)
				await page.elementLocator(summary).click()
				expect([disclosure.open, disclosure.className]).toEqual([true, 'small mt-2'])
				// The browser lifts the content's lock at its next rendering update.
				await waitForCondition('the opened disclosure shows the reading', () =>
					detail.checkVisibility(),
				)
				const lines = detail.innerText.split('\n')
				expect(lines.slice(0, 7)).toEqual([
					'error name: NotAllowedError',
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
				// The capture shows the refusal at rest, with its disclosure closed.
				await page.elementLocator(summary).click()
				expect(disclosure.open).toBe(false)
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
				await page
					.elementLocator(requireValue(document.getElementById('clipboard-copy-text')))
					.getByRole('button', { name: 'Copy', exact: true })
					.click()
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
				expect(control.textContent).not.toContain('Copy')
				expect(control.hasAttribute('data-vn-copier-failed')).toBe(true)
				expect(control.hasAttribute('data-vn-copier-copied')).toBe(false)
				expect(control.classList.contains('btn-outline-danger')).toBe(true)
				expect(control.querySelector('svg')).not.toBeNull()
				expect(readPaintedContrast(control)).toBeGreaterThanOrEqual(4.5)
				await placeShowcaseCapture(
					PORTFOLIO,
					'clipboard-copy-unavailable',
					CAPTURE,
					page.getByRole('region', { name: 'Clipboard copy', exact: true }).element(),
				)
				placed.add('clipboard-copy-unavailable')
				JOURNAL.record('copy', 'Copy', readPerception('Reference copy status'))
			} finally {
				listeners.abort()
				Object.defineProperty(Navigator.prototype, 'clipboard', descriptor)
				scope.destroy()
			}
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
			// The engine takes the second tab of the Dispatch page, which is authored without a tabindex.
			expect(document.getElementById('dispatch-shipments-tab')?.tabIndex).toBe(-1)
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
				'Getting started Customize Layout Content Forms Search and selection Components Page blocks Helpers Utilities Platform',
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
			const status = page.getByRole('status', { name: 'Prices status', exact: true }).element()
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
			await traverseAccessibleWithin(PRICES_TASK, 'spinbutton', 'Price (required) PL-101')
			await pressKeys('{Control>}a{/Control}{Backspace}0.95')
			const edited = resolveRendered('spinbutton', 'Price (required) PL-101')
			expect(document.activeElement).toBe(edited)
			expect(edited).toHaveProperty('value', '0.95')
			expect(readText(status)).toBe('1 unsaved change in 1 product.')
			expect(readRowKeys(stage, PRICES_UNSAVED)).toEqual(['PL-101'])
			expect(
				matchesColor(
					readStyle(edited, 'border-top-color'),
					readToken(edited, '--vn-form-focus-border'),
				),
			).toBe(true)
			JOURNAL.record('type', 'Price (required) PL-101', readText(status))
			await placeShowcaseCapture(PORTFOLIO, 'prices-editing', CAPTURE)
			placed.add('prices-editing')
			await pressKeys('{Tab}')
			expect(document.activeElement).toBe(
				resolveRendered('spinbutton', 'Pack size (required) PL-101'),
			)
			expect(readStyle(edited, 'border-bottom-style')).toBe('dashed')
			await pressKeys('{Enter}')
			await waitForCondition(
				'Enter saves the edited price',
				() => readText(status) === 'Saved 1 change in 1 product.',
			)
			expect(readRowKeys(stage, PRICES_UNSAVED)).toEqual([])
			expect(resolveRendered('spinbutton', 'Price (required) PL-101')).toHaveProperty(
				'value',
				'0.95',
			)
			JOURNAL.record('save', 'Enter in Pack size (required) PL-101', readText(status))
			// Pointer path: sort, edit two products, turn the page, and edit a third.
			await page
				.getByRole('region', { name: PRICES_TASK, exact: true })
				.getByRole('button', { name: 'Price', exact: true })
				.click()
			await waitForCondition(
				'the rows sort by saved price',
				() => readRowKeys(stage).join() === 'PL-101,PL-102,PL-103,PL-106,PL-105',
			)
			JOURNAL.record('sort', 'Price', readRowKeys(stage).join())
			await page
				.getByRole('spinbutton', { name: 'Price (required) PL-102', exact: true })
				.fill('1.35')
			await page
				.getByRole('spinbutton', { name: 'Pack size (required) PL-103', exact: true })
				.fill('30')
			await page
				.getByRole('region', { name: PRICES_TASK, exact: true })
				.getByRole('button', { name: 'Next', exact: true })
				.click()
			await waitForCondition(
				'page 2 draws in saved price order',
				() => readRowKeys(stage).join() === 'PL-108,PL-104,PL-107',
			)
			await page
				.getByRole('spinbutton', { name: 'Price (required) PL-107', exact: true })
				.fill('5.00')
			expect(readText(status)).toBe('3 unsaved changes in 3 products. 2 products are out of view.')
			expect(readRowKeys(stage, PRICES_UNSAVED)).toEqual(['PL-107'])
			JOURNAL.record('page', 'Next', readText(status))
			await placeShowcaseCapture(PORTFOLIO, 'prices-unsaved', CAPTURE)
			placed.add('prices-unsaved')
			// A refused Save: two invalid cells, both flagged, focus on the first.
			await page
				.getByRole('spinbutton', { name: 'Price (required) PL-107', exact: true })
				.fill('24.005')
			await page
				.getByRole('spinbutton', { name: 'Price (required) PL-108', exact: true })
				.fill('0.00')
			await page.getByRole('button', { name: 'Save', exact: true }).click()
			// The rows sit in saved price order, so PL-108 is the first refused cell in the document.
			const first = resolveRendered('spinbutton', 'Price (required) PL-108')
			await waitForCondition(
				'the refused cells show their refusal and the first takes focus',
				() =>
					document.activeElement === first &&
					first.classList.contains('is-invalid') &&
					resolveRendered('spinbutton', 'Price (required) PL-107').classList.contains('is-invalid'),
			)
			expect(readText(status)).toBe('Fix 2 cells before saving.')
			expect(readPriceFeedback('Price (required) PL-107')).toBe('Use cents, as in 12.50.')
			expect(readPriceFeedback('Price (required) PL-108')).toBe('Use 0.01 or more.')
			const marks = collectStateMarks(stage)
			expect(marks.filter((mark) => mark.matches('.is-invalid'))).toHaveLength(2)
			expect(marks.filter((mark) => readMarkContrast(mark) < 3)).toEqual([])
			// The sweep holds the typed values of the two changed cells, so a pair under the bar in either
			// fails it.
			const subjects = collectTextSubjects(stage)
			expect(subjects).toContain(first)
			expect(subjects.filter((subject) => subject.matches(PRICES_UNSAVED))).toHaveLength(2)
			expect(
				subjects
					.filter((subject) => readPaintedContrast(subject, CANVAS_COLOR) < 4.5)
					.map((subject) => describeSubject(subject, readPaintedContrast(subject, CANVAS_COLOR))),
			).toEqual([])
			const contrast = buildContrast(4.5)
			mount(contrast.root)
			try {
				expect(readPaintedContrast(contrast.refused, CANVAS_COLOR)).toBeLessThan(4.5)
				expect(readPaintedContrast(contrast.accepted, CANVAS_COLOR)).toBeGreaterThanOrEqual(4.5)
			} finally {
				contrast.root.remove()
			}
			JOURNAL.record('refuse', 'Save two invalid prices', readText(status))
			await placeShowcaseCapture(PORTFOLIO, 'prices-invalid', CAPTURE)
			placed.add('prices-invalid')
			// A duplicate product name, after both prices are fixed.
			await page
				.getByRole('spinbutton', { name: 'Price (required) PL-107', exact: true })
				.fill('5.00')
			await page
				.getByRole('spinbutton', { name: 'Price (required) PL-108', exact: true })
				.fill('9.95')
			expect(first.classList.contains('is-invalid')).toBe(false)
			await page
				.getByRole('textbox', { name: 'Product (required) PL-108', exact: true })
				.fill(' bubble WRAP roll ')
			await page.getByRole('button', { name: 'Save', exact: true }).click()
			const name = resolveRendered('textbox', 'Product (required) PL-108')
			await waitForCondition(
				'the duplicate name takes focus and shows its refusal',
				() => document.activeElement === name && name.classList.contains('is-invalid'),
			)
			expect(readText(status)).toBe('Fix 1 cell before saving.')
			expect(readPriceFeedback('Product (required) PL-108')).toBe('Another product has this name.')
			expect(readRowKeys(stage, PRICES_UNSAVED)).toEqual(['PL-108', 'PL-107'])
			JOURNAL.record('refuse', 'Save a duplicate name', readText(status))
			await placeShowcaseCapture(PORTFOLIO, 'prices-duplicate', CAPTURE)
			placed.add('prices-duplicate')
			// Discard arms on its first press and drops nothing, then Escape disarms it.
			await page
				.getByRole('textbox', { name: 'Product (required) PL-108', exact: true })
				.fill('Corner protectors, foam')
			await page.getByRole('button', { name: 'Discard', exact: true }).click()
			expect(readText(status)).toBe('Press Discard again to drop 5 unsaved changes.')
			expect(resolveRendered('spinbutton', 'Price (required) PL-107')).toHaveProperty(
				'value',
				'5.00',
			)
			JOURNAL.record('discard', 'Discard armed', readText(status))
			await placeShowcaseCapture(PORTFOLIO, 'prices-discard', CAPTURE)
			placed.add('prices-discard')
			await pressKeys('{Escape}')
			await waitForCondition(
				'Escape disarms Discard',
				() => readText(status) === '5 unsaved changes in 4 products. 2 products are out of view.',
			)
			// Save writes every edit, and the sort by Price moves the repriced product to page 1.
			await page.getByRole('button', { name: 'Save', exact: true }).click()
			await waitForCondition(
				'the save lands',
				() => readText(status) === 'Saved 5 changes in 4 products.',
			)
			expect(readRowKeys(stage, PRICES_UNSAVED)).toEqual([])
			expect(readRowKeys(stage).join()).toBe('PL-105,PL-108,PL-104')
			await page
				.getByRole('region', { name: PRICES_TASK, exact: true })
				.getByRole('button', { name: 'Previous', exact: true })
				.click()
			await waitForCondition(
				'page 1 draws in the saved price order',
				() => readRowKeys(stage).join() === 'PL-101,PL-102,PL-103,PL-106,PL-107',
			)
			expect(resolveRendered('spinbutton', 'Price (required) PL-102')).toHaveProperty(
				'value',
				'1.35',
			)
			expect(resolveRendered('spinbutton', 'Pack size (required) PL-103')).toHaveProperty(
				'value',
				'30',
			)
			JOURNAL.record('save', 'Save', readText(status))
			await placeShowcaseCapture(PORTFOLIO, 'prices-saved', CAPTURE)
			placed.add('prices-saved')
			// A search with no match keeps the edit it holds and offers its recovery.
			await page
				.getByRole('spinbutton', { name: 'Price (required) PL-106', exact: true })
				.fill('4.10')
			await page
				.getByRole('searchbox', { name: 'Find a product', exact: true })
				.fill('no such product')
			await waitForCondition('the search matches nothing', () => readRowKeys(stage).length === 0)
			expect(readText(status)).toBe('1 unsaved change in 1 product. 1 product is out of view.')
			expect(isReachable(resolveAccessibleWithin(PRICES_TASK, 'button', 'Clear'))).toBe(true)
			JOURNAL.record('filter', 'Find a product: no such product', readText(status))
			await placeShowcaseCapture(PORTFOLIO, 'prices-empty', CAPTURE)
			placed.add('prices-empty')
			await page
				.getByRole('region', { name: PRICES_TASK, exact: true })
				.getByRole('button', { name: 'Clear', exact: true })
				.click()
			await waitForCondition('the rows return', () => readRowKeys(stage).length === 5)
			expect(resolveRendered('spinbutton', 'Price (required) PL-106')).toHaveProperty(
				'value',
				'4.10',
			)
			expect(readRowKeys(stage, PRICES_UNSAVED)).toEqual(['PL-106'])
			JOURNAL.record('clear', 'Clear', readText(status))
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
				['clear', 'Clear'],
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
			// A Tab past the last stop leaves the page, and the next one enters it at the skip link.
			await walkFocus()
			await traverseAccessible('Skip to content')
			for (const name of [THEME_LABELS.light, THEME_LABELS.dark, PACK_LABEL]) {
				await traverseFocus('button', name)
				JOURNAL.record('tab', name, readFocus() ?? '')
			}
			await traverseAccessible(opener)
			await pressKeys('{Enter}')
			await arrive()
			await traverseAccessibleWithin('Contents', 'searchbox', 'Find a section')
			await pressKeys('Form controls')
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
			const link = await traverseAccessibleWithin('Focus ring', 'link', 'Open shipment LF-2041')
			assert.equal(document.activeElement, link)
			await placeShowcaseCapture(PORTFOLIO, 'focus-ring-focused', CAPTURE, region)
			placed.add('focus-ring-focused')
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
			// The other mode button repaints the page reading, and each subtree keeps its own mode. The
			// Chosen mode specimen shows Light and Dark too, so the header scopes the button.
			const header = page.getByRole('banner')
			await header.getByRole('button', { name: THEME_LABELS[other], exact: true }).click()
			await waitForPaint()
			const [after, ...subtrees] = readModeBackgrounds(modes)
			expect(matchesColor(requireValue(after), BODY_BACKGROUNDS[other])).toBe(true)
			expect(subtrees).toStrictEqual([dark, light])
			await header.getByRole('button', { name: THEME_LABELS[THEME], exact: true }).click()
			await waitForPaint()
			proven.add('Journey')
		},
	)

	// No color mode changes what this reads, so one variant runs it.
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
			// Each section that the case drives starts its engines on its arrival; the others stand for
			// the class reading alone.
			for (const title of [
				'JavaScript',
				'Buttons',
				'Carousel',
				'Accordion',
				'Dropdowns',
				'Modal',
				'Navs and tabs',
				'List group',
				'Toasts',
				'Tooltips',
				'Popovers',
				'Offcanvas',
				'Alerts',
			])
				await enterShowcaseRegion(title)
			fillScreens(document.body, createScreen, SECTIONS, SCREEN_FAMILIES)
			const engine = createVeneer(
				requireValue(document.querySelector<HTMLElement>('[data-workbench]')),
			)
			try {
				expect(collectOverlays()).toEqual([])
				expect(countDialogs()).toBe(0)

				await clickContents('Alerts')
				expect(readPerception('Alerts')).toContain('Unsaved changes.')
				await page
					.getByRole('region', { name: 'Alerts', exact: true })
					.getByRole('button', { name: 'Close the unsaved changes alert', exact: true })
					.click()
				await waitForCondition(
					'the dismissible alert leaves the Alerts section',
					() => !readPerception('Alerts').includes('Unsaved changes.'),
					COMPONENT_WAIT,
				)
				expect(await collectMissingShowcaseClasses()).toEqual([])
				await clickContents('JavaScript')
				await page
					.getByRole('region', { name: 'JavaScript', exact: true })
					.getByRole('button', { name: 'Dismiss notice', exact: true })
					.click()
				await waitForCondition(
					'the live notice leaves',
					() => !readPerception('JavaScript').includes('This is an example notice.'),
					COMPONENT_WAIT,
				)
				expect(await collectMissingShowcaseClasses()).toEqual([])

				await clickContents('Buttons')
				await page.getByRole('button', { name: 'Alerts', exact: true }).click()
				await waitForState('button', 'Alerts', 'pressed=true')
				expect(readStates(resolveRendered('button', 'Updates'))).toContain('pressed=true')

				await clickContents('Carousel')
				await page.getByRole('button', { name: 'Next route', exact: true }).click()
				await waitForState('button', 'Route 2', 'current')
				await waitForState('button', 'Route 1', 'current', { absent: true })
				await waitForPaint()

				await clickContents('Accordion')
				await page.getByRole('button', { name: 'Returns and exchanges', exact: true }).click()
				await waitForState('button', 'Returns and exchanges', 'expanded')
				await waitForState('button', 'Shipping and delivery', 'collapsed')
				await waitForPaint()
				expect(readPerception('Accordion')).toContain('Unworn items return free of charge')
				await page.getByRole('button', { name: 'Returns and exchanges', exact: true }).click()
				await waitForState('button', 'Returns and exchanges', 'collapsed')
				await waitForPaint()

				await clickContents('Dropdowns')
				const before = location.href
				await page.getByRole('button', { name: 'Export', exact: true }).click()
				await waitForState('button', 'Export', 'expanded')
				await page.getByRole('link', { name: 'CSV file', exact: true }).click()
				await waitForState('button', 'Export', 'collapsed')
				expect(location.href).toBe(before)

				await clickContents('Modal')
				await page.getByRole('button', { name: 'Default', exact: true }).click()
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
					() => readFocus() === 'Default',
					COMPONENT_WAIT,
				)
				expect(readFocus()).toBe('Default')
				await page.getByRole('button', { name: 'Default', exact: true }).click()
				await waitForCondition(
					'the archive dialog opens again',
					() => countDialogs('Archive the harbor project?') === 1,
					COMPONENT_WAIT,
				)
				await waitForPaint()
				await page
					.getByRole('dialog', { name: 'Archive the harbor project?', exact: true })
					.getByRole('button', { name: 'Close', exact: true })
					.click()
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
					await page.getByRole('tab', { name: selected, exact: true }).click()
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
				await page.getByRole('button', { name: 'Show', exact: true }).click()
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
				await page.getByRole('button', { name: 'Close the upload toast', exact: true }).click()
				await waitForCondition(
					'the upload toast hides',
					() =>
						readRefusal('button', 'Close the upload toast') ===
						'Interactive target "Close the upload toast" is not visible and focus-reachable',
					COMPONENT_WAIT,
				)

				await clickContents('Tooltips')
				await hoverAccessible('button', 'Above')
				await waitForState('button', 'Above', 'described')
				expect(
					page.getByRole('tooltip', { name: 'Tooltip on top', exact: true }).elements(),
				).toHaveLength(1)
				await hoverAccessible('button', 'Below')
				await waitForState('button', 'Above', 'described', { absent: true })
				await waitForState('button', 'Below', 'described')

				await clickContents('Popovers')
				await page.getByRole('button', { name: 'Top', exact: true }).click()
				await waitForState('button', 'Top', 'described')
				expect(page.getByRole('tooltip', { name: /^Out for delivery/ }).elements()).toHaveLength(1)
				await page.getByRole('button', { name: 'Top', exact: true }).click()
				await waitForState('button', 'Top', 'described', { absent: true })

				await clickContents('Offcanvas')
				await page.getByRole('button', { name: 'End', exact: true }).click()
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
				await page.getByRole('button', { name: 'End', exact: true }).click()
				await waitForCondition(
					'the end panel opens again',
					() => countDialogs('Order summary') === 1,
					COMPONENT_WAIT,
				)
				await waitForPaint()
				await page
					.getByRole('dialog', { name: 'Order summary', exact: true })
					.getByRole('button', { name: 'Close', exact: true })
					.click()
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
			await MOUNTS.section()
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
			await MOUNTS.section()
			await clickContents('Tree')
			const region = page.getByRole('region', { name: 'Tree', exact: true }).element()
			const outline = page.getByRole('tree', { name: 'Voyage plan', exact: true }).element()
			const figure = requireValue(outline.closest('figure'))
			const order =
				'At sea(1), Watch rota(2), Departure(1), Crew briefing(2), Cargo checks(2), Arrival(1)'
			const sentence = 'Moved At sea to the top level, position 1 of 3, with 1 nested item'
			// The outline's one tab stop is Departure, and a click on a parent row toggles it, so Right
			// opens it again and Down walks its two sections to At sea.
			await page.getByRole('treeitem', { name: 'Departure', exact: true }).click()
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
		'types, formats, undoes, and pastes in the Rich text editing surface, whose Markdown follows each step',
		buildCaptureTest(
			{
				states: [],
				owner: resolveRegistryOwner(GROUPS, 'rich-text'),
				variant: VARIANT,
			},
			RULES,
		),
		async () => {
			await MOUNTS.section()
			await clickContents('Rich text')
			const scope = page.getByRole('figure', { name: 'Editing surface', exact: true })
			const region = scope.getByRole('textbox', { name: 'Shift note', exact: true })
			const source = scope.getByRole('group', { name: 'Markdown', exact: true }).element()
			const undo = scope.getByRole('button', { name: 'Undo', exact: true })
			const last = 'Call the foreman when the *wind* rises.'
			await region.click()
			await pressKeys('{Control>}{End}{/Control}{Enter}')
			await pressKeys('Gate 4 is shut')
			expect(readText(source)).toMatch(/rises\.\s+Gate 4 is shut$/u)
			await scope.getByRole('button', { name: 'More', exact: true }).click()
			await scope.getByRole('button', { name: 'Quote', exact: true }).click()
			expect(readText(source)).toMatch(/> Gate 4 is shut$/u)
			expect(document.activeElement).toBe(region.element())
			await scope.getByRole('button', { name: 'More', exact: true }).click()
			expect(readStates(resolveRendered('button', 'Quote')).includes('pressed=true')).toBe(true)
			await pressKeys('{Escape}')
			await undo.click()
			expect(readText(source)).toMatch(/rises\.\s+Gate 4 is shut$/u)
			await pressKeys('{Control>}{Shift>}8{/Shift}{/Control}')
			expect(readText(source)).toMatch(/- Gate 4 is shut$/u)
			await pressKeys('{Control>}z{/Control}')
			expect(readText(source)).toMatch(/rises\.\s+Gate 4 is shut$/u)
			selectText(requireValue(region.element().lastElementChild), 0, 6)
			await pressKeys('{Control>}k{/Control}')
			await expect
				.element(scope.getByRole('textbox', { name: 'Address', exact: true }))
				.toHaveFocus()
			await pressKeys('https://example.org/gate{Enter}')
			expect(readText(source)).toContain('[Gate 4](https://example.org/gate) is shut')
			await undo.click()
			expect(readText(source)).toMatch(/rises\.\s+Gate 4 is shut$/u)
			// The heading of the document beside it arrives from the clipboard with its markup.
			const heading = page.getByRole('heading', { name: 'Loading the night train', exact: true })
			selectText(heading.element(), 0, 7)
			await pressKeys('{Control>}c{/Control}')
			selectText(requireValue(region.element().lastElementChild), 0, 14)
			await pressKeys('{Control>}v{/Control}')
			expect(source.textContent).toContain(last)
			expect(region.element().lastElementChild?.outerHTML).toBe('<p>Loading</p>')
			await undo.click()
			expect(readText(source)).toMatch(/rises\.\s+Gate 4 is shut$/u)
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
			await MOUNTS.section()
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
			await MOUNTS.section()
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
			await page.getByRole('button', { name: 'Clear harbor', exact: true }).click()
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
			await page.getByRole('button', { name: 'Clear note', exact: true }).click()
			expect(readControlValue('textbox', 'Delivery note')).toBe('')
			expect(document.activeElement).toBe(
				page.getByRole('textbox', { name: 'Delivery note' }).element(),
			)
			await page.getByRole('button', { name: 'Clear lookup', exact: true }).click()
			expect(readControlValue('searchbox', 'Consignment lookup')).toBe('')
			await page.getByRole('button', { name: 'Clear locked reference', exact: true }).click()
			expect(readControlValue('textbox', 'Locked reference')).toBe('LF-2041')
			await page.getByRole('button', { name: 'Clear closed reference', exact: true }).click()
			expect(requireValue(document.querySelector<HTMLInputElement>('#clear-closed')).value).toBe(
				'LF-2042',
			)
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'clear-button-guard', CAPTURE, region)
			placed.add('clear-button-guard')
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
			await MOUNTS.section()
			await clickContents('Combobox')
			const region = page.getByRole('region', { name: 'Combobox', exact: true }).element()
			const terminal = page.getByRole('combobox', { name: 'Terminal (required)', exact: true })
			await terminal.fill('Paris')
			await pressKeys('{Tab}')
			expect(readFocus()).toBe('Book')
			await pressKeys('{Enter}')
			await expect
				.element(page.getByText('Choose a terminal from the list.', { exact: true }))
				.toBeVisible()
			const field = resolveRendered('combobox', 'Terminal (required)')
			expect(readControlValue('combobox', 'Terminal (required)')).toBe('Paris')
			expect(field.getAttribute('aria-invalid')).toBe('true')
			expect(document.activeElement).toBe(field)
			expect(page.getByText('Not booked.', { exact: true }).elements().some(isRendered)).toBe(true)
			await pressKeys('{Escape}')
			expect(
				page.getByRole('listbox', { name: 'Terminals', exact: true }).elements().some(isRendered),
			).toBe(false)
			await parkPointer()
			await placeShowcaseCapture(PORTFOLIO, 'combobox-refused', CAPTURE, region)
			placed.add('combobox-refused')
			// A name from the list ends the refusal, and Book reports its terminal.
			await terminal.fill('Reefer')
			await pressKeys('{Tab}')
			expect(readFocus()).toBe('Book')
			await pressKeys('{Enter}')
			await expect.element(page.getByText('Booked to Reefer.', { exact: true })).toBeVisible()
			expect(readControlValue('combobox', 'Terminal (required)')).toBe('Reefer')
			expect(field.hasAttribute('aria-invalid')).toBe(false)
			proven.add('Refusal')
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
				await MOUNTS.section()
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

				await placeShowcaseCapture(PORTFOLIO, arrival.state, CAPTURE)
				placed.add(arrival.state)
				geometryReadings.set(arrival.id, reading)
				proven.add('Journey')
			},
		)
	}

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
			await MOUNTS.section()
			await clickContents('Form state')
			const region = page.getByRole('region', { name: 'Form state', exact: true }).element()
			const field = requireValue(document.querySelector<HTMLInputElement>('#form-state-email'))
			expect(field.classList.contains('is-invalid')).toBe(false)
			// The feedback line is reserved, so the render count under the field keeps its place.
			const output = requireValue(
				document.querySelector<HTMLElement>('#form-state form[data-form-validation] output'),
			)
			const rest = output.getBoundingClientRect().top - field.getBoundingClientRect().top
			await page
				.getByRole('textbox', { name: 'Contact email (required)', exact: true })
				.fill('not-an-address')
			await pressKeys('{Tab}')
			await expect
				.element(page.getByText('Enter a full email address.', { exact: true }))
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
			await page
				.getByRole('textbox', { name: 'Contact email (required)', exact: true })
				.fill('desk@harborexpress.test')
			await pressKeys('{Tab}')
			await waitForCondition(
				'a valid address clears the mark',
				() => !field.classList.contains('is-invalid'),
			)
			expect(
				page.getByText('Enter a full email address.', { exact: true }).elements().some(isRendered),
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
			await MOUNTS.section()
			await clickContents('Data tables')
			const region = page.getByRole('region', { name: 'Data tables', exact: true }).element()
			expect(document.querySelector('[data-table-scope] [data-table-range]')?.textContent).toBe(
				'1–3 of 5 · Page 1',
			)
			await page
				.getByRole('region', { name: 'Data tables', exact: true })
				.getByRole('checkbox', { name: 'Select Harbour', exact: true })
				.click()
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
			await page
				.getByRole('region', { name: 'Data tables', exact: true })
				.getByRole('button', { name: 'Next', exact: true })
				.click()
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
			await page.getByRole('searchbox', { name: 'Find a consignment', exact: true }).fill('North')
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
			await page.getByRole('searchbox', { name: 'Find a consignment', exact: true }).fill('')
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
			await MOUNTS.section()
			await clickContents('Fullscreen')
			expect(readPerception('Fullscreen status')).toBe('Windowed')
			const descriptor = requireValue(
				Object.getOwnPropertyDescriptor(Element.prototype, 'requestFullscreen'),
			)
			try {
				// A browser without the request refuses it: the engine reports the rejection.
				Reflect.deleteProperty(Element.prototype, 'requestFullscreen')
				expect(document.createElement('div').requestFullscreen).toBeUndefined()
				await page.getByRole('button', { name: 'Fullscreen', exact: true }).click()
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
			await MOUNTS.section()
			const footer = page.getByRole('contentinfo').element()
			expect(readText(footer)).toContain(`Bootstrap ${VERSIONS.bootstrap}`)
			await placeShowcaseCapture(PORTFOLIO, 'page-footer', CAPTURE, footer)
			placed.add('page-footer')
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
			await MOUNTS.section()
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
				for (const specimen of group.sections.map((section) => ({
					...section,
					arrive:
						section.id === SECTIONS.at(-1)?.id
							? REFERENCE_ARRIVALS.fresh
							: REFERENCE_ARRIVALS.shared,
				}))) {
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
							await section.arrive()
							expect(document.getElementById('dispatch-shipments-tab')?.tabIndex).toBe(-1)
							await openContents()
							const contents = page.getByRole('region', { name: 'Contents', exact: true })
							const contentsCensus = readCensus(contents.element())
							expect([...readOpenGroups()].sort()).toEqual([...MOUNT.opened].sort())
							const label = section.title
							const destination = requireValue(
								contents
									.element()
									.querySelector<HTMLAnchorElement>(`a[href="#${CSS.escape(section.id)}"]`),
							)
							// Tree items own keyboard focus; their native links remain visible pointer targets.
							expect(destination.getAttribute('tabindex')).toBe('-1')
							// A destination group no earlier case of this mount opened starts collapsed.
							expect(isRendered(destination)).toBe(MOUNT.opened.has(section.group))
							expect(
								CAPTURE ||
									section.id !== SECTIONS.at(-1)?.id ||
									getComputedStyle(document.documentElement).scrollBehavior === 'smooth',
							).toBe(true)
							await clickContents(label)
							const heading = requireValue(document.getElementById(`${section.id}-title`))
							referenceVisited.add(section.id)
							MOUNT.opened.add(section.group)
							expect([...readOpenGroups()].sort()).toEqual([...MOUNT.opened].sort())
							expect(document.title).toContain(section.title)
							// The Syntax page names the constants null and undefined of a language, so both words are its content.
							expect(
								section.id === 'syntax'
									? readPage().replaceAll(/\b(?:null|undefined)\b/gu, '')
									: readPage(),
							).not.toMatch(LEAKED_VALUES)
							expect(document.activeElement).toBe(heading)
							expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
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
							// A line of code runs past the edge by custom, so a code block needs no hint.
							const unhinted = scrollers
								.filter((scroller) => !scroller.matches('pre, .syntax-field'))
								.filter((scroller) => {
									// The hint is the paragraph before the scroller, or the last line of the header before it.
									const before = scroller.previousElementSibling
									const hint =
										before?.localName === 'p'
											? before
											: before?.querySelector(':scope > p:last-child')
									return hint === null || hint === undefined || !isRendered(hint)
								})
								.map((scroller) => scroller.getAttribute('aria-labelledby'))
							expect(unhinted).toEqual([])
							placed.add(section.id)
							// The pointer parks first, so no hovered specimen paints its hover state into the capture.
							await parkPointer()
							await placeShowcaseCapture(PORTFOLIO, section.id, CAPTURE, region)
							// A section with an On this page strip lands the figure its first link names.
							const strip = page
								.getByRole('region', { name: section.title, exact: true })
								.getByRole('navigation', { name: 'On this page', exact: true })
							for (const link of strip.getByRole('link').elements().slice(0, 1)) {
								const href = requireValue(link.getAttribute('href'))
								await strip.getByRole('link').first().click()
								await waitForCondition(
									`the ${section.title} strip lands its first figure`,
									() => location.hash === href,
								)
								assert.equal(location.hash, href)
							}
							proven.add('Journey')
						},
					)
				}
			},
		)
	}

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
						![...collectNames(CLASS_NAMES.veneer.modifiers), ...SUMMONED_CLASS_NAMES].includes(
							token,
						) &&
						!census.has(token),
				),
				[],
				'Complete reference nonmodifier census',
			)
			const definedTags = buildCaptureTags(RULES.owners.filter((owner) => !STOPPED.includes(owner)))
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
			for (const declaredState of new Set([...STATES, ...declarations.map(({ state }) => state)])) {
				expect(
					declarations.filter((entry) => entry.state === declaredState).map(({ name }) => name),
					`${declaredState}: declaring cases`,
				).toHaveLength(1)
				expect(definedTags).toContain(`owner:${resolveCapturePart(GROUPS, declaredState)}`)
			}
			expect(declarations.map(({ state }) => state).sort(), 'Primary declarations').toEqual(
				[...STATES].sort(),
			)
			for (const expectedTable of [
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
						'showcase refusals keeps every shipped disabled engine route unchanged after activation',
					contains: '',
					names: JOURNEY_PLACEMENTS.shared
						.filter((variant) => variant === VARIANT)
						.map(
							() =>
								'showcase refusals keeps every shipped disabled engine route unchanged after activation',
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
			const expectedStates = complete ? STATES : ranStates
			const emittedStates = expectedStates.filter(
				(state) => SELECTION?.state === undefined || state === SELECTION.state,
			)
			await buildJourney(OWN, false)
			const files = expandCaptures(STATES, VARIANTS, SCOPE)
			expect([...PORTFOLIO.files].sort()).toEqual([...files].sort())
			expect(new Set(files).size).toBe(files.length)
			expect(files.length).toBe(STATES.length * VARIANTS.length)
			expect(placed).toEqual(new Set(expectedStates))
			expect(new Set(PORTFOLIO.placements)).toEqual(
				new Set(
					CAPTURE
						? expectedStates.filter(
								(state) => SELECTION?.state === undefined || state === SELECTION.state,
							)
						: [],
				),
			)
			const missingInvalid = new Set(STATES)
			missingInvalid.delete('settings-invalid')
			expect(missingInvalid).not.toEqual(new Set(STATES))
			const missingEmpty = new Set(STATES)
			missingEmpty.delete('prices-empty')
			expect(missingEmpty).not.toEqual(new Set(STATES))
			const written = PORTFOLIO.paths.map((path) => readCaptureName(path, DIRECTORY))
			expect(new Set(written).size).toBe(written.length)
			expect([...written].sort()).toEqual(
				CAPTURE ? [...expandCaptures(emittedStates, [OWN], SCOPE)].sort() : [],
			)
			const frames = await commands.readCaptureFrames()
			assert.deepEqual(CAPTURE ? [] : frames, [], 'Frames written without capture')
			const disk = frames.filter((name) => name.endsWith(`--${VARIANT}.png`))
			const full = expandCaptures(STATES, [OWN], SCOPE)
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
						states: STATES,
						variant: VARIANT,
						directory: 'tmp/captures/states',
						scoped: true,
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

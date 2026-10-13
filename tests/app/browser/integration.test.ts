import {
	STATECHART_ATTRIBUTES,
	requireValue,
	waitForCondition,
	waitForEvent,
	waitForText,
} from '@orkestrel/test'
import {
	removeDatabase,
	CANVAS_COLOR,
	MEDIA_STAGE,
	readBackdrop,
	releaseMedia,
	buildCensus,
	buildContrast,
	buildEscapes,
	clickAccessible,
	clickAccessibleWithin,
	chooseAccessible,
	fillAccessible,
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
	readRows,
	readRole,
	readRootToken,
	readToken,
	readStates,
	readStyle,
	readValue,
	resolveAccessible,
	resolveFileInput,
	resolveAccessibleWithin,
	resolveRendered,
	traverseAccessible,
	traverseAccessibleWithin,
	typeAccessible,
	waitForFrame,
	waitForAnimations,
	waitForState,
} from '@orkestrel/test/browser'
import { UNDECLARED_CLASS_NAMES, createVeneer } from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { cdp, commands, page, userEvent } from 'vitest/browser'
import { afterAll, afterEach, assert, beforeAll, describe, expect, inject, it } from 'vitest'
import {
	PACK_STORAGE,
	PREFERENCES_DATABASE,
	SECTIONS,
	THEMES,
	TITLE,
} from '../../../app/browser/constants.js'
import { collectNames } from '../../../app/browser/helpers.js'
import { ICONS } from '../../../app/browser/templates.js'
import { Preferences } from '../../../app/browser/Preferences.js'
import {
	BODY_BACKGROUNDS,
	BOARD_INPUTS,
	DOCUMENT_WIDTHS,
	PACK_BACKGROUNDS,
	PACK_LABEL,
	PACK_SCENARIOS,
	PANE_TERMS,
	applyPack,
	applyTheme,
	collectTextSubjects,
	readPack,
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
	DISABLED_SPECIMENS,
	DISPATCH_ORDERS,
	readDisabledSpecimen,
	observeShowcaseStability,
	settleShowcaseScroll,
	collectFrozenShowcase,
	readFrozenShowcase,
	executeShowcaseHarness,
	JOURNEY_PLACEMENTS,
	FROZEN_CONTROLS,
	LEAKED_VALUES,
	REFUSED_CONTROLS,
	THEME_LABELS,
	THEME_SCENARIOS,
	buildJourney,
	buildShowcase,
	buildComponent,
	collectContrastSubjects,
	enterShowcaseRegion,
	readReferenceIsolation,
	REFERENCE_PROPERTIES,
	openContents,
	clickContents,
	clickDialogControl,
	clickNavigationControl,
	collectOverlays,
	countDialogs,
	destroyShowcase,
	parseTheme,
	readTheme,
	traverseFocus,
	waitForPaint,
	isCDPSender,
	sendTouch,
	sendPen,
	releaseNativeDrag,
	releaseTouch,
	readCDPField,
	holdPreferenceFixture,
	openPreferenceFixture,
	writePreferenceFixture,
} from '../../setupBrowser.js'
import { DRAG_EDGES, readSortMark } from '../../setupStyles.js'

const VARIANT = inject('variant')
const VARIANTS = inject('variants')
const CAPTURE = inject('capture')
const OWN = requireValue(VARIANTS.find(({ name }) => name === VARIANT))
const THEME = requireValue(parseTheme(VARIANT))
// The ten destinations the One Half journey reads, in visiting order. Each names the banner area
// whose link reaches it at 992 and wider, and the capture state its reading earns.
const PACK_SCREENS: ReadonlyArray<{
	readonly id: string
	readonly title: string
	readonly area: 'Overview' | 'Examples' | 'Pages' | 'Reference'
	readonly state: string
}> = Object.freeze([
	{ id: 'overview', title: 'Overview', area: 'Overview', state: 'one-half-arrival' },
	{ id: 'buttons', title: 'Buttons', area: 'Reference', state: 'one-half-buttons' },
	{ id: 'tables', title: 'Tables', area: 'Reference', state: 'one-half-tables' },
	{
		id: 'checks-radios',
		title: 'Checks and radios',
		area: 'Reference',
		state: 'one-half-checks-radios',
	},
	{ id: 'validation', title: 'Validation', area: 'Reference', state: 'one-half-validation' },
	{ id: 'navs-tabs', title: 'Navs and tabs', area: 'Reference', state: 'one-half-navs-tabs' },
	{ id: 'list-group', title: 'List group', area: 'Reference', state: 'one-half-list-group' },
	{ id: 'board', title: 'Board', area: 'Examples', state: 'one-half-board' },
	{ id: 'dispatch', title: 'Dispatch', area: 'Pages', state: 'one-half-dispatch' },
	{ id: 'settings', title: 'Settings', area: 'Examples', state: 'one-half-settings' },
])
const STATES: readonly string[] = Object.freeze([
	'arrival',
	'overview-descendant',
	'modal-descendant',
	'editor-descendant',
	'contents-drawer',
	'contents-index',
	'board',
	'settings-invalid',
	'settings',
	'records-empty',
	'records',
	'settings-pending',
	'settings-canceled',
	'settings-conflict',
	'settings-reloaded',
	'settings-error',
	'settings-retried',
	'settings-recovery',
	'settings-recovered',
	...SECTIONS.map(({ id }) => id),
	'reference-composition',
	'board-screen',
	'board-selection',
	'board-group-moved',
	'workspace-clean',
	'workspace-dirty',
	'workspace-search-empty',
	'workspace-rename-collision',
	'workspace-remove-confirmation',
	'workspace-empty',
	'workspace-recovered',
	'files-pane-result',
	'card-editor-screen',
	'settings-screen',
	'records-screen',
	'records-selected',
	'records-reviewed',
	'records-undo',
	'records-details',
	'files-empty',
	'files-selected',
	'files-rejected',
	'files-collapsed',
	'files-restored',
	'utility-screen',
	'native-screen',
	'overlay-screen',
	...PACK_SCREENS.map(({ state }) => state),
])
const PORTFOLIO = createPortfolio({
	states: STATES,
	variants: VARIANTS,
	variant: VARIANT,
	directory: inject('directory'),
	enabled: CAPTURE,
})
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

// Reaches one pack destination through the navigation a person sees at the variant's width: the
// Contents drawer below 992, and from 992 the banner's area link, then the Examples pill or the
// reference rail the area shows. Resolves once the document title names the destination.
async function visitPackScreen(screen: (typeof PACK_SCREENS)[number]): Promise<void> {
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

// Names a text subject by its tag, classes, and leading text, with the colors it resolved and the
// ratio they read, so a failing reading names the element a person would point at.
function describeSubject(element: Element, ratio: number): string {
	const classes = (element.getAttribute('class') ?? '').trim().replaceAll(/\s+/g, '.')
	const text = (element.textContent ?? '').trim().replaceAll(/\s+/g, ' ').slice(0, 40)
	return `${element.localName}${classes === '' ? '' : `.${classes}`} "${text}" ${readStyle(element, 'color')} on ${readBackdrop(element, CANVAS_COLOR).join(',')} reads ${ratio.toFixed(2)}`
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
		// The pack is remembered apart from the color mode, so a case that ends under One Half would
		// otherwise open every later case under it.
		localStorage.removeItem(PACK_STORAGE)
		await parkShowcasePointer()
	}
})

describe('showcase journeys', () => {
	it('moves a noncontiguous Board selection in stable order through commands and Alt keys', async () => {
		await buildJourney(OWN, CAPTURE)
		await clickContents('Board')
		expect(readPerception('Plan a release')).toContain('No cards selected.')
		expect(readRefusal('button', 'Clear selection')).toBe(
			'Interactive target "Clear selection" is not visible and focus-reachable',
		)
		await traverseAccessible('Select Review navigation labels')
		await pressKeys(' ')
		await waitForState('checkbox', 'Select Review navigation labels', 'checked')
		expect(readStates(resolveRendered('checkbox', 'Select Walk the keyboard flow'))).not.toContain(
			'checked',
		)
		expect(readPerception('Plan a release')).toContain('1 card selected in Planned.')
		await clickAccessible('checkbox', 'Select Test preference recovery')
		await waitForState('checkbox', 'Select Review navigation labels', 'checked', { absent: true })
		expect(readPerception('Plan a release')).toContain('1 card selected in In progress.')
		await clickAccessible('button', 'Clear selection')
		await waitForState('checkbox', 'Select Test preference recovery', 'checked', { absent: true })
		expect(readPerception('Plan a release')).toContain('No cards selected.')
		await clickAccessible('button', 'Add card')
		await waitForCondition(
			'add card editor opens',
			() =>
				countDialogs('Add card') === 1 &&
				document.activeElement !== null &&
				readName(document.activeElement) === 'Card title' &&
				isReachable(document.activeElement),
			COMPONENT_WAIT,
		)
		await typeAccessible('Card title', 'Verify grouped movement')
		await clickDialogControl('Add card', 'Save card')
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
		await PORTFOLIO.place('board-selection')
		placed.add('board-selection')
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
		expect(document.activeElement).toBe(
			resolveRendered('button', 'Next stage Verify grouped movement'),
		)
		await traverseAccessible('Move Verify grouped movement')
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
		expect(document.activeElement).toBe(resolveRendered('button', 'Move Verify grouped movement'))
		expect(readPerception('Plan a release')).toContain('2 cards selected in Complete.')
		await PORTFOLIO.place('board-group-moved')
		placed.add('board-group-moved')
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
	}, 120_000)

	it.each(BOARD_INPUTS)(
		'moves a selected Board group to an empty stage through trusted %s input',
		async (input) => {
			await buildJourney(OWN, false)
			await clickContents('Board')
			await clickAccessible('checkbox', 'Select Review navigation labels')
			await clickAccessible('checkbox', 'Select Walk the keyboard flow')
			const session: unknown = cdp()
			if (!isCDPSender(session)) throw new Error('Missing CDP sender')
			try {
				await page.viewport(1280, 800)
				await waitForPaint()
				await traverseAccessible('Move Walk the keyboard flow')
				const grip = resolveAccessible('button', 'Move Walk the keyboard flow')
				const destination = page.getByRole('list', { name: 'Complete', exact: true }).element()
				const handle = grip.getBoundingClientRect()
				const target = destination.getBoundingClientRect()
				if (input === 'mouse')
					await userEvent.dragAndDrop(grip, destination, {
						targetPosition: { x: target.width / 2, y: target.height / 2 },
					})
				else {
					if (input === 'touch') {
						await session.send('Emulation.setTouchEmulationEnabled', {
							enabled: true,
							maxTouchPoints: 1,
						})
						await sendTouch(session, 'touchStart', grip, {
							x: handle.width / 2,
							y: handle.height / 2,
						})
					} else
						await sendPen(session, 'mousePressed', grip, {
							x: handle.width / 2,
							y: handle.height / 2,
						})
					for (const fraction of [0.25, 0.5, 0.75, 1]) {
						const point = {
							x:
								handle.width / 2 +
								(target.left + target.width / 2 - handle.left - handle.width / 2) * fraction,
							y:
								handle.height / 2 +
								(target.top + target.height / 2 - handle.top - handle.height / 2) * fraction,
						}
						if (input === 'touch') await sendTouch(session, 'touchMove', grip, point)
						else await sendPen(session, 'mouseMoved', grip, point)
					}
					if (input === 'touch') await sendTouch(session, 'touchEnd')
					else
						await sendPen(session, 'mouseReleased', destination, {
							x: target.width / 2,
							y: target.height / 2,
						})
				}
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
					resolveRendered('button', 'Move Walk the keyboard flow'),
				)
				JOURNAL.record(
					'move',
					`Board trusted ${input}`,
					`${innerWidth}x${innerHeight}: ${readPerception('Board status')}`,
				)
			} finally {
				if (input === 'touch') await releaseTouch(session)
				else await releaseNativeDrag(session)
				await page.viewport(OWN.width, OWN.height)
			}
		},
		120_000,
	)

	it('edits Workspace saved text repeatedly and recovers dirty drafts through Save and Discard', async () => {
		await buildJourney(OWN, CAPTURE)
		await clickNavigationControl('Examples', 'Workspace', 'link')
		await waitForText('Workspace example arrival', () => document.title, `Workspace · ${TITLE}`, {
			exact: true,
		})
		expect(location.hash).toBe('#workspace')
		expect(readPerception('Write session documents')).toContain(
			'Documents live in this page session. Closing the page clears them.',
		)
		expect(readPerception('Workspace status')).toBe('No unsaved changes.')
		await traverseAccessible('Find in saved text')
		await traverseAccessible('Document text')
		expect(readValue('textbox', 'Document text')).toBe(
			'Release notes\nReview navigation labels and keyboard focus before the release.\nSave the release notes after the review.',
		)
		await PORTFOLIO.place('workspace-clean')
		placed.add('workspace-clean')
		await typeAccessible(
			'Document text',
			'Acknowledged release\nRepeated text and repeated text.\nLiteral [release].',
		)
		await waitForText(
			'dirty document recovery',
			() => readPerception('Workspace status'),
			'Unsaved changes. Save changes or Discard changes before choosing, creating, renaming, or removing another document.',
			{ exact: true },
		)
		for (const name of [
			'accessibility-checklist.txt',
			'handoff.txt',
			'New document',
			'Rename document',
			'Remove document',
		])
			expect(readRefusal('button', name)).toBe(
				`Interactive target "${name}" is not visible and focus-reachable`,
			)
		expect(readRefusal('button', 'Save changes')).toBeUndefined()
		expect(readRefusal('button', 'Discard changes')).toBeUndefined()
		await PORTFOLIO.place('workspace-dirty')
		placed.add('workspace-dirty')
		JOURNAL.record(
			'observe',
			'Workspace dirty tree and focus',
			`${describeTree(page.getByRole('region', { name: 'Write session documents', exact: true }).element())}\n${describeFocus(page.getByRole('region', { name: 'Write session documents', exact: true }).element())}`,
		)
		await clickContents('Board')
		await clickContents('Workspace')
		expect(readValue('textbox', 'Document text')).toBe(
			'Acknowledged release\nRepeated text and repeated text.\nLiteral [release].',
		)
		await traverseAccessibleWithin('Write session documents', 'button', 'Save changes')
		await pressKeys('{Enter}')
		await waitForText(
			'session text saved',
			() => readPerception('Workspace status'),
			'Changes saved for this page session.',
			{ exact: true },
		)
		expect(readRefusal('button', 'Discard changes')).toBe(
			'Interactive target "Discard changes" is not visible and focus-reachable',
		)
		await typeAccessible('Document text', 'Second acknowledged baseline')
		await clickAccessibleWithin('Write session documents', 'button', 'Save changes')
		await waitForText(
			'repeated save acknowledged',
			() => readPerception('Workspace status'),
			'Changes saved for this page session.',
			{ exact: true },
		)
		await typeAccessible('Document text', 'Discard this later draft')
		await clickAccessibleWithin('Write session documents', 'button', 'Discard changes')
		expect(readValue('textbox', 'Document text')).toBe('Second acknowledged baseline')
		expect(readPerception('Workspace status')).toBe('Changes discarded.')
		await typeAccessible('Document text', '')
		await clickAccessibleWithin('Write session documents', 'button', 'Save changes')
		await waitForText(
			'empty save acknowledged',
			() => readPerception('Workspace status'),
			'Changes saved for this page session.',
			{ exact: true },
		)
		await typeAccessible('Document text', 'Discard to empty')
		await clickAccessibleWithin('Write session documents', 'button', 'Discard changes')
		expect(readValue('textbox', 'Document text')).toBe('')
		await clickAccessible('button', 'handoff.txt')
		await clickAccessible('button', 'release-notes.txt')
		expect(readValue('textbox', 'Document text')).toBe('')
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
	}, 120_000)

	it('finds literal saved Workspace text once per document while retaining a filtered editor', async () => {
		await buildJourney(OWN, CAPTURE)
		await clickContents('Workspace')
		await typeAccessible('Find in saved text', 'KEYBOARD FOCUS')
		expect(readPerception('Document search results')).toBe('2 documents match saved text')
		expect(
			page
				.getByRole('navigation', { name: 'Documents', exact: true })
				.getByRole('button')
				.elements()
				.map(readName),
		).toEqual(['release-notes.txt', 'accessibility-checklist.txt'])
		await typeAccessible('Document text', 'Draft-only token')
		await typeAccessible('Find in saved text', 'Draft-only token')
		expect(readPerception('Document search results')).toBe(
			'No saved text matches. Clear your search to see all documents.',
		)
		expect(readValue('textbox', 'Document text')).toBe('Draft-only token')
		await PORTFOLIO.place('workspace-search-empty')
		placed.add('workspace-search-empty')
		JOURNAL.record(
			'observe',
			'Workspace saved-text no-results',
			`${describeTree(page.getByRole('region', { name: 'Write session documents', exact: true }).element())}\n${describeFocus(page.getByRole('region', { name: 'Write session documents', exact: true }).element())}`,
		)
		await clickAccessible('button', 'Clear saved-text search')
		expect(readValue('searchbox', 'Find in saved text')).toBe('')
		expect(readPerception('Document search results')).toBe('3 saved documents')
		await typeAccessible('Document text', 'Literal [release]\nLiteral [release]\nOther saved line')
		await clickAccessibleWithin('Write session documents', 'button', 'Save changes')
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
				.getByRole('navigation', { name: 'Documents', exact: true })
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
				.getByRole('navigation', { name: 'Documents', exact: true })
				.getByRole('button')
				.elements()
				.map(readName),
		).toEqual(['handoff.txt'])
		expect(readValue('textbox', 'Document text')).toBe(
			'Literal [release]\nLiteral [release]\nOther saved line',
		)
		await clickAccessible('button', 'Clear saved-text search')
		expect(readStates(resolveRendered('button', 'release-notes.txt'))).toContain('current')
		JOURNAL.record(
			'search',
			'Workspace saved literal text',
			readPerception('Document search results'),
		)
	}, 120_000)

	it('creates and renames Workspace documents without clobbering a collision', async () => {
		await buildJourney(OWN, CAPTURE)
		await clickContents('Workspace')
		await clickAccessible('button', 'New document')
		await waitForCondition(
			'new document naming dialog opens',
			() =>
				countDialogs('New document') === 1 &&
				document.activeElement !== null &&
				readName(document.activeElement) === 'Document name' &&
				isReachable(document.activeElement),
			COMPONENT_WAIT,
		)
		expect(readValue('textbox', 'Document name')).toBe('untitled-1.txt')
		await typeAccessible('Document name', '  accepted-name.txt  ')
		await clickDialogControl('New document', 'Create document')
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
		expect(readValue('textbox', 'Document text')).toBe('')
		expect(document.activeElement).toBe(resolveRendered('textbox', 'Document text'))
		await typeAccessible('Document text', 'Created text survives a name collision')
		await clickAccessibleWithin('Write session documents', 'button', 'Save changes')
		await waitForText(
			'created saved text acknowledged',
			() => readPerception('Workspace status'),
			'Changes saved for this page session.',
			{ exact: true },
		)
		await clickAccessible('button', 'Rename document')
		await waitForCondition(
			'rename naming dialog opens',
			() =>
				countDialogs('Rename document') === 1 &&
				document.activeElement !== null &&
				readName(document.activeElement) === 'Document name' &&
				isReachable(document.activeElement),
			COMPONENT_WAIT,
		)
		await typeAccessible('Document name', 'handoff.txt')
		await clickDialogControl('Rename document', 'Rename document')
		expect(
			page
				.getByRole('navigation', { name: 'Documents', exact: true })
				.getByRole('button', { name: 'accepted-name.txt', exact: true })
				.elements(),
		).toHaveLength(1)
		expect(
			page
				.getByRole('navigation', { name: 'Documents', exact: true })
				.getByRole('button', { name: 'handoff.txt', exact: true })
				.elements(),
		).toHaveLength(1)
		await waitForText(
			'rename collision is refused',
			() => readPerception('Rename document'),
			'A document with this name already exists. Choose another name.',
		)
		expect(readValue('textbox', 'Document name')).toBe('handoff.txt')
		expect(document.activeElement).toBe(resolveRendered('textbox', 'Document name'))
		await PORTFOLIO.place('workspace-rename-collision')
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
				readName(document.activeElement) === 'Rename document' &&
				isReachable(document.activeElement),
			COMPONENT_WAIT,
		)
		expect(readValue('textbox', 'Document text')).toBe('Created text survives a name collision')
		await clickAccessible('button', 'handoff.txt')
		expect(readValue('textbox', 'Document text')).toBe(
			'Handoff\nShare the release notes with the next reviewer.\nConfirm that saved documents are ready for the handoff.',
		)
		await clickAccessible('button', 'accepted-name.txt')
		expect(readValue('textbox', 'Document text')).toBe('Created text survives a name collision')
		await clickAccessible('button', 'Rename document')
		await waitForCondition(
			'successful rename dialog opens',
			() =>
				countDialogs('Rename document') === 1 &&
				document.activeElement !== null &&
				readName(document.activeElement) === 'Document name' &&
				isReachable(document.activeElement),
			COMPONENT_WAIT,
		)
		await typeAccessible('Document name', '  renamed-name.txt  ')
		await clickDialogControl('Rename document', 'Rename document')
		await waitForCondition(
			'rename dialog closes',
			() =>
				countDialogs() === 0 &&
				document.activeElement !== null &&
				readName(document.activeElement) === 'Rename document' &&
				isReachable(document.activeElement),
			COMPONENT_WAIT,
		)
		expect(readPerception('Workspace status')).toBe('Document renamed to renamed-name.txt.')
		expect(readRefusal('button', 'accepted-name.txt')).toBe(
			'No interactive element has the accessible name "accepted-name.txt"',
		)
		expect(readStates(resolveRendered('button', 'renamed-name.txt'))).toContain('current')
		expect(readValue('textbox', 'Document text')).toBe('Created text survives a name collision')
		JOURNAL.record('rename', 'Workspace collision and success', readPerception('Workspace status'))
	}, 120_000)

	it('confirms Workspace saved-text removal and recovers an empty session through New document', async () => {
		await buildJourney(OWN, CAPTURE)
		await clickContents('Workspace')
		await clickAccessible('button', 'Remove document')
		await waitForCondition(
			'remove confirmation opens',
			() =>
				countDialogs('Remove document') === 1 &&
				document.activeElement !== null &&
				readName(document.activeElement) === 'Cancel' &&
				isReachable(document.activeElement),
			COMPONENT_WAIT,
		)
		expect(readPerception('Remove document')).toContain(
			'Remove release-notes.txt? Its saved text will be removed from this page session. This cannot be undone.',
		)
		expect(readFocus()).toBe('Cancel')
		await PORTFOLIO.place('workspace-remove-confirmation')
		placed.add('workspace-remove-confirmation')
		JOURNAL.record(
			'observe',
			'Workspace removal confirmation tree and focus',
			`${describeTree(page.getByRole('dialog', { name: 'Remove document', exact: true }).element())}\n${describeFocus(page.getByRole('dialog', { name: 'Remove document', exact: true }).element())}`,
		)
		await clickDialogControl('Remove document', 'Cancel')
		await waitForCondition(
			'removal canceled',
			() =>
				countDialogs() === 0 &&
				document.activeElement !== null &&
				readName(document.activeElement) === 'Remove document' &&
				isReachable(document.activeElement),
			COMPONENT_WAIT,
		)
		expect(readStates(resolveRendered('button', 'release-notes.txt'))).toContain('current')
		for (const name of ['release-notes.txt', 'accessibility-checklist.txt', 'handoff.txt']) {
			await clickAccessible('button', 'Remove document')
			await waitForCondition(
				'removal dialog opens',
				() =>
					countDialogs('Remove document') === 1 &&
					document.activeElement !== null &&
					readName(document.activeElement) === 'Cancel' &&
					isReachable(document.activeElement),
				COMPONENT_WAIT,
			)
			expect(readPerception('Remove document')).toContain(`Remove ${name}?`)
			await clickDialogControl('Remove document', 'Remove document')
			const destination =
				name === 'release-notes.txt'
					? 'accessibility-checklist.txt'
					: name === 'accessibility-checklist.txt'
						? 'handoff.txt'
						: 'New document'
			try {
				await waitForCondition(
					'confirmed removal closes and restores focus',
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
					dialogs: countDialogs(),
					overlays: collectOverlays().map((overlay) => overlay.outerHTML),
					overflow: readStyle(document.body, 'overflow'),
				})
				throw cause
			}
			expect(readRefusal('button', name)).toBe(
				`No interactive element has the accessible name "${name}"`,
			)
			expect(readPerception('Workspace status')).toBe(`${name} removed.`)
			expect(readName(requireValue(document.activeElement))).toBe(destination)
			await pressKeys('{Tab}')
			expect(document.activeElement).not.toBe(document.body)
		}
		expect(readPerception('Write session documents')).toContain(
			'No documents yet. Choose New document to start writing.',
		)
		expect(readPerception('Document search results')).toBe('0 saved documents')
		expect(readRefusal('textbox', 'Document text')).toBe(
			'Interactive target "Document text" is not visible and focus-reachable',
		)
		await PORTFOLIO.place('workspace-empty')
		placed.add('workspace-empty')
		JOURNAL.record(
			'observe',
			'Workspace empty tree and focus',
			`${describeTree(page.getByRole('region', { name: 'Write session documents', exact: true }).element())}\n${describeFocus(page.getByRole('region', { name: 'Write session documents', exact: true }).element())}`,
		)
		await traverseAccessible('New document')
		await pressKeys('{Enter}')
		await waitForCondition(
			'empty recovery dialog opens',
			() =>
				countDialogs('New document') === 1 &&
				document.activeElement !== null &&
				readName(document.activeElement) === 'Document name' &&
				isReachable(document.activeElement),
			COMPONENT_WAIT,
		)
		await clickDialogControl('New document', 'Create document')
		await waitForCondition(
			'empty recovery dialog closes',
			() =>
				countDialogs() === 0 &&
				document.activeElement !== null &&
				readName(document.activeElement) === 'Document text' &&
				isReachable(document.activeElement),
			COMPONENT_WAIT,
		)
		expect(readValue('textbox', 'Document text')).toBe('')
		await typeAccessible('Document text', 'Recovered workspace text')
		await clickAccessibleWithin('Write session documents', 'button', 'Save changes')
		await waitForText(
			'empty recovery saved',
			() => readPerception('Workspace status'),
			'Changes saved for this page session.',
			{ exact: true },
		)
		await PORTFOLIO.place('workspace-recovered')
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
	}, 120_000)

	it('keeps Workspace long names, text, actions, and Board selection usable at wide and narrow widths', async () => {
		await buildJourney(OWN, false)
		await clickContents('Workspace')
		const name = `${'release-review-'.repeat(10)}notes.txt`
		await clickAccessible('button', 'New document')
		await waitForCondition(
			'long-name dialog opens',
			() =>
				countDialogs('New document') === 1 &&
				document.activeElement !== null &&
				readName(document.activeElement) === 'Document name' &&
				isReachable(document.activeElement),
			COMPONENT_WAIT,
		)
		await fillAccessible('Document name', name)
		await clickDialogControl('New document', 'Create document')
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
		await clickAccessibleWithin('Write session documents', 'button', 'Save changes')
		await waitForText(
			'long text saved',
			() => readPerception('Workspace status'),
			'Changes saved for this page session.',
			{ exact: true },
		)
		try {
			for (const width of DOCUMENT_WIDTHS) {
				await page.viewport(width, OWN.height)
				await waitForPaint()
				const workspace = page
					.getByRole('region', { name: 'Write session documents', exact: true })
					.element()
				const navigation = page
					.getByRole('navigation', { name: 'Documents', exact: true })
					.element()
				const text = resolveRendered('textbox', 'Document text')
				const heading = page.getByRole('heading', { name, exact: true }).element()
				expect(workspace.scrollWidth).toBeLessThanOrEqual(workspace.clientWidth + 1)
				expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth + 1)
				expect(navigation.scrollWidth).toBeLessThanOrEqual(navigation.clientWidth + 1)
				expect(heading.scrollWidth).toBeLessThanOrEqual(heading.clientWidth + 1)
				expect(Number.parseFloat(readStyle(text, 'font-size'))).toBeGreaterThanOrEqual(16)
				expect(
					width < 992
						? navigation.getBoundingClientRect().bottom <= heading.getBoundingClientRect().top
						: navigation.getBoundingClientRect().right < heading.getBoundingClientRect().left,
				).toBe(true)
				await traverseAccessibleWithin('Write session documents', 'button', 'Expand editor')
				await pressKeys('{Enter}')
				await waitForState('button', 'Reduce editor', 'expanded')
				expect(resolveRendered('textbox', 'Document text').getAttribute('rows')).toBe('28')
				await clickAccessible('button', 'Reduce editor')
				await waitForState('button', 'Expand editor', 'collapsed')
				for (const action of [
					'New document',
					'Rename document',
					'Remove document',
					'Save changes',
				]) {
					await traverseAccessibleWithin('Write session documents', 'button', action)
					const button = resolveRendered('button', action)
					expect(isReachable(button)).toBe(true)
					expect(button.getBoundingClientRect().left).toBeGreaterThanOrEqual(-1)
					expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(innerWidth + 1)
				}
				const contrast = buildContrast(4.5)
				workspace.append(contrast.root)
				try {
					const subjects = [
						heading,
						text,
						...page
							.getByRole('navigation', { name: 'Documents', exact: true })
							.getByRole('button')
							.elements(),
						resolveRendered('button', 'New document'),
						resolveRendered('button', 'Rename document'),
						resolveRendered('button', 'Remove document'),
						resolveRendered('button', 'Save changes'),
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
				JOURNAL.record(
					'observe',
					`Workspace ${THEME}-${width} layout`,
					`document=${document.documentElement.scrollWidth}/${innerWidth} navigation=${navigation.clientWidth}/${navigation.scrollWidth} ${describeFocus(workspace)}`,
				)
				await clickContents('Board')
				await clickAccessible('checkbox', 'Select Review navigation labels')
				const board = page.getByRole('region', { name: 'Plan a release', exact: true }).element()
				expect(board.scrollWidth).toBeLessThanOrEqual(board.clientWidth + 1)
				expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth + 1)
				await traverseAccessible('Clear selection')
				const clear = resolveRendered('button', 'Clear selection')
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
				expect(readValue('textbox', 'Document text')).toContain('Final saved line.')
			}
		} finally {
			await page.viewport(OWN.width, OWN.height)
		}
	}, 180_000)

	it('discovers Files adjustable panes through the visible Contents hint', async () => {
		await buildJourney(OWN, CAPTURE)
		for (const term of PANE_TERMS) {
			await openContents()
			await typeAccessible('Find a section', term)
			expect(
				page
					.getByRole('region', { name: 'Contents', exact: true })
					.getByRole('link')
					.elements()
					.filter(isRendered)
					.map(readName),
			).toEqual(['Files Resizable and collapsible panes'])
			if (term === 'panes') {
				await PORTFOLIO.place('files-pane-result')
				placed.add('files-pane-result')
				JOURNAL.record(
					'observe',
					'Files Contents pane result tree and focus',
					`${describeTree(page.getByRole('region', { name: 'Contents', exact: true }).element())}\n${describeFocus(page.getByRole('region', { name: 'Contents', exact: true }).element())}`,
				)
			}
			await clickContents('Files Resizable and collapsible panes')
			expect(document.title).toBe(`Files · ${TITLE}`)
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
			await clickAccessible('button', 'Reset files')
			await openContents()
			await clickAccessibleWithin('Contents', 'button', 'Clear search')
		}
		JOURNAL.record('discover', 'Files visible pane hint', readPerception('Contents'))
	}, 120_000)

	it('Files chooses local attachments through the native pointer picker and resizes the workspace', async () => {
		await buildJourney(OWN, CAPTURE)
		await clickContents('Files Resizable and collapsible panes')
		expect(document.title).toBe(`Files · ${TITLE}`)
		expect(readPerception('Files')).toContain(
			'Choose files, review their details, and resize your workspace.',
		)
		expect(readPerception('Files status')).toBe('No files added.')
		const input = resolveFileInput('Add files')
		expect(input.type).toBe('file')
		expect(input.disabled).toBe(false)
		await PORTFOLIO.place('files-empty')
		placed.add('files-empty')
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
			'Name planning.txt Declared type text/plain Size 4 bytes Last modified',
		)
		await waitForState('button', 'Select planning.txt, file-1', 'pressed=true')
		await PORTFOLIO.place('files-selected')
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
		await PORTFOLIO.place('files-rejected')
		placed.add('files-rejected')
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
		expect(separator.getAttribute('aria-valuenow')).toBe('70')
		expect(readRefusal('button', 'Larger list')).toBe(
			'Interactive target "Larger list" is not visible and focus-reachable',
		)
		await clickAccessible('button', 'Smaller list')
		expect(separator.getAttribute('aria-valuenow')).toBe('65')
		expect(readName(requireValue(document.activeElement))).toBe('Smaller list')
		await clickAccessible('button', 'Larger list')
		expect(separator.getAttribute('aria-valuenow')).toBe('70')
		expect(readName(requireValue(document.activeElement))).toBe('Larger list')
		await pressKeys('{Enter}')
		expect(separator.getAttribute('aria-valuenow')).toBe('70')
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
		expect(readName(requireValue(document.activeElement))).toBe('Larger list')
		await pressKeys('{Enter}')
		expect(separator.getAttribute('aria-valuenow')).toBe('0')
		await PORTFOLIO.place('files-collapsed')
		placed.add('files-collapsed')
		await clickAccessible('button', 'Show list')
		await waitForState('button', 'Hide list', 'expanded')
		expect(separator.getAttribute('aria-valuenow')).toBe('70')
		await traverseAccessibleWithin('Files', 'separator', 'File list size')
		await pressKeys('{Enter}')
		expect(separator.getAttribute('aria-valuenow')).toBe('0')
		await pressKeys('{Enter}')
		expect(separator.getAttribute('aria-valuenow')).toBe('70')
		await PORTFOLIO.place('files-restored')
		placed.add('files-restored')
		const screen = page.getByRole('region', { name: 'Files', exact: true }).element()
		const panes = requireValue(separator.parentElement)
		const content = page.getByRole('region', { name: 'File details', exact: true }).element()
		expect(readStyle(panes, 'flex-direction')).toBe(OWN.width < 768 ? 'column' : 'row')
		expect(readStyle(content, 'overflow')).toBe('auto')
		expect(readStyle(content, 'padding-top')).toBe('16px')
		expect(screen.scrollWidth).toBeLessThanOrEqual(screen.clientWidth)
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
		const files = expandCaptures(
			[
				'files-pane-result',
				'files-empty',
				'files-selected',
				'files-rejected',
				'files-collapsed',
				'files-restored',
			],
			[OWN],
		)
		expect(
			PORTFOLIO.files.filter(
				(name) => name.startsWith('files-') && name.endsWith(`--${VARIANT}.png`),
			),
		).toEqual(files)
		if (CAPTURE)
			assert.deepEqual(
				(await commands.showcaseFiles()).filter(
					(name) => name.startsWith('files-') && name.endsWith(`--${VARIANT}.png`),
				),
				[...files].sort(),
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
	}, 120_000)

	it.each(JOURNEY_PLACEMENTS.shared.filter((variant) => variant === VARIANT))(
		'Files keeps long names and native controls readable at 320',
		async () => {
			await buildJourney(OWN, false)
			try {
				await page.viewport(320, 844)
				await clickContents('Files Resizable and collapsible panes')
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
				expect(screen.scrollWidth).toBeLessThanOrEqual(screen.clientWidth)
				expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320)
				for (const region of ['File list', 'File details']) {
					const content = page.getByRole('region', { name: region, exact: true }).element()
					expect(content.scrollWidth).toBeLessThanOrEqual(content.clientWidth)
					expect(readPerception(region)).toContain(name)
				}
				const portfolio = createPortfolio({
					states: ['files-reading'],
					variants: [{ name: `${THEME}-320`, width: 320, height: 844 }],
					variant: `${THEME}-320`,
					directory: '../../../tmp/captures/files-focused',
					enabled: CAPTURE,
				})
				const focused = new Set<string>()
				await portfolio.place('files-reading')
				focused.add('files-reading')
				expect(focused).toEqual(new Set(['files-reading']))
				expect(portfolio.files).toEqual([`files-reading--${THEME}-320.png`])
				expect(portfolio.paths).toHaveLength(CAPTURE ? 1 : 0)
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
				const clippedRemove = resolveRendered('button', `Remove ${name}, file-1`)
				expect(clippedRemove.getBoundingClientRect().bottom).toBeGreaterThan(innerHeight)
				await traverseAccessibleWithin('Files', 'button', `Remove ${name}, file-1`)
				const remove = resolveRendered('button', `Remove ${name}, file-1`)
				await waitForCondition('Files 320 Remove reaches viewport and list scroller', () => {
					const bounds = remove.getBoundingClientRect()
					const frame = list.getBoundingClientRect()
					return (
						bounds.top >= Math.max(0, frame.top) &&
						bounds.bottom <= Math.min(innerHeight, frame.bottom)
					)
				})
				expect(document.activeElement).toBe(remove)
				expect(list.scrollTop).toBeGreaterThan(0)
				await pressKeys('{Tab}')
				expect(readName(requireValue(document.activeElement))).toBe('File list size')
				await pressKeys('{Tab}')
				const details = page.getByRole('region', { name: 'File details', exact: true }).element()
				expect(document.activeElement).toBe(details)
				await pressKeys('{End}')
				const modified = page
					.getByRole('definition')
					.elements()
					.find((node) => node.previousElementSibling?.textContent === 'Last modified')
				const value = requireValue(modified)
				await waitForCondition(
					'Files 320 Last modified reaches viewport and details scroller',
					() => {
						const bounds = value.getBoundingClientRect()
						const frame = details.getBoundingClientRect()
						return (
							bounds.top >= Math.max(0, frame.top) &&
							bounds.bottom <= Math.min(innerHeight, frame.bottom)
						)
					},
				)
				expect(details.scrollTop).toBeGreaterThan(0)
			} finally {
				await page.viewport(OWN.width, OWN.height)
			}
		},
		60_000,
	)

	it('Files uses the native keyboard chooser, retains its session across navigation, and releases it on destruction', async () => {
		await buildJourney(OWN, false)
		await clickContents('Files Resizable and collapsible panes')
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
		expect(readRefusal('button', 'Reset files')).toBe(
			'Interactive target "Reset files" is not visible and focus-reachable',
		)
		await clickContents('Files Resizable and collapsible panes')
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
		await chooseAccessible('Add files', [{ name: 'overflow.txt', mime: 'text/plain', bytes: [68] }])
		await waitForText(
			'Files held-list veto',
			() => readPerception('Files status'),
			'No files added. Hold up to 10 files on this page. Remove files or reset to make room.',
			{ exact: true },
		)
		expect(readPerception('File list')).toContain('10 files')
		await clickAccessible('button', 'Hide list')
		await clickAccessible('button', 'Reset files')
		await waitForText(
			'Files clears its local session',
			() => readPerception('Files status'),
			'Files reset. No files added.',
			{ exact: true },
		)
		expect(readName(requireValue(document.activeElement))).toBe('Add files')
		expect(resolveRendered('separator', 'File list size').getAttribute('aria-valuenow')).toBe('45')
		await waitForState('button', 'Hide list', 'expanded')
		expect(readPerception('File list')).toContain('0 files')
		destroyShowcase()
		expect(() => resolveFileInput('Add files')).toThrow(
			'No native file input has the accessible name "Add files"',
		)
		await buildShowcase()
		await clickContents('Files Resizable and collapsible panes')
		expect(readPerception('Files status')).toBe('No files added.')
		expect(readPerception('File list')).toContain('0 files')
		proven.add('Journey')
		proven.add('Refusal')
	}, 120_000)
	it('arrives through native descendant entry with visible focus and closed component ownership', async () => {
		await buildJourney(OWN, CAPTURE)
		for (const id of ['overview-title', 'example-modal', 'board-editor']) {
			destroyShowcase()
			// The initial fragment is the entry fixture, before the real application mounts.
			history.replaceState(null, '', `#${id}`)
			await buildShowcase()
			const owner =
				id === 'overview-title' ? 'overview' : id === 'example-modal' ? 'live-components' : 'board'
			const name =
				id === 'overview-title'
					? 'Bootstrap. Put to work.'
					: id === 'example-modal'
						? 'Live components'
						: 'Plan a release'
			const state =
				id === 'overview-title'
					? 'overview-descendant'
					: id === 'example-modal'
						? 'modal-descendant'
						: 'editor-descendant'
			await waitForCondition(
				'native descendant arrival focuses its visible heading',
				() => document.activeElement?.id === `${owner}-title`,
			)
			const heading = page.getByRole('heading', { name, exact: true }).element()
			expect(document.activeElement).toBe(heading)
			expect(readRole(heading)).toBe('heading')
			expect(readFocus()).toBe(id === 'overview-title' ? 'Bootstrap.\nPut to work.' : name)
			expect(isRendered(heading)).toBe(true)
			expect(location.hash).toBe(`#${id}`)
			expect(document.title).toBe(
				`${id === 'overview-title' ? 'Overview' : id === 'example-modal' ? 'Live components' : 'Board'} · ${TITLE}`,
			)
			expect(document.querySelector(`a[href="#${owner}"][aria-current="location"]`)).not.toBeNull()
			expect(readPerception('Showcase state')).toBe(`${THEME_LABELS[THEME]} color mode`)
			if (id === 'overview-title') {
				assert.include(readPerception('Plan a release'), 'Board ready.')
			} else {
				assert.isFalse(isRendered(requireValue(document.getElementById(id))))
				assert.equal(
					readRefusal('button', id === 'example-modal' ? 'Close dialog' : 'Close card editor'),
					`Interactive target "${id === 'example-modal' ? 'Close dialog' : 'Close card editor'}" is not visible and focus-reachable`,
				)
				assert.deepEqual(collectOverlays(), [])
			}
			await settleShowcaseScroll()
			expect(heading.getBoundingClientRect().top).toBeGreaterThanOrEqual(
				page.getByRole('banner').element().getBoundingClientRect().bottom,
			)
			JOURNAL.record(
				'arrive',
				`#${id}`,
				`${document.title}; focus=${readRole(heading)} ${readName(heading)}`,
			)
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
			await PORTFOLIO.place(state)
		}
		proven.add('Journey')
	})

	it('retains a keyed Board card through editing and repeated destinations', async () => {
		await buildJourney(OWN, false)
		await clickContents('Board')
		await clickAccessibleWithin('Plan a release', 'button', 'Add card')
		await waitForCondition(
			'card title receives focus',
			() => readName(requireValue(document.activeElement)) === 'Card title',
		)
		await typeAccessible('Card title', 'Check route continuity')
		expect(readValue('textbox', 'Card title')).toBe('Check route continuity')
		await PORTFOLIO.place('card-editor-screen')
		placed.add('card-editor-screen')
		await clickAccessible('button', 'Save card')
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
			() => readName(requireValue(document.activeElement)) === 'Card title',
		)
		await page
			.getByRole('textbox', { name: 'Card title', exact: true })
			.fill('Verify route continuity')
		await clickAccessible('button', 'Save card')
		await waitForCondition(
			'edited card restores focus',
			() => readName(requireValue(document.activeElement)) === 'Edit Verify route continuity',
		)
		await clickAccessible('button', 'Next stage Verify route continuity')
		await clickAccessible('button', 'Next stage Verify route continuity')
		expect(card.parentElement?.getAttribute('aria-label')).toBe('Complete')
		for (const destination of ['Settings', 'Records', 'Reference', 'Overview', 'Board', 'Board']) {
			await clickContents(destination)
			expect(document.title).toContain(destination)
			JOURNAL.record('navigate', destination, document.title)
		}
		expect(
			page.getByRole('listitem', { name: 'Verify route continuity', exact: true }).element(),
		).toBe(card)
		expect(card.parentElement?.getAttribute('aria-label')).toBe('Complete')
		expect(readRefusal('button', 'Save changes')).toBe(
			'Interactive target "Save changes" is not visible and focus-reachable',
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
	}, 60_000)

	it('keeps navigation search reversible without changing the Settings draft', async () => {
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
		await clickAccessible('button', 'Clear search')
		expect(readValue('searchbox', 'Find a section')).toBe('')
		await clickContents('Settings')
		expect(readValue('textbox', 'Workspace display name (required)')).toBe('Draft through search')
		proven.add('Journey')
	})

	it('retains Records details, filter, sort, page size, and selection across destinations', async () => {
		await buildJourney(OWN, false)
		await clickContents('Records')
		await clickAccessible('checkbox', 'Select Navigation labels')
		await clickAccessible('button', 'Details Navigation labels')
		await waitForState('button', 'Details Navigation labels', 'expanded')
		const row = page.getByRole('row', { name: /Navigation labels/u }).element()
		await PORTFOLIO.place('records-details')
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
		expect(readValue('combobox', 'Rows per page')).toBe('10')
		await clickAccessibleWithin('Review the work', 'button', 'Title')
		await clickContents('Board')
		await clickContents('Records')
		expect(readValue('searchbox', 'Find by title')).toBe('Navigation')
		expect(readValue('combobox', 'Rows per page')).toBe('10')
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
	})

	it('completes a pending Settings receipt offscreen without acknowledging newer edits or taking focus', async () => {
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
			await clickAccessible('button', 'Save changes')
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
			expect(readValue('textbox', 'Workspace display name (required)')).toBe('Unacknowledged draft')
			expect(readPerception('Workspace preferences')).toContain(
				'Saved on this device. Newer changes are not saved.',
			)
			await buildJourney(OWN, false)
			await clickContents('Settings')
			expect(readValue('textbox', 'Workspace display name (required)')).toBe('Captured receipt')
			JOURNAL.record('transport', 'offscreen save receipt', readPerception('Workspace preferences'))
			proven.add('Transport')
		} finally {
			block.release()
			await block.done
			destroyShowcase()
			await removeDatabase(PREFERENCES_DATABASE)
		}
	}, 60_000)

	it('keeps mounted reference controls, cells, and a live overlay isolated from app styling', async () => {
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
		await clickContents('Buttons')
		const outline = page
			.getByRole('figure', { name: 'Outline variants', exact: true })
			.getByRole('button', { name: 'Secondary', exact: true })
			.element()
		expect(await readReferenceIsolation(outline)).toEqual([])
		await clickContents('Tables')
		const cell = requireValue(page.getByRole('cell').elements().find(isRendered))
		expect(await readReferenceIsolation(cell)).toEqual([])
		rows.push(
			...REFERENCE_PROPERTIES.map(
				(property) => `${VARIANT} reference table cell ${property}: ${readStyle(cell, property)}`,
			),
		)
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
		await PORTFOLIO.place('overlay-screen')
		expect(
			isRendered(page.getByRole('tooltip', { name: 'Tooltip on top', exact: true }).element()),
			'the live tooltip survives capture',
		).toBe(true)
		expect(readStates(resolveAccessible('button', 'Hint above'))).toContain('described')
		placed.add('overlay-screen')
		JOURNAL.record('observe', 'Live overlay accessibility', describeTree(document.body))
		await clickContents('Form controls')
		const leak = document.createElement('style')
		leak.textContent = '.workbench #form-controls input { letter-spacing: 7px !important; }'
		document.head.append(leak)
		try {
			expect(await readReferenceIsolation(resolveAccessible('textbox', 'Email address'))).toContain(
				'letter-spacing: 7px != normal',
			)
		} finally {
			leak.remove()
		}
		expect(await readReferenceIsolation(resolveAccessible('textbox', 'Email address'))).toEqual([])
		proven.add('Matrix')
	}, 60_000)

	it('keeps the restored page interactive until a later departure', async () => {
		await page.viewport(OWN.width, OWN.height)
		await requireValue(
			import.meta.glob('../../../app/browser/main.ts', { query: '?pagehide-restoration' })[
				'../../../app/browser/main.ts'
			],
		)()
		try {
			await applyTheme(VARIANT)
			const main = page.getByRole('main').element()
			window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
			window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
			expect(page.getByRole('main').element()).toBe(main)
			await clickContents('Accordion')
			expect(readStates(resolveAccessible('button', 'Shipping and delivery'))).toContain('expanded')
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
	})

	it('requests the screen wake lock through the toggle button', async () => {
		await page.viewport(OWN.width, OWN.height)
		await requireValue(
			import.meta.glob('../../../app/browser/main.ts', { query: '?keep-screen-on' })[
				'../../../app/browser/main.ts'
			],
		)()
		try {
			await applyTheme(VARIANT)
			await clickContents('Keep-screen-on toggle')
			expect(readPerception('Screen lock status')).toBe('Screen can sleep')
			await clickAccessible('button', 'Keep screen on')
			await waitForText(
				'screen lock acquisition is announced',
				() => readPerception('Screen lock status'),
				'Screen stays on',
				{ exact: true, absent: 'Screen can sleep' },
			)
			const button = resolveAccessible('button', 'Keep screen on')
			expect(readStates(button)).toContain('pressed=true')
			const detail = requireValue(
				document.getElementById(requireValue(button.getAttribute('aria-describedby'))),
			)
			expect(detail.childElementCount).toBe(0)
			expect(detail.textContent).toBe('')
			await clickContents('Records')
			const focus = document.activeElement
			await waitForCondition('departing releases the acquired screen lock', () =>
				readStates(button).includes('pressed=false'),
			)
			expect(document.activeElement).toBe(focus)
			await clickContents('Keep-screen-on toggle')
			expect(readPerception('Screen lock status')).toBe('Screen can sleep')
			await clickAccessible('button', 'Keep screen on')
			await waitForState('button', 'Keep screen on', 'pressed=true')
			await clickAccessible('button', 'Keep screen on')
			await waitForState('button', 'Keep screen on', 'pressed=false')
		} finally {
			window.dispatchEvent(new PageTransitionEvent('pagehide'))
		}
	})

	it('names a missing screen lock and prints the deciding facts when the browser has no wake lock API', async () => {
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
			await applyTheme(VARIANT)
			await clickContents('Keep-screen-on toggle')
			Reflect.deleteProperty(Navigator.prototype, 'wakeLock')
			expect(navigator.wakeLock).toBeUndefined()
			// Vitest runs the page in a same-origin frame of its own runner page.
			expect(self === top).toBe(false)
			await clickAccessible('button', 'Keep screen on')
			await waitForText(
				'the missing screen lock is announced',
				() => readPerception('Screen lock status'),
				'Screen lock unavailable: this browser has no screen lock',
				{ exact: true, absent: 'Screen can sleep' },
			)
			const button = resolveAccessible('button', 'Keep screen on')
			expect(readStates(button)).toContain('pressed=false')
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
	})

	it('reports a plain refusal and the denied permission when the browser denies the screen lock', async () => {
		await page.viewport(OWN.width, OWN.height)
		const session: unknown = cdp()
		if (!isCDPSender(session)) throw new Error('Chromium exposes no CDP sender')
		const browserContextId = readCDPField(await session.send('Target.getTargetInfo'), [
			'targetInfo',
			'browserContextId',
		])
		await requireValue(
			import.meta.glob('../../../app/browser/main.ts', { query: '?keep-screen-denied' })[
				'../../../app/browser/main.ts'
			],
		)()
		try {
			await session.send('Browser.setPermission', {
				permission: { name: 'screen-wake-lock' },
				setting: 'denied',
				origin: location.origin,
				browserContextId,
			})
			await applyTheme(VARIANT)
			await clickContents('Keep-screen-on toggle')
			await clickAccessible('button', 'Keep screen on')
			await waitForText(
				'the denied screen lock is announced',
				() => readPerception('Screen lock status'),
				'Screen lock refused',
				{ exact: true, absent: 'Screen can sleep' },
			)
			const button = resolveAccessible('button', 'Keep screen on')
			expect(readStates(button)).toContain('pressed=false')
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
		} finally {
			await session.send('Browser.resetPermissions', { browserContextId })
			window.dispatchEvent(new PageTransitionEvent('pagehide'))
		}
	})

	it('reorders the dispatch table on the first tap of each sortable header, marks the sorted header, and restores its order', async () => {
		await page.viewport(OWN.width, OWN.height)
		await requireValue(
			import.meta.glob('../../../app/browser/main.ts', { query: '?column-sort' })[
				'../../../app/browser/main.ts'
			],
		)()
		try {
			await applyTheme(VARIANT)
			await clickContents('Table column sort')
			const table = page.getByRole('table', { name: 'Dispatch table', exact: true }).element()
			const original = readRows(table, 'tbody > tr')
			expect(original).toHaveLength(3)
			for (const { name, ascending, descending } of DISPATCH_ORDERS) {
				await clickAccessibleWithin('Table column sort', 'button', name)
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
				await clickAccessibleWithin('Table column sort', 'button', name)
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
				await clickAccessibleWithin('Table column sort', 'button', name)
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
				expect(readSortMark(button).content).toBe('none')
			}
		} finally {
			window.dispatchEvent(new PageTransitionEvent('pagehide'))
		}
		// Twelve taps outlast the browser default; dark-390 in M2-journey-sort ran out at the tenth.
	}, 60_000)

	it('writes relative time on every time host in the page language', async () => {
		await page.viewport(OWN.width, OWN.height)
		// A distinct module URL evaluates the shipped entry independently of the fullscreen journey.
		await requireValue(
			import.meta.glob('../../../app/browser/main.ts', { query: '?relative-time' })[
				'../../../app/browser/main.ts'
			],
		)()
		try {
			await applyTheme(VARIANT)
			await clickContents('Relative time')
			const section = page.getByRole('region', { name: 'Relative time', exact: true })
			const hosts = section.getByRole('time').elements()
			expect(hosts.length).toBeGreaterThan(0)
			for (const host of hosts) {
				const instant = new Date(requireValue(host.getAttribute('datetime')))
				const clock = new Date()
				const difference = instant.getTime() - clock.getTime()
				const earlier = instant < clock ? instant : clock
				const later = instant < clock ? clock : instant
				const months =
					(later.getFullYear() - earlier.getFullYear()) * 12 +
					later.getMonth() -
					earlier.getMonth() -
					Number(later.getDate() < earlier.getDate())
				let unit: Intl.RelativeTimeFormatUnit = 'second'
				let value = 0
				if (months >= 12) {
					unit = 'year'
					value = Math.sign(difference) * Math.floor(months / 12)
				} else if (months > 0) {
					unit = 'month'
					value = Math.sign(difference) * months
				} else
					for (const [candidate, span] of [
						['week', 604800000],
						['day', 86400000],
						['hour', 3600000],
						['minute', 60000],
					] as const) {
						if (Math.abs(difference) < span) continue
						unit = candidate
						value = Math.trunc(difference / span)
						break
					}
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
	})

	it('marks the watched form dirty on an edit and clean after a reset and a submit', async () => {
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
			await applyTheme(VARIANT)
			await clickContents('Form changes')
			expect(readPerception('Save status')).toBe('All changes saved')
			await typeAccessible('Dispatch reference', 'Revised dispatch')
			await waitForText(
				'edit reports unsaved changes',
				() => readPerception('Save status'),
				'Unsaved changes',
				{ exact: true, absent: 'All changes saved' },
			)
			await clickAccessible('button', 'Reset dispatch preferences')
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
	})

	it('enters and leaves fullscreen through the toggle button', async () => {
		await page.viewport(OWN.width, OWN.height)
		await import('../../../app/browser/main.js')
		try {
			await applyTheme(VARIANT)
			await clickContents('Fullscreen toggle')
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
			if (document.fullscreenElement !== null) await document.exitFullscreen()
			window.dispatchEvent(new PageTransitionEvent('pagehide'))
		}
	})

	it('reorders dispatch priorities by clicking the move buttons only', async () => {
		await buildJourney(OWN, CAPTURE)
		await clickContents('Sortable list')
		const scope = createVeneer(requireValue(document.querySelector<HTMLElement>('.workbench')))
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
			expect(document.activeElement).toBe(resolveAccessible('button', 'Move Review orders up'))
			expect(readPerception('Sort status')).toBe('Moved to position 1 of 5')
		} finally {
			scope.destroy()
		}
	})

	it.each(JOURNEY_PLACEMENTS.shared.filter((variant) => variant === VARIANT))(
		"paints the returns queue's insertion line in its drag-success class",
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Sortable list')
			const scope = createVeneer(requireValue(document.querySelector<HTMLElement>('.workbench')))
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

	it('reorders the native sortable list by pointer and keyboard', async () => {
		await buildJourney(OWN, CAPTURE)
		await clickContents('Sortable list')
		const scope = createVeneer(requireValue(document.querySelector<HTMLElement>('.workbench')))
		const list = page.getByRole('list', { name: 'Dispatch priorities', exact: true }).element()
		expect(list.tagName).toBe('UL')
		expect(list.nextElementSibling?.getAttribute('aria-label')).toBe('Sort status')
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
		observer.observe(list, {
			attributes: true,
			subtree: true,
			attributeFilter: ['class', 'data-vn-insert'],
			attributeOldValue: true,
		})
		try {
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
	}, 60_000)

	it.each(JOURNEY_PLACEMENTS.touch.filter((variant) => variant === VARIANT))(
		'moves a parcel across the board by touch at phone width',
		async () => {
			await buildJourney(OWN, CAPTURE)
			await clickContents('Sortable list')
			const scope = createVeneer(requireValue(document.querySelector<HTMLElement>('.workbench')))
			const session: unknown = cdp()
			if (!isCDPSender(session)) throw new Error('Missing CDP sender')
			try {
				await page.viewport(384, 854)
				const queue = page.getByRole('list', { name: 'Packing queue', exact: true }).element()
				const dock = page.getByRole('list', { name: 'Loading dock', exact: true }).element()
				let previous: string | undefined
				await waitForCondition('the board settles in the phone viewport', async () => {
					queue.scrollIntoView({ block: 'center', behavior: 'instant' })
					await waitForFrame()
					const box = queue.getBoundingClientRect()
					const reading = `${scrollY}:${box.top}:${box.left}:${box.width}:${box.height}`
					const settled = reading === previous
					previous = reading
					return settled
				})
				const grip = resolveRendered('button', 'Move Desk lamp')
				const hose = page.getByRole('listitem', { name: 'Garden hose', exact: true }).element()
				const handle = grip.getBoundingClientRect()
				const destination = hose.getBoundingClientRect()
				await session.send('Emulation.setTouchEmulationEnabled', {
					enabled: true,
					maxTouchPoints: 1,
				})
				await sendTouch(session, 'touchStart', grip, { x: handle.width / 2, y: handle.height / 2 })
				for (const fraction of [0.25, 0.5, 0.75, 1])
					await sendTouch(session, 'touchMove', grip, {
						x:
							handle.width / 2 +
							(destination.left + destination.width / 2 - handle.left - handle.width / 2) *
								fraction,
						y:
							handle.height / 2 +
							(destination.top + destination.height * 0.75 - handle.top - handle.height / 2) *
								fraction,
					})
				await sendTouch(session, 'touchEnd')
				expect(
					[queue, dock].map((list) => Array.from(list.children, (item) => readName(item))),
				).toEqual([
					['Trail boots', 'Gift wrap'],
					['Garden hose', 'Desk lamp', 'Book bundle'],
				])
				expect(readPerception('Sort status')).toBe('Moved to Loading dock, position 2 of 3')
			} finally {
				await releaseTouch(session)
				await page.viewport(OWN.width, OWN.height)
				scope.destroy()
			}
		},
	)

	it('moves a parcel across the board by pointer, keyboard, and command', async () => {
		await buildJourney(OWN, CAPTURE)
		await clickContents('Sortable list')
		const scope = createVeneer(requireValue(document.querySelector<HTMLElement>('.workbench')))
		const queue = page.getByRole('list', { name: 'Packing queue', exact: true }).element()
		const dock = page.getByRole('list', { name: 'Loading dock', exact: true }).element()
		expect(queue.getAttribute('data-vn-drag')).toBe(dock.getAttribute('data-vn-drag'))
		try {
			// The board items wrap at 390 px, so a point in the grip's lower quarter sits above the
			// item's midpoint; the item's own height places the drop past it at every journey width.
			const hose = page.getByRole('listitem', { name: 'Garden hose', exact: true }).element()
			await userEvent.dragAndDrop(resolveRendered('button', 'Move Desk lamp'), hose, {
				targetPosition: { x: 10, y: hose.getBoundingClientRect().height * 0.75 },
			})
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
			expect(queue.nextElementSibling?.textContent).toBe('Moved to Packing queue, position 2 of 3')
			await clickAccessible('button', 'Move Gift wrap to the next list')
			expect(
				[queue, dock].map((list) => Array.from(list.children, (item) => readName(item))),
			).toEqual([
				['Trail boots', 'Desk lamp'],
				['Garden hose', 'Book bundle', 'Gift wrap'],
			])
			expect(document.activeElement).toBe(
				resolveAccessible('button', 'Move Gift wrap to the next list'),
			)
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
	})

	it('copies a text block, an edited field value, and a note through the copy buttons', async () => {
		await buildJourney(OWN, CAPTURE)
		await clickContents('Clipboard copy')
		const scope = createVeneer(requireValue(document.querySelector<HTMLElement>('.workbench')))
		const paste = document.createElement('textarea')
		paste.setAttribute('aria-label', 'Paste copy')
		document.body.append(paste)
		try {
			await typeAccessible('Consignment number', 'NWF-55120-RX')
			for (const [button, status, expected] of [
				[
					'Copy reference',
					'Reference copy status',
					'DSP-2048\nNorthwind Freight\nCollect 2026-10-08 09:30',
				],
				['Copy consignment number', 'Consignment number copy status', 'NWF-55120-RX'],
				[
					'Copy note',
					'Note copy status',
					'Leave parcels at the gatehouse after 18:00.\nRing the bell twice.',
				],
			] as const) {
				await typeAccessible('Paste copy', `Uncopied ${button}`)
				await pressKeys('{Control>}a{/Control}')
				await pressKeys('{Control>}c{/Control}')
				await clickAccessible('button', button)
				await waitForText('copy succeeds', () => readPerception(status), 'Copied', {
					exact: true,
				})
				await clickAccessible('textbox', 'Paste copy')
				await pressKeys('{Control>}a{/Control}')
				await pressKeys('{Control>}v{/Control}')
				expect(readValue('textbox', 'Paste copy')).toBe(expected)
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
	}, 60_000)

	it('names a missing clipboard API in the copy status when the page also cancels the selection copy', async () => {
		await buildJourney(OWN, CAPTURE)
		await clickContents('Clipboard copy')
		const descriptor = requireValue(
			Object.getOwnPropertyDescriptor(Navigator.prototype, 'clipboard'),
		)
		const scope = createVeneer(requireValue(document.querySelector<HTMLElement>('.workbench')))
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
				'Copy unavailable: this browser has no clipboard API',
				{ exact: true },
			)
			JOURNAL.record('copy', 'Copy reference', readPerception('Reference copy status'))
		} finally {
			listeners.abort()
			Object.defineProperty(Navigator.prototype, 'clipboard', descriptor)
			scope.destroy()
		}
	})

	it('J1 arrives on the showcase and reads its header, state, and contents', async () => {
		try {
			await buildJourney(OWN, CAPTURE)
			createVeneer(requireValue(document.querySelector<HTMLElement>('[data-workbench]')))
			expect(document.getElementById('navs-tabs-disabled-tab')?.tabIndex).toBe(-1)
			const heading = requireValue(document.getElementById('overview-title'))
			expect(isRendered(heading)).toBe(true)
			expect(document.title).toContain('Overview')
			expect(readPerception('Showcase state')).toBe(`${THEME_LABELS[THEME]} color mode`)
			expect(readStates(resolveRendered('button', THEME_LABELS[THEME]))).toContain('pressed=true')
			expect(
				readStates(resolveRendered('button', THEME_LABELS[THEME === 'light' ? 'dark' : 'light'])),
			).toContain('pressed=false')
			expect(readStates(resolveRendered('button', PACK_LABEL))).toContain('pressed=false')
			const summary = requireValue(document.querySelector('button[aria-controls="contents-panel"]'))
			expect(isRendered(summary)).toBe(OWN.width === 390)
			if (OWN.width === 390) {
				assert.equal(readRole(summary), 'button')
				assert.equal(readName(summary), 'Contents')
				assert.include(readStates(summary), 'collapsed')
				assert.throws(
					() => resolveRendered('link', 'Containers'),
					'Interactive target "Containers" is not visible and focus-reachable',
				)
			}
			placed.add('arrival')
			await PORTFOLIO.place('arrival')
			await openContents()
			JOURNAL.record('open', 'Contents', OWN.width < 992 ? 'expanded' : 'Reference rail visible')
			// The fixed drawer paints outside its zero-height region wrapper at narrow widths.
			const panel = requireValue(document.getElementById('contents-panel'))
			expect(isRendered(panel)).toBe(true)
			const contents = panel.innerText.replaceAll(/\s+/g, ' ').trim()
			expect(contents).toContain('LAYOUT Containers Grid Columns Gutters')
			expect(contents).toContain(
				'NATIVE Sortable list Fullscreen toggle Relative time Form changes Table column sort Keep-screen-on toggle Clipboard copy',
			)
			if (OWN.width === 390) {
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
				assert.deepEqual(
					controls.map(readName).sort(),
					[...THEMES.map(({ label }) => label), PACK_LABEL, 'Contents'].sort(),
				)
				assert.equal(
					new Set(controls.map((control) => control.getBoundingClientRect().top)).size,
					1,
				)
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
			}
			JOURNAL.record('arrive', TITLE, readPerception('Showcase state'))
			await openContents()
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

	it('works through the session Board, device Settings, and session Records', async () => {
		const start = JOURNAL.steps.length
		await buildJourney(OWN, false)
		await clickContents('Board')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Review navigation labels')
		expect(readPerception('Board status')).toContain('moved to In progress')
		JOURNAL.record('move', 'Next stage Review navigation labels', readPerception('Board status'))
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Review navigation labels')
		expect(readPerception('Board status')).toContain('moved to Complete')
		JOURNAL.record('move', 'Next stage Review navigation labels', readPerception('Board status'))
		const board = page.getByRole('region', { name: 'Plan a release', exact: true }).element()
		JOURNAL.record('observe', 'Board accessibility', describeTree(board))
		JOURNAL.record('observe', 'Board focus order', describeFocus(board))
		await PORTFOLIO.place(
			'board',
			page.getByRole('region', { name: 'Plan a release', exact: true }).element(),
		)
		placed.add('board')
		await PORTFOLIO.place('board-screen')
		placed.add('board-screen')
		await clickContents('Settings')
		await waitForCondition(
			'preferences are loaded',
			() => !document.querySelector('#settings fieldset')?.hasAttribute('disabled'),
		)
		await page
			.getByRole('textbox', { name: 'Contact email (required)', exact: true })
			.fill('invalid')
		await clickAccessibleWithin('Workspace preferences', 'button', 'Save changes')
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
		await PORTFOLIO.place('settings-invalid', invalid)
		placed.add('settings-invalid')
		await page
			.getByRole('textbox', { name: 'Workspace display name (required)', exact: true })
			.fill('Release workspace')
		await page
			.getByRole('textbox', { name: 'Contact email (required)', exact: true })
			.fill('release@example.test')
		await clickAccessibleWithin('Workspace preferences', 'button', 'Save changes')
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
		await PORTFOLIO.place(
			'settings',
			page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
		)
		placed.add('settings')
		await PORTFOLIO.place('settings-screen')
		placed.add('settings-screen')
		await buildJourney(OWN, false)
		await clickContents('Settings')
		await waitForCondition(
			'saved preferences survive a new app lifetime',
			() => readValue('textbox', 'Workspace display name (required)') === 'Release workspace',
		)
		JOURNAL.record(
			'restore',
			'Workspace preferences after remount',
			readValue('textbox', 'Workspace display name (required)'),
		)
		proven.add('Transport')
		await clickContents('Records')
		const selection = requireValue(document.querySelector('[data-record-selected]'))
		const pagination = requireValue(document.querySelector('[data-record-page]'))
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
		await PORTFOLIO.place('records-selected')
		placed.add('records-selected')
		await clickContents('Board')
		await clickContents('Records')
		expect(selection.textContent).toBe('2 selected across pages')
		expect(pagination.textContent).toContain('Page 2')
		expect(resolveAccessible('checkbox', 'Select Theme contrast')).toHaveProperty('checked', true)
		await clickAccessibleWithin('Review the work', 'button', 'Mark selected reviewed')
		expect(readPerception('Records status')).toContain('2 selected records marked reviewed')
		JOURNAL.record(
			'review',
			'Mark selected reviewed',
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
		await PORTFOLIO.place('records-reviewed')
		placed.add('records-reviewed')
		await clickAccessibleWithin('Review the work', 'button', 'Undo review')
		expect(readPerception('Records status')).toContain('Previous statuses restored')
		JOURNAL.record(
			'undo',
			'Undo review',
			JSON.stringify({
				selection: selection.textContent,
				page: pagination.textContent,
				status: readPerception('Records status'),
			}),
		)
		expect(navigation.getByRole('cell', { name: 'Open', exact: true }).element().textContent).toBe(
			'Open',
		)
		expect(navigation.getByRole('checkbox').element()).toHaveProperty('checked', true)
		expect(
			comparison
				.getByRole('row', { name: /Narrow layout review/u })
				.getByRole('cell', { name: 'Reviewed', exact: true })
				.element().textContent,
		).toBe('Reviewed')
		JOURNAL.record('observe', 'Restored Records page 1', readPerception('Work records'))
		await clickAccessibleWithin('Review the work', 'button', 'Next')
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
		await PORTFOLIO.place('records-undo')
		placed.add('records-undo')
		await typeAccessible('Find by title', 'no such sample')
		expect(readPerception('Records status')).toBe('0 matching records.')
		expect(readPerception('Review the work')).toContain('No records match these filters.')
		expect(readValue('searchbox', 'Find by title')).toBe('no such sample')
		expect(isReachable(resolveAccessibleWithin('Review the work', 'button', 'Clear filters'))).toBe(
			true,
		)
		const empty = page.getByRole('region', { name: 'Review the work', exact: true }).element()
		JOURNAL.record('observe', 'Records empty accessibility', describeTree(empty))
		JOURNAL.record('observe', 'Records empty focus order', describeFocus(empty))
		await PORTFOLIO.place('records-empty', empty)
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
		expect(readValue('searchbox', 'Find by title')).toBe('')
		expect(pagination.textContent).toContain('Page 1')
		expect(readPerception('Records status')).not.toBe('0 matching records.')
		JOURNAL.record(
			'clear',
			'Clear filters',
			JSON.stringify({
				selection: selection.textContent,
				page: pagination.textContent,
				status: readPerception('Records status'),
			}),
		)
		const records = page.getByRole('region', { name: 'Review the work', exact: true }).element()
		JOURNAL.record('observe', 'Records accessibility', describeTree(records))
		JOURNAL.record('observe', 'Records focus order', describeFocus(records))
		await PORTFOLIO.place(
			'records',
			page.getByRole('region', { name: 'Review the work', exact: true }).element(),
		)
		placed.add('records')
		await PORTFOLIO.place('records-screen')
		placed.add('records-screen')
		expect(JOURNAL.steps.slice(start).map(({ action, trigger }) => [action, trigger])).toEqual([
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
			['review', 'Mark selected reviewed'],
			['observe', 'Reviewed Records page 2'],
			['observe', 'Reviewed Records page 1'],
			['undo', 'Undo review'],
			['observe', 'Restored Records page 1'],
			['observe', 'Restored Records page 2'],
			['observe', 'Records empty accessibility'],
			['observe', 'Records empty focus order'],
			['filter', 'Find by title: no such sample'],
			['clear', 'Clear filters'],
			['observe', 'Records accessibility'],
			['observe', 'Records focus order'],
		])
		for (const step of JOURNAL.steps.slice(start)) expect(step.result.trim()).not.toBe('')
		expect(placed).toContain('settings-invalid')
		expect(placed).toContain('records-empty')
		for (const filename of expandCaptures(['settings-invalid', 'records-empty'], [OWN]))
			expect(PORTFOLIO.files).toContain(filename)
		await commands.writeFile(
			`tmp/journey/${VARIANT}-working-examples.txt`,
			JOURNAL.steps
				.slice(start)
				.map(({ action, trigger, result }) => `${action} ${trigger}: ${result}`)
				.join('\n'),
		)
		proven.add('Journey')
	}, 60_000)

	it('transports Settings through pending and cancellation without discarding the current draft', async () => {
		const start = JOURNAL.steps.length
		await removeDatabase(PREFERENCES_DATABASE)
		await buildJourney(OWN, false)
		await clickContents('Settings')
		const block = await holdPreferenceFixture(PREFERENCES_DATABASE)
		try {
			await page
				.getByRole('textbox', { name: 'Contact email (required)', exact: true })
				.fill('draft@example.test')
			await clickAccessibleWithin('Workspace preferences', 'button', 'Save changes')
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
			await PORTFOLIO.place(
				'settings-pending',
				page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
			)
			placed.add('settings-pending')
			await clickAccessibleWithin('Workspace preferences', 'button', 'Cancel saving')
			block.release()
			await block.done
			await waitForCondition(
				'cancellation is visible',
				() =>
					document
						.querySelector('[data-settings-status]')
						?.textContent?.includes('Saving canceled.') === true,
			)
			expect(readValue('textbox', 'Workspace display name (required)')).toBe('Newer draft')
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
			await PORTFOLIO.place(
				'settings-canceled',
				page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
			)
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
	}, 60_000)

	it('transports Settings through a real competing revision and explicit reload', async () => {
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
			await clickAccessibleWithin('Workspace preferences', 'button', 'Save changes')
			await waitForCondition(
				'revision conflict is visible',
				() =>
					document
						.querySelector('[data-settings-status]')
						?.textContent?.includes('Saved preferences changed while you were editing') === true,
			)
			expect(readValue('textbox', 'Contact email (required)')).toBe('draft@example.test')
			JOURNAL.record(
				'refuse',
				'Save conflicting workspace preferences',
				requireValue(document.querySelector('[data-settings-status]')?.textContent),
			)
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
			await PORTFOLIO.place(
				'settings-conflict',
				page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
			)
			placed.add('settings-conflict')
			await clickAccessibleWithin('Workspace preferences', 'button', 'Reload saved preferences')
			await waitForCondition(
				'other connection revision is visible',
				() => readValue('textbox', 'Workspace display name (required)') === 'Another tab',
			)
			expect(readValue('textbox', 'Contact email (required)')).toBe('other@example.test')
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
			await PORTFOLIO.place(
				'settings-reloaded',
				page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
			)
			placed.add('settings-reloaded')
			JOURNAL.record(
				'reload',
				'Workspace preferences',
				readValue('textbox', 'Workspace display name (required)'),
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
	}, 60_000)

	it('transports unavailable Settings through native editing, save refusal and Retry without losing the draft', async () => {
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
			expect(readValue('textbox', 'Workspace display name (required)')).toBe('Preview draft')
			expect(readRefusal('button', 'Save changes')).toBe(
				'Interactive target "Save changes" is not visible and focus-reachable',
			)
			await pressKeys('{Enter}')
			expect(readPerception('Workspace preferences')).toContain('Device storage is unavailable.')
			await clickAccessible('Retry')
			await waitForText(
				'refused Retry retains unavailable editing',
				() => readPerception('Workspace preferences'),
				'Device storage is unavailable.',
			)
			expect(readValue('textbox', 'Workspace display name (required)')).toBe('Preview draft')
			await removeDatabase(PREFERENCES_DATABASE)
			await clickAccessible('Retry')
			await waitForText(
				'storage Retry preserves the unsaved draft',
				() => readPerception('Workspace preferences'),
				'Unsaved changes',
				{ absent: 'Device storage is unavailable.' },
			)
			expect(readValue('textbox', 'Workspace display name (required)')).toBe('Preview draft')
			expect(readValue('textbox', 'Contact email (required)')).toBe('preview@example.test')
			expect(await reader.read()).toBeUndefined()
			await clickAccessibleWithin('Workspace preferences', 'button', 'Save changes')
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
	}, 60_000)

	it('transports Settings through actual transaction failure and visible Retry', async () => {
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
			await clickAccessibleWithin('Workspace preferences', 'button', 'Save changes')
			await waitForCondition(
				'transaction failure is visible',
				() =>
					document
						.querySelector('[data-settings-status]')
						?.textContent?.includes('Changes could not be saved on this device') === true,
			)
			expect(readValue('textbox', 'Contact email (required)')).toBe('retry@example.test')
			JOURNAL.record(
				'fail',
				'Save workspace preferences',
				requireValue(document.querySelector('[data-settings-status]')?.textContent),
			)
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
			await PORTFOLIO.place(
				'settings-error',
				page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
			)
			placed.add('settings-error')
			await removeDatabase(PREFERENCES_DATABASE)
			await page
				.getByRole('textbox', { name: 'Workspace display name (required)', exact: true })
				.fill('Current retry')
			await clickAccessibleWithin('Workspace preferences', 'button', 'Retry')
			await waitForCondition(
				'retry commits the current draft',
				() =>
					document.querySelector('[data-settings-status]')?.textContent === 'Saved on this device',
			)
			expect(readValue('textbox', 'Workspace display name (required)')).toBe('Current retry')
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
			await PORTFOLIO.place(
				'settings-retried',
				page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
			)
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
	}, 60_000)

	it('transports Settings through malformed storage and explicit recovery', async () => {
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
			await PORTFOLIO.place(
				'settings-recovery',
				page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
			)
			placed.add('settings-recovery')
			await clickAccessibleWithin('Workspace preferences', 'button', 'Reset saved preferences')
			await waitForCondition(
				'recovered preferences can be edited',
				() => !document.querySelector('#settings fieldset')?.hasAttribute('disabled'),
			)
			expect(readValue('textbox', 'Workspace display name (required)')).toBe('My workspace')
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
			await PORTFOLIO.place(
				'settings-recovered',
				page.getByRole('region', { name: 'Workspace preferences', exact: true }).element(),
			)
			placed.add('settings-recovered')
			JOURNAL.record(
				'recover',
				'Workspace preferences',
				readValue('textbox', 'Workspace display name (required)'),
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
	}, 60_000)

	it('J2 reaches the skip link, themes, navigation, and a specimen field by keyboard', async () => {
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
		if (OWN.width < 992) {
			await traverseAccessible('Contents')
			await pressKeys('{Enter}')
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
		} else {
			await traverseAccessible('Reference')
			await pressKeys('{Enter}')
			await waitForCondition(
				'Reference is active',
				() => document.title.includes('Reference'),
				COMPONENT_WAIT,
			)
		}
		await traverseAccessible('Find a section')
		await typeAccessible('Find a section', 'Form controls')
		await traverseFocus('link', 'Form controls')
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
	}, 120_000)

	it('J3 browses every section through the contents', async () => {
		try {
			// The fragment landing reads the same rest position at reduced motion; the last section keeps the default-motion landing in every variant.
			await buildJourney(OWN, CAPTURE)
			createVeneer(requireValue(document.querySelector<HTMLElement>('.workbench')))
			expect(document.getElementById('navs-tabs-disabled-tab')?.tabIndex).toBe(-1)
			const visited = new Set<string>()
			const census = new Set<string>()
			await openContents()
			const contents = page.getByRole('region', { name: 'Contents', exact: true })
			for (const section of SECTIONS) {
				await openContents()
				expect(
					isReachable(contents.getByRole('link', { name: section.title, exact: true }).element()),
				).toBe(true)
				const heading = requireValue(document.getElementById(`${section.id}-title`))
				if (!CAPTURE && section === SECTIONS.at(-1)) {
					if (document.documentElement.hasAttribute(MEDIA_STAGE)) await releaseMedia()
				}
				expect(
					CAPTURE ||
						section !== SECTIONS.at(-1) ||
						getComputedStyle(document.documentElement).scrollBehavior === 'smooth',
				).toBe(true)
				await clickContents(section.title)
				visited.add(section.id)
				expect(document.title).toContain(section.title)
				expect(readPage()).not.toMatch(LEAKED_VALUES)
				expect(document.activeElement).toBe(heading)
				expect(document.querySelectorAll('[data-workbench-screen]:not([hidden])')).toHaveLength(1)
				if (OWN.width === 390) {
					assert.include(
						readStates(
							requireValue(document.querySelector('button[aria-controls="contents-panel"]')),
						),
						'collapsed',
					)
					assert.equal(
						readStyle(requireValue(document.getElementById('contents-panel')), 'visibility'),
						'hidden',
					)
				}
				await waitForCondition(
					`the ${section.title} heading lands clear of the header`,
					() => {
						const top = heading.getBoundingClientRect().top
						return (
							isRendered(heading) &&
							top >= page.getByRole('banner').element().getBoundingClientRect().bottom - 1 &&
							top < innerHeight / 3
						)
					},
					{ budget: 5000 },
				)
				JOURNAL.record('click', section.title, location.hash)
				await settleShowcaseScroll()
				const region = page.getByRole('region', { name: section.title, exact: true }).element()
				JOURNAL.record('observe', `${section.title} accessibility`, describeTree(region))
				for (const token of readCensus(region).tokens) census.add(token)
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
				if (section.id === 'display') {
					await PORTFOLIO.place('utility-screen')
					placed.add('utility-screen')
				}
				if (section.id === 'form-controls') {
					await typeAccessible('Email address', 'reference@example.test')
					assert.equal(readValue('textbox', 'Email address'), 'reference@example.test')
					await PORTFOLIO.place('native-screen')
					placed.add('native-screen')
				}
			}
			expect(visited).toEqual(new Set(SECTIONS.map(({ id }) => id)))
			expect(
				REGISTRY.filter(
					(token) =>
						!collectNames(CLASS_NAMES.veneer.modifiers).includes(token) && !census.has(token),
				),
			).toEqual([])
			await clickContents('Reference')
			expect(isRendered(requireValue(document.getElementById('reference-title')))).toBe(true)
			placed.add('reference-composition')
			await PORTFOLIO.place('reference-composition')
			JOURNAL.record(
				'observe',
				'Reference accessibility',
				describeTree(page.getByRole('main').element()),
			)
			proven.add('Journey')
		} finally {
			await parkShowcasePointer()
		}
	}, 240_000)

	it('J6 speaks no engine vocabulary', async () => {
		try {
			await buildJourney(OWN, false)
			for (const destination of [
				'Overview',
				'Board',
				'Settings',
				'Records',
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
				await clickContents('Form controls')
				await typeAccessible('Email address', 'ines@larkspur.example')
				expect(readValue('textbox', 'Email address')).toBe('ines@larkspur.example')
				await typeAccessible('Delivery notes', 'Ring the gate bell')
				expect(readValue('textbox', 'Delivery notes')).toBe('Ring the gate bell')

				await clickContents('Select')
				await traverseAccessible('Destination port')
				await pressKeys('{ArrowDown}')
				expect(readValue('combobox', 'Destination port')).toBe('Gdańsk')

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
				expect(readValue('slider', 'Pallet count')).toBe('19')

				await clickContents('Floating labels')
				await typeAccessible('Work email', 'ops@larkspur.example')
				expect(readValue('textbox', 'Work email')).toBe('ops@larkspur.example')
				JOURNAL.record('type', 'Work email', readValue('textbox', 'Work email'))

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
				const engine = createVeneer(requireValue(document.querySelector<HTMLElement>('.workbench')))
				try {
					expect(collectOverlays()).toEqual([])
					expect(countDialogs()).toBe(0)

					await clickContents('Alerts')
					expect(readPerception('Alerts')).toContain('Unsaved changes.')
					await clickAccessibleWithin('Alerts', 'button', 'Close')
					await waitForCondition(
						'the dismissible alert leaves the Alerts section',
						() => !readPerception('Alerts').includes('Unsaved changes.'),
						COMPONENT_WAIT,
					)
					expect(await collectMissingShowcaseClasses()).toEqual([])
					await clickContents('Live components')
					await clickAccessibleWithin('Live examples', 'button', 'Dismiss notice')
					await waitForCondition(
						'the live notice leaves',
						() => !readPerception('Live examples').includes('This is an example notice.'),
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
					expect(page.getByRole('tooltip', { name: /^Out for delivery/ }).elements()).toHaveLength(
						1,
					)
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
			} finally {
				await parkShowcasePointer()
			}
		},
		120_000,
	)
})

describe('showcase refusals', () => {
	it.each(
		JOURNEY_PLACEMENTS.shared
			.filter((variant) => variant === VARIANT)
			.flatMap(() => [
				'Overview',
				'Board',
				'Settings',
				'Records',
				'Files',
				'Workspace',
				'Reference',
				...SECTIONS.map(({ title }) => title),
			]),
	)(
		'reaches every rendered enabled control through its native Tab and pointer routes in %s',
		async (destination) => {
			try {
				await buildJourney(OWN, false)
				createVeneer(requireValue(document.querySelector<HTMLElement>('.workbench')))
				await enterShowcaseRegion(destination)
				expect(document.title).toBe(`${destination} · ${TITLE}`)
				const stops = collectShowcaseTabStops()
				await traverseAccessible('Skip to content')
				const reached = await walkShowcaseFocus()
				expect(stops.length).toBeGreaterThan(0)
				expect(stops.filter((control) => !reached.includes(control)).map(readName)).toEqual([])
				const controls = collectShowcaseControls()
				const withheld = controls.filter((control) =>
					control.matches(':disabled, .disabled, [aria-disabled="true"]'),
				)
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
						createVeneer(requireValue(document.querySelector<HTMLElement>('.workbench')))
						await enterShowcaseRegion(specimen.region)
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
			for (const [role, name] of REFUSED_CONTROLS) {
				await clickContents(
					name === 'Manifest LF-0412'
						? 'Interaction utilities'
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
				const engine = createVeneer(requireValue(document.querySelector<HTMLElement>('.workbench')))
				try {
					expect(readFrozenShowcase(frozen)).toEqual(before)
					for (const root of frozen) {
						const owner = requireValue(root.closest('[data-workbench-screen]'))
						await clickContents(requireValue(owner.getAttribute('data-workbench-title')))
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
						await enterShowcaseRegion(region)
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
	it('reads resolved values, the census, and contrast under its declared variant', async () => {
		try {
			await buildJourney(OWN, true)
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
				expect(census.elements).toBeGreaterThan(REGISTRY.length)
				expect(new Set(census.tokens)).toEqual(
					new Set([
						...REGISTRY.filter(
							(name) =>
								!collectNames(CLASS_NAMES.veneer.modifiers).includes(name) ||
								census.tokens.includes(name),
						),
						UNDECLARED_CLASS_NAMES.slide,
						...ICON_TOKENS,
						'bi',
						control.mark,
						control.token,
					]),
				)
				expect(census.undeclared).toEqual(
					[UNDECLARED_CLASS_NAMES.slide, ...ICON_TOKENS, control.mark, control.token].sort(),
				)
			} finally {
				control.root.remove()
			}

			await clickContents('Reference')
			const sticky = requireValue(document.getElementById('contents-panel'))
			const height = page.getByRole('banner').element().getBoundingClientRect().height
			const shell = requireValue(sticky.closest('.workbench-sidebar')?.parentElement?.parentElement)
			const padding =
				Number.parseFloat(readStyle(shell, 'padding-top')) +
				Number.parseFloat(readStyle(shell, 'padding-bottom'))
			expect([...sticky.style]).toEqual([])
			expect(readRootToken('--workbench-header')).toBe(`${height}px`)
			expect(readStyle(sticky, 'max-height')).toBe(
				OWN.width >= 992 ? `${innerHeight - height - padding}px` : 'none',
			)
			const panes = requireValue(document.querySelector<HTMLElement>('[data-vn-splitter]'))
			expect([...panes.style]).toEqual(['--vn-splitter-size'])
			expect(panes.style.getPropertyValue('--vn-splitter-size')).toBe('45')
			expect(panes.style.getPropertyPriority('--vn-splitter-size')).toBe('')
			expect(extractStyles(document.body)).toEqual([panes.outerHTML])
			const escapes = buildEscapes('veneer-bootstrap')
			mount(escapes.root)
			try {
				expect(extractStyles(document.body)).toEqual([
					panes.outerHTML,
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

	it('reads the One Half pack on ten destinations under its declared variant and returns to Bootstrap', async () => {
		try {
			await buildJourney(OWN, CAPTURE)
			const theme = THEME
			const other = theme === 'light' ? 'dark' : 'light'
			const root = requireValue(document.querySelector<HTMLElement>('[data-workbench]'))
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

			for (const screen of PACK_SCREENS) {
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
				await PORTFOLIO.place(
					screen.state,
					screen.area === 'Reference'
						? page.getByRole('region', { name: screen.title, exact: true }).element()
						: undefined,
				)
			}

			// The control for the sweep reads the same way and refuses a pair under the bar.
			const contrast = buildContrast(4.5)
			mount(contrast.root)
			try {
				expect(readContrast(contrast.refused, CANVAS_COLOR)).toBeLessThan(4.5)
				expect(readContrast(contrast.accepted, CANVAS_COLOR)).toBeGreaterThanOrEqual(4.5)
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
		} finally {
			await parkShowcasePointer()
		}
	}, 300_000)
})

describe('showcase statecharts', () => {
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
				state: (): 'one-half' | 'bootstrap' => readPack() ?? 'bootstrap',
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
			await PORTFOLIO.place('arrival')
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
			expect(new Set(PORTFOLIO.placements)).toEqual(new Set(CAPTURE ? STATES : []))
			const missingInvalid = new Set(placed)
			missingInvalid.delete('settings-invalid')
			expect(missingInvalid).not.toEqual(new Set(STATES))
			const missingEmpty = new Set(placed)
			missingEmpty.delete('records-empty')
			expect(missingEmpty).not.toEqual(new Set(STATES))
			const written = PORTFOLIO.paths.map((path) => path.replaceAll('\\', '/').split('/').at(-1))
			expect(new Set(written).size).toBe(written.length)
			expect([...written].sort()).toEqual(CAPTURE ? [...expandCaptures(STATES, [OWN])].sort() : [])
			if (!CAPTURE) assert.deepEqual(await commands.showcaseFiles(), [])
			else
				assert.deepEqual(
					(await commands.showcaseFiles()).filter((name) => name.endsWith(`--${VARIANT}.png`)),
					[...expandCaptures(STATES, [OWN])].sort(),
				)
			if (CAPTURE) proven.add('Capture')
			await commands.writeFile(
				`tmp/journey/${VARIANT}.txt`,
				[
					`# ${VARIANT}`,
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
				].join('\n'),
			)
			expect(proven).toEqual(FAMILIES)
		} finally {
			await parkShowcasePointer()
		}
	})
})

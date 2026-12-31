import type {
	BootstrapButtonInterface,
	ComponentContext,
	VeneerComponentInterface,
	BootstrapModalEventMap,
	BootstrapRelatedEvent,
	VeneerRegistryInterface,
	VeneerToasterEventMap,
	VeneerTone,
	VeneerTreeCommand,
	VeneerTreeOptions,
} from '@src/browser'
import type { MatrixCase } from '@orkestrel/test'
import type { TranscriptCheckpoint } from '../../setupBrowser.js'
import intervalMatrixSource from '../../fixtures/matrices/interval.md?raw'
import statusMatrix from '../../fixtures/matrices/status.md?raw'
import {
	SKILL_PROBES,
	TREE_MOVE_CASES,
	TREE_OUTLINE,
	TREE_STEP_CASES,
	collectSkillCells,
	countSkillCells,
	readDepartures,
	readSkillAttributes,
	readSkillCards,
	readSkillSpans,
} from '../../setup.js'
import {
	DepartureLedger,
	buildAlert,
	buildFaultyComponent,
	buildModal,
	buildOverlay,
	buildPopperInput,
	driveRange,
	collectTextNodes,
	parseDraft,
	buildPreviousOverlay,
	compareOptionForms,
	createOracle,
	createHelperOracle,
	HELPER_SANITIZER_URLS,
	readHostOptions,
	readIntakeOptions,
	recordTranscript,
	readTouchListeners,
	ELEMENT_SELECTOR_SCENARIOS,
	DRAG_SLOT_BOXES,
	DRAG_SLOT_CASES,
	renderIntakeFixture,
	renderIntervalFixture,
	renderSplitterFixture,
	renderFloaterFixture,
	renderResizerFixture,
	renderListboxFixture,
	recordWindowErrors,
	TREE_SLOT_CASES,
	TREE_SLOT_ROWS,
	OPTION_FORM_CASES,
	compareOptionSteps,
	describeOptionValue,
} from '../../setupBrowser.js'
import type { OptionFault } from '@orkestrel/contract'
import { attempt, isArray, isFunction, isObject, isRecord } from '@orkestrel/contract'
import { isFormBindingError } from '@orkestrel/form/browser'
import {
	captureError,
	createRecorder,
	filterMatrixRows,
	parseMatrix,
	replaceMatrixOutcome,
	requireValue,
	scanMatrixCases,
	waitForCondition,
	waitForDelay,
} from '@orkestrel/test'
import { build, render, sendProtocol } from '@orkestrel/test/browser'
import {
	BOOTSTRAP_POPOVER_DEFAULTS,
	BOOTSTRAP_TOOLTIP_DEFAULTS,
	readDragKeys,
	readDragMarkup,
	readFormDocument,
	readAutocompleteMarkup,
	readComboboxMarkup,
	readConfirmMarkup,
	readFormFeedback,
	readFormMarkup,
	matchesDragSources,
	collectDragGridRows,
	computeDragGridSlot,
	computeDragStep,
	describeTaggerNotice,
	parseBootstrapInput,
	parseBootstrapAttributes,
	createVeneer,
	createBootstrapPlugins,
	createBootstrapCollapse,
	createBootstrapModal,
	createBootstrapOffcanvas,
	readIntervalAnatomy,
	readIntervalMarkup,
	computeIntervalValues,
	countDecimals,
	roundDecimals,
	parseTipInput,
	renderTip,
	sanitizeMarkup,
	supportsTouch,
	resolveCarouselOptions,
	resolveCollapseOptions,
	resolveDropdownOptions,
	adoptHosts,
	escapeSelector,
	resolveElement,
	resolveModalOptions,
	resolveOffcanvasOptions,
	resolveOffset,
	parsePopper,
	resolveScalar,
	resolveScrollspyOptions,
	parseSerializable,
	resolveTipOptions,
	resolveTipDelegate,
	readTipLabel,
	computeTipPlacement,
	renderTipSlot,
	cloneTipTemplate,
	resolveToastOptions,
	collectTargets,
	resolveSelector,
	generateId,
	hasModalOutside,
	matchesDisabledCommand,
	matchesDisabledElement,
	matchesShortcut,
	describeCopierResult,
	buildButtonLabel,
	buildIcon,
	computeMonthCount,
	readLanguage,
	writeStatus,
	writeText,
	buildCopierIcon,
	inferCopierPaint,
	holdWidth,
	VeneerHold,
	VENEER_CONFIRM_ICON,
	VENEER_COPIER_ICONS,
	resolveClearTarget,
	resolveCommandTarget,
	buildVeneerError,
	describeSplitterSize,
	findTabStop,
	isFloaterPlace,
	scheduleFormReset,
	isFloaterPoint,
	resolveFloaterPoint,
	matchesFloaterSpot,
	resolveFloaterOptions,
	readFloaterAnatomy,
	readFloaterGeometry,
	readFloaterMarkup,
	computeFloaterNearest,
	computeFloaterPress,
	computeFloaterRelease,
	computeFloaterStep,
	readModeMarkup,
	readTreeMarkup,
	readAutocompleteAnatomy,
	isHTMLElement,
	findNeighbor,
	collectFocusable,
	findOpener,
	returnFocus,
	resolveFocusReturn,
	showPane,
	bindEventMap,
	bindTouch,
	emitBootstrapEvent,
	readScrollbar,
	reflow,
	awaitTransition,
	toggleOverlay,
	bindFocusReturn,
	computeArrowCoordinate,
	computePlacementArea,
	computePlacementBox,
	computePlacementMargin,
	readPlacement,
	buildPlacementFallback,
	resolvePlacementInset,
	resolvePlacementOptions,
	resolvePlacementOverflow,
	BOOTSTRAP_ALERT_EVENTS,
	BOOTSTRAP_MODAL_EVENTS,
	BOOTSTRAP_OFFCANVAS_EVENTS,
	BOOTSTRAP_OFFCANVAS_PANEL,
	BootstrapButton,
	BootstrapBackdrop,
	BootstrapCloser,
	BootstrapTrap,
	BootstrapLock,
	BootstrapToast,
	createBootstrapToastPlugin,
	VeneerRegistry,
	buildPlugin,
	createBootstrapButtonPlugin,
	resolvePlugins,
	resolveDismissTarget,
	resolveDropdownToggle,
	collectSubmenus,
	findParentMenu,
	readMenuMarkup,
	readRoveMarkup,
	findSubmenuPlacement,
	focusDropdownItem,
	VENEER_DRAG_SCROLL,
	computeDragScroll,
	computeDragSlot,
	auditIntakeFiles,
	emitVeneerEvent,
	hasIntakeFiles,
	matchesEditableTarget,
	projectVeneerProperty,
	readIntakePayload,
	readCopierMarkup,
	readIntakeMarkup,
	readIntakeSnapshot,
	readSplitterAnatomy,
	readSplitterGeometry,
	readResizerAnatomy,
	readResizerGeometry,
	computeResizerRange,
	computeResizerSizes,
	hasAuthoredName,
	restoreVeneerProperties,
	computeFold,
	computeMatch,
	readListboxOption,
	matchesListboxLabel,
	readTaggerMarkup,
	readClockMarkup,
	readTimerMarkup,
	readPasswordLabel,
	readPasswordMarkup,
	readPlayerMarkup,
	describePasswordNotice,
	readCalendarMarks,
	readCalendarMarkup,
	shiftCalendarDay,
	shiftCalendarMonth,
	describeCalendarCount,
	describeWizardNotice,
	computeClockTime,
	renderTimerDuration,
	readListboxAnatomy,
	hasHiddenAncestor,
	describeListboxCount,
	describeTreeMove,
	buildStatusOutput,
	computeTreeBranchEnd,
	computeTreeSlot,
	placeNode,
	computeTreeMove,
	computeTreeStep,
	buildEditorFence,
	buildEditorItems,
	buildEditorList,
	buildEditorQuotes,
	buildEditorRange,
	cleanEditorLine,
	cleanEditorPaste,
	collectEditorLines,
	collectEditorNodes,
	computeEditorLines,
	fillEditorMarkup,
	findEditorMark,
	writeEditorBox,
	readEditorWords,
	matchesEditorMark,
	findEditorBox,
	VENEER_EDITOR_SCHEMES,
	isEditorAddress,
	isEditorBlock,
	markEditorNodes,
	measureEditorLine,
	readEditorLines,
	readEditorMarkup,
	readEditorSeat,
	readEditorStart,
	renderEditorLines,
	renderEditorMarkup,
	wrapEditorNodes,
	wrapEditorRange,
	destroyComponent,
} from '@src/browser'
import { ATTRIBUTE_NAMES, isVeneerError } from '@src/core'
import { describe, expect, expectTypeOf, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import * as browser from '@src/browser'
import guide from '../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

describe('executeCleanup', () => {
	it('runs cleanup steps in order and accepts no work', () => {
		const steps = createRecorder<readonly [string]>()
		expect(() => browser.executeCleanup([])).not.toThrow()
		browser.executeCleanup([
			() => steps.handler('listeners'),
			() => steps.handler('projection'),
			() => steps.handler('registration'),
		])
		expect(steps.calls).toEqual([['listeners'], ['projection'], ['registration']])
	})
	it('attempts every cleanup step before rethrowing the first exact failure', () => {
		const steps = createRecorder<readonly [string]>()
		const first = new Error('First cleanup failure')
		const later = new Error('Later cleanup failure')
		const result = attempt(() =>
			browser.executeCleanup([
				() => {
					steps.handler('first')
					throw first
				},
				() => {
					steps.handler('later')
					throw later
				},
				() => steps.handler('registration'),
			]),
		)
		expect(result).toEqual({ success: false, error: first })
		expect(result.success ? undefined : result.error).toBe(first)
		expect(steps.calls).toEqual([['first'], ['later'], ['registration']])
	})
})

describe('resolveCollaborator', () => {
	it('borrows a live base without invoking its builder or transferring ownership', () => {
		const element = document.createElement('button')
		const registry = new VeneerRegistry(document)
		const context = registry.context(createBootstrapButtonPlugin())
		const incumbent = new BootstrapButton(element, context)
		const builds = createRecorder<readonly [ComponentContext<BootstrapButtonInterface>]>()
		try {
			const resolved = browser.resolveCollaborator(element, context, (supplied) => {
				builds.handler(supplied)
				return new BootstrapButton(element, supplied)
			})
			expect(resolved).toEqual({ component: incumbent, owned: false })
			expect(Object.isFrozen(resolved)).toBe(true)
			expect(builds.count).toBe(0)
		} finally {
			incumbent.dispose()
		}
	})
	it('creates a missing base through the passed context and records ownership', () => {
		const element = document.createElement('button')
		const registry = new VeneerRegistry(document)
		const plugin = createBootstrapButtonPlugin()
		const context = registry.context(plugin)
		const builds = createRecorder<readonly [ComponentContext<BootstrapButtonInterface>]>()
		try {
			const resolved = browser.resolveCollaborator(element, context, (supplied) => {
				builds.handler(supplied)
				return new BootstrapButton(element, supplied)
			})
			expect(resolved.owned).toBe(true)
			expect(Object.isFrozen(resolved)).toBe(true)
			expect(builds.count).toBe(1)
			expect(builds.calls[0]?.[0]).toBe(context)
			expect(registry.component(plugin, element)).toBe(resolved.component)
		} finally {
			context.component(element)?.dispose()
		}
	})
	it('creates an owned replacement when the incumbent is destroyed', () => {
		const element = document.createElement('button')
		const registry = new VeneerRegistry(document)
		const plugin = createBootstrapButtonPlugin()
		const context = registry.context(plugin)
		const incumbent = new BootstrapButton(element, context)
		incumbent.dispose()
		const stale = Object.freeze<ComponentContext<BootstrapButtonInterface>>({
			...context,
			component: () => incumbent,
		})
		const builds = createRecorder<readonly [ComponentContext<BootstrapButtonInterface>]>()
		try {
			expect(stale.component(element)).toBe(incumbent)
			expect(incumbent.isDisposed()).toBe(true)
			const resolved = browser.resolveCollaborator(element, stale, (supplied) => {
				builds.handler(supplied)
				return new BootstrapButton(element, supplied)
			})
			expect(resolved.owned).toBe(true)
			expect(resolved.component).not.toBe(incumbent)
			expect(resolved.component.isDisposed()).toBe(false)
			expect(Object.isFrozen(resolved)).toBe(true)
			expect(builds.count).toBe(1)
			expect(builds.calls[0]?.[0]).toBe(stale)
			expect(registry.component(plugin, element)).toBe(resolved.component)
		} finally {
			context.component(element)?.dispose()
		}
	})
})

const ROUTE_SHOWS = {
	Modal: (host: HTMLElement) => createBootstrapModal(host).show(),
	Offcanvas: (host: HTMLElement) => createBootstrapOffcanvas(host).show(),
}

describe('touch workaround ownership', () => {
	it.each([false, true])('reads touch support from the navigator, touch=%s', async (enabled) => {
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled, maxTouchPoints: 1 })
		try {
			expect(supportsTouch(document)).toBe(enabled)
			expect(supportsTouch(document.implementation.createHTMLDocument())).toBe(enabled)
		} finally {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
		}
	})
	it('reads touch support from the ontouchstart property alone', () => {
		const other = document.implementation.createHTMLDocument()
		Reflect.set(other.documentElement, 'ontouchstart', null)
		expect(navigator.maxTouchPoints).toBe(0)
		expect(supportsTouch(other)).toBe(true)
		expect(supportsTouch(document)).toBe(false)
	})
	it('resolves the host a command button names, and nothing for another element or an absent host', () => {
		const root = render(
			'<section id="command-host"><p>Load</p></section><button command="--copy" commandfor="command-host">Copy</button><button command="--copy" commandfor="command-absent">Copy</button>',
		)
		const [named, absent] = root.querySelectorAll('button')
		try {
			expect(resolveCommandTarget(requireValue(named))).toEqual([root.querySelector('section')])
			expect(resolveCommandTarget(requireValue(absent))).toEqual([])
			expect(resolveCommandTarget(requireValue(root.querySelector('p')))).toEqual([])
		} finally {
			root.remove()
		}
	})
	it('identifies command events from disabled, aria-disabled, and .disabled sources while passing enabled or sourceless events', () => {
		const root = render(
			'<section id="disabled-cmd-host"></section>' +
				'<button id="cmd-on" type="button" command="--probe" commandfor="disabled-cmd-host">On</button>' +
				'<button id="cmd-aria" type="button" command="--probe" commandfor="disabled-cmd-host" aria-disabled="true">Aria</button>' +
				'<button id="cmd-off" type="button" disabled>Off</button>' +
				'<button id="cmd-class" type="button" class="disabled">Class</button>' +
				'<button id="cmd-false" type="button" aria-disabled="false">False</button>',
		)
		const host = requireValue(root.querySelector('#disabled-cmd-host'))
		const on = requireValue(root.querySelector<HTMLButtonElement>('#cmd-on'))
		const aria = requireValue(root.querySelector<HTMLButtonElement>('#cmd-aria'))
		const off = requireValue(root.querySelector<HTMLButtonElement>('#cmd-off'))
		const marked = requireValue(root.querySelector<HTMLButtonElement>('#cmd-class'))
		const active = requireValue(root.querySelector<HTMLButtonElement>('#cmd-false'))
		const dispatched: boolean[] = []
		host.addEventListener('command', (event) => dispatched.push(matchesDisabledCommand(event)))
		try {
			on.click()
			aria.click()
			expect(dispatched).toStrictEqual([false, true])
			expect([
				matchesDisabledCommand(new Event('command')),
				matchesDisabledCommand(Object.assign(new Event('command'), { source: null })),
				matchesDisabledCommand(Object.assign(new Event('command'), { source: { disabled: true } })),
				matchesDisabledCommand(Object.assign(new Event('command'), { source: on })),
				matchesDisabledCommand(Object.assign(new Event('command'), { source: active })),
				matchesDisabledCommand(Object.assign(new Event('command'), { source: off })),
				matchesDisabledCommand(Object.assign(new Event('command'), { source: aria })),
				matchesDisabledCommand(Object.assign(new Event('command'), { source: marked })),
			]).toStrictEqual([false, false, false, false, false, true, true, true])
		} finally {
			root.remove()
		}
	})
	it('names the option, its reason, and the code of the family in the error of a refused option', () => {
		const error = buildVeneerError(
			{ reason: 'missing', path: ['select'], key: 'select' },
			'VeneerListbox',
			'LISTBOX_OPTIONS',
		)
		expect(error).toMatchObject({
			code: 'LISTBOX_OPTIONS',
			context: { key: 'select', reason: 'missing' },
		})
		expect(error.message).toContain('VeneerListbox')
		expect(error.message).toContain('select')
	})
	it('words a splitter size as a rounded percentage, and 0 as collapsed', () => {
		expect([0, 33.4, 66.6].map(describeSplitterSize)).toStrictEqual(['Collapsed', '33%', '67%'])
	})
	it('reads the known color mode and print values of a host alone', () => {
		const host = build('div')
		expect(readModeMarkup(host)).toStrictEqual({})
		host.setAttribute('data-vn-mode', 'dark')
		host.setAttribute('data-vn-mode-print', 'light')
		expect(readModeMarkup(host)).toStrictEqual({ choice: 'dark', print: 'light' })
		host.setAttribute('data-vn-mode', 'sepia')
		host.setAttribute('data-vn-mode-print', 'sepia')
		expect(readModeMarkup(host)).toStrictEqual({})
	})
	it('reads the reorder and checkable presence of a tree host', () => {
		const host = build('div')
		expect(readTreeMarkup(host)).toStrictEqual({})
		host.setAttribute('data-vn-reorder', 'false')
		host.setAttribute('data-vn-checkable', '')
		expect(readTreeMarkup(host)).toStrictEqual({ reorder: {}, checkable: true })
	})
	it('reads the field of an autocomplete host, and refuses a list in flow', () => {
		const popup = renderListboxFixture()
		const inflow = renderListboxFixture({ popup: false })
		try {
			expect(readAutocompleteAnatomy(popup.host)).toStrictEqual(readListboxAnatomy(popup.host))
			expect(() => readAutocompleteAnatomy(inflow.host)).toThrow(
				expect.objectContaining({ code: 'AUTOCOMPLETE_PRESENTATION' }),
			)
		} finally {
			popup.root.remove()
			inflow.root.remove()
		}
	})
	it('resolves clear targets outside an input group and refuses unavailable fields', () => {
		const root = render(
			'<div data-vn-autocomplete><fieldset><div class="input-group"><input id="clear-leaf" type="search"></div></fieldset><div popover="manual"></div></div><button command="--clear" commandfor="clear-leaf">Clear</button>',
		)
		const input = requireValue(root.querySelector('input'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-autocomplete]'))
		const button = requireValue(root.querySelector('button'))
		try {
			expect(resolveClearTarget(button)).toEqual([host])
			input.readOnly = true
			expect(resolveClearTarget(button)).toEqual([])
			input.readOnly = false
			requireValue(root.querySelector('fieldset')).disabled = true
			expect(resolveClearTarget(button)).toEqual([])
			requireValue(root.querySelector('fieldset')).disabled = false
			input.setAttribute('aria-disabled', 'true')
			expect(resolveClearTarget(button)).toEqual([])
			input.removeAttribute('aria-disabled')
			host.removeAttribute('data-vn-autocomplete')
			expect(resolveClearTarget(button)).toEqual([])
		} finally {
			root.remove()
		}
	})
	it('records the aria-disabled restricted-route departure from Bootstrap', async () => {
		const label = 'helpers:aria-disabled'
		const rows = ledger.rows.filter((row) => row.scenario === label)
		// Each named route: its plugin, markup, trigger, panel, whether the trigger dismisses, and the class that marks the panel's change; an opening offcanvas carries showing until its slide ends.
		// The trailing columns list how a route opens its panel first and which panel Bootstrap hides.
		for (const [name, plugin, markup, trigger, panel, dismisses, marker, shows, hides] of [
			[
				'alert dismiss',
				'Alert',
				'<div class="alert show"><button data-bs-dismiss="alert" aria-disabled="true">Dismiss</button></div>',
				'button',
				'.alert',
				true,
				'show',
				[],
				[],
			],
			[
				'toast dismiss',
				'Toast',
				'<div class="toast show" data-bs-animation="false" data-bs-autohide="false"><button data-bs-dismiss="toast" aria-disabled="true">Dismiss</button></div>',
				'button',
				'.toast',
				true,
				'show',
				[],
				[],
			],
			[
				'modal dismiss',
				'Modal',
				'<div id="panel" class="modal" tabindex="-1" data-bs-backdrop="false"><div class="modal-dialog"><div class="modal-content"><button data-bs-dismiss="modal" aria-disabled="true">Dismiss</button></div></div></div>',
				'button',
				'#panel',
				true,
				'show',
				['Modal'],
				[],
			],
			[
				'offcanvas dismiss',
				'Offcanvas',
				'<div id="panel" class="offcanvas offcanvas-start" tabindex="-1" data-bs-backdrop="false" data-bs-scroll="true"><button data-bs-dismiss="offcanvas" aria-disabled="true">Dismiss</button></div>',
				'button',
				'#panel',
				true,
				'show',
				['Offcanvas'],
				['#panel'],
			],
			[
				'offcanvas toggle',
				'Offcanvas',
				'<button id="open" data-bs-toggle="offcanvas" data-bs-target="#panel" aria-disabled="true">Open</button><div id="panel" class="offcanvas offcanvas-start" tabindex="-1" data-bs-backdrop="false" data-bs-scroll="true"></div>',
				'#open',
				'#panel',
				false,
				'showing',
				[],
				[],
			],
			[
				'tab toggle',
				'Tab',
				'<ul class="nav"><li><a id="first" class="nav-link active" href="#first-pane" data-bs-toggle="tab">First</a></li><li><a id="second" class="nav-link" href="#second-pane" data-bs-toggle="tab" aria-disabled="true">Second</a></li></ul><div class="tab-content"><div id="first-pane" class="tab-pane active">First</div><div id="second-pane" class="tab-pane">Second</div></div>',
				'#second',
				'#second',
				false,
				'active',
				[],
				[],
			],
		] as const) {
			const root = render(markup)
			document.body.append(root)
			const oracle = await createOracle({ plugin, markup: root.innerHTML })
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			try {
				for (const show of shows) {
					oracle.call(requireValue(oracle.root.querySelector<HTMLElement>(panel)), 'show')
					ROUTE_SHOWS[show](requireValue(root.querySelector<HTMLElement>(panel)))
					for (const container of [oracle.root, root])
						await waitForCondition(
							`${name} shown`,
							() => {
								const classes = requireValue(container.querySelector(panel)).classList
								return classes.contains('show') && !classes.contains('showing')
							},
							{ budget: 2000 },
						)
				}
				requireValue(oracle.root.querySelector<HTMLElement>(trigger)).click()
				requireValue(root.querySelector<HTMLElement>(trigger)).click()
				// An offcanvas hides through its slide transition, so Bootstrap's hide settles before the readings.
				for (const hidden of hides)
					await waitForCondition(
						`${name} hidden by Bootstrap`,
						() => !requireValue(oracle.root.querySelector(hidden)).classList.contains('show'),
						{ budget: 2000 },
					)
				const [expected, actual] = [oracle.root, root].map((container) => {
					const changed = container.querySelector(panel)?.classList.contains(marker) === true
					return [
						{
							label,
							results: [
								{
									path: '$',
									property: 'retained',
									value: String(dismisses ? changed : !changed),
								},
							],
						},
					]
				})
				// A refused trigger changes nothing in the engine, and Bootstrap, which reads no aria-disabled, acts.
				// The route name travels in the compared value so a red reading names its route.
				expect({
					name,
					...ledger.compare(requireValue(expected), requireValue(actual), rows),
				}).toEqual({
					name,
					differences: [],
					unused: [],
				})
				expect({
					name,
					count: ledger.compare(requireValue(expected), requireValue(actual), []).differences
						.length,
				}).toEqual({ name, count: 1 })
				expect({
					name,
					count: ledger.compare(requireValue(actual), requireValue(actual), rows).unused.length,
				}).toEqual({ name, count: 1 })
			} finally {
				scope.destroy()
				root.remove()
				oracle.destroy()
			}
		}
	})
	it('describes copy results by exception name and keeps aria-disabled opt-in', () => {
		expect(describeCopierResult(undefined)).toBe('Copied')
		expect(describeCopierResult(new DOMException('Untrusted wording', 'NotAllowedError'))).toBe(
			'Clipboard access was denied. Select and copy the text instead.',
		)
		expect(describeCopierResult(new DOMException('Untrusted wording', 'NotSupportedError'))).toBe(
			'Clipboard copying is unavailable. Select and copy the text instead.',
		)
		expect(describeCopierResult(new DOMException('Untrusted wording', 'UnknownError'))).toBe(
			'The text could not be copied. Select and copy the text instead.',
		)
		const button = document.createElement('button')
		button.setAttribute('aria-disabled', 'true')
		expect(matchesDisabledElement(button)).toBe(false)
		expect(matchesDisabledElement(button, true)).toBe(true)
		button.setAttribute('aria-disabled', 'false')
		expect(matchesDisabledElement(button, true)).toBe(false)
	})
	it('finds a visible modal surface outside an element and passes one that is hidden or holds it', () => {
		const root = render(
			'<div role="dialog" aria-modal="true" hidden>Draft</div><div role="dialog" aria-modal="true" id="open"><button>Send</button></div><dialog>Native</dialog><button id="page">Page</button>',
		)
		const open = requireValue(root.querySelector<HTMLElement>('#open'))
		const page = requireValue(root.querySelector<HTMLElement>('#page'))
		const native = requireValue(root.querySelector('dialog'))
		try {
			expect(hasModalOutside(page)).toBe(true)
			expect(hasModalOutside(requireValue(open.querySelector('button')))).toBe(false)
			open.hidden = true
			expect(hasModalOutside(page)).toBe(false)
			native.show()
			expect(hasModalOutside(page)).toBe(false)
			native.close()
			native.showModal()
			expect([hasModalOutside(page), hasModalOutside(native)]).toStrictEqual([true, false])
		} finally {
			native.close()
			root.remove()
		}
	})
	it.each<readonly [name: string, init: KeyboardEventInit, matched: boolean]>([
		['Control and the letter', { key: 'k', code: 'KeyK', ctrlKey: true }, true],
		['Meta and the letter under Caps Lock', { key: 'K', code: 'KeyK', metaKey: true }, true],
		['the place of a Cyrillic letter', { key: 'л', code: 'KeyK', ctrlKey: true }, true],
		['the place of another Latin letter', { key: 'e', code: 'KeyK', ctrlKey: true }, false],
		['the place of a punctuation mark', { key: ',', code: 'KeyK', ctrlKey: true }, false],
		['a named key', { key: 'Enter', code: 'KeyK', ctrlKey: true }, false],
		['the letter alone', { key: 'k', code: 'KeyK' }, false],
		['Shift too', { key: 'K', code: 'KeyK', ctrlKey: true, shiftKey: true }, false],
		['Alt too', { key: 'k', code: 'KeyK', ctrlKey: true, altKey: true }, false],
		['a repeat', { key: 'k', code: 'KeyK', ctrlKey: true, repeat: true }, false],
		['a composition', { key: 'k', code: 'KeyK', ctrlKey: true, isComposing: true }, false],
	])('reads the shortcut of a letter from %s', (_name, init, matched) => {
		expect(matchesShortcut(new KeyboardEvent('keydown', init), 'k')).toBe(matched)
	})
	it('reads the shortcut of a digit from its key alone, and no press that a listener prevented', () => {
		const digit = new KeyboardEvent('keydown', { key: '1', code: 'Digit1', ctrlKey: true })
		const accent = new KeyboardEvent('keydown', { key: 'é', code: 'Digit2', ctrlKey: true })
		const held = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, cancelable: true })
		held.preventDefault()
		expect([
			matchesShortcut(digit, '1'),
			matchesShortcut(accent, '2'),
			matchesShortcut(held, 'k'),
		]).toStrictEqual([true, false, false])
	})
	it('generates an id with the prefix it takes, and another one for each call', () => {
		const ids = Array.from({ length: 50 }, () => generateId(document, 'port-'))
		expect(ids.filter((id) => !/^port-\d+$/u.test(id))).toStrictEqual([])
		expect(new Set(ids).size).toBe(50)
	})
	it('builds a one-word button label that keeps icons and a hidden name hidden', () => {
		const root = render(
			'<button id="text">Copy<span class="visually-hidden"> link</span></button><button id="icon-text"><svg aria-hidden="true"></svg> Copy note</button><button id="icon-only"><svg aria-hidden="true"></svg><span class="visually-hidden">Copy number</span></button><button id="blank"></button>',
		)
		try {
			const [text, iconText, iconOnly, blank] = ['text', 'icon-text', 'icon-only', 'blank'].map(
				(id) => buildButtonLabel(requireValue(root.querySelector(`#${id}`)), 'Copied'),
			)
			expect(text?.map((node) => node.textContent)).toEqual(['Copied'])
			expect(text?.[0]?.nodeType).toBe(Node.TEXT_NODE)
			expect(iconText?.[0]).toBe(root.querySelector('#icon-text svg'))
			expect(iconText?.[1]?.textContent).toBe(' Copied')
			expect(iconOnly?.[0]).toBe(root.querySelector('#icon-only svg'))
			expect(iconOnly?.[1]).toBeInstanceOf(HTMLSpanElement)
			expect(iconOnly?.[1]?.textContent).toBe('Copied')
			expect(iconOnly?.[1] instanceof Element && iconOnly[1].className).toBe('visually-hidden')
			expect(blank?.map((node) => node.textContent)).toEqual(['Copied'])
			expect(root.querySelector('#text')?.textContent).toBe('Copy link')
		} finally {
			root.remove()
		}
	})
	it('judges a connected button label by rendering, so hidden text keeps the button icon-only', () => {
		const root = render(
			'<button id="rendered"><svg aria-hidden="true"></svg><span style="display:none">Copy</span></button><button id="shown"><svg aria-hidden="true"></svg><span>Copy</span></button>',
		)
		document.body.append(root)
		try {
			const rendered = buildButtonLabel(requireValue(root.querySelector('#rendered')), 'Copied')
			expect(rendered[1]).toBeInstanceOf(HTMLSpanElement)
			expect(rendered[1] instanceof Element && rendered[1].className).toBe('visually-hidden')
			const shown = buildButtonLabel(requireValue(root.querySelector('#shown')), 'Copied')
			expect(shown[1]?.nodeType).toBe(Node.TEXT_NODE)
			expect(shown[1]?.textContent).toBe(' Copied')
		} finally {
			root.remove()
		}
	})
	it('builds an icon of one path at the size it receives, and at 16 by 16 without one', () => {
		const icons = [
			buildIcon(document, 'M0 8h16'),
			buildIcon(document.implementation.createHTMLDocument(), 'M8 0v16', 24, 12.5),
		]
		expect(
			icons.map((icon) => [
				icon.getAttribute('width'),
				icon.getAttribute('height'),
				icon.querySelector('path')?.getAttribute('d'),
				icon.ownerDocument === document,
			]),
		).toStrictEqual([
			['16', '16', 'M0 8h16', true],
			['24', '12.5', 'M8 0v16', false],
		])
	})
	it('builds a decorative icon in the current text color that takes no press', () => {
		const icon = buildIcon(document, VENEER_CONFIRM_ICON)
		expect(icon.namespaceURI).toBe('http://www.w3.org/2000/svg')
		expect(icon.getAttribute('aria-hidden')).toBe('true')
		expect(icon.getAttribute('focusable')).toBe('false')
		expect(icon.getAttribute('fill')).toBe('currentColor')
		expect(icon.getAttribute('viewBox')).toBe('0 0 16 16')
		expect(icon.getAttribute('pointer-events')).toBe('none')
		expect(icon.querySelector('path')?.getAttribute('d')).toBe(VENEER_CONFIRM_ICON)
		expect(icon.textContent).toBe('')
	})
	it('infers the success and danger classes of the same fill for a theme button only', () => {
		const cases = [
			[
				'btn btn-sm btn-outline-secondary',
				{
					rest: 'btn-outline-secondary',
					wait: 'btn-outline-secondary',
					copied: 'btn-outline-success',
					failed: 'btn-outline-danger',
				},
			],
			[
				'btn btn-primary',
				{
					rest: 'btn-primary',
					wait: 'btn-secondary',
					copied: 'btn-success',
					failed: 'btn-danger',
				},
			],
			[
				'btn btn-danger',
				{
					rest: 'btn-danger',
					wait: 'btn-secondary',
					copied: 'btn-success',
					failed: 'btn-danger',
				},
			],
			[
				'btn btn-outline-danger',
				{
					rest: 'btn-outline-danger',
					wait: 'btn-outline-secondary',
					copied: 'btn-outline-success',
					failed: 'btn-outline-danger',
				},
			],
			[
				'btn btn-outline-success',
				{
					rest: 'btn-outline-success',
					wait: 'btn-outline-secondary',
					copied: 'btn-outline-success',
					failed: 'btn-outline-danger',
				},
			],
			[
				'btn btn-success',
				{
					rest: 'btn-success',
					wait: 'btn-secondary',
					copied: 'btn-success',
					failed: 'btn-danger',
				},
			],
			[
				'btn btn-body',
				{
					rest: 'btn-body',
					wait: 'btn-outline-secondary',
					copied: 'btn-outline-success',
					failed: 'btn-outline-danger',
				},
			],
			['btn btn-link', undefined],
			['dropdown-item', undefined],
			['btn-outline-primary-subtle', undefined],
		] as const
		for (const [className, expected] of cases) {
			const button = document.createElement('button')
			button.className = className
			expect(inferCopierPaint(button)).toEqual(expected)
		}
	})
	it('builds a spinner, a check, and an x in the box and the alignment of an icon', () => {
		const root = render(
			'<svg class="bi bi-copy flex-shrink-0" width="20" height="18" style="vertical-align: -3px"></svg>',
		)
		try {
			const icon = requireValue(root.querySelector('svg'))
			for (const state of ['copied', 'failed'] as const) {
				const mark = buildCopierIcon(icon, state)
				expect(mark.querySelector('path')?.getAttribute('d')).toBe(VENEER_COPIER_ICONS[state])
				expect([mark.getAttribute('width'), mark.getAttribute('height')]).toEqual(['20', '18'])
				expect([...mark.classList]).toEqual(['bi', 'flex-shrink-0'])
				expect(mark.getAttribute('aria-hidden')).toBe('true')
			}
			const spinner = buildCopierIcon(icon, 'wait')
			icon.after(spinner)
			expect([...spinner.classList]).toEqual(['spinner-border', 'flex-shrink-0'])
			expect(getComputedStyle(spinner).verticalAlign).toBe('-3px')
			expect(getComputedStyle(spinner).getPropertyValue('--bs-spinner-width')).toBe('20px')
			expect(spinner.getAttribute('aria-hidden')).toBe('true')
		} finally {
			root.remove()
		}
	})
	it('reads a known copier format from the host and nothing from an absent, empty, or unknown one', () => {
		const host = document.createElement('table')
		expect(readCopierMarkup(host)).toEqual({})
		for (const format of ['text/html', 'image/png', 'image/svg+xml']) {
			host.setAttribute('data-vn-copier-format', format)
			expect(readCopierMarkup(host)).toEqual({ format })
		}
		for (const format of ['', 'text/rtf', 'TEXT/HTML', ' text/html']) {
			host.setAttribute('data-vn-copier-format', format)
			expect(readCopierMarkup(host)).toEqual({})
		}
	})
	it('holds a rendered width and restores an absent or authored style attribute', () => {
		const root = render(
			'<button id="bare" class="btn">Remove</button><button id="styled" class="btn" style="color: red">Remove</button><button id="hidden" hidden>Remove</button>',
		)
		try {
			for (const id of ['bare', 'styled']) {
				const button = requireValue(root.querySelector<HTMLElement>(`#${id}`))
				const authored = button.getAttribute('style')
				const width = button.getBoundingClientRect().width
				const hold = new VeneerHold()
				holdWidth(button, hold)
				expect(Number.parseFloat(button.style.minWidth)).toBeCloseTo(width, 3)
				button.textContent = 'X'
				expect(button.getBoundingClientRect().width).toBeCloseTo(width, 1)
				hold.release()
				expect(button.getAttribute('style')).toBe(authored)
			}
			const hidden = requireValue(root.querySelector<HTMLElement>('#hidden'))
			const hold = new VeneerHold()
			holdWidth(hidden, hold)
			expect(hidden.hasAttribute('style')).toBe(false)
			hold.release()
		} finally {
			root.remove()
		}
	})

	it('builds an empty polite output that speaks its whole text, named only when a label is given', () => {
		const named = buildStatusOutput(document, 'Move status')
		const plain = buildStatusOutput(document)
		const attributes =
			'class="status-tooltip visually-hidden" aria-live="polite" aria-atomic="true"'
		expect(named.outerHTML).toBe(`<output ${attributes} aria-label="Move status"></output>`)
		expect(plain.outerHTML).toBe(`<output ${attributes}></output>`)
		expect([named.parentNode, named.ownerDocument]).toEqual([null, document])
	})

	it('returns abandoned focus through available targets without stealing outside focus', () => {
		const root = render(
			'<button id="opener">Open</button><button id="disabled" disabled>Disabled</button><div id="inert" inert><button>Inert</button></div><button id="hidden" hidden>Hidden</button><div id="plain">Plain</div><button id="fallback">Fallback</button><div id="surface" tabindex="-1"><button id="inside">Inside</button></div>',
		)
		document.body.append(root)
		const surface = requireValue(root.querySelector<HTMLElement>('#surface'))
		const opener = requireValue(root.querySelector<HTMLButtonElement>('#opener'))
		const fallback = requireValue(root.querySelector<HTMLButtonElement>('#fallback'))
		try {
			opener.focus()
			expect(findOpener(surface)).toBe(opener)
			requireValue(surface.querySelector('button')).focus()
			expect(findOpener(surface, opener)).toBe(opener)
			opener.remove()
			returnFocus(surface, opener, {
				fallback: [
					requireValue(root.querySelector<HTMLElement>('#disabled')),
					requireValue(root.querySelector<HTMLElement>('#inert button')),
					requireValue(root.querySelector<HTMLElement>('#hidden')),
					requireValue(root.querySelector<HTMLElement>('#plain')),
					fallback,
				],
			})
			expect(document.activeElement).toBe(fallback)
			root.prepend(opener)
			returnFocus(surface, opener)
			expect(document.activeElement).toBe(fallback)
			opener.remove()
			fallback.blur()
			returnFocus(surface, opener, { fallback: ['#missing', '#disabled', '#fallback'] })
			expect(document.activeElement).toBe(fallback)
			expect(resolveFocusReturn({ fallback: ['#missing', '#fallback'] }, document)).toEqual({
				fallback: [fallback],
			})
			expect(resolveFocusReturn(true, document)).toBe(true)
			expect(resolveFocusReturn('true', document)).toBe(false)
		} finally {
			root.remove()
		}
	})
	it('keeps fallback functions and preventScroll when resolving focus return', () => {
		const root = render(
			'<button id="fallback">Fallback</button><div id="config" data-bs-config=\'{"returnFocus":{"fallback":["#fallback"],"preventScroll":true}}\'></div><div id="attr" data-bs-return-focus=\'{"fallback":["#fallback"],"preventScroll":true}\'></div>',
		)
		document.body.append(root)
		const fallback = requireValue(root.querySelector<HTMLButtonElement>('#fallback'))
		const fromConfig = requireValue(root.querySelector<HTMLElement>('#config'))
		const fromAttr = requireValue(root.querySelector<HTMLElement>('#attr'))
		const finder = fallback.closest.bind(fallback, '#fallback')
		try {
			expect(
				resolveFocusReturn(
					{ fallback: ['#missing', finder, '#fallback'], preventScroll: true },
					document,
				),
			).toEqual({ fallback: [finder, fallback], preventScroll: true })
			expect(resolveFocusReturn({ fallback: [finder], preventScroll: false }, document)).toEqual({
				fallback: [finder],
				preventScroll: false,
			})
			expect(resolveFocusReturn({ preventScroll: true }, document)).toEqual({
				fallback: [],
				preventScroll: true,
			})
			expect(
				resolveFocusReturn({ fallback: ['#fallback'], preventScroll: 'yes' }, document),
			).toEqual({ fallback: [fallback] })
			expect(resolveModalOptions(parseBootstrapInput(fromConfig)).returnFocus).toEqual({
				fallback: [fallback],
				preventScroll: true,
			})
			expect(resolveModalOptions(parseBootstrapInput(fromAttr)).returnFocus).toEqual({
				fallback: [fallback],
				preventScroll: true,
			})
		} finally {
			root.remove()
		}
	})
	it('returns focus to the target ahead of a live opener', () => {
		const root = render(
			'<button id="opener">Open</button><button id="target">Target</button><button id="fallback">Fallback</button><div id="surface" tabindex="-1"><button id="inside">Inside</button></div>',
		)
		document.body.append(root)
		const surface = requireValue(root.querySelector<HTMLElement>('#surface'))
		const inside = requireValue(root.querySelector<HTMLButtonElement>('#inside'))
		const opener = requireValue(root.querySelector<HTMLButtonElement>('#opener'))
		const target = requireValue(root.querySelector<HTMLButtonElement>('#target'))
		const fallback = requireValue(root.querySelector<HTMLButtonElement>('#fallback'))
		try {
			inside.focus()
			returnFocus(surface, opener, { target: () => target, fallback: [fallback] })
			expect(document.activeElement).toBe(target)
		} finally {
			root.remove()
		}
	})
	it('tries the opener when the target returns nothing or a refused element', () => {
		const root = render(
			'<button id="opener">Open</button><button id="disabled" disabled>Disabled</button><svg id="vector"></svg><button id="hidden" hidden>Hidden</button><div id="plain">Plain</div><button id="fallback">Fallback</button><div id="surface" tabindex="-1"><button id="inside">Inside</button></div>',
		)
		document.body.append(root)
		const surface = requireValue(root.querySelector<HTMLElement>('#surface'))
		const inside = requireValue(root.querySelector<HTMLButtonElement>('#inside'))
		const opener = requireValue(root.querySelector<HTMLButtonElement>('#opener'))
		const disabled = requireValue(root.querySelector<HTMLButtonElement>('#disabled'))
		const vector = requireValue(root.querySelector('#vector'))
		const hidden = requireValue(root.querySelector<HTMLButtonElement>('#hidden'))
		const plain = requireValue(root.querySelector<HTMLElement>('#plain'))
		const fallback = requireValue(root.querySelector<HTMLButtonElement>('#fallback'))
		try {
			for (const candidate of [undefined, null, disabled, vector, hidden, plain, inside]) {
				inside.focus()
				returnFocus(surface, opener, { target: () => candidate, fallback: [fallback] })
				expect(document.activeElement).toBe(opener)
			}
			opener.remove()
			inside.focus()
			returnFocus(surface, opener, { target: () => undefined, fallback: [fallback] })
			expect(document.activeElement).toBe(fallback)
		} finally {
			root.remove()
		}
	})
	it('reports a throwing target and tries the opener', () => {
		const root = render(
			'<button id="opener">Open</button><button id="fallback">Fallback</button><div id="surface" tabindex="-1"><button id="inside">Inside</button></div>',
		)
		document.body.append(root)
		const surface = requireValue(root.querySelector<HTMLElement>('#surface'))
		const inside = requireValue(root.querySelector<HTMLButtonElement>('#inside'))
		const opener = requireValue(root.querySelector<HTMLButtonElement>('#opener'))
		const fallback = requireValue(root.querySelector<HTMLButtonElement>('#fallback'))
		const fault = new Error('target fault')
		const errors = createRecorder<readonly [unknown]>()
		const stopErrors = recordWindowErrors(window, (event) => errors.handler(event.error))
		try {
			inside.focus()
			returnFocus(surface, opener, {
				target: () => {
					throw fault
				},
				fallback: [fallback],
			})
			expect(document.activeElement).toBe(opener)
			expect(errors.count).toBe(1)
			expect(errors.calls[0]?.[0]).toBe(fault)
		} finally {
			stopErrors()
			root.remove()
		}
	})
	it('carries a target function through option resolution and drops a target string of the markup', () => {
		const root = render(
			'<button id="opener" data-bs-toggle="modal" data-bs-target="#attr-modal">Open</button><button id="target">Target</button><button id="fallback">Fallback</button><div id="config" data-bs-config=\'{"returnFocus":{"target":"#target","fallback":["#fallback"]}}\'></div><div id="attr-modal" class="modal" tabindex="-1" data-bs-backdrop="false" data-bs-return-focus=\'{"target":"#target","fallback":["#fallback"]}\'><div class="modal-dialog"><div class="modal-content"><button id="close" data-bs-dismiss="modal">Close</button></div></div></div>',
		)
		document.body.append(root)
		const opener = requireValue(root.querySelector<HTMLButtonElement>('#opener'))
		const target = requireValue(root.querySelector<HTMLButtonElement>('#target'))
		const fallback = requireValue(root.querySelector<HTMLButtonElement>('#fallback'))
		const fromConfig = requireValue(root.querySelector<HTMLElement>('#config'))
		const attrModal = requireValue(root.querySelector<HTMLElement>('#attr-modal'))
		const close = requireValue(root.querySelector<HTMLButtonElement>('#close'))
		const finder = target.closest.bind(target, '#target')
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		try {
			expect(resolveFocusReturn({ target: finder, fallback: ['#fallback'] }, document)).toEqual({
				target: finder,
				fallback: [fallback],
			})
			expect(resolveFocusReturn({ target: '#target', fallback: ['#fallback'] }, document)).toEqual({
				fallback: [fallback],
			})
			expect(resolveFocusReturn({ target, fallback: ['#fallback'] }, document)).toEqual({
				fallback: [fallback],
			})
			expect(
				resolveModalOptions(parseBootstrapInput(fromConfig), {}, document).returnFocus,
			).toEqual({ fallback: [fallback] })
			expect(resolveModalOptions(parseBootstrapInput(attrModal), {}, document).returnFocus).toEqual(
				{
					fallback: [fallback],
				},
			)
			expect(
				resolveOffcanvasOptions(parseBootstrapInput(attrModal), {}, document).returnFocus,
			).toEqual({ fallback: [fallback] })
			expect(
				resolveDropdownOptions(parseBootstrapInput(attrModal), {}, document).returnFocus,
			).toEqual({ fallback: [fallback] })
			opener.focus()
			opener.click()
			expect(attrModal.classList.contains('show')).toBe(true)
			close.focus()
			close.click()
			expect(attrModal.classList.contains('show')).toBe(false)
			expect(document.activeElement).toBe(opener)
		} finally {
			scope.destroy()
			root.remove()
		}
	})
	it('leaves the target uncalled when focus stands outside the closed surface', () => {
		const root = render(
			'<button id="opener">Open</button><button id="outside">Outside</button><button id="target">Target</button><div id="surface" tabindex="-1"><button id="inside">Inside</button></div>',
		)
		document.body.append(root)
		const surface = requireValue(root.querySelector<HTMLElement>('#surface'))
		const opener = requireValue(root.querySelector<HTMLButtonElement>('#opener'))
		const outside = requireValue(root.querySelector<HTMLButtonElement>('#outside'))
		const target = requireValue(root.querySelector<HTMLButtonElement>('#target'))
		const calls = createRecorder<readonly []>()
		try {
			outside.focus()
			returnFocus(surface, opener, {
				target: () => {
					calls.handler()
					return target
				},
			})
			expect(calls.count).toBe(0)
			expect(document.activeElement).toBe(outside)
		} finally {
			root.remove()
		}
	})
	it('calls fallback functions in order, reports thrown errors, and tries later targets', () => {
		const root = render(
			'<button id="disabled" disabled>Disabled</button><svg id="vector"></svg><button id="second">Second</button><div id="surface" tabindex="-1"><button id="inside">Inside</button></div>',
		)
		document.body.append(root)
		const surface = requireValue(root.querySelector<HTMLElement>('#surface'))
		const inside = requireValue(root.querySelector<HTMLButtonElement>('#inside'))
		const disabled = requireValue(root.querySelector<HTMLButtonElement>('#disabled'))
		const vector = requireValue(root.querySelector('#vector'))
		const second = requireValue(root.querySelector<HTMLButtonElement>('#second'))
		const late = build('button', { attributes: { id: 'late' }, text: 'Late' })
		const fault = new Error('fallback fault')
		const order = createRecorder<readonly [string]>()
		const errors = createRecorder<readonly [unknown]>()
		const stopErrors = recordWindowErrors(window, (event) => errors.handler(event.error))
		try {
			inside.focus()
			returnFocus(surface, undefined, {
				fallback: [
					() => {
						order.handler('null')
						return null
					},
					() => {
						order.handler('svg')
						return vector
					},
					() => {
						order.handler('disabled')
						return disabled
					},
					() => {
						order.handler('throw')
						throw fault
					},
					() => {
						order.handler('dynamic')
						root.append(late)
						return late
					},
					() => {
						order.handler('after')
						return second
					},
				],
			})
			expect(document.activeElement).toBe(late)
			expect(order.calls).toEqual([['null'], ['svg'], ['disabled'], ['throw'], ['dynamic']])
			expect(errors.count).toBe(1)
			expect(errors.calls[0]?.[0]).toBe(fault)
		} finally {
			stopErrors()
			root.remove()
		}
	})
	it('honors preventScroll when returning focus to an off-screen target', () => {
		const root = render(
			'<div id="surface" tabindex="-1"><button id="inside">Inside</button></div><div id="scroller" style="height: 150px; overflow: auto;"><div style="height: 2000px; position: relative;"><button id="far" style="position: absolute; top: 1500px;">Far</button></div></div>',
		)
		document.body.append(root)
		const surface = requireValue(root.querySelector<HTMLElement>('#surface'))
		const inside = requireValue(root.querySelector<HTMLButtonElement>('#inside'))
		const scroller = requireValue(root.querySelector<HTMLElement>('#scroller'))
		const far = requireValue(root.querySelector<HTMLButtonElement>('#far'))
		try {
			scroller.scrollTop = 0
			inside.focus()
			returnFocus(surface, undefined, { fallback: [far], preventScroll: true })
			expect(document.activeElement).toBe(far)
			expect(scroller.scrollTop).toBe(0)
			inside.focus()
			scroller.scrollTop = 0
			returnFocus(surface, undefined, { fallback: [far] })
			expect(document.activeElement).toBe(far)
			expect(scroller.scrollTop).toBeGreaterThan(0)
		} finally {
			root.remove()
		}
	})
	it('prefers a related HTML element outside the overlay over the focused element', () => {
		const root = render(
			'<button id="toggle">Actions</button><button id="other">Other</button><svg id="vector"></svg><div id="surface" tabindex="-1"><button id="inside">Inside</button></div>',
		)
		document.body.append(root)
		const surface = requireValue(root.querySelector<HTMLElement>('#surface'))
		const toggle = requireValue(root.querySelector<HTMLButtonElement>('#toggle'))
		const other = requireValue(root.querySelector<HTMLButtonElement>('#other'))
		const inside = requireValue(root.querySelector<HTMLButtonElement>('#inside'))
		const vector = requireValue(root.querySelector('#vector'))
		try {
			other.focus()
			expect(findOpener(surface, toggle)).toBe(toggle)
			expect(findOpener(surface, inside)).toBe(other)
			expect(findOpener(surface, surface)).toBe(other)
			expect(findOpener(surface, vector)).toBe(other)
			expect(findOpener(surface)).toBe(other)
			inside.focus()
			expect(findOpener(surface, toggle)).toBe(toggle)
			expect(findOpener(surface, inside)).toBeUndefined()
			expect(findOpener(surface, vector)).toBeUndefined()
			expect(findOpener(surface)).toBeUndefined()
			inside.blur()
			expect(findOpener(surface, toggle)).toBe(toggle)
			expect(findOpener(surface)).toBeUndefined()
		} finally {
			root.remove()
		}
	})
	it('binds independent lifetimes and releases only the aborted owner', async () => {
		const frame = await createOracle({ plugin: 'Tooltip', markup: '<section>Child</section>' })
		const child = requireValue(frame.root.querySelector('section'))
		const first = new AbortController()
		const second = new AbortController()
		try {
			expect(await readTouchListeners(child)).toBe(0)
			bindTouch(frame.document, first.signal)
			bindTouch(frame.document, second.signal)
			expect(await readTouchListeners(child)).toBe(2)
			first.abort()
			expect(await readTouchListeners(child)).toBe(1)
			second.abort()
			expect(await readTouchListeners(child)).toBe(0)
		} finally {
			first.abort()
			second.abort()
			frame.destroy()
		}
	})
})
describe('plugin binding helpers', () => {
	it('adopts each host in order, borrows a live component, creates a missing one, and hands both to the handler', () => {
		const hosts = [build('button'), build('button')]
		const [borrowed, missing] = hosts
		const registry = new VeneerRegistry(document)
		const plugin = createBootstrapButtonPlugin()
		const incumbent = new BootstrapButton(requireValue(borrowed), registry.context(plugin))
		const adopted =
			createRecorder<readonly [BootstrapButtonInterface, boolean, Event | undefined]>()
		const trigger = build('a')
		const event = new MouseEvent('click')
		try {
			adoptHosts(plugin, hosts, { trigger, event, registry }, (component, interaction) =>
				adopted.handler(component, interaction.trigger === trigger, interaction.event),
			)
			const created = requireValue(registry.component(plugin, requireValue(missing)))
			expect(adopted.calls).toEqual([
				[incumbent, true, event],
				[created, true, event],
			])
			// Without a handler or an event, adoption keeps both components.
			adoptHosts(plugin, hosts, { trigger, registry })
			expect(hosts.map((host) => registry.component(plugin, host))).toEqual([incumbent, created])
			adoptHosts(plugin, [], { trigger, registry }, () => adopted.handler(created, false, event))
			expect(adopted.count).toBe(2)
		} finally {
			for (const host of hosts) registry.component(plugin, host)?.dispose()
		}
	})
	it('adopts no further host after a handler aborts the signal', () => {
		const hosts = [build('button'), build('button')]
		const registry = new VeneerRegistry(document)
		const plugin = createBootstrapButtonPlugin()
		const controller = new AbortController()
		const [first, second] = hosts
		const trigger = requireValue(first)
		const { signal } = controller
		try {
			adoptHosts(plugin, hosts, { trigger, registry, signal }, () => controller.abort())
			expect(registry.component(plugin, trigger)?.isDisposed()).toBe(false)
			expect(registry.component(plugin, requireValue(second))).toBeUndefined()
		} finally {
			registry.component(plugin, trigger)?.dispose()
		}
	})
	it('adopts the hosts after a deferred failure and rethrows a failure no `defer` accepts, with no component left in either', () => {
		const hosts = [build('button'), build('button')]
		const [refused, accepted] = hosts
		const registry = new VeneerRegistry(document)
		const failure = new Error('The host is not ready')
		const plugin = buildPlugin({
			name: 'button',
			is: createBootstrapButtonPlugin().is,
			create: (element, context) => {
				const component = new BootstrapButton(element, context)
				if (element === refused) throw failure
				return component
			},
		})
		const interaction = { trigger: requireValue(accepted), registry }
		try {
			adoptHosts(plugin, hosts, interaction, undefined, (error) => error === failure)
			expect(registry.component(plugin, requireValue(refused))).toBeUndefined()
			expect(registry.component(plugin, requireValue(accepted))?.isDisposed()).toBe(false)
			expect(() => adoptHosts(plugin, hosts, interaction)).toThrow(failure)
			expect(registry.component(plugin, requireValue(refused))).toBeUndefined()
		} finally {
			for (const host of hosts) registry.component(plugin, host)?.dispose()
		}
	})
	it('keeps SVG triggers out of default hosts and boot construction', () => {
		const root = render('<svg data-host /><button data-host>Host</button>')
		const svg = requireValue(root.querySelector('svg'))
		const html = requireValue(root.querySelector('button'))
		const created = createRecorder<readonly [HTMLElement]>()
		const plugin = buildPlugin({
			name: 'button',
			is: createBootstrapButtonPlugin().is,
			create: (element, context) => {
				created.handler(element)
				return new BootstrapButton(element, context)
			},
			routes: [{ event: 'click', selector: '[data-host]' }],
			boot: { selector: '[data-host]' },
		})
		const registry = new VeneerRegistry(document)
		try {
			requireValue(plugin.routes[0]).execute({ trigger: svg, registry })
			requireValue(plugin.boot).execute({ trigger: svg, registry })
			expect(created.count).toBe(0)
			requireValue(plugin.routes[0]).execute({ trigger: html, registry })
			expect(created.calls).toEqual([[html]])
		} finally {
			registry.component(plugin, html)?.dispose()
			root.remove()
		}
	})
	it('resolves SVG dismisses and dropdown menus while retaining HTML hosts', () => {
		const root = render(
			'<div id="svg-alert" class="alert"><svg data-bs-dismiss="alert" /></div><div class="dropdown"><button data-bs-toggle="dropdown">Open</button><svg class="dropdown-menu" /></div>',
		)
		try {
			const dismiss = requireValue(root.querySelector('[data-bs-dismiss]'))
			const alert = requireValue(root.querySelector('.alert'))
			expect(resolveDismissTarget(dismiss, '.alert')).toEqual([alert])
			dismiss.setAttribute('data-bs-target', '#svg-alert')
			expect(resolveDismissTarget(dismiss, '.absent')).toEqual([alert])
			const menu = requireValue(root.querySelector('svg.dropdown-menu'))
			expect(resolveDropdownToggle(menu)).toEqual([root.querySelector('button')])
			menu.setAttribute('data-bs-toggle', 'dropdown')
			expect(resolveDropdownToggle(menu)).toEqual([])
		} finally {
			root.remove()
		}
	})
	it('compares SVG disabled attributes and classes in both realms', async () => {
		const root = render('<svg><rect /></svg>')
		const oracle = await createHelperOracle(root.innerHTML)
		try {
			const element = requireValue(root.querySelector('svg'))
			const expected = requireValue(oracle.root.querySelector('svg'))
			expect(matchesDisabledElement(element)).toBe(false)
			for (const value of ['', 'false', 'true']) {
				element.setAttribute('disabled', value)
				expected.setAttribute('disabled', value)
				expect(matchesDisabledElement(element)).toBe(oracle.helper('disabled', [expected]))
			}
			element.removeAttribute('disabled')
			expected.removeAttribute('disabled')
			element.classList.add('disabled')
			expected.classList.add('disabled')
			expect(matchesDisabledElement(element)).toBe(oracle.helper('disabled', [expected]))
			expect(matchesDisabledElement(expected)).toBe(true)
			expect(matchesDisabledElement(requireValue(oracle.root.querySelector('rect')))).toBe(false)
		} finally {
			oracle.destroy()
			root.remove()
		}
	})
	it.each(ELEMENT_SELECTOR_SCENARIOS)('resolves Bootstrap $name', async (scenario) => {
		const root = render(
			`<a ${scenario.attributes}>Open</a><div id="target" class="target"></div><div id="123/target"></div><div id="other"></div>`,
		)
		const oracle = await createHelperOracle(root.innerHTML)
		try {
			const trigger = requireValue(root.querySelector('a'))
			const actual = attempt(() => {
				const selector = resolveSelector(trigger)
				return selector ? trigger.ownerDocument.querySelector(selector)?.id : undefined
			})
			const expected = attempt(() => {
				const target = oracle.helper('target', [requireValue(oracle.root.querySelector('a'))])
				return isObject(target) ? Reflect.get(target, 'id') : undefined
			})
			expect(actual.success).toBe(expected.success)
			expect(actual.success).toBe(!('invalid' in scenario))
			expect(actual.success ? actual.value : undefined).toBe(
				expected.success ? expected.value : undefined,
			)
			expect(actual.success ? actual.value : undefined).toBe(
				'id' in scenario ? scenario.id : undefined,
			)
		} finally {
			oracle.destroy()
			root.remove()
		}
	})
	it('forwards the exact originating registry to typed cross-kind construction', () => {
		const host = build('button')
		const registry = new VeneerRegistry(document)
		const calls = createRecorder<readonly [VeneerRegistryInterface]>()
		const toastPlugin = createBootstrapToastPlugin()
		const plugin = buildPlugin({
			name: 'button',
			is: createBootstrapButtonPlugin().is,
			create: (element, context, originating) => {
				calls.handler(originating)
				expect(originating).toBe(registry)
				const toast = new BootstrapToast(element, originating.context(toastPlugin))
				expect(originating.component(toastPlugin, element)).toBe(toast)
				return new BootstrapButton(element, context)
			},
		})
		try {
			const component = plugin.create(host, registry)
			expectTypeOf(component).toEqualTypeOf<BootstrapButtonInterface>()
			expectTypeOf<VeneerToasterEventMap['admit']>().toEqualTypeOf<
				CustomEvent<{ readonly toast: HTMLElement }>
			>()
			expectTypeOf<VeneerTreeOptions>().toHaveProperty('on')
			expect(component).toBeInstanceOf(BootstrapButton)
			expect(registry.component(toastPlugin, host)).toBeInstanceOf(BootstrapToast)
			expect(calls.calls).toEqual([[registry]])
		} finally {
			registry.component(plugin, host)?.dispose()
			registry.component(toastPlugin, host)?.dispose()
		}
	})
	it('calls plugin construction and route, boot, and clear callbacks with no receiver', () => {
		const host = build('button')
		const calls = createRecorder<readonly [string, unknown]>()
		const registry = new VeneerRegistry(document)
		const plugin = buildPlugin({
			name: 'button',
			is: createBootstrapButtonPlugin().is,
			create(this: unknown, element, context) {
				calls.handler('create', this)
				return new BootstrapButton(element, context)
			},
			routes: [
				{
					event: 'click',
					selector: 'button',
					hosts(this: unknown, trigger) {
						calls.handler('hosts', this)
						return isHTMLElement(trigger) ? [trigger] : []
					},
					prevent(this: unknown) {
						calls.handler('prevent', this)
						return false
					},
					execute(this: unknown) {
						calls.handler('route', this)
					},
				},
			],
			boot: {
				selector: 'button',
				hosts(this: unknown) {
					calls.handler('boot hosts', this)
					return [host]
				},
				execute(this: unknown) {
					calls.handler('boot', this)
				},
			},
			dismiss: {
				events: ['click'],
				execute(this: unknown) {
					calls.handler('clear', this)
				},
			},
		})
		try {
			const event = new MouseEvent('click')
			requireValue(plugin.routes[0]).execute({ trigger: host, event, registry })
			plugin.boot?.execute({ trigger: host, registry })
			plugin.dismiss?.execute(event, registry)
			expect(calls.calls).toEqual([
				['hosts', undefined],
				['prevent', undefined],
				['create', undefined],
				['route', undefined],
				['boot hosts', undefined],
				['boot', undefined],
				['clear', undefined],
			])
		} finally {
			registry.component(plugin, host)?.dispose()
		}
	})
	it('pins an explicit false predicate over the anchor fallback and invokes it only for clicks', () => {
		const host = build('a')
		const calls = createRecorder<readonly [Element, Event]>()
		const plugin = buildPlugin({
			name: 'button',
			is: createBootstrapButtonPlugin().is,
			create: (element, context) => new BootstrapButton(element, context),
			routes: [
				{
					event: 'click',
					selector: 'a',
					prevent: (trigger, event) => {
						calls.handler(trigger, event)
						return false
					},
				},
			],
		})
		const registry = new VeneerRegistry(document)
		try {
			const event = new MouseEvent('click', { cancelable: true })
			const route = requireValue(plugin.routes[0])
			route.execute({ trigger: host, event, registry })
			expect(event.defaultPrevented).toBe(false)
			expect(calls.calls).toEqual([[host, event]])
			route.execute({ trigger: host, event: new Event('keydown'), registry })
			expect(calls.count).toBe(1)
		} finally {
			registry.component(plugin, host)?.dispose()
		}
	})
	it.each([false, undefined])(
		'pins unrestricted disabled triggers, restricted=%s',
		(restricted) => {
			const host = build('button', { classes: 'disabled' })
			const plugin = buildPlugin({
				name: 'button',
				is: createBootstrapButtonPlugin().is,
				create: (element, context) => new BootstrapButton(element, context),
				routes: [
					{
						event: 'click',
						selector: 'button',
						...(restricted === undefined ? {} : { restricted }),
						execute: (component) => component.toggle(),
					},
				],
			})
			const registry = new VeneerRegistry(document)
			try {
				requireValue(plugin.routes[0]).execute({ trigger: host, registry })
				expect(host.classList.contains('active')).toBe(true)
			} finally {
				registry.component(plugin, host)?.dispose()
			}
		},
	)
	it('boots each host that the trigger names, and none after an abort', () => {
		const root = render('<svg></svg><button></button><button></button>')
		const trigger = requireValue(root.querySelector('svg'))
		const hosts = Array.from(root.querySelectorAll('button'))
		const booted = createRecorder<readonly [Element, Element]>()
		const plugin = buildPlugin({
			name: 'button',
			is: createBootstrapButtonPlugin().is,
			create: (element, context) => new BootstrapButton(element, context),
			boot: {
				selector: 'svg',
				hosts: () => hosts,
				execute: (component, interaction) => booted.handler(component.element, interaction.trigger),
			},
		})
		const registry = new VeneerRegistry(document)
		try {
			plugin.boot?.execute({ trigger, registry, signal: AbortSignal.abort() })
			expect(booted.count).toBe(0)
			plugin.boot?.execute({ trigger, registry })
			expect(booted.calls).toEqual(hosts.map((host) => [host, trigger]))
		} finally {
			for (const host of hosts) registry.component(plugin, host)?.dispose()
			root.remove()
		}
	})
	it('captures route, construction, boot, and clear leaves without freezing caller input', () => {
		const host = build('button', { classes: 'disabled' })
		const calls = createRecorder<readonly [string]>()
		const registry = new VeneerRegistry(document)
		const input = Object.assign({
			name: 'button',
			is: createBootstrapButtonPlugin().is,
			create: (element: HTMLElement, context: ComponentContext<BootstrapButtonInterface>) =>
				new BootstrapButton(element, context),
			routes: [
				{
					event: 'click',
					selector: 'button',
					gate: 'button',
					restricted: false,
					prevent: () => false,
					hosts: () => [host],
					execute: () => calls.handler('route'),
				},
			],
			boot: {
				selector: 'button',
				hosts: () => [host],
				execute: () => calls.handler('boot'),
			},
			dismiss: { events: ['click'], execute: () => calls.handler('dismiss') },
		})
		const plugin = buildPlugin(input)
		Object.assign(requireValue(input.routes[0]), {
			event: 'changed',
			selector: '.changed',
			gate: '.missing',
			restricted: true,
			prevent: () => true,
			hosts: () => [],
			execute: () => calls.handler('mutated'),
		})
		Object.assign(input, {
			create: () => {
				throw new Error('Mutated constructor')
			},
		})
		Object.assign(input.boot, {
			selector: '.changed',
			hosts: () => [],
			execute: () => calls.handler('mutated'),
		})
		Object.assign(input.dismiss, { execute: () => calls.handler('mutated') })
		input.dismiss.events.push('changed')
		try {
			expect(plugin.routes[0]).toMatchObject({ event: 'click', selector: 'button' })
			expect(plugin.boot?.selector).toBe('button')
			expect(plugin.dismiss?.events).toEqual(['click'])
			const event = new MouseEvent('click', { cancelable: true })
			requireValue(plugin.routes[0]).execute({ trigger: host, event, registry })
			plugin.boot?.execute({ trigger: host, registry })
			plugin.dismiss?.execute(event, registry)
			expect(calls.calls).toEqual([['route'], ['boot'], ['dismiss']])
			expect(event.defaultPrevented).toBe(false)
			expect(Object.isFrozen(input)).toBe(false)
			for (const value of [plugin, plugin.routes, ...plugin.routes, plugin.boot, plugin.dismiss])
				expect(Object.isFrozen(value)).toBe(true)
		} finally {
			for (const retained of [registry.component(plugin, host)].filter(
				(value) => value !== undefined,
			))
				destroyComponent(retained)
		}
	})
	it.each(['tooltip', 'popover'] as const)(
		'pins the resolved %s delegate override boundary',
		(profile) => {
			const hook = createRecorder<readonly [Event]>()
			const stock = profile === 'tooltip' ? BOOTSTRAP_TOOLTIP_DEFAULTS : BOOTSTRAP_POPOVER_DEFAULTS
			const defaults = resolveTipOptions({}, { on: { show: hook.handler } }, profile)
			const child = resolveTipDelegate(defaults, stock)
			expect(child.on).toBeUndefined()
			expect(child).toStrictEqual({
				container: defaults.container,
				delay: defaults.delay,
				selector: false,
				trigger: 'manual',
			})
			const input = {
				animation: false,
				delay: { show: 17, hide: 23 },
				title: 'Parent',
				html: true,
				customClass: 'mine',
				placement: 'bottom',
				offset: [3, 9],
				sanitize: false,
			} as const
			expect(resolveTipDelegate(resolveTipOptions({}, input, profile), stock)).toMatchObject(input)
		},
	)
	it('resolves hosts before gates, prevents anchor clicks before disabled checks, and retains typed contexts', () => {
		const root = render(
			'<section><a href="#" class="disabled">Trigger</a><button id="bound-host"></button></section>',
		)
		document.body.append(root)
		const trigger = requireValue(root.querySelector<HTMLElement>('a'))
		const host = requireValue(root.querySelector<HTMLElement>('button'))
		const calls = createRecorder<readonly [string]>()
		const registry = new VeneerRegistry(document)
		const plugin = buildPlugin({
			name: 'button',
			is: createBootstrapButtonPlugin().is,
			create: (element, context) => {
				calls.handler('create')
				return new BootstrapButton(element, context)
			},
			routes: [
				{
					event: 'click',
					selector: 'a',
					gate: '.accepted',
					restricted: true,
					hosts: () => {
						calls.handler('hosts')
						return [host]
					},
					execute: (component, interaction) => {
						expect(interaction.context.component(host)).toBe(component)
						calls.handler('execute')
					},
				},
			],
		})
		const route = requireValue(plugin.routes[0])
		try {
			const refused = new MouseEvent('click', { cancelable: true })
			route.execute({ trigger, event: refused, registry })
			expect(refused.defaultPrevented).toBe(false)
			expect(calls.calls).toEqual([['hosts']])
			host.classList.add('accepted')
			const disabled = new MouseEvent('click', { cancelable: true })
			route.execute({ trigger, event: disabled, registry })
			expect(disabled.defaultPrevented).toBe(true)
			expect(registry.component(plugin, host)).toBeUndefined()
			trigger.classList.remove('disabled')
			route.execute({ trigger, registry })
			route.execute({ trigger, registry })
			expect(calls.calls.map(([call]) => call)).toEqual([
				'hosts',
				'hosts',
				'hosts',
				'create',
				'execute',
				'hosts',
				'execute',
			])
		} finally {
			registry.component(plugin, host)?.dispose()
			root.remove()
		}
	})
	it('defers a failed two-child Toaster after complete rollback and adopts both on retry', () => {
		const root = render(
			'<div data-deferred data-vn-toaster data-vn-toaster-queued="authored"><div class="toast" data-bs-animation="false" data-bs-autohide="false">First receipt</div><div class="toast" data-bs-animation="false" data-bs-autohide="false">Second receipt</div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const registry = new VeneerRegistry(document)
		const toastPlugin = createBootstrapToastPlugin()
		const toasts = registry.context(toastPlugin)
		const children = createRecorder<readonly [browser.BootstrapToastInterface]>()
		const attempts = createRecorder<readonly []>()
		const original = new Error('Deferred description failed')
		const cleanup = new Error('Toast release failed')
		const plugin = buildPlugin({
			name: 'toaster',
			is: browser.createVeneerToasterPlugin().is,
			create: (element, context) => {
				attempts.handler()
				return new browser.VeneerToaster(
					element,
					context,
					{
						...toasts,
						own: (component) => {
							toasts.own(component)
							children.handler(component)
						},
						release: (component) => {
							toasts.release(component)
							throw cleanup
						},
					},
					{
						describe: (count) => {
							if (attempts.count === 1) throw original
							return browser.describeToasterCount(count)
						},
					},
				)
			},
			defer: (error) => error === original,
			boot: { selector: '[data-deferred]' },
			routes: [{ event: 'click', selector: '[data-deferred]' }],
		})
		try {
			expect(() => plugin.boot?.execute({ trigger: host, registry })).not.toThrow()
			expect(attempts.count).toBe(1)
			expect(children.count).toBe(2)
			expect(registry.component(plugin, host)).toBeUndefined()
			for (const [child] of children.calls) {
				expect(child.isDisposed()).toBe(true)
				expect(toasts.component(child.element)).toBeUndefined()
			}
			expect(host.querySelector('output, [role="alert"]')).toBeNull()
			expect(host.getAttribute('data-vn-toaster-queued')).toBe('authored')
			requireValue(plugin.routes[0]).execute({ trigger: host, registry })
			expect(attempts.count).toBe(2)
			expect(registry.component(plugin, host)?.toasts.size).toBe(2)
		} finally {
			attempt(() => registry.component(plugin, host)?.destroy())
			for (const [child] of children.calls) {
				attempt(() => child.dispose())
				toasts.release(child)
			}
			root.remove()
		}
	})
	it.each(['boot', 'route'] as const)(
		'destroys a deferred Bootstrap registration and retries after %s',
		(phase) => {
			const root = render('<div class="modal" data-deferred><div class="modal-dialog"></div></div>')
			const host = requireValue(root.querySelector<HTMLElement>('.modal'))
			const registry = new VeneerRegistry(document)
			const failure = new Error('Modal hook getter failed')
			const attempts = createRecorder<readonly []>()
			const owned = createRecorder<readonly [browser.BootstrapModalInterface]>()
			const plugin = buildPlugin({
				name: 'modal',
				is: browser.createBootstrapModalPlugin().is,
				create: (element, context) => {
					attempts.handler()
					return new browser.BootstrapModal(
						element,
						{
							...context,
							own: (component) => {
								context.own(component)
								owned.handler(component)
							},
						},
						{
							on: {
								get show() {
									if (attempts.count === 1) throw failure
									return () => undefined
								},
							},
						},
					)
				},
				defer: (error) => error === failure,
				boot: { selector: '[data-deferred]' },
				routes: [{ event: 'click', selector: '[data-deferred]' }],
			})
			try {
				const first = phase === 'boot' ? requireValue(plugin.boot) : requireValue(plugin.routes[0])
				expect(() => first.execute({ trigger: host, registry })).not.toThrow()
				expect(attempts.count).toBe(1)
				expect(registry.component(plugin, host)).toBeUndefined()
				expect(owned.calls.map(([component]) => component.isDisposed())).toEqual([true])
				requireValue(plugin.routes[0]).execute({ trigger: host, registry })
				expect(attempts.count).toBe(2)
				expect(registry.component(plugin, host)?.isDisposed()).toBe(false)
			} finally {
				for (const [component] of owned.calls) attempt(() => component.dispose())
				root.remove()
			}
		},
	)
	it.each(['boot', 'route'] as const)(
		'preserves a real registration created by defer on the %s path',
		(phase) => {
			const host = build('button')
			const registry = new VeneerRegistry(document)
			const failure = new Error('Creation failed before registration')
			const installed = createRecorder<readonly [browser.BootstrapButtonInterface]>()
			const executions = createRecorder<readonly [browser.BootstrapButtonInterface]>()
			const plugin = buildPlugin({
				name: 'button',
				is: createBootstrapButtonPlugin().is,
				create: () => {
					throw failure
				},
				defer: (error) => {
					installed.handler(new BootstrapButton(host, registry.context(plugin)))
					return error === failure
				},
				boot: { selector: 'button' },
				routes: [
					{
						event: 'click',
						selector: 'button',
						execute: (component) => executions.handler(component),
					},
				],
			})
			try {
				const descriptor =
					phase === 'boot' ? requireValue(plugin.boot) : requireValue(plugin.routes[0])
				descriptor.execute({ trigger: host, registry })
				const component = requireValue(installed.calls[0]?.[0])
				expect(component.isDisposed()).toBe(false)
				expect(registry.component(plugin, host)).toBe(component)
				requireValue(plugin.routes[0]).execute({ trigger: host, registry })
				expect(executions.calls).toEqual([[component]])
				expect(installed.count).toBe(1)
			} finally {
				for (const [component] of installed.calls) component.dispose()
			}
		},
	)
	it.each(['boot', 'route'] as const)(
		'preserves a replacement installed by defer on the %s path',
		(phase) => {
			const host = build('button')
			const registry = new VeneerRegistry(document)
			const failure = new Error('Creation failed after registration')
			const installed = createRecorder<readonly [browser.BootstrapButtonInterface]>()
			const plugin = buildPlugin({
				name: 'button',
				is: createBootstrapButtonPlugin().is,
				create: (element, context) => {
					installed.handler(new BootstrapButton(element, context))
					throw failure
				},
				defer: (error) => {
					requireValue(installed.calls[0]?.[0]).dispose()
					installed.handler(new BootstrapButton(host, registry.context(plugin)))
					return error === failure
				},
				boot: { selector: 'button' },
				routes: [{ event: 'click', selector: 'button' }],
			})
			try {
				const descriptor =
					phase === 'boot' ? requireValue(plugin.boot) : requireValue(plugin.routes[0])
				descriptor.execute({ trigger: host, registry })
				const original = requireValue(installed.calls[0]?.[0])
				const replacement = requireValue(installed.calls[1]?.[0])
				expect(original.isDisposed()).toBe(true)
				expect(replacement.isDisposed()).toBe(false)
				expect(registry.component(plugin, host)).toBe(replacement)
			} finally {
				for (const [component] of installed.calls) component.dispose()
			}
		},
	)
	it.each(['boot', 'route'] as const)(
		'reports deferred cleanup that throws while its registration stays live: %s',
		(phase) => {
			const root = render('<button data-deferred>Receipt</button>')
			const host = requireValue(root.querySelector<HTMLElement>('button'))
			const registry = new VeneerRegistry(document)
			const original = new Error('Construction failed')
			const cleanup = new Error('Live component cleanup failed')
			const releases = createRecorder<readonly []>()
			const errors = createRecorder<readonly [unknown]>()
			const executions = createRecorder<readonly [VeneerComponentInterface]>()
			const component = buildFaultyComponent(host, releases, cleanup)
			const plugin = buildPlugin({
				name: 'cleanup-boundary',
				is: (value): value is VeneerComponentInterface => value === component,
				create: (_element, context) => {
					context.own(component)
					throw original
				},
				defer: (error) => error === original,
				boot: { selector: phase === 'boot' ? 'button' : '.boot-only' },
				routes: [
					{ event: 'click', selector: 'button', execute: (entry) => executions.handler(entry) },
				],
			})
			const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
			const scope = createVeneer(root, { plugins: [plugin] })
			try {
				const routed = phase === 'route' ? host : undefined
				routed?.click()
				expect(errors.calls).toEqual([[cleanup]])
				expect(releases.count).toBe(1)
				expect(registry.component(plugin, host)).toBe(component)
				host.click()
				expect(executions.calls).toEqual([[component]])
				expect(errors.calls).toEqual([[cleanup]])
			} finally {
				registry.context(plugin).release(component)
				attempt(() => scope.destroy())
				stop()
				root.remove()
			}
		},
	)
	it('leaves a pre-existing incumbent untouched when boot or route execution fails', () => {
		const host = build('button')
		const registry = new VeneerRegistry(document)
		const failure = new Error('Execute failed')
		const creates = createRecorder<readonly []>()
		const decisions = createRecorder<readonly []>()
		const plugin = buildPlugin({
			name: 'button',
			is: createBootstrapButtonPlugin().is,
			create: (element, context) => {
				creates.handler()
				return new BootstrapButton(element, context)
			},
			defer: () => {
				decisions.handler()
				return true
			},
			boot: {
				selector: 'button',
				execute: () => {
					throw failure
				},
			},
			routes: [
				{
					event: 'click',
					selector: 'button',
					execute: () => {
						throw failure
					},
				},
			],
		})
		const incumbent = new BootstrapButton(host, registry.context(plugin))
		try {
			for (const descriptor of [requireValue(plugin.boot), requireValue(plugin.routes[0])]) {
				expect(() => descriptor.execute({ trigger: host, registry })).toThrow(failure)
				expect(registry.component(plugin, host)).toBe(incumbent)
				expect(incumbent.isDisposed()).toBe(false)
			}
			expect(creates.count).toBe(0)
			expect(decisions.count).toBe(0)
		} finally {
			incumbent.dispose()
		}
	})
	it('defers a real engine failure after ownership and reconstructs on the next route', () => {
		const root = render('<button data-deferred type="button">Remove parcel</button>')
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('button'))
		const failure = new Error('Confirmation hooks are not ready')
		const attempts = createRecorder<readonly []>()
		const errors = createRecorder<readonly [unknown]>()
		const plugin = buildPlugin({
			name: 'confirm',
			is: browser.createVeneerConfirmPlugin().is,
			create: (element, context) => {
				attempts.handler()
				return new browser.VeneerConfirm(element, context, {
					on: {
						get arm() {
							if (attempts.count === 1) throw failure
							return () => undefined
						},
					},
				})
			},
			defer: (error) => error === failure,
			boot: { selector: '[data-deferred]' },
			routes: [{ event: 'click', selector: '[data-deferred]', execute: () => undefined }],
		})
		const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
		const scope = createVeneer(root, { plugins: [plugin] })
		const registry = new VeneerRegistry(document)
		try {
			expect(attempts.count).toBe(1)
			expect(registry.component(plugin, host)).toBeUndefined()
			expect(errors.count).toBe(0)
			host.click()
			expect(attempts.count).toBe(2)
			expect(registry.component(plugin, host)?.destroyed).toBe(false)
			expect(errors.count).toBe(0)
		} finally {
			attempt(() => scope.destroy())
			registry.component(plugin, host)?.destroy()
			stop()
			root.remove()
		}
	})
	it('defers a boot construction failure without a window error and leaves the host unadopted', () => {
		const root = render('<section><button data-deferred>Host</button></section>')
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-deferred]'))
		const refusal = new Error('The application refused this host')
		const decisions = createRecorder<readonly [unknown]>()
		const errors = createRecorder<readonly [unknown]>()
		const plugin = buildPlugin({
			name: 'button',
			is: createBootstrapButtonPlugin().is,
			create: () => {
				throw refusal
			},
			defer: (error) => {
				decisions.handler(error)
				return error === refusal
			},
			boot: { selector: '[data-deferred]' },
		})
		const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
		const first = createVeneer(root, { plugins: [plugin] })
		try {
			expect(decisions.calls).toEqual([[refusal]])
			expect(errors.count).toBe(0)
			expect(new VeneerRegistry(document).component(plugin, host)).toBeUndefined()
			first.destroy()
			const later = createVeneer(root, { plugins: [plugin] })
			later.destroy()
			expect(decisions.calls).toEqual([[refusal], [refusal]])
			expect(errors.count).toBe(0)
		} finally {
			first.destroy()
			stop()
			root.remove()
		}
	})
	it('adopts a deferred host on its next routed interaction', () => {
		const root = render('<section><button data-deferred>Host</button></section>')
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-deferred]'))
		const refusal = new Error('The application refused this host')
		const attempts = createRecorder<readonly [HTMLElement]>()
		const errors = createRecorder<readonly [unknown]>()
		const plugin = buildPlugin({
			name: 'button',
			is: createBootstrapButtonPlugin().is,
			create: (element, context) => {
				attempts.handler(element)
				if (attempts.count === 1) throw refusal
				return new BootstrapButton(element, context)
			},
			defer: (error) => error === refusal,
			routes: [{ event: 'click', selector: '[data-deferred]' }],
			boot: { selector: '[data-deferred]' },
		})
		const registry = new VeneerRegistry(document)
		const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
		const scope = createVeneer(root, { plugins: [plugin] })
		try {
			expect(registry.component(plugin, host)).toBeUndefined()
			host.click()
			expect(registry.component(plugin, host)).toBeInstanceOf(BootstrapButton)
			expect(attempts.calls).toEqual([[host], [host]])
			expect(errors.count).toBe(0)
		} finally {
			scope.destroy()
			stop()
			root.remove()
		}
	})
	it('reports an undeferred construction failure once through the scope boundary', () => {
		const root = render('<section><button data-deferred>Host</button></section>')
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-deferred]'))
		const fault = new Error('The host markup is malformed')
		const decisions = createRecorder<readonly [unknown]>()
		const errors = createRecorder<readonly [unknown]>()
		const plugin = buildPlugin({
			name: 'button',
			is: createBootstrapButtonPlugin().is,
			create: () => {
				throw fault
			},
			defer: (error) => {
				decisions.handler(error)
				return false
			},
			boot: { selector: '[data-deferred]' },
		})
		const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
		const scope = createVeneer(root, { plugins: [plugin] })
		try {
			expect(decisions.calls).toEqual([[fault]])
			expect(errors.calls).toEqual([[fault]])
			expect(new VeneerRegistry(document).component(plugin, host)).toBeUndefined()
		} finally {
			scope.destroy()
			stop()
			root.remove()
		}
	})
	it('reports an error that defer throws in place of the construction failure', () => {
		const root = render('<section><button data-deferred>Host</button></section>')
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-deferred]'))
		const refusal = new Error('The application refused this host')
		const broken = new Error('The defer decision failed')
		const errors = createRecorder<readonly [unknown]>()
		const plugin = buildPlugin({
			name: 'button',
			is: createBootstrapButtonPlugin().is,
			create: () => {
				throw refusal
			},
			defer: () => {
				throw broken
			},
			routes: [{ event: 'click', selector: '[data-deferred]' }],
			boot: { selector: '[data-deferred]' },
		})
		const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
		const scope = createVeneer(root, { plugins: [plugin] })
		try {
			host.click()
			expect(errors.calls).toEqual([[broken], [broken]])
			expect(new VeneerRegistry(document).component(plugin, host)).toBeUndefined()
		} finally {
			scope.destroy()
			stop()
			root.remove()
		}
	})
	it('applies defer around construction only, never around route or boot execution', () => {
		const root = render('<section><button data-deferred>Host</button></section>')
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-deferred]'))
		const refusal = new Error('The application refused this host')
		const attempts = createRecorder<readonly [HTMLElement]>()
		const decisions = createRecorder<readonly [unknown]>()
		const errors = createRecorder<readonly [unknown]>()
		const plugin = buildPlugin({
			name: 'button',
			is: createBootstrapButtonPlugin().is,
			create: (element, context) => {
				attempts.handler(element)
				if (attempts.count === 1) throw refusal
				return new BootstrapButton(element, context)
			},
			defer: (error) => {
				decisions.handler(error)
				return error === refusal
			},
			routes: [
				{
					event: 'click',
					selector: '[data-deferred]',
					execute: () => {
						throw refusal
					},
				},
			],
			boot: {
				selector: '[data-deferred]',
				execute: () => {
					throw refusal
				},
			},
		})
		const registry = new VeneerRegistry(document)
		const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
		const first = createVeneer(root, { plugins: [plugin] })
		try {
			expect(errors.count).toBe(0)
			host.click()
			expect(registry.component(plugin, host)).toBeInstanceOf(BootstrapButton)
			expect(errors.calls).toEqual([[refusal]])
			first.destroy()
			const later = createVeneer(root, { plugins: [plugin] })
			later.destroy()
			expect(attempts.count).toBe(3)
			expect(errors.calls).toEqual([[refusal], [refusal]])
			expect(decisions.calls).toEqual([[refusal]])
		} finally {
			first.destroy()
			stop()
			root.remove()
		}
	})
	it('replaces duplicate names in their original position', () => {
		const first = createBootstrapButtonPlugin()
		const other = buildPlugin({
			name: 'notice',
			is: first.is,
			create: (element, context) => new BootstrapButton(element, context),
		})
		const replacement = createBootstrapButtonPlugin()
		expect(resolvePlugins([first, other, replacement])).toEqual([replacement, other])
	})
	it.each([
		{ named: 'the panel around it', target: '#panel', panel: 'offcanvas', closes: '#panel' },
		{ named: 'a panel elsewhere', target: '#other', panel: 'offcanvas', closes: '#other' },
		{ named: 'nothing', target: '', panel: 'offcanvas-lg', closes: '#panel' },
		{ named: 'the pane it opens', target: '#pane', panel: 'offcanvas-lg', closes: '#panel' },
		{ named: 'an absent part', target: '#absent', panel: 'offcanvas-xxl', closes: '#panel' },
		{
			named: 'the pane it opens, outside a panel',
			target: '#pane',
			panel: 'card',
			closes: '#pane',
		},
	])(
		'closes $closes from a dismiss control in a $panel that names $named',
		({ target, panel, closes }) => {
			const root = render(
				`<div class="offcanvas" id="other"></div><div id="pane"></div><div class="${panel}" id="panel"><div class="offcanvas-body"><button data-bs-dismiss="offcanvas" data-bs-target="${target}">Close</button></div></div>`,
			)
			document.body.append(root)
			try {
				const dismiss = requireValue(root.querySelector('button'))
				expect(resolveDismissTarget(dismiss, BOOTSTRAP_OFFCANVAS_PANEL)).toEqual([
					root.querySelector(closes),
				])
			} finally {
				root.remove()
			}
		},
	)
	it('resolves dismiss targets and enabled dropdown toggles and focuses visible entries', () => {
		const root = render(
			'<section><div class="alert" id="target"><button data-bs-dismiss="alert">Close</button></div><div class="dropdown"><button disabled data-bs-toggle="dropdown">Disabled</button><div class="dropdown-menu show"><button class="dropdown-item">First</button><button class="dropdown-item disabled">Disabled</button><button class="dropdown-item">Last</button></div><button data-bs-toggle="dropdown">Toggle</button></div></section>',
		)
		document.body.append(root)
		try {
			const dismiss = requireValue(root.querySelector<HTMLElement>('[data-bs-dismiss]'))
			const target = requireValue(root.querySelector<HTMLElement>('.alert'))
			expect(resolveDismissTarget(dismiss, '.alert')).toEqual([target])
			dismiss.setAttribute('data-bs-target', '#target')
			expect(resolveDismissTarget(dismiss, '.missing')).toEqual([target])
			const menu = requireValue(root.querySelector<HTMLElement>('.dropdown-menu'))
			const toggle = requireValue(root.querySelectorAll<HTMLElement>('[data-bs-toggle]')[1])
			expect(resolveDropdownToggle(menu)).toEqual([toggle])
			expect(resolveDropdownToggle(toggle)).toEqual([toggle])
			const entries = menu.querySelectorAll<HTMLElement>('button')
			focusDropdownItem(menu, toggle, true)
			expect(document.activeElement).toBe(entries[0])
			focusDropdownItem(menu, requireValue(entries[0]), true)
			expect(document.activeElement).toBe(entries[2])
			focusDropdownItem(menu, requireValue(entries[2]), true)
			expect(document.activeElement).toBe(entries[2])
		} finally {
			root.remove()
		}
	})
	it('reads the submenus of one menu, the menu each stands in, and the side with room, and keeps focus out of them', () => {
		const root = render(
			'<div style="position:fixed;top:0;left:0"><button id="top" data-bs-toggle="dropdown">Top</button><div class="dropdown-menu show" id="one" style="position:static;width:100px"><div class="dropend"><button class="dropdown-item" data-bs-toggle="dropdown" id="near">Near</button><div class="dropdown-menu show" id="two" style="min-width:0;width:80px"><button class="dropdown-item">Deep</button><div class="dropend"><button class="dropdown-item" data-bs-toggle="dropdown" id="far">Far</button></div></div></div><button class="dropdown-item" id="last">Last</button></div></div>',
		)
		try {
			const [host, top, one, near, two, far, last] = [
				'div',
				'#top',
				'#one',
				'#near',
				'#two',
				'#far',
				'#last',
			].map((selector) => requireValue(root.querySelector<HTMLElement>(selector)))
			expect(collectSubmenus(requireValue(one))).toStrictEqual([near])
			expect(collectSubmenus(requireValue(two))).toStrictEqual([far])
			expect([top, near, far].map((toggle) => findParentMenu(requireValue(toggle)))).toStrictEqual([
				undefined,
				one,
				two,
			])
			focusDropdownItem(requireValue(one), requireValue(near), true)
			expect(document.activeElement).toBe(last)
			const placements = [0, innerWidth - 100, innerWidth / 2 - 50].map((left) => {
				requireValue(host).style.left = `${left}px`
				return findSubmenuPlacement(requireValue(near), requireValue(two))
			})
			expect(placements).toStrictEqual(['right-start', 'left-start', 'right-start'])
			document.documentElement.dir = 'rtl'
			expect(findSubmenuPlacement(requireValue(near), requireValue(two))).toBe('left-start')
			document.documentElement.dir = 'ltr'
			// The menu behind the parent takes the left, and the viewport edge takes the right.
			requireValue(two).style.cssText = 'position:fixed;top:0;min-width:0;width:80px;left:101px'
			requireValue(host).style.left = '0'
			requireValue(two).style.left = `${innerWidth - 80}px`
			requireValue(one).style.width = `${innerWidth - 90}px`
			expect(findSubmenuPlacement(requireValue(far), requireValue(two))).toBeUndefined()
		} finally {
			document.documentElement.dir = 'ltr'
			root.remove()
		}
	})
	it('reads only the menu leaves a host declares', () => {
		const root = render(
			'<div id="menu-card">Card</div><button data-vn-targets="menu-card  missing" data-vn-detached></button><button></button>',
		)
		try {
			const [host, bare] = root.querySelectorAll('button')
			expect(readMenuMarkup(requireValue(host))).toStrictEqual({
				targets: [root.querySelector('#menu-card')],
				detached: true,
			})
			expect(readMenuMarkup(requireValue(bare))).toStrictEqual({})
		} finally {
			root.remove()
		}
	})
	it('reads the wrap a group declares, and leaves the option out where the group does not', () => {
		const host = document.createElement('div')
		expect(readRoveMarkup(host)).toStrictEqual({})
		host.setAttribute('data-vn-rove-wrap', '')
		expect(readRoveMarkup(host)).toStrictEqual({ wrap: true })
	})
})

describe('markup options of the enterprise-veneer cards', () => {
	it('reads each option from the attribute its Attribute cell names and from no other attribute of its engine, beside a planted cell of each kind', () => {
		const files = import.meta.glob<string>('../../../skills/enterprise-veneer/**/*.md', {
			query: '?raw',
			import: 'default',
			eager: true,
		})
		const cards = Object.entries(files).flatMap(([path, text]) => readSkillCards(path, text))
		const readers: Readonly<Record<string, (host: HTMLElement) => object>> = {
			VeneerAttach: browser.readAttachMarkup,
			VeneerAutocomplete: browser.readAutocompleteMarkup,
			VeneerCalendar: readCalendarMarkup,
			VeneerClock: readClockMarkup,
			VeneerCombobox: browser.readComboboxMarkup,
			VeneerConfirm: readConfirmMarkup,
			VeneerCopier: readCopierMarkup,
			VeneerDrag: readDragMarkup,
			VeneerEditor: readEditorMarkup,
			VeneerFloater: readFloaterMarkup,
			VeneerForm: readFormMarkup,
			VeneerIntake: readIntakeOptions,
			VeneerInterval: readIntervalMarkup,
			VeneerMenu: readMenuMarkup,
			VeneerMode: readModeMarkup,
			VeneerOverflow: browser.readOverflowMarkup,
			VeneerPalette: browser.readPaletteMarkup,
			VeneerPassword: readPasswordMarkup,
			VeneerPlayer: readPlayerMarkup,
			VeneerRove: readRoveMarkup,
			VeneerSplitter: browser.readSplitterMarkup,
			VeneerTagger: readTaggerMarkup,
			VeneerTimer: readTimerMarkup,
			VeneerToaster: browser.readToasterMarkup,
			VeneerTree: readTreeMarkup,
		}
		const registry: Readonly<Record<string, unknown>> = ATTRIBUTE_NAMES.veneer
		const cells = collectSkillCells(cards, 'Attribute')
		expect(cells.length).toBe(countSkillCells(files, 'Attribute'))
		// Every other engine reads no option from its host, so its cells read none.
		expect(Object.keys(SKILL_PROBES).sort()).toEqual(Object.keys(readers).sort())
		const clock = requireValue(cards.find(({ engine }) => engine === 'VeneerClock'))
		const planted = [
			{ Option: '`unit`', Attribute: 'none' },
			{ Option: '`zone`', Attribute: '`data-vn-clock-unit`' },
			{ Option: '`dial`', Attribute: '`data-vn-clock-dial`, by presence' },
			{ Option: '`unit`', Attribute: '`data-vn-clock-mood`' },
		].map((row, index) => ({
			card: clock,
			label: `planted ${String(index + 1)}`,
			text: row.Attribute,
			row,
		}))
		const faults = [...cells, ...planted].flatMap(({ card, label, text, row }) => {
			const read = readers[card.engine]
			const probes = SKILL_PROBES[card.engine] ?? {}
			const family = registry[card.engine.slice(6).toLowerCase()]
			const names = [
				...new Set([
					...Object.values(isRecord(family) ? family : {}).map(String),
					...Object.keys(probes),
				]),
			]
			return readSkillAttributes(text, readSkillSpans(row.Option ?? '')).flatMap((cell) => {
				const taken = names.filter((name) =>
					Object.hasOwn(readHostOptions(read, { [name]: probes[name] ?? '' }), cell.option),
				)
				const value = readHostOptions(
					read,
					Object.fromEntries(cell.names.map((name) => [name, probes[name] ?? ''])),
				)[cell.option]
				// An option that presence turns on reads the text `false` as on.
				const formed =
					cell.form === 'presence'
						? value === true || (isRecord(value) && Object.keys(value).length === 0)
						: cell.form === 'list'
							? isArray(value) && value.length === 2
							: value !== true && !`${JSON.stringify(value)}`.includes('null')
				return formed && taken.toSorted().join() === cell.names.toSorted().join()
					? []
					: [`${label} ${cell.option}: ${taken.join(' ')}`]
			})
		})
		expect(faults).toEqual([
			'planted 1 unit: data-vn-clock-unit',
			'planted 2 zone: data-vn-clock-zone',
			'planted 3 dial: data-vn-clock-dial',
			'planted 4 unit: data-vn-clock-unit',
		])
	})

	it('takes no function from the markup of any engine, and no sanitizer option from the markup of a tip', () => {
		const names = Object.values(ATTRIBUTE_NAMES.veneer).flatMap((family) =>
			isRecord(family) ? Object.values(family).map(String) : [String(family)],
		)
		const host = build('div', {
			attributes: {
				...Object.fromEntries(names.map((name) => [name, '() => true'])),
				'data-bs-title': '() => "Dock 4"',
				'data-bs-content': '() => "Dock 4"',
				'data-bs-custom-class': '() => "wide"',
				'data-bs-offset': '() => [0, 8]',
				'data-bs-popper-config': '() => ({})',
				'data-bs-allow-list': '{"b":[]}',
				'data-bs-sanitize': 'false',
				'data-bs-sanitize-fn': '() => ""',
			},
		})
		const reads = Object.keys(browser)
			.filter((name) => /^read\w+Markup$/u.test(name))
			.map((name) => {
				const read: unknown = Reflect.get(browser, name)
				return [name, attempt(() => (isFunction(read) ? read(host) : undefined))] as const
			})
		// These readers refuse the text of a function as an option of their own form.
		expect(
			reads
				.filter(([, { success }]) => !success)
				.map(([name]) => name)
				.toSorted(),
		).toStrictEqual([
			'readCalendarMarkup',
			'readClockMarkup',
			'readFloaterMarkup',
			'readTimerMarkup',
			'readToasterMarkup',
		])
		const markup = {
			...Object.fromEntries(
				reads.map(([name, outcome]) => [name, outcome.success ? outcome.value : {}]),
			),
			parseBootstrapInput: parseBootstrapInput(host),
			parseTipInput: parseTipInput(host),
			resolveDropdownOptions: resolveDropdownOptions(parseBootstrapInput(host), {}, document),
			resolveTipOptions: resolveTipOptions(parseTipInput(host), {}, 'popover'),
		}
		expect(
			Object.entries(markup).flatMap(([name, options]) =>
				Object.entries(Object(options))
					.filter(([, value]) => isFunction(value))
					.map(([option]) => `${name} ${option}`),
			),
		).toStrictEqual([])
		const stock = resolveTipOptions({}, {}, 'popover')
		const passed = resolveTipOptions(
			parseTipInput(host),
			{ title: () => 'Dock 4', allowList: { b: [] }, sanitize: false, sanitizeFn: () => '' },
			'popover',
		)
		expect([
			isFunction(passed.title),
			passed.allowList,
			passed.sanitize,
			isFunction(passed.sanitizeFn),
		]).toStrictEqual([true, { b: [] }, false, true])
		expect(markup.resolveTipOptions).toMatchObject({
			allowList: stock.allowList,
			sanitize: stock.sanitize,
			sanitizeFn: stock.sanitizeFn,
		})
	})
})

describe('readConfirmMarkup', () => {
	it('reads the guard and the kept content a button declares by presence, and leaves out each it does not', () => {
		const host = document.createElement('button')
		expect(readConfirmMarkup(host)).toStrictEqual({})
		host.setAttribute('data-vn-confirm-kept', 'false')
		expect(readConfirmMarkup(host)).toStrictEqual({ kept: true })
		host.setAttribute('data-vn-confirm-guarded', 'false')
		expect(readConfirmMarkup(host)).toStrictEqual({ guarded: true, kept: true })
	})
})

describe('readFormMarkup', () => {
	it('reads the reserved room a form declares by presence, and leaves the option out where the form does not', () => {
		const host = document.createElement('form')
		expect(readFormMarkup(host)).toStrictEqual({})
		host.setAttribute('data-vn-reserved', 'false')
		expect(readFormMarkup(host)).toStrictEqual({ reserved: true })
	})
})

describe('editor helpers', () => {
	it('reads the level of a host from 1 to 6 and no other text', () => {
		const host = document.createElement('div')
		const levels = ['', '1', '6', '0', '7', '2.5', 'two'].map((level) => {
			host.setAttribute('data-vn-editor-level', level)
			return readEditorMarkup(host).level
		})
		expect(levels).toStrictEqual([undefined, 1, 6, undefined, undefined, undefined, undefined])
	})

	it('wraps the runs of inline nodes between blocks, and drops a run of white space', () => {
		const root = parseDraft(' <p>Load</p>\n<em>Tide</em> table<ul><li>Seal</li></ul>  ')
		const nodes = [...root.childNodes]
		expect(nodes.map(isEditorBlock)).toStrictEqual([false, true, false, false, false, true, false])
		expect(wrapEditorNodes(nodes, 'h2', document).map(({ outerHTML }) => outerHTML)).toStrictEqual([
			'<p>Load</p>',
			'<h2>\n<em>Tide</em> table</h2>',
			'<ul><li>Seal</li></ul>',
		])
	})

	it('builds one item for each line between the lists of an item, and joins a stray list to the item before it', () => {
		const source = parseDraft(
			'<p>Load</p><blockquote><p>Seal</p><p>Tide</p></blockquote><ul><li>One</li></ul><pre>a &lt; b</pre>',
		)
		const items = buildEditorItems([...source.childNodes], document)
		expect(items.map(({ outerHTML }) => outerHTML)).toStrictEqual([
			'<li>Load<br>Seal<br>Tide<ul><li>One</li></ul></li>',
			'<li><code>a &lt; b</code></li>',
		])
		expect(buildEditorItems([], document).map(({ outerHTML }) => outerHTML)).toStrictEqual([
			'<li></li>',
		])
		const lists = ['<li>One</li><ol><li>Two</li></ol>Three', ''].map((markup) =>
			buildEditorList([...parseDraft(markup).childNodes], 'ul', document).map(
				({ outerHTML }) => outerHTML,
			),
		)
		expect(lists).toStrictEqual([['<ul><li>One<ol><li>Two</li></ol></li><li>Three</li></ul>'], []])
	})

	it('builds the quotes on both sides of a block, and one quote with a paragraph from nothing', () => {
		const quotes = ['Load<h3>Seal</h3><blockquote><p>Tide</p></blockquote><p>Berth</p>', ''].map(
			(markup) =>
				buildEditorQuotes([...parseDraft(markup).childNodes], document)
					.map(({ outerHTML }) => outerHTML)
					.join(''),
		)
		expect(quotes).toStrictEqual([
			'<blockquote><p>Load</p></blockquote><h3>Seal</h3><blockquote><p>Tide</p><p>Berth</p></blockquote>',
			'<blockquote><p></p></blockquote>',
		])
	})

	it('builds a fence with its text alone, and keeps a code element that holds all of it', () => {
		const fences = [
			'<pre>Load<br><b>Seal</b><script>stop()</script></pre>',
			'<pre><code class="btn">Load</code></pre>',
			'<pre>Load <code>Seal</code></pre>',
			'<pre>\n\nLoad</pre>',
			'<pre>Load <code class="wide language-ts" data-meta=" dock.ts ">Seal</code></pre>',
		].map((markup) => {
			const source = requireValue(parseDraft(markup).firstElementChild)
			const before = source.outerHTML
			const fence = buildEditorFence(source, document).outerHTML
			expect(source.outerHTML).toBe(before)
			return fence
		})
		expect(fences).toStrictEqual([
			'<pre>Load\nSeal</pre>',
			'<pre><code>Load</code></pre>',
			'<pre>Load Seal</pre>',
			'<pre><code>\nLoad</code></pre>',
			'<pre><code class="language-ts" data-meta="dock.ts">Load Seal</code></pre>',
		])
	})

	it('reads the number that an ordered list starts at, and none for a bullet, for 1, and for a text that Markdown cannot write', () => {
		const starts = ['3', '0', '007', '999999999', '1', '01', '', '-2', '1.5', '1234567890'].map(
			(start) => {
				const list = document.createElement('ol')
				list.setAttribute('start', start)
				return readEditorStart(list)
			},
		)
		expect(starts.slice(0, 4)).toStrictEqual([3, 0, 7, 999999999])
		expect(new Set(starts.slice(4))).toStrictEqual(new Set([undefined]))
		expect(
			['<ul start="3"></ul>', '<ol></ol>'].map((markup) =>
				readEditorStart(requireValue(parseDraft(markup).firstElementChild)),
			),
		).toStrictEqual([undefined, undefined])
	})

	it('marks the runs of an element under its lawful name, and leaves a link without a safe address', () => {
		for (const [markup, source, marked] of [
			['Load <strong>Seal</strong><p>Tide</p>', '<b></b>', '<strong>Load Seal</strong><p>Tide</p>'],
			['Load <em>Seal</em>', '<code></code>', '<code>Load Seal</code>'],
			['Seal', '<a href="#berth" class="btn"></a>', '<a href="#berth">Seal</a>'],
			['Seal', '<a href="javascript:stop()"></a>', 'Seal'],
			['Seal', '<a></a>', 'Seal'],
			[' ', '<b></b>', ' '],
		] as const) {
			const root = document.createElement('div')
			root.append(
				...markEditorNodes(
					[...parseDraft(markup).childNodes],
					requireValue(parseDraft(source).firstElementChild),
					document,
				),
			)
			expect(root.innerHTML).toBe(marked)
		}
	})

	it('renders a document that a field of a form, a comment, and an empty block stand in, and its own result again', () => {
		const cases = [
			[
				'<form><input name="childNodes"><p>Load</p>Seal</form><!-- Tide -->',
				'<p>Load</p><p>Seal</p>',
			],
			['<p><br></p><h2></h2>', ''],
			['<p>&nbsp;</p>', ''],
			['<pre> </pre>', ''],
			[
				'<p> <br></p><ul><li> <br><ul><li>Load</li></ul></li></ul>',
				'<p></p><ul><li><ul><li>Load</li></ul></li></ul>',
			],
			['<p>Load<br></p><p></p><p>Se<br>al<br></p>', '<p>Load</p><p></p><p>Se<br>al</p>'],
			[
				'<ul><li>Load<br><ul><li>Seal<br></li></ul></li></ul>',
				'<ul><li>Load<ul><li>Seal</li></ul></li></ul>',
			],
			[
				'<svg><text>Load</text></svg><table><tr><td>Seal</td><td>Tide</td></tr></table>',
				'<p>Seal</p><p>Tide</p>',
			],
		] as const
		for (const [markup, value] of cases) {
			const root = parseDraft(markup)
			const before = root.innerHTML
			expect(renderEditorMarkup(root)).toBe(value)
			expect(root.innerHTML).toBe(before)
			expect(renderEditorMarkup(parseDraft(value))).toBe(value)
		}
		const nodes = collectEditorNodes(
			parseDraft('Load<b>Seal</b><hr>'),
			document.implementation.createHTMLDocument(''),
		)
		expect(nodes.map(({ nodeName }) => nodeName)).toStrictEqual(['#text', 'STRONG'])
	})

	it('reads a range as lines and offsets, ends a triple click with its own line, and builds the same range again', () => {
		const root = render(
			'<p>Load<br>Seal</p><ul><li>One<ul><li><b>Two</b></li></ul></li></ul><blockquote>Tide</blockquote>',
		)
		try {
			const lines = collectEditorLines(root)
			expect(lines.map(({ localName }) => localName)).toStrictEqual(['p', 'li', 'li', 'blockquote'])
			expect(lines.map((line) => measureEditorLine(line))).toStrictEqual([9, 3, 3, 4])
			for (const line of [0, 1, 2])
				for (const offset of [0, 1, 3]) {
					const seat = { start: { line, offset }, end: { line: 2, offset: 3 } }
					expect(readEditorSeat(root, buildEditorRange(root, seat))).toStrictEqual(seat)
				}
			const triple = document.createRange()
			triple.setStart(requireValue(lines[1]).childNodes[0] ?? root, 0)
			triple.setEnd(requireValue(lines[2]), 0)
			expect(readEditorSeat(root, triple)).toStrictEqual({
				start: { line: 1, offset: 0 },
				end: { line: 1, offset: 3 },
			})
			const far = { line: Infinity, offset: Infinity }
			expect(readEditorSeat(root, buildEditorRange(root, { start: far, end: far }))).toStrictEqual({
				start: { line: 3, offset: 4 },
				end: { line: 3, offset: 4 },
			})
			expect(readEditorSeat(document.createElement('div'), document.createRange())).toBeUndefined()
		} finally {
			root.remove()
		}
	})

	it('takes the four schemes and an address without one, and refuses each other one in every spelling', () => {
		for (const [address, takes] of [
			['https://example.test/plan', true],
			['HTTP://example.test/', true],
			['mailto:crew@example.test', true],
			['tel:+431234567', true],
			['/plan?berth=4:5', true],
			['#berth', true],
			['//example.test/plan', true],
			['plan.html', true],
			['', false],
			[' \t', false],
			['javascript:stop()', false],
			['JaVaScRiPt:stop()', false],
			['java\tscript:stop()', false],
			['java\nscript:stop()', false],
			['\u0001javascript:stop()', false],
			[' vbscript:stop()', false],
			['data:text/html,Seal', false],
			['blob:https://example.test/plan', false],
			['file:///plan', false],
			['ftp://example.test/', false],
		] as const)
			expect([address, isEditorAddress(address)]).toStrictEqual([address, takes])
		expect(VENEER_EDITOR_SCHEMES).toHaveLength(4)
	})

	it('keeps the side of a mark on which a caret stands, and a caret of an item in front of each of its lists', () => {
		const root = parseDraft('<p>Read <a href="#berth">the <b>plan</b></a> out</p>')
		const texts = [...collectTextNodes(root)]
		const places = texts.flatMap((node) =>
			[0, node.nodeValue?.length ?? 0].map((offset) => [node, offset] as const),
		)
		expect(places).toHaveLength(8)
		for (const [node, offset] of places) {
			const range = document.createRange()
			range.setStart(node, offset)
			const seat = requireValue(readEditorSeat(root, range))
			const built = buildEditorRange(root, seat)
			expect([built.startContainer, built.startOffset]).toStrictEqual([node, offset])
			expect(seat.start.opens).toBe(offset === 0 && node !== texts[0] ? true : undefined)
		}
		const item = parseDraft(
			'<ul><li>One<br><ol><li>Two</li></ol><ul><li>Three</li></ul></li><li>Four</li></ul>',
		)
		const caret = { line: 0, offset: 4 }
		expect(
			readEditorSeat(item, buildEditorRange(item, { start: caret, end: caret })),
		).toStrictEqual({ start: caret, end: caret })
	})

	it('finds a mark around the whole text of a range, wraps a range in another, and cleans what the browser wrote', () => {
		for (const [tag, markup, start, end, wrapped] of [
			['code', '<p>Load <b>Seal</b><br>Tide</p>', 5, 14, '<p>Load <code>Seal Tide</code></p>'],
			['a', '<p>Load <code>Seal</code></p>', 6, 8, '<p>Load <a><code>Seal</code></a></p>'],
			['a', '<p>Load <code>Seal</code></p>', 0, 7, '<p><a>Load <code>Seal</code></a></p>'],
			['a', '<p><code>Seal</code> Load</p>', 2, 7, '<p><a><code>Seal</code> Lo</a>ad</p>'],
			['a', '<p><code>Seal</code> Load</p>', 4, 9, '<p><code>Seal</code><a> Load</a></p>'],
			[
				'a',
				'<p><code>Seal</code> or <code>Tide</code></p>',
				2,
				10,
				'<p><a><code>Seal</code> or <code>Tide</code></a></p>',
			],
			[
				'a',
				'<p>Load <a href="#berth">Seal</a></p>',
				0,
				7,
				'<p><a>Load Se</a><a href="#berth">al</a></p>',
			],
		] as const)
			expect(
				driveRange(markup, start, end, (range) =>
					wrapEditorRange(range, document.createElement(tag)),
				),
			).toBe(wrapped)
		for (const [markup, cleaned] of [
			['<p>Load</p>', '<p>Load</p>'],
			['<p><code><b>Load</b></code></p>', '<p><b><code>Load</code></b></p>'],
			[
				'<p><code>Lo<b>ad</b></code> <span style="color: red">Seal</span></p>',
				'<p><code>Load</code> Seal</p>',
			],
			['<p><em style="font-weight: bold">Load</em></p>', '<p><em><b>Load</b></em></p>'],
		] as const)
			expect(
				driveRange(markup, 0, 1, ({ startContainer }) => cleanEditorLine(startContainer)),
			).toBe(cleaned)
		const root = parseDraft('<p>Load <a href="#berth">the <b>Seal</b></a></p>')
		const finds = [
			[5, 13],
			[4, 13],
			[7, 7],
			[13, 13],
			[0, 0],
		].map(([start = 0, end = 0]) => {
			const seat = { start: { line: 0, offset: start }, end: { line: 0, offset: end } }
			return findEditorMark(buildEditorRange(root, seat), 'a')?.localName
		})
		expect(finds).toStrictEqual(['a', undefined, 'a', 'a', undefined])
	})

	it('lists lines, returns them with the depth of the lines under them, and renders the lists again', () => {
		const nested = '<ul><li>One<ul><li>Two<ol><li>Three</li></ol></li></ul></li><li>Four</li></ul>'
		for (const [markup, selected, tag, result] of [
			[
				'<p>One</p><h2>Two</h2><ol><li>Three</li></ol>',
				[0, 1],
				'ul',
				'<ul><li>One</li><li>Two</li></ul><ol><li>Three</li></ol>',
			],
			[nested, [0], 'ul', '<p>One</p><ul><li>Two<ol><li>Three</li></ol></li><li>Four</li></ul>'],
			[
				nested,
				[1],
				'ul',
				'<ul><li>One</li></ul><p>Two</p><ol><li>Three</li></ol><ul><li>Four</li></ul>',
			],
			[
				nested,
				[2],
				'ul',
				'<ul><li>One<ul><li>Two<ul><li>Three</li></ul></li></ul></li><li>Four</li></ul>',
			],
			[
				nested,
				[0, 1, 2, 3],
				'ol',
				'<ol><li>One<ol><li>Two<ol><li>Three</li></ol></li></ol></li><li>Four</li></ol>',
			],
			['<ol><li><br></li></ol>', [0], 'ol', '<p><br></p>'],
			[
				'<ol start="03"><li>One</li><li>Two</li></ol>',
				[1],
				'ul',
				'<ol start="3"><li>One</li></ol><ul><li>Two</li></ul>',
			],
			[
				'<ol start="3"><li>One</li><li>Two</li></ol>',
				[0],
				'ul',
				'<ul><li>One</li></ul><ol><li>Two</li></ol>',
			],
			[
				'<p>One</p><ol start="3"><li>Two</li></ol>',
				[0, 1],
				'ol',
				'<ol><li>One</li><li>Two</li></ol>',
			],
			[
				'<ul><li>One<ol start="0"><li>Two</li></ol></li></ul>',
				[0],
				'ul',
				'<p>One</p><ol start="0"><li>Two</li></ol>',
			],
		] as const) {
			const root = parseDraft(markup)
			const lines = collectEditorLines(root)
			const picked = selected.map((index) => requireValue(lines[index]))
			const read = readEditorLines([...root.children], picked)
			expect(renderEditorLines(computeEditorLines(read, tag))).toBe(result)
		}
	})

	it('finds the box of an item alone, writes one box in front of its words, and leaves the lists inside it', () => {
		const root = parseDraft(
			'<ul><li><p><input type="checkbox" checked> Load</p><ul><li><input type="checkbox"> Seal</li></ul></li><li>Sign <input type="radio"></li></ul><p><input type="checkbox"> End</p>',
		)
		const [first, second, third] = root.querySelectorAll('li')
		const [task, nested, plain] = [first, second, third].map((line) => requireValue(line))
		const stray = requireValue(root.lastElementChild)
		expect(
			[task, nested, plain, stray].map((line) =>
				findEditorBox(requireValue(line))?.hasAttribute('checked'),
			),
		).toStrictEqual([true, false, undefined, undefined])
		expect(readEditorWords(requireValue(plain))).toBe('Sign ')
		writeEditorBox(requireValue(plain), true)
		writeEditorBox(requireValue(nested))
		writeEditorBox(stray)
		expect([plain, nested, stray].map((line) => line?.innerHTML)).toStrictEqual([
			'<input type="checkbox" checked="" disabled=""> Sign ',
			'Seal',
			'End',
		])
	})

	it('reads whether every word of a range stands in a mark, and holds none for a range without words', () => {
		const root = parseDraft('<p><b>Load</b> <strong>it</strong> all</p>')
		const range = document.createRange()
		range.setStart(root, 0)
		range.setEndAfter(requireValue(root.querySelector('strong')))
		expect([
			matchesEditorMark(range, 'b, strong'),
			matchesEditorMark(range, 'strong'),
		]).toStrictEqual([true, false])
		range.collapse(true)
		expect(matchesEditorMark(range, 'b, strong')).toBe(false)
		range.selectNodeContents(requireValue(root.querySelector('b')?.firstChild))
		expect(matchesEditorMark(range, 'b, strong')).toBe(true)
	})

	it('turns the styles of a pasted page into marks, and takes out the lines without words', () => {
		const root = parseDraft(
			'Top<br>Low<br><p style="font-weight:bold;font-style:italic">Load</p><br><h2 style="font-weight:700">Seal<br></h2><p> </p><ul><li role="checkbox" aria-checked="false">Sign</li></ul><br>',
		)
		cleanEditorPaste(root)
		expect(root.innerHTML).toBe(
			'Top<br>Low<br><p style="font-weight:bold;font-style:italic"><i><b>Load</b></i></p><h2 style="font-weight:700">Seal<br></h2><ul><li role="checkbox" aria-checked="false"><input type="checkbox"> Sign</li></ul>',
		)
	})

	it('fills an empty line with a break that a caret can stand at, and an empty document with a paragraph', () => {
		expect([
			fillEditorMarkup(''),
			fillEditorMarkup('<p></p><ul><li><ul><li>One</li></ul></li></ul><pre></pre>'),
			fillEditorMarkup('<p>Load</p>'),
			fillEditorMarkup('<ul><li><ol start="3"><li></li></ol></li></ul>'),
			fillEditorMarkup('<pre><code class="language-ts"></code></pre><pre><code></code></pre>'),
		]).toStrictEqual([
			'<p><br></p>',
			'<p><br></p><ul><li><br><ul><li>One</li></ul></li></ul><pre><br></pre>',
			'<p>Load</p>',
			'<ul><li><br><ol start="3"><li><br></li></ol></li></ul>',
			'<pre><code class="language-ts"><br></code></pre><pre><code><br></code></pre>',
		])
	})
})

describe('placement helpers', () => {
	it('preserves physical sides and alignments through resolved logical areas in both directions', () => {
		const element = document.createElement('div')
		document.body.append(element)
		try {
			expect(readPlacement(element)).toBeUndefined()
			for (const direction of ['ltr', 'rtl']) {
				element.style.direction = direction
				for (const side of ['top', 'right', 'bottom', 'left'] as const)
					for (const suffix of ['', '-start', '-end'] as const) {
						const placement = `${side}${suffix}` as const
						element.style.setProperty(
							'position-area',
							computePlacementArea(placement, direction === 'rtl'),
						)
						expect(readPlacement(element)).toBe(placement)
					}
			}
			expect(computePlacementArea('auto', false)).toBe('block-end')
			expect(computePlacementArea('bottom-start', false)).toBe('block-end span-inline-end')
			expect(computePlacementArea('bottom-start', true)).toBe('block-end span-inline-start')
		} finally {
			element.remove()
		}
	})
	it('keeps same-axis keyword order and emits dimension-preserving perpendicular rules', () => {
		expect(
			buildPlacementFallback(
				'bottom-start',
				['bottom-start', 'auto', 'bottom-end', 'top-start', 'top-end'],
				() => [2, 6],
				false,
				'--case',
			),
		).toEqual({ value: 'flip-inline, flip-block, flip-block flip-inline', rules: [] })
		expect(
			buildPlacementFallback('left-start', ['right-end'], () => [2, 6], false, '--case'),
		).toEqual({
			value: 'flip-inline flip-block',
			rules: [],
		})
		expect(buildPlacementFallback('top', [], () => [2, 6], false, '--case')).toEqual({
			value: 'none',
			rules: [],
		})
		expect(
			buildPlacementFallback(
				'top',
				['left', 'bottom-start', 'right'],
				(placement) => [2, placement === 'left' ? 9 : 6],
				true,
				'--case',
			),
		).toEqual({
			value: '--case-0, --case-1, --case-2',
			rules: [
				'@position-try --case-0 { position-area: inline-end; margin: 2px 9px -2px 0px; }',
				'@position-try --case-1 { position-area: block-end span-inline-start; margin: 6px -2px 0px 2px; }',
				'@position-try --case-2 { position-area: inline-start; margin: 2px 0px -2px 6px; }',
			],
		})
	})
	it('maps offsets to margins and physical candidate boxes', () => {
		const reference = new DOMRect(100, 100, 40, 20)
		const offset = [3, 6] as const
		expect(computePlacementMargin('top', offset)).toEqual({ top: 0, right: -3, bottom: 6, left: 3 })
		expect(computePlacementMargin('bottom', offset)).toEqual({
			top: 6,
			right: -3,
			bottom: 0,
			left: 3,
		})
		expect(computePlacementMargin('left', offset)).toEqual({
			top: 3,
			right: 6,
			bottom: -3,
			left: 0,
		})
		expect(computePlacementMargin('right', offset)).toEqual({
			top: 3,
			right: 0,
			bottom: -3,
			left: 6,
		})
		expect(computePlacementBox(reference, 80, 30, 'top', offset).toJSON()).toMatchObject({
			x: 83,
			y: 64,
			width: 80,
			height: 30,
		})
		expect(computePlacementBox(reference, 80, 30, 'bottom-start', offset).toJSON()).toMatchObject({
			x: 103,
			y: 126,
		})
		expect(computePlacementBox(reference, 80, 30, 'bottom-end', offset).toJSON()).toMatchObject({
			x: 63,
			y: 126,
		})
		expect(computePlacementBox(reference, 80, 30, 'left-start', offset).toJSON()).toMatchObject({
			x: 14,
			y: 103,
		})
		expect(computePlacementBox(reference, 80, 30, 'right-end', offset).toJSON()).toMatchObject({
			x: 146,
			y: 93,
		})
		expect(computePlacementBox(reference, 80, 30, 'auto', offset).toJSON()).toMatchObject({
			x: 83,
			y: 126,
		})
	})
	it('narrows padding and overflow leaves without mutating input', () => {
		expect(resolvePlacementInset(4)).toEqual({ top: 4, right: 4, bottom: 4, left: 4 })
		expect(resolvePlacementInset({ top: 3, right: Infinity, bottom: -2, left: '4' })).toEqual({
			top: 3,
			right: 0,
			bottom: -2,
			left: 0,
		})
		expect(resolvePlacementInset(undefined)).toEqual({ top: 0, right: 0, bottom: 0, left: 0 })
		const boundary = document.createElement('div')
		expect(resolvePlacementOverflow(undefined, true, boundary)).toMatchObject({
			enabled: true,
			main: true,
			alternate: true,
			boundary,
			root: 'viewport',
			reference: false,
		})
		expect(
			resolvePlacementOverflow(
				{
					name: 'flip',
					enabled: false,
					options: {
						mainAxis: false,
						altAxis: false,
						boundary: 'viewport',
						rootBoundary: 'document',
						altBoundary: true,
						padding: 5,
					},
				},
				true,
			),
		).toEqual({
			enabled: false,
			main: false,
			alternate: false,
			boundary: 'viewport',
			root: 'document',
			reference: true,
			padding: { top: 5, right: 5, bottom: 5, left: 5 },
		})
		expect(
			resolvePlacementOverflow(
				{ name: 'preventOverflow', options: { boundary: 'document' } },
				false,
			).boundary,
		).toBe('document')
	})
	it('merges duplicate modifiers and replaces Bootstrap defaults only when a list is supplied', () => {
		const reference = document.createElement('button')
		const element = document.createElement('div')
		const arrow = document.createElement('div')
		const options = {
			reference,
			element,
			arrow,
			placement: 'top-start',
			offset: [3, 6],
			fallback: ['left'],
			boundary: element,
		} as const
		expect(resolvePlacementOptions(options)).toMatchObject({
			placement: 'top-start',
			fallback: ['left'],
			offset: [3, 6],
			arrow: true,
			overflow: { boundary: element },
		})
		expect(resolvePlacementOptions({ ...options, config: { modifiers: [] } })).toMatchObject({
			fallback: ['top-end', 'bottom-start', 'bottom-end'],
			offset: [0, 0],
			arrow: false,
			overflow: { boundary: 'clippingParents' },
		})
		const config = {
			placement: 'bottom',
			modifiers: [
				{
					name: 'flip',
					options: {
						mainAxis: false,
						fallbackPlacements: ['right'],
						allowedAutoPlacements: ['right'],
						flipVariations: false,
					},
				},
				{ name: 'flip', enabled: false, options: { altAxis: false } },
				{ name: 'offset', options: { offset: [10, 20] } },
				{
					name: 'preventOverflow',
					options: { tether: false, tetherOffset: { mainAxis: 4, altAxis: 7 } },
				},
				{ name: 'arrow', enabled: true },
			],
		} as const
		const before = JSON.stringify(config)
		expect(resolvePlacementOptions({ ...options, config })).toMatchObject({
			placement: 'bottom',
			fallback: ['right'],
			allowed: ['right'],
			variations: false,
			offset: [10, 20],
			flip: { enabled: false, main: false, alternate: false },
			tether: false,
			shift: { main: 4, alternate: 7 },
			arrow: true,
		})
		expect(JSON.stringify(config)).toBe(before)
		expect(
			resolvePlacementOptions({
				reference,
				element,
				config: {
					modifiers: [
						{ name: 'offset', enabled: false },
						{ name: 'preventOverflow', options: { tetherOffset: 8 } },
					],
				},
			}),
		).toMatchObject({
			placement: 'bottom',
			offset: [0, 0],
			shift: { main: 8, alternate: 8 },
		})
	})
	it('clamps the arrow at both edges and accounts for floating borders', () => {
		expect(
			computeArrowCoordinate({ start: 100, length: 40 }, { start: 80, length: 80, client: 80 }, 8),
		).toBe(36)
		expect(
			computeArrowCoordinate({ start: 0, length: 10 }, { start: 80, length: 80, client: 78 }, 8),
		).toBe(0)
		expect(
			computeArrowCoordinate({ start: 200, length: 10 }, { start: 80, length: 80, client: 78 }, 8),
		).toBe(70)
		expect(
			computeArrowCoordinate({ start: 100, length: 40 }, { start: 80, length: 80, client: 78 }, 8),
		).toBe(35)
	})
})

describe('Bootstrap input projection', () => {
	it('matches the Bootstrap modal merge over identical markup', async () => {
		const fixture = buildModal()
		fixture.element.dataset.bsConfig = '{"backdrop":"static","keyboard":false}'
		fixture.element.dataset.bsKeyboard = 'true'
		fixture.element.dataset.bsFocus = 'false'
		const oracle = await createOracle({ plugin: 'Modal', markup: fixture.element.outerHTML })
		try {
			const host = oracle.root.querySelector('.modal')
			if (!host) throw new Error('Missing oracle modal')
			const bootstrap = oracle.call(host, '_getConfig', [{}])
			expect(bootstrap).toMatchObject({ backdrop: 'static', keyboard: true, focus: false })
			expect(resolveModalOptions(parseBootstrapInput(fixture.element))).toMatchObject({
				backdrop: 'static',
				focus: false,
				keyboard: true,
				returnFocus: false,
			})
		} finally {
			oracle.destroy()
		}
	})
	it.each([
		{
			source: 'the defaults',
			attributes: {},
			options: {},
			expected: { backdrop: true, focus: true, keyboard: true },
		},
		{
			source: 'attributes',
			attributes: {
				'data-bs-backdrop': 'static',
				'data-bs-focus': 'false',
				'data-bs-keyboard': 'false',
			},
			options: {},
			expected: { backdrop: 'static', focus: false, keyboard: false },
		},
		{
			source: 'data-bs-config',
			attributes: { 'data-bs-config': '{"backdrop":false,"focus":false,"keyboard":false}' },
			options: {},
			expected: { backdrop: false, focus: false, keyboard: false },
		},
		{
			source: 'attributes over data-bs-config',
			attributes: {
				'data-bs-config': '{"backdrop":"static","focus":false,"keyboard":false}',
				'data-bs-backdrop': 'false',
				'data-bs-keyboard': 'true',
			},
			options: {},
			expected: { backdrop: false, focus: false, keyboard: true },
		},
		{
			source: 'typed options over both',
			attributes: {
				'data-bs-config': '{"backdrop":false,"focus":false}',
				'data-bs-backdrop': 'false',
				'data-bs-keyboard': 'false',
			},
			options: { backdrop: 'static', focus: true, keyboard: true },
			expected: { backdrop: 'static', focus: true, keyboard: true },
		},
	] as const)(
		'resolves the modal options from $source as Bootstrap merges them',
		async ({ attributes, options, expected }) => {
			const host = build('div', { classes: 'modal', attributes })
			const oracle = await createOracle({ plugin: 'Modal', markup: host.outerHTML })
			try {
				const target = requireValue(oracle.root.querySelector('.modal'))
				expect(oracle.call(target, '_getConfig', [options])).toMatchObject(expected)
				expect(resolveModalOptions(parseBootstrapInput(host), options)).toEqual({
					...expected,
					returnFocus: false,
				})
			} finally {
				oracle.destroy()
			}
		},
	)
	it.each([
		{
			source: 'the defaults',
			attributes: {},
			options: {},
			expected: { backdrop: true, keyboard: true, scroll: false },
		},
		{
			source: 'attributes',
			attributes: {
				'data-bs-backdrop': 'static',
				'data-bs-keyboard': 'false',
				'data-bs-scroll': 'true',
			},
			options: {},
			expected: { backdrop: 'static', keyboard: false, scroll: true },
		},
		{
			source: 'data-bs-config',
			attributes: { 'data-bs-config': '{"backdrop":false,"keyboard":false,"scroll":true}' },
			options: {},
			expected: { backdrop: false, keyboard: false, scroll: true },
		},
		{
			source: 'attributes over data-bs-config',
			attributes: {
				'data-bs-config': '{"backdrop":"static","keyboard":false,"scroll":true}',
				'data-bs-backdrop': 'false',
				'data-bs-scroll': 'false',
			},
			options: {},
			expected: { backdrop: false, keyboard: false, scroll: false },
		},
		{
			source: 'typed options over both',
			attributes: {
				'data-bs-config': '{"backdrop":false,"keyboard":false}',
				'data-bs-backdrop': 'false',
				'data-bs-scroll': 'false',
			},
			options: { backdrop: 'static', keyboard: true, scroll: true },
			expected: { backdrop: 'static', keyboard: true, scroll: true },
		},
	] as const)(
		'resolves the offcanvas options from $source as Bootstrap merges them',
		async ({ attributes, options, expected }) => {
			const host = build('div', { classes: 'offcanvas', attributes })
			const oracle = await createOracle({ plugin: 'Offcanvas', markup: host.outerHTML })
			try {
				const target = requireValue(oracle.root.querySelector('.offcanvas'))
				expect(oracle.call(target, '_getConfig', [options])).toMatchObject(expected)
				expect(resolveOffcanvasOptions(parseBootstrapInput(host), options)).toEqual({
					...expected,
					returnFocus: false,
				})
			} finally {
				oracle.destroy()
			}
		},
	)
	it.each([
		{
			source: 'the defaults',
			attributes: {},
			options: {},
			expected: { animation: true, autohide: true, delay: 5000 },
		},
		{
			source: 'attributes',
			attributes: {
				'data-bs-animation': 'false',
				'data-bs-autohide': 'false',
				'data-bs-delay': '800',
			},
			options: {},
			expected: { animation: false, autohide: false, delay: 800 },
		},
		{
			source: 'data-bs-config',
			attributes: { 'data-bs-config': '{"animation":false,"autohide":false,"delay":900}' },
			options: {},
			expected: { animation: false, autohide: false, delay: 900 },
		},
		{
			source: 'attributes over data-bs-config',
			attributes: {
				'data-bs-config': '{"animation":false,"autohide":false,"delay":900}',
				'data-bs-autohide': 'true',
				'data-bs-delay': '0',
			},
			options: {},
			expected: { animation: false, autohide: true, delay: 0 },
		},
		{
			source: 'typed options over both',
			attributes: {
				'data-bs-config': '{"animation":false,"delay":900}',
				'data-bs-autohide': 'false',
				'data-bs-delay': '800',
			},
			options: { animation: true, autohide: true, delay: 700 },
			expected: { animation: true, autohide: true, delay: 700 },
		},
	])(
		'resolves the toast options from $source as Bootstrap merges them',
		async ({ attributes, options, expected }) => {
			const host = build('div', { classes: 'toast', attributes })
			const oracle = await createOracle({ plugin: 'Toast', markup: host.outerHTML })
			try {
				const target = requireValue(oracle.root.querySelector('.toast'))
				expect(oracle.call(target, '_getConfig', [options])).toMatchObject(expected)
				expect(resolveToastOptions(parseBootstrapInput(host), options)).toEqual({
					...expected,
					overlay: false,
				})
			} finally {
				oracle.destroy()
			}
		},
	)
	it.each([
		{ attributes: { 'data-bs-backdrop': 'blurred' }, backdrop: true },
		{ attributes: { 'data-bs-config': '{"backdrop":""}' }, backdrop: false },
	])(
		'shows a backdrop for a string that Bootstrap reads as truthy: $backdrop',
		async ({ attributes, backdrop }) => {
			const host = build('div', { classes: 'modal', attributes })
			host.append(build('div', { classes: 'modal-dialog' }))
			const oracle = await createOracle({ plugin: 'Modal', markup: host.outerHTML })
			try {
				oracle.call(requireValue(oracle.root.querySelector('.modal')), 'show')
				expect(oracle.root.querySelector('.modal-backdrop') !== null).toBe(backdrop)
				const input = parseBootstrapInput(host)
				expect([
					resolveModalOptions(input).backdrop,
					resolveOffcanvasOptions(input).backdrop,
				]).toStrictEqual([backdrop, backdrop])
			} finally {
				oracle.destroy()
			}
		},
	)
	it('resolves typed and markup focus fallbacks by one rule, the typed option last', () => {
		const root = render('<button id="first">First</button><button id="second">Second</button>')
		const first = requireValue(root.querySelector<HTMLElement>('#first'))
		const second = requireValue(root.querySelector<HTMLElement>('#second'))
		const input = { returnFocus: { fallback: ['#first'] } }
		try {
			for (const resolve of [resolveModalOptions, resolveOffcanvasOptions]) {
				expect(resolve(input).returnFocus).toEqual({ fallback: [first] })
				expect(
					resolve(input, { returnFocus: { fallback: ['#second', '#missing', first] } }).returnFocus,
				).toEqual({ fallback: [second, first] })
				expect(resolve(input, { returnFocus: false }).returnFocus).toBe(false)
			}
		} finally {
			root.remove()
		}
	})
	it.each(OPTION_FORM_CASES)(
		'resolves the $option of a $plugin as Bootstrap from data-bs-config, its attribute, and a script: $values',
		async (subject) => {
			const { expected, actual } = await compareOptionSteps(subject)
			expect(actual).toEqual(expected)
			expect(new Set(actual).size).toBeGreaterThan(1)
		},
	)
	it.each([
		{ option: 'padding', values: [2, '4', 6], tooltip: [8, 4, 6], popover: [8, 4, 6] },
		{
			option: 'persistent',
			values: [true, 'true', false],
			tooltip: [false, true, false],
			popover: [false, true, false],
		},
		{
			option: 'autoClose',
			values: ['outside', 'outside', false],
			tooltip: [false, 'outside', false],
			popover: [false, 'outside', false],
		},
		{
			option: 'role',
			values: ['dialog', 'dialog', 'tooltip'],
			tooltip: ['tooltip', 'tooltip', 'tooltip'],
			popover: ['tooltip', 'dialog', 'tooltip'],
		},
		{
			option: 'returnFocus',
			values: [true, 'true', false],
			tooltip: [false, false, false],
			popover: [false, true, false],
		},
	] as const)(
		'resolves the $option addition of a tip from its attribute and a script',
		({ option, values, tooltip, popover }) => {
			const host = build('button', {
				attributes: { 'data-bs-config': JSON.stringify({ [option]: values[0] }) },
			})
			const name = `bs${option.charAt(0).toUpperCase()}${option.slice(1)}`
			const readings = [{}, { [name]: values[1] }, {}].map((data, step) => {
				Object.assign(host.dataset, data)
				const typed = step === 2 ? { [option]: values[2] } : {}
				return (['tooltip', 'popover'] as const).map(
					(plugin) => resolveTipOptions(parseTipInput(host), typed, plugin)[option],
				)
			})
			expect(readings.map(([first]) => first)).toEqual(tooltip)
			expect(readings.map(([, second]) => second)).toEqual(popover)
		},
	)
	it('merges config before attributes and strips protected tip data', () => {
		const host = build('div', {
			attributes: {
				'data-bs-config': '{"keyboard":false,"backdrop":"static","delay":99}',
				'data-bs-keyboard': 'true',
				'data-bs-sanitize': 'false',
				'data-bs-allow-list': '{}',
				'data-bs-sanitize-fn': 'callback',
				'data-bs-config-extra': 'ignored',
			},
		})
		expect(parseBootstrapInput(host)).toMatchObject({ keyboard: true, backdrop: 'static' })
		expect(parseTipInput(host)).toEqual({ keyboard: true })
		expect(parseTipInput(host)).toEqual({ keyboard: true })
		host.dataset.bsConfig = 'false'
		expect(parseBootstrapInput(host)).not.toHaveProperty('delay')
	})
	it('projects defaults and explicit leaves independently', async () => {
		expect(resolveScalar('false', true)).toBe(true)
		expect(resolveScalar(3, 1)).toBe(3)
		expect(resolveScalar(false, 'hover')).toBe('hover')
		expect(
			resolveCarouselOptions(
				{ interval: false, ride: 'carousel', pause: false, keyboard: 'bad' },
				{ pause: 'hover' },
			),
		).toEqual({
			interval: 0,
			keyboard: true,
			pause: 'hover',
			ride: 'carousel',
			touch: true,
			wrap: true,
		})
		expect(resolveCarouselOptions({ interval: true, ride: 'other', pause: 'never' })).toMatchObject(
			{
				interval: 5000,
				ride: true,
				pause: false,
			},
		)
		expect(resolveCarouselOptions({ interval: 'soon', ride: '', pause: 1 })).toMatchObject({
			interval: 5000,
			ride: false,
			pause: 'hover',
		})
		expect(
			resolveModalOptions(
				{ backdrop: 'static', focus: false, keyboard: false },
				{ keyboard: true },
			),
		).toMatchObject({ focus: false, backdrop: 'static', keyboard: true })
		expect(resolveOffcanvasOptions({ scroll: true, backdrop: false })).toMatchObject({
			scroll: true,
			backdrop: false,
			keyboard: true,
		})
		expect(resolveToastOptions({ delay: 'wrong', animation: false })).toMatchObject({
			animation: false,
			delay: 5000,
			autohide: true,
			overlay: false,
		})
		expect(
			resolveDropdownOptions({
				autoClose: 'inside',
				display: 'static',
				reference: 'parent',
				offset: '2,8',
			}),
		).toMatchObject({
			autoClose: 'inside',
			reference: 'parent',
			display: 'static',
			offset: [2, 8],
		})
		expect(resolveOffset(() => [1, 9], [0, 2])).toEqual([0, 2])
		expect(resolveOffset([3, 'bad'], [0, 6])).toEqual([3, 0])
		const oracle = await createOracle({
			plugin: 'Toast',
			markup: '<div class="toast" data-bs-delay="wrong"></div>',
		})
		try {
			const failure = captureError(() =>
				oracle.call(requireValue(oracle.root.querySelector('.toast')), 'show'),
			)
			const error =
				failure === undefined
					? ''
					: String(failure).startsWith('TypeError:')
						? 'TypeError'
						: String(failure)

			expect(
				ledger.compare(
					[
						{
							label: 'mistyped-input',
							results: [{ path: 'toast', property: 'delay', value: error }],
						},
					],
					[
						{
							label: 'mistyped-input',
							results: [
								{
									path: 'toast',
									property: 'delay',
									value: String(resolveToastOptions({ delay: 'wrong' }).delay),
								},
							],
						},
					],
					ledger.rows.filter((row) => row.scenario === 'mistyped-input'),
				),
			).toEqual({ differences: [], unused: [] })
		} finally {
			oracle.destroy()
		}
	})
	it('resolves each carousel option form as Bootstrap does', async () => {
		const { expected, actual } = await compareOptionForms(
			'Carousel',
			{ interval: 70, keyboard: false, pause: false, ride: true, touch: false, wrap: false },
			[
				{},
				{ interval: 1200 },
				{ keyboard: true },
				{ keyboard: false },
				{ pause: 'hover' },
				{ pause: true },
				{ pause: false },
				{ ride: 'carousel' },
				{ ride: true },
				{ ride: false },
				{ touch: true },
				{ touch: false },
				{ wrap: true },
				{ wrap: false },
			],
			resolveCarouselOptions,
		)
		expect(actual).toEqual(expected)
		expect(actual).toHaveLength(70)
	})
	it('resolves each collapse option form as Bootstrap does', async () => {
		const { expected, actual } = await compareOptionForms(
			'Collapse',
			{ parent: '#option-parent', toggle: false },
			[
				{},
				{ parent: '#option-target' },
				{ parent: '#option-drawing' },
				{ parent: null },
				{ toggle: true },
				{ toggle: false },
			],
			resolveCollapseOptions,
		)
		expect(actual).toEqual(expected)
		expect(actual).toHaveLength(30)
	})
	it('resolves each scrollspy option form as Bootstrap does', async () => {
		const { expected, actual } = await compareOptionForms(
			'ScrollSpy',
			{
				offset: 40,
				rootMargin: '0px 0px -60%',
				smoothScroll: true,
				target: '#option-target',
				threshold: '0.4,1',
			},
			[
				{},
				{ offset: 80 },
				{ offset: 0 },
				{ offset: null },
				{ offset: 80, rootMargin: '0px 0px -10%' },
				{ offset: 0, rootMargin: '0px 0px -10%' },
				{ rootMargin: '0px 0px -10%' },
				{ smoothScroll: true },
				{ smoothScroll: false },
				{ target: '#option-parent' },
				{ target: '#option-drawing' },
				{ target: '#option-absent' },
				{ target: null },
				{ threshold: [0.2, 0.8] },
				{ threshold: '0.2, 0.8' },
			],
			resolveScrollspyOptions,
		)
		expect(actual).toEqual(expected)
		expect(actual).toHaveLength(75)
	})
	it('escapes each ID of a selector and leaves every other part as written', () => {
		expect(escapeSelector('#123/target')).toBe('#\\31 23\\/target')
		expect(escapeSelector('.card #a/b #c')).toBe('.card #a\\/b #c')
		expect(escapeSelector('[href="#"] .d/e')).toBe('[href="#"] .d/e')
		expect(escapeSelector('')).toBe('')
	})
	it('resolves element options and observer inputs without widening selectors', () => {
		const parent = build('div', { attributes: { id: 'mechanics-parent' } })
		document.body.append(parent)
		try {
			expect(resolveElement('#mechanics-parent')).toBe(parent)
			expect(resolveElement('[')).toBeUndefined()
			expect(resolveElement('#absent')).toBeUndefined()
			expect(resolveCollapseOptions({ parent: '#mechanics-parent', toggle: false })).toEqual({
				parent,
				toggle: false,
				searchable: false,
			})
			expect(resolveCollapseOptions({ searchable: true }).searchable).toBe(true)
			expect(resolveCollapseOptions({ searchable: 'yes' }).searchable).toBe(false)
			expect(resolveCollapseOptions({ searchable: true }, { searchable: false }).searchable).toBe(
				false,
			)
			expect(
				resolveScrollspyOptions({
					target: '#mechanics-parent',
					threshold: '0.2,0.8',
					offset: 8,
					smoothScroll: true,
				}),
			).toMatchObject({
				target: parent,
				threshold: [0.2, 0.8],
				offset: 8,
				rootMargin: '8px 0px -30%',
				smoothScroll: true,
				edges: false,
			})
			expect(resolveScrollspyOptions({ threshold: [() => 1] }).threshold).toEqual([0.1, 0.5, 1])
			expect(resolveScrollspyOptions({ edges: true }).edges).toBe(true)
			expect(resolveScrollspyOptions({ edges: true }, { edges: false }).edges).toBe(false)
			expect(resolveCollapseOptions({}, { parent }).parent).toBe(parent)
			expect(
				resolveCollapseOptions({ parent: '#mechanics-parent' }, { parent: '#absent' }),
			).toEqual({
				parent: null,
				toggle: true,
				searchable: false,
			})
			expect(resolveScrollspyOptions({}, { target: parent }).target).toBe(parent)
		} finally {
			parent.remove()
		}
	})
	it('reads the default of a function in markup input and keeps each function a script passes', () => {
		const handler = createRecorder<readonly unknown[]>().handler
		const names = [
			'title',
			'customClass',
			'placement',
			'offset',
			'popperConfig',
			'content',
		] as const
		const input = Object.fromEntries(names.map((name) => [name, handler]))
		expect(resolveTipOptions(input, {}, 'popover')).toMatchObject({
			title: '',
			customClass: '',
			placement: 'right',
			offset: [0, 8],
			popperConfig: null,
			content: '',
		})
		const typed = resolveTipOptions(
			{},
			{
				title: () => 'Rates',
				customClass: () => 'wide',
				placement: () => 'left',
				offset: () => [0, 9],
				popperConfig: () => ({}),
				sanitizeFn: (html) => html,
				on: { show: handler },
			},
			'tooltip',
		)
		for (const name of ['title', 'customClass', 'placement', 'offset', 'popperConfig'] as const)
			expect(typed[name]).toBeTypeOf('function')
		expect(typed.sanitizeFn?.('<b>kept</b>')).toBe('<b>kept</b>')
		expect(typed.on?.show).toBe(handler)
	})
	it('writes a number as text, spreads one delay, and ignores the sanitizer keys of markup', () => {
		expect(resolveTipOptions({ title: 7, content: 9, delay: 30 }, {}, 'popover')).toMatchObject({
			title: '7',
			content: '9',
			delay: { show: 30, hide: 30 },
		})
		expect(resolveTipOptions({}, { title: 7, content: 9, delay: 30 }, 'popover')).toMatchObject({
			title: '7',
			content: '9',
			delay: { show: 30, hide: 30 },
		})
		expect(
			resolveTipOptions({ sanitize: false, allowList: { strong: [] } }, {}, 'tooltip'),
		).toMatchObject({ sanitize: true, allowList: BOOTSTRAP_TOOLTIP_DEFAULTS.allowList })
	})
	it('copies serializable Popper leaves and refuses callbacks, cycles, and accessors', async () => {
		const input = buildPopperInput()
		expect(parsePopper(input)).toEqual({
			placement: 'bottom-end',
			modifiers: [{ name: 'offset', options: { offset: [0, 12] } }],
		})
		expect(parsePopper(() => input)).toBeUndefined()
		const cyclic: Record<string, unknown> = {}
		cyclic.self = cyclic
		expect(parseSerializable(cyclic)).toEqual({})
		expect(
			parseSerializable({
				get offset() {
					throw new Error('accessor')
				},
			}),
		).toBeUndefined()
		expect(input.modifiers[0]?.options).toHaveProperty('callback')
		const oracle = await createOracle({
			plugin: 'Tooltip',
			markup: '<button title="Tip">Tip</button>',
		})
		try {
			const config = oracle.call(requireValue(oracle.root.querySelector('button')), '_getConfig', [
				{ popperConfig: input },
			])
			const retained =
				isObject(config) &&
				'popperConfig' in config &&
				isObject(config.popperConfig) &&
				'onFirstUpdate' in config.popperConfig &&
				config.popperConfig.onFirstUpdate === input.onFirstUpdate

			expect(
				ledger.compare(
					[
						{
							label: 'popper-callbacks',
							results: [
								{
									path: 'position.config',
									property: 'callbacks',
									value: retained ? 'Callback retained' : 'Missing callback',
								},
							],
						},
					],
					[
						{
							label: 'popper-callbacks',
							results: [
								{
									path: 'position.config',
									property: 'callbacks',
									value: !Object.hasOwn(parsePopper(input) ?? {}, 'onFirstUpdate')
										? 'Callback omitted'
										: 'Callback retained',
								},
							],
						},
					],
					ledger.rows.filter((row) => row.scenario === 'popper-callbacks'),
				),
			).toEqual({ differences: [], unused: [] })
		} finally {
			oracle.destroy()
		}
	})
	it.each([
		{
			plugin: 'Carousel',
			resolve: () => resolveCarouselOptions({}),
			shared: ['interval', 'keyboard', 'pause', 'ride', 'touch', 'wrap'],
			added: {},
		},
		{
			plugin: 'Collapse',
			resolve: () => resolveCollapseOptions({}),
			shared: ['parent', 'toggle'],
			added: { searchable: 'false' },
		},
		{
			plugin: 'Dropdown',
			resolve: () => resolveDropdownOptions({}),
			shared: ['autoClose', 'boundary', 'display', 'offset', 'popperConfig', 'reference'],
			added: { returnFocus: 'false' },
		},
		{
			plugin: 'Modal',
			resolve: () => resolveModalOptions({}),
			shared: ['backdrop', 'focus', 'keyboard'],
			added: { returnFocus: 'false' },
		},
		{
			plugin: 'Offcanvas',
			resolve: () => resolveOffcanvasOptions({}),
			shared: ['backdrop', 'keyboard', 'scroll'],
			added: { returnFocus: 'false' },
		},
		{
			plugin: 'ScrollSpy',
			resolve: () => resolveScrollspyOptions({}),
			shared: ['offset', 'rootMargin', 'smoothScroll', 'target', 'threshold'],
			added: { edges: 'false' },
		},
		{
			plugin: 'Toast',
			resolve: () => resolveToastOptions({}),
			shared: ['animation', 'autohide', 'delay'],
			added: { overlay: 'false' },
		},
		{
			plugin: 'Tooltip',
			resolve: () => resolveTipOptions({}, {}, 'tooltip'),
			shared: [
				'title',
				'html',
				'template',
				'customClass',
				'sanitize',
				'sanitizeFn',
				'allowList',
				'placement',
				'fallbackPlacements',
				'offset',
				'boundary',
				'container',
				'popperConfig',
				'trigger',
				'delay',
				'animation',
				'selector',
			],
			added: { padding: '8', autoClose: 'false', persistent: 'false' },
		},
		{
			plugin: 'Popover',
			resolve: () => resolveTipOptions({}, {}, 'popover'),
			shared: [
				'title',
				'html',
				'template',
				'customClass',
				'sanitize',
				'sanitizeFn',
				'allowList',
				'placement',
				'fallbackPlacements',
				'offset',
				'boundary',
				'container',
				'popperConfig',
				'trigger',
				'delay',
				'animation',
				'selector',
				'content',
			],
			added: {
				padding: '8',
				autoClose: 'false',
				persistent: 'false',
				returnFocus: 'false',
				role: 'tooltip',
			},
		},
	])(
		'defaults each option of a $plugin as Bootstrap does, and each option that Veneer adds to its own value',
		async ({ plugin, resolve, shared, added }) => {
			const oracle = await createOracle({ plugin, markup: '<div id="host"></div>' })
			try {
				const { config } = oracle.construct(
					requireValue(oracle.root.querySelector('#host')),
					plugin,
				)
				expect(Object.keys(config).sort()).toEqual([...shared].sort())
				const options = resolve()
				expect(
					Object.fromEntries(
						[...shared, ...Object.keys(added)].map((name) => [
							name,
							describeOptionValue(Reflect.get(options, name)),
						]),
					),
				).toEqual({
					...Object.fromEntries(
						Object.entries(config).map(([name, value]) => [name, describeOptionValue(value)]),
					),
					...added,
				})
			} finally {
				oracle.destroy()
			}
		},
	)
})

describe('targets and focusable selection', () => {
	it('resolves escaped IDs, comma lists, URL fragments, and unmatched controls', () => {
		const first = build('div', { attributes: { id: '42:panel' } })
		const second = build('div', { classes: 'target-panel' })
		const anchor = build('a', { attributes: { 'data-bs-target': '#42:panel, .target-panel' } })
		document.body.append(first, second, anchor)
		try {
			expect(collectTargets(anchor)).toEqual([first, second])
			anchor.dataset.bsTarget = '#'
			anchor.href = 'https://example.test/page#42:panel'
			expect(collectTargets(anchor)).toEqual([first])
			anchor.dataset.bsTarget = '#missing-panel'
			expect(collectTargets(anchor)).toEqual([])
			anchor.dataset.bsTarget = '['
			expect(collectTargets(anchor)).toEqual([])
			anchor.removeAttribute('data-bs-target')
			anchor.setAttribute('href', ' # ')
			expect(collectTargets(anchor)).toEqual([])
		} finally {
			first.remove()
			second.remove()
			anchor.remove()
		}
	})
	it('selects direction, absent members, ends, and an empty list', () => {
		expect(findNeighbor([1, 2], 2, true, true)).toBe(1)
		expect(findNeighbor([1, 2], 2, true, false)).toBe(2)
		expect(findNeighbor([1, 2], 1, false, true)).toBe(2)
		expect(findNeighbor([1, 2], 9, false, true)).toBe(2)
		expect(findNeighbor([1, 2], 9, false, false)).toBe(1)
		expect(findNeighbor([], 1, true, true)).toBeUndefined()
	})
	it('excludes hidden, disabled, and negative-tabindex descendants', () => {
		const host = build('div')
		const enabled = build('button', { text: 'Enabled' })
		host.append(
			enabled,
			build('button', { attributes: { disabled: '' } }),
			build('input', { attributes: { tabindex: '-1' } }),
			build('button', { attributes: { hidden: '' } }),
		)
		document.body.append(host)
		try {
			expect(collectFocusable(host)).toEqual([enabled])
		} finally {
			host.remove()
		}
	})
})

describe('component events', () => {
	it('removes attached hooks when a later wire-name getter throws', () => {
		const host = document.createElement('div')
		const calls = createRecorder<readonly [unknown]>()
		const failure = new Error('Wire name failed')
		const result = attempt(() =>
			bindEventMap(
				host,
				{
					first: 'first.vn.partial',
					get second(): never {
						host.dispatchEvent(new Event('first.vn.partial'))
						throw failure
					},
				},
				{ first: calls.handler, second: calls.handler },
			),
		)
		expect(result.success).toBe(false)
		if (result.success) throw new Error('Expected binding refusal')
		expect(result.error).toBe(failure)
		expect(calls.count).toBe(1)
		host.dispatchEvent(new Event('first.vn.partial'))
		expect(calls.count).toBe(1)
	})

	it('builds the event in the realm of its element', () => {
		const frame = build('iframe')
		document.body.append(frame)
		try {
			const root = requireValue(frame.contentDocument)
			const realm = requireValue(root.defaultView)
			const element = root.createElement('div')
			const observed = createRecorder<readonly [Event]>()
			element.addEventListener('open.vn.test', observed.handler)
			const event = emitBootstrapEvent(element, 'open.vn.test', { from: 0 })
			expect(event.constructor).toBe(realm.Event)
			expect(event.constructor).not.toBe(Event)
			expect(event instanceof realm.Event).toBe(true)
			expect(observed.calls).toEqual([[event]])
			expect(event).toHaveProperty('from', 0)
		} finally {
			frame.remove()
		}
	})
	it('writes own properties, bubbles, and carries cancellation', async () => {
		const { element } = buildAlert()
		const root = build('div')
		root.append(element)
		const observed = createRecorder<readonly [Event]>()
		root.addEventListener('close.bs.alert', observed.handler)
		const unbind = bindEventMap(element, BOOTSTRAP_ALERT_EVENTS, {
			close: (event: Event) => event.preventDefault(),
		})
		const transcript = await recordTranscript(root, (checkpoint) => {
			const event = emitBootstrapEvent(element, 'close.bs.alert', {
				relatedTarget: root,
				from: 0,
				to: 1,
			})
			expect(event.defaultPrevented).toBe(true)
			expect({ ...event }).toMatchObject({ relatedTarget: root, from: 0, to: 1 })
			expect('detail' in event).toBe(false)
			checkpoint('event')
		})
		expect(observed.count).toBe(1)
		expect(transcript[0]?.results).toContainEqual({
			path: '$/div[1]',
			property: 'events[0].defaultPrevented',
			value: 'true',
		})
		unbind()
		unbind()
		expect(emitBootstrapEvent(element, 'close.bs.alert').defaultPrevented).toBe(false)
	})
	it('uses a getter for readonly hydration and ignores hooks outside the wire map', () => {
		const host = build('div')
		const show = createRecorder<readonly [Event]>()
		const unknown = createRecorder<readonly [Event]>()
		const hooks = { show: show.handler, unknown: unknown.handler }
		const unbind = bindEventMap<BootstrapModalEventMap>(host, BOOTSTRAP_MODAL_EVENTS, hooks)
		try {
			expect(emitBootstrapEvent(host, 'show.bs.modal', { target: 'legacy', from: 2 }).target).toBe(
				'legacy',
			)
			const absent = emitBootstrapEvent(host, 'show.bs.tab', { relatedTarget: null })
			expect(absent).toHaveProperty('relatedTarget', null)
			expect(Object.hasOwn(absent, 'relatedTarget')).toBe(true)
			expect(Object.hasOwn(emitBootstrapEvent(host, 'show.bs.tab', {}), 'relatedTarget')).toBe(
				false,
			)
			emitBootstrapEvent(host, 'unknown')
			expect(show.count).toBe(1)
			expect(unknown.count).toBe(0)
		} finally {
			unbind()
		}
	})
})

describe('transition completion', () => {
	it('preserves native completion order when a transition finish promise resolves first', async () => {
		const host = build('div', { text: 'Native completion' })
		host.style.transition = 'opacity 1s linear'
		host.style.opacity = '0'
		document.body.append(host)
		const controller = new AbortController()
		const order = createRecorder<readonly [string, boolean?]>()
		host.addEventListener(
			'transitionend',
			(event) => order.handler('transition', event.isTrusted),
			{
				signal: controller.signal,
			},
		)
		try {
			reflow(host)
			host.style.opacity = '1'
			const transitions = host.getAnimations()
			expect(transitions).toHaveLength(1)
			const transition = requireValue(transitions[0])
			expect(transition).toBeInstanceOf(CSSTransition)
			const completion = awaitTransition(host, true, controller.signal).then(() =>
				order.handler('completion'),
			)
			transition.finish()
			await completion
			expect(order.calls).toEqual([['transition', true], ['completion']])
		} finally {
			controller.abort()
			host.remove()
		}
	})
	it('uses the computed bound with nothing running and aborts that padded wait', async () => {
		const host = build('div', { text: 'No transition write' })
		host.style.transition = 'opacity 30ms linear 20ms'
		document.body.append(host)
		try {
			expect(host.getAnimations()).toEqual([])
			const start = performance.now()
			await awaitTransition(host, true, new AbortController().signal)
			expect(performance.now() - start).toBeGreaterThanOrEqual(54)
			const controller = new AbortController()
			const settled = createRecorder<readonly []>()
			const pending = awaitTransition(host, true, controller.signal).then(settled.handler)
			controller.abort()
			host.remove()
			for (const _ of Array.from({ length: 10 })) await Promise.resolve()
			expect(settled.count).toBe(1)
			await pending
		} finally {
			host.remove()
		}
	})
	it('waits out the padding under the browser reduced-motion preference, past the current task', async () => {
		const host = build('div', { classes: 'fade', text: 'Reduced motion' })
		document.body.append(host)
		try {
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
			})
			reflow(host)
			host.classList.add('show')
			expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true)
			expect(host.getAnimations()).toEqual([])
			const settled = createRecorder<readonly []>()
			const start = performance.now()
			const pending = awaitTransition(host, true, new AbortController().signal).then(
				settled.handler,
			)
			for (const _ of Array.from({ length: 10 })) await Promise.resolve()
			expect(settled.count).toBe(0)
			await pending
			expect(performance.now() - start).toBeGreaterThanOrEqual(4)
		} finally {
			await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			host.remove()
		}
	})
	it('waits out the padding for a detached host, whose computed transition values are empty', async () => {
		const host = build('div', { classes: 'fade', text: 'Removed' })
		expect(getComputedStyle(host).transitionDuration).toBe('')
		// Timer order, not elapsed time, separates a 5 ms pad from an unpadded wait on a coarse host clock.
		const order: string[] = []
		const marker = waitForDelay(2).then(() => order.push('marker'))
		await awaitTransition(host, true, new AbortController().signal).then(() => order.push('wait'))
		await marker
		expect(order).toEqual(['marker', 'wait'])
	})
	it('observes CSS transitions synchronously after the write and bounds completion', async () => {
		const host = build('div', { classes: 'fade', text: 'Transition' })
		document.body.append(host)
		const events = createRecorder<readonly [Event]>()
		host.addEventListener('transitionend', events.handler)
		try {
			expect(reflow(host)).toBeGreaterThan(0)
			host.classList.add('show')
			const transitions = host
				.getAnimations()
				.filter((animation) => animation instanceof CSSTransition)
			expect(transitions).toHaveLength(1)
			const start = performance.now()
			await awaitTransition(host, true, new AbortController().signal)
			const elapsed = performance.now() - start
			console.log(
				JSON.stringify({
					measurement: 'getAnimations-synchrony',
					synchronous: transitions.length,
					elapsed,
					duration: getComputedStyle(host).transitionDuration,
					synthetic: events.calls.filter(([event]) => !event.isTrusted).length,
				}),
			)
			expect(elapsed).toBeGreaterThan(100)
			expect(elapsed).toBeLessThan(250)
			expect(events.calls.filter(([event]) => !event.isTrusted)).toEqual([])
		} finally {
			host.remove()
		}
		const oracle = await createOracle({
			plugin: 'Alert',
			markup: '<div class="alert fade show" style="transition:none">Alert</div>',
		})
		const fallback = createRecorder<readonly [Event]>()
		try {
			const oracleHost = requireValue(oracle.root.querySelector('.alert'))
			oracleHost.addEventListener('transitionend', fallback.handler)
			oracle.call(oracleHost, 'close')
			await waitForCondition('Bootstrap synthetic completion', () => fallback.count > 0)

			expect(
				ledger.compare(
					[
						{
							label: 'transition-wait',
							results: [
								{
									path: 'element',
									property: 'synthetic-transitionend',
									value: fallback.calls.some(([event]) => !event.isTrusted)
										? 'Fallback event'
										: 'No synthetic event',
								},
							],
						},
					],
					[
						{
							label: 'transition-wait',
							results: [
								{
									path: 'element',
									property: 'synthetic-transitionend',
									value: events.calls.every(([event]) => event.isTrusted)
										? 'No synthetic event'
										: 'Fallback event',
								},
							],
						},
					],
					ledger.rows.filter((row) => row.scenario === 'transition-wait'),
				),
			).toEqual({ differences: [], unused: [] })
		} finally {
			oracle.destroy()
		}
	})
	it('resolves the transition-none control and aborts before and during a wait', async () => {
		const host = build('div', { classes: 'fade', text: 'Control' })
		host.style.transition = 'none'
		document.body.append(host)
		try {
			reflow(host)
			host.classList.add('show')
			expect(host.getAnimations()).toEqual([])
			await awaitTransition(host, true, new AbortController().signal)
			host.classList.remove('show')
			host.style.transition = 'opacity 1s linear'
			reflow(host)
			host.classList.add('show')
			const controller = new AbortController()
			const start = performance.now()
			const pending = awaitTransition(host, true, controller.signal)
			controller.abort()
			await pending
			await awaitTransition(host, true, controller.signal)
			await awaitTransition(host, false, new AbortController().signal)
			expect(performance.now() - start).toBeLessThan(100)
		} finally {
			host.remove()
		}
		expect(
			ledger.compare(
				[
					{
						label: 'transition-abort',
						results: [{ path: 'element', property: 'pending-wait', value: 'Pending callback' }],
					},
				],
				[
					{
						label: 'transition-abort',
						results: [
							{
								path: 'element',
								property: 'pending-wait',
								value: host.classList.contains('show')
									? 'Resolved without writes'
									: 'Unexpected write',
							},
						],
					},
				],
				ledger.rows.filter((row) => row.scenario === 'transition-abort'),
			),
		).toEqual({ differences: [], unused: [] })
	})
	it('ignores descendant transitions and resolves cancellation without rejection', async () => {
		const root = build('div')
		const host = build('div', { classes: 'fade', text: 'Child' })
		root.append(host)
		document.body.append(root)
		try {
			reflow(host)
			host.classList.add('show')
			const start = performance.now()
			await awaitTransition(root, true, new AbortController().signal)
			expect(performance.now() - start).toBeLessThan(80)
			const pending = awaitTransition(host, true, new AbortController().signal)
			for (const animation of host.getAnimations()) animation.cancel()
			await pending
		} finally {
			root.remove()
		}
	})
})

describe('offset parsing', () => {
	it('resolves non-finite offset parts to zero and defaults absent input', () => {
		expect(resolveOffset('a,b', [0, 2])).toEqual([0, 0])
		expect(resolveOffset([NaN, Infinity], [0, 2])).toEqual([0, 0])
		expect(resolveOffset('10,20', [0, 2])).toEqual([10, 20])
		expect(resolveOffset([10, 20], [0, 2])).toEqual([10, 20])
		expect(resolveOffset(undefined, [0, 2])).toEqual([0, 2])
		expect(resolveOffset({}, [0, 2])).toEqual([0, 2])
	})
})

describe('overlay activation', () => {
	it.each(['modal', 'offcanvas'])(
		'carries an SVG related target through %s show and toggle events',
		async (family) => {
			const root = render(
				`<svg><rect /></svg><div class="${family}" tabindex="-1"><div class="modal-dialog"></div></div>`,
			)
			const trigger = requireValue(root.querySelector('svg'))
			const host = requireValue(root.querySelector<HTMLElement>(`.${family}`))
			const events = createRecorder<readonly [BootstrapRelatedEvent]>()
			const options = {
				backdrop: false,
				on: { show: events.handler, shown: events.handler },
			} as const
			const component =
				family === 'modal'
					? createBootstrapModal(host, options)
					: createBootstrapOffcanvas(host, options)
			try {
				component.show(trigger)
				await waitForCondition('SVG related show completes', () => component.phase === 'shown')
				expect(events.calls.map(([event]) => event.type)).toEqual([
					`show.bs.${family}`,
					`shown.bs.${family}`,
				])
				component.hide()
				await waitForCondition('SVG related hide completes', () => component.phase === 'hidden')
				component.toggle(trigger)
				await waitForCondition('SVG related toggle completes', () => component.phase === 'shown')
				expect(events.calls.map(([event]) => event.relatedTarget)).toEqual([
					trigger,
					trigger,
					trigger,
					trigger,
				])
				component.toggle(trigger)
				await waitForCondition('SVG related toggle closes', () => component.phase === 'hidden')
			} finally {
				component.dispose()
				root.remove()
			}
		},
	)
	it('hides the previous overlay, relates the trigger, and restores focus after close', () => {
		const trigger = build('button', { text: 'Open' })
		const host = build('div')
		const other = build('div')
		document.body.append(trigger, host, other)
		const toggles = createRecorder<readonly [Element | undefined]>()
		const hides = createRecorder<readonly []>()
		const backdrop = new BootstrapBackdrop()
		const trap = new BootstrapTrap(host)
		const lock = new BootstrapLock(document)
		const closer = new BootstrapCloser(host, { request: () => undefined })
		const overlay = { ...buildOverlay(host, { backdrop, trap, lock }, toggles), closer }
		const previous = buildPreviousOverlay(overlay, other, hides)
		try {
			toggleOverlay(overlay, trigger, BOOTSTRAP_MODAL_EVENTS, previous, true)
			expect(hides.count).toBe(1)
			expect(toggles.calls[0]?.[0]).toBe(trigger)
			host.dispatchEvent(new Event('hidden.bs.modal'))
			expect(document.activeElement).not.toBe(trigger)
			host.dispatchEvent(new Event('show.bs.modal'))
			host.dispatchEvent(new Event('hidden.bs.modal'))
			expect(document.activeElement).toBe(trigger)
			trigger.blur()
			toggleOverlay(overlay, trigger, BOOTSTRAP_OFFCANVAS_EVENTS, undefined, false)
			expect(hides.count).toBe(1)
			host.dispatchEvent(new Event('hidden.bs.offcanvas'))
			expect(document.activeElement).toBe(trigger)
			trigger.blur()
			bindFocusReturn(previous, 'closed.vn.test', trigger)
			other.dispatchEvent(new Event('closed.vn.test'))
			expect(document.activeElement).toBe(trigger)
			trigger.blur()
			trigger.hidden = true
			toggleOverlay(overlay, trigger, BOOTSTRAP_OFFCANVAS_EVENTS, undefined, false)
			host.dispatchEvent(new Event('hidden.bs.offcanvas'))
			expect(document.activeElement).not.toBe(trigger)
		} finally {
			backdrop.dispose()
			trap.dispose()
			lock.dispose()
			trigger.remove()
			host.remove()
			other.remove()
		}
	})
})

describe('tip template rendering', () => {
	it('matches Bootstrap sanitized popover content and removes forbidden tags and URI attributes', async () => {
		const oracle = await createOracle({
			markup:
				'<button id="tip" data-bs-html="true" data-bs-animation="false" data-bs-title="Heading" data-bs-content="&lt;b onclick=&quot;bad()&quot;&gt;Safe&lt;/b&gt;&lt;script&gt;bad()&lt;/script&gt;">Open</button>',
			plugin: 'Popover',
		})
		try {
			oracle.call(requireValue(oracle.root.querySelector('#tip')), 'show')
			const renderer = renderTip(document, {
				template: '<div><h3></h3><p></p></div>',
				html: true,
				content: { h3: 'Heading', p: '<b onclick="bad()">Safe</b><script>bad()</script>' },
				customClass: 'extra compact',
			})
			const rendered = requireValue(renderer)
			expect(rendered.querySelector('p')?.innerHTML).toBe(
				oracle.root.querySelector('.popover-body')?.innerHTML,
			)
			expect(rendered.className).toBe('extra compact')
			expect(
				sanitizeMarkup('<a href="javascript:bad()" aria-label="Link" onclick="bad()">Text</a>'),
			).toBe('<a aria-label="Link">Text</a>')
			expect(sanitizeMarkup('<a href="https://example.test/path">Safe</a>')).toContain('href=')
			expect(sanitizeMarkup('<section><b>Removed with parent</b></section>')).toBe('')
			expect(
				sanitizeMarkup(
					'<p>Send it?</p><button type="button" data-bs-dismiss="popover">No</button>',
				),
			).toBe('<p>Send it?</p>')
		} finally {
			oracle.destroy()
		}
	})
	it('writes the template, a slot, and the sanitizer input through the policy a page can refuse, and plain text without it', () => {
		const slot = build('p', { text: 'Loading' })
		const saved = Reflect.getOwnPropertyDescriptor(window, 'trustedTypes')
		// A refusing factory of its own reaches the policy path without a policy created earlier in the page.
		Reflect.defineProperty(window, 'trustedTypes', {
			configurable: true,
			value: {
				createPolicy() {
					throw new TypeError('Refused by the page')
				},
			},
		})
		try {
			for (const error of [
				captureError(() =>
					renderTip(document, { template: '<div></div>', content: {}, sanitize: false }),
				),
				captureError(() => renderTipSlot(slot, '<b>Rates</b>', { html: true, sanitize: false })),
				captureError(() => sanitizeMarkup('<b>Rates</b>')),
			])
				expect(isVeneerError(error) ? [error.code, error.context] : error).toStrictEqual([
					'TIP_OPTIONS',
					{ policy: 'veneer' },
				])
			expect(slot.textContent).toBe('Loading')
			renderTipSlot(slot, '<b>Rates</b>')
			expect(slot.textContent).toBe('<b>Rates</b>')
		} finally {
			Reflect.deleteProperty(window, 'trustedTypes')
			Reflect.defineProperty(window, 'trustedTypes', { configurable: true, ...saved })
		}
	})
	it('moves element content only in HTML mode and removes empty slots', () => {
		const content = build('b', { text: 'Element' })
		const host = build('div')
		host.append(content)
		const text = requireValue(
			renderTip(document, {
				template: '<div><span></span><p></p></div>',
				content: { span: content, p: '' },
			}),
		)
		expect(text.innerHTML).toBe('<span>Element</span>')
		expect(content.parentElement).toBe(host)
		const html = requireValue(
			renderTip(document, {
				template: '<div><span></span></div>',
				html: true,
				content: { span: content },
			}),
		)
		expect(html.querySelector('b')).toBe(content)
		expect(host.children).toHaveLength(0)
		expect(
			renderTip(document, { template: '<script>removed()</script>', content: {} }),
		).toBeUndefined()
	})
	it('fills one slot with text, sanitized HTML, or an element, and removes it for an empty value', () => {
		const root = render(
			'<section><p>Loading</p><p>Loading</p><p>Loading</p><p>Loading</p><p>Loading</p><p>Loading</p></section>',
		)
		try {
			const [text, html, kept, moved, empty, absent] = [...root.querySelectorAll('p')].map((slot) =>
				requireValue(slot),
			)
			const link = build('a', { attributes: { href: '#rates' }, text: 'Rates' })
			const markup = '<b onclick="send()">Rates</b><script>send()</script>'
			renderTipSlot(requireValue(text), markup)
			renderTipSlot(requireValue(html), markup, { html: true })
			renderTipSlot(requireValue(kept), link)
			expect(link.parentElement).toBeNull()
			renderTipSlot(requireValue(moved), link, { html: true })
			renderTipSlot(requireValue(empty), '')
			renderTipSlot(requireValue(absent), null)
			expect(text?.textContent).toBe(markup)
			expect(html?.innerHTML).toBe('<b>Rates</b>')
			expect(kept?.innerHTML).toBe('Rates')
			expect(moved?.firstChild).toBe(link)
			expect(root.querySelectorAll('p')).toHaveLength(4)
			renderTipSlot(requireValue(text), markup, { html: true, sanitize: false })
			expect(text?.innerHTML).toBe(markup)
		} finally {
			root.remove()
		}
	})
	it('clones the first template of a name afresh, and nothing for a name with no element to clone', () => {
		const root = render(
			'<template data-vn-popover="other"><div>Other</div></template><template data-vn-popover="customs"> <div onclick="send()">Held</div><p>Dropped</p></template><template data-vn-popover="customs"><div>Second</div></template><template data-vn-popover="empty">Held</template><div data-vn-popover="trigger"><b>Trigger</b></div>',
		)
		try {
			const clone = requireValue(cloneTipTemplate(document, 'customs'))
			expect(clone.outerHTML).toBe('<div onclick="send()">Held</div>')
			expect([clone.isConnected, clone.ownerDocument]).toEqual([false, document])
			expect(cloneTipTemplate(document, 'customs')).not.toBe(clone)
			for (const name of ['empty', 'trigger', 'absent', '', 'Customs', '"]'])
				expect(cloneTipTemplate(document, name)).toBeUndefined()
		} finally {
			root.remove()
		}
	})
	it.each([
		{ markup: '<button data-bs-title=" Delete "><i></i></button>', label: 'Delete' },
		{
			markup: '<button data-bs-title="Delete"><img alt="" src="data:,"></button>',
			label: 'Delete',
		},
		{ markup: '<button data-bs-title="Delete" aria-label=""></button>', label: 'Delete' },
		{ markup: '<button data-bs-title="Delete">Remove</button>', label: undefined },
		{ markup: '<button data-bs-title="Delete" aria-label="Remove"></button>', label: undefined },
		{
			markup: '<button data-bs-title="Delete" aria-labelledby="name"></button>',
			label: undefined,
		},
		{
			markup: '<button data-bs-title="Delete"><img alt="Remove" src="data:,"></button>',
			label: undefined,
		},
		{
			markup: '<button data-bs-title="Delete"><i aria-label="Remove"></i></button>',
			label: undefined,
		},
		{ markup: '<input data-bs-title="Delete">', label: undefined },
		{ markup: '<button data-bs-title=" "></button>', label: undefined },
		{ markup: '<button></button>', label: undefined },
	])('resolves the name $label for the trigger $markup', ({ markup, label }) => {
		const root = render(markup)
		try {
			expect(readTipLabel(requireValue(root.querySelector<HTMLElement>('button, input')))).toBe(
				label,
			)
		} finally {
			root.remove()
		}
	})
	it.each([
		['top', 'top'],
		['top-start', 'top-end'],
		['bottom-end', 'bottom-start'],
		['left', 'right'],
		['right-start', 'left-start'],
		['left-end', 'right-end'],
	] as const)(
		'mirrors the placement %s to %s in a right-to-left document alone',
		(placement, mirrored) => {
			expect(computeTipPlacement(placement, true)).toBe(mirrored)
			expect(computeTipPlacement(mirrored, true)).toBe(placement)
			expect(computeTipPlacement(placement, false)).toBe(placement)
		},
	)
	it('honors an explicit replacement sanitizer and never runs it when disabled', () => {
		const calls = createRecorder<readonly [string]>()
		const renderer = renderTip(document, {
			template: '<div><span></span></div>',
			html: true,
			content: { span: '<b>Content</b>' },
			sanitizeFn(html) {
				calls.handler(html)
				return html.replace('<b>', '<i>').replace('</b>', '</i>')
			},
		})
		expect(renderer?.innerHTML).toBe('<span><i>Content</i></span>')
		expect(calls.count).toBe(2)
		expect(
			sanitizeMarkup('<unknown>Kept</unknown>', { sanitize: false, sanitizeFn: () => '' }),
		).toBe('<unknown>Kept</unknown>')
		expect(
			sanitizeMarkup('<div title="removed"><b>Gone</b></div>', { allowList: { div: [] } }),
		).toBe('<div></div>')
	})
})

describe('F1 helper oracle', () => {
	it('reads the scrollbar width Bootstrap measures, and zero in a document without a window', async () => {
		const markup = '<style>body { min-height: 2600px }</style>'
		const oracle = await createHelperOracle(markup)
		const engine = await createOracle({ plugin: 'Modal', markup })
		try {
			const width = readScrollbar(engine.document)
			expect(width).toBe(oracle.utility('ScrollBarHelper').call('getWidth'))
			expect(width).toBeGreaterThan(import.meta.env.MODE === 'classic' ? 0 : -1)
			engine.document.body.style.minHeight = '0'
			expect(readScrollbar(engine.document)).toBe(0)
			expect(readScrollbar(document.implementation.createHTMLDocument())).toBe(0)
		} finally {
			engine.destroy()
			oracle.destroy()
		}
	})
	it.each([false, true])(
		'compares first transition completion with cancellation=%s',
		async (cancel) => {
			const root = render(
				'<div id="motion" style="width:20px;height:20px;transform:translateX(0);visibility:visible;transition:transform 1s linear, visibility .2s linear">Motion</div>',
			)
			const oracle = await createHelperOracle(root.innerHTML)
			document.body.append(root)
			const host = requireValue(root.querySelector<HTMLElement>('#motion'))
			const expectedHost = requireValue(oracle.root.querySelector<HTMLElement>('#motion'))
			const times: number[] = []
			try {
				for (const element of [expectedHost, host]) {
					reflow(element)
					element.style.transform = 'translateX(100px)'
					element.style.visibility = 'hidden'
					expect(element.getAnimations()).toHaveLength(2)
					const start = performance.now()
					const pending =
						element === host
							? awaitTransition(element, true, new AbortController().signal)
							: new Promise<void>((resolve) => {
									oracle.helper('transition', [resolve, element])
								})
					for (const animation of cancel ? element.getAnimations() : []) animation.cancel()
					await pending
					times.push(performance.now() - start)
				}
				console.log(
					JSON.stringify({
						measurement: 'F1-transition',
						cancel,
						bootstrap: times[0],
						engine: times[1],
					}),
				)

				expect(requireValue(times[0])).toBeGreaterThan(cancel ? 1000 : 100)
				expect(requireValue(times[0])).toBeLessThan(cancel ? 1500 : 500)
				expect(requireValue(times[1])).toBeLessThan(cancel ? 150 : 500)
				expect(cancel || Math.abs(requireValue(times[1]) - requireValue(times[0])) < 150).toBe(true)
				const label = cancel ? 'helpers:transition-cancel' : 'helpers:transition-first'
				const expected = [
					{
						label,
						results: [
							{
								path: '$',
								property: 'completion',
								value: cancel ? 'Padded bound' : 'First finish',
							},
						],
					},
				]
				const actual = [
					{
						label,
						results: [
							{
								path: '$',
								property: 'completion',
								value: cancel ? 'Cancellation' : 'First finish',
							},
						],
					},
				]
				const rows = ledger.rows.filter((row) => row.scenario === label)
				expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
				expect(ledger.compare(expected, actual, []).differences).toHaveLength(cancel ? 1 : 0)
				expect(ledger.compare(actual, actual, rows).unused).toHaveLength(cancel ? 1 : 0)
				expect(
					ledger.compare(
						expected,
						actual,
						rows.map((row) => ({ ...row, engine: 'Wrong value' })),
					).differences,
				).toHaveLength(cancel ? 2 : 0)
			} finally {
				root.remove()
				oracle.destroy()
			}
		},
	)
	it.each(['tab'])('probes invalid selector on a %s toggle', async (family) => {
		const markup =
			family === 'modal'
				? '<a href="./page.html" data-bs-toggle="modal">Open</a>'
				: '<nav class="nav"><a class="nav-link" href="./x" data-bs-toggle="tab">Tab</a></nav>'
		const root = render(markup)
		const oracle = await createOracle({ plugin: family === 'modal' ? 'Modal' : 'Tab', markup })
		document.body.append(root)
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		const expectedErrors = createRecorder<readonly [string]>()
		const actualErrors = createRecorder<readonly [string]>()
		const stopExpected = recordWindowErrors(oracle.window, (event) =>
			expectedErrors.handler(event.message),
		)
		const stopActual = recordWindowErrors(window, (event) => actualErrors.handler(event.message))
		try {
			const readings = []
			for (const container of [oracle.root, root]) {
				const transcript = await recordTranscript(container, (checkpoint) => {
					const event = new MouseEvent('click', { bubbles: true, cancelable: true })
					requireValue(container.querySelector('a')).dispatchEvent(event)
					checkpoint('toggle', [
						{ path: '$', property: 'prevented', value: String(event.defaultPrevented) },
					])
				})
				readings.push(transcript)
			}
			console.log(
				JSON.stringify({
					measurement: 'F1-toggle-probe',
					family,
					bootstrapErrors: expectedErrors.count,
					engineErrors: actualErrors.count,
					readings,
				}),
			)
			expect(expectedErrors.count).toBe(1)
			expect(actualErrors.count).toBe(0)
		} finally {
			stopExpected()
			stopActual()
			scope.destroy()
			root.remove()
			oracle.destroy()
		}
	})
	it.each([
		['href', 'href="./inbox.html"'],
		['target', 'data-bs-target="["'],
	])('keeps the alert for an invalid dismiss %s', async (name, attribute) => {
		const root = render(
			`<div class="alert show"><a ${attribute} data-bs-dismiss="alert">Close</a></div>`,
		)
		const oracle = await createOracle({ plugin: 'Alert', markup: root.innerHTML })
		document.body.append(root)
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		const bootstrapErrors = createRecorder<readonly [string]>()
		const engineErrors = createRecorder<readonly [string]>()
		const stopBootstrap = recordWindowErrors(oracle.window, (event) =>
			bootstrapErrors.handler(event.message),
		)
		const stopEngine = recordWindowErrors(window, (event) => engineErrors.handler(event.message))
		try {
			const expectedHost = requireValue(oracle.root.querySelector('.alert'))
			const actualHost = requireValue(root.querySelector('.alert'))
			const expectedClick = new MouseEvent('click', { bubbles: true, cancelable: true })
			const actualClick = new MouseEvent('click', { bubbles: true, cancelable: true })
			requireValue(oracle.root.querySelector('a')).dispatchEvent(expectedClick)
			requireValue(root.querySelector('a')).dispatchEvent(actualClick)
			expect(actualHost.isConnected).toBe(expectedHost.isConnected)
			expect(actualHost.isConnected).toBe(true)
			expect(actualClick.defaultPrevented).toBe(expectedClick.defaultPrevented)
			const label = `helpers:dismiss-${name}`
			const expected = [
				{
					label,
					results: [{ path: '$', property: 'errors', value: String(bootstrapErrors.count) }],
				},
			]
			const actual = [
				{ label, results: [{ path: '$', property: 'errors', value: String(engineErrors.count) }] },
			]
			const rows = ledger.rows.filter((row) => row.scenario === label)
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			expect(ledger.compare(expected, actual, []).differences).toHaveLength(1)
			expect(ledger.compare(actual, actual, rows).unused).toHaveLength(1)
			expect(
				ledger.compare(
					expected,
					actual,
					rows.map((row) => ({ ...row, engine: 'Wrong value' })),
				).differences,
			).toHaveLength(2)
		} finally {
			stopBootstrap()
			stopEngine()
			scope.destroy()
			root.remove()
			oracle.destroy()
		}
	})
	it('records the dismiss departures: a control that names a part that is no panel, and one with no target in a responsive offcanvas', async () => {
		const label = 'helpers:dismiss-panel'
		const markup =
			'<button data-bs-toggle="modal" data-bs-target="#modal">Open</button><button data-bs-toggle="offcanvas" data-bs-target="#offcanvas">Open</button><button data-bs-toggle="offcanvas" data-bs-target="#responsive">Open</button><div id="part">Orders</div><div class="toast show" id="toast"><button data-bs-dismiss="toast" data-bs-target="#part">Close</button></div><div class="modal" id="modal" tabindex="-1" data-bs-backdrop="false" data-bs-focus="false"><div class="modal-dialog"><div class="modal-content"><button data-bs-dismiss="modal" data-bs-target="#part">Close</button></div></div></div><div class="offcanvas offcanvas-start" id="offcanvas" tabindex="-1" data-bs-backdrop="false" data-bs-scroll="true"><button data-bs-dismiss="offcanvas" data-bs-target="#part">Close</button></div><div class="offcanvas-lg offcanvas-end" id="responsive" tabindex="-1" data-bs-backdrop="false" data-bs-scroll="true"><button data-bs-dismiss="offcanvas">Close</button></div><div class="alert" id="alert"><button data-bs-dismiss="alert" data-bs-target="#part">Close</button></div>'
		const oracle = await createOracle({ plugin: 'Offcanvas', markup })
		const root = render(markup)
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		try {
			const transcripts: TranscriptCheckpoint[][] = []
			for (const [container, realm] of [
				[oracle.root, oracle.window],
				[root, window],
			] as const) {
				const errors = createRecorder<readonly [string]>()
				const stop = recordWindowErrors(realm, (event) => errors.handler(event.message))
				const readings: Array<{ path: string; property: string; value: string }> = []
				try {
					// The alert comes last, because Bootstrap removes the part that its control names.
					for (const [panel, family, closing] of [
						['toast', 'toast', 'hide'],
						['modal', 'modal', 'hide'],
						['offcanvas', 'offcanvas', 'hide'],
						['responsive', 'offcanvas', 'hide'],
						['alert', 'alert', 'close'],
					] as const) {
						const host = requireValue(container.querySelector<HTMLElement>(`#${panel}`))
						const openers = container.querySelectorAll<HTMLElement>(`[data-bs-target="#${panel}"]`)
						const shown = createRecorder<readonly [Event]>()
						const closes = createRecorder<readonly [Event]>()
						host.addEventListener(`shown.bs.${family}`, shown.handler)
						host.addEventListener(`${closing}.bs.${family}`, closes.handler)
						// The toast and the alert stand open in the markup.
						for (const opener of openers) {
							opener.click()
							await waitForCondition(`the ${panel} is shown`, () => shown.count === 1)
						}
						const failed = errors.count
						requireValue(host.querySelector<HTMLElement>('[data-bs-dismiss]')).click()
						readings.push(
							{ path: '$', property: `${panel} closes`, value: String(closes.count === 1) },
							{
								path: '$',
								property: `${panel} errors`,
								value: String(errors.count - failed),
							},
						)
					}
					const part = container.querySelector('#part') !== null
					readings.push({ path: '$', property: 'part stays', value: String(part) })
				} finally {
					stop()
				}
				transcripts.push([{ label, results: readings }])
			}
			const expected = requireValue(transcripts[0])
			const actual = requireValue(transcripts[1])
			const rows = ledger.rows.filter((row) => row.scenario === label)
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			expect(rows).toHaveLength(7)
			expect(ledger.compare(expected, actual, []).differences).toHaveLength(7)
			expect(ledger.compare(actual, actual, rows).unused).toHaveLength(7)
		} finally {
			scope.destroy()
			root.remove()
			oracle.destroy()
		}
	})
	it.each(['trigger', 'parent'])('records invalid collapse selector %s', async (name) => {
		const root = render(
			`<a data-bs-toggle="collapse" href="${name === 'trigger' ? '.' : '#panel'}">Open</a><div id="panel" class="collapse" ${name === 'parent' ? 'data-bs-parent="#"' : ''} style="transition:none">Panel</div>`,
		)
		const oracle = await createOracle({ plugin: 'Collapse', markup: root.innerHTML })
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('#panel'))
		const component = createBootstrapCollapse(host, { toggle: false })
		const refusal = captureError(() =>
			oracle.construct(requireValue(oracle.root.querySelector('#panel')), 'Collapse', {
				toggle: false,
			}),
		)
		const errors = refusal === undefined ? 0 : 1
		try {
			component.toggle()
			await waitForCondition('Engine collapse shown', () => host.classList.contains('show'))
			const label = `helpers:collapse-${name}`
			const expected = [
				{
					label,
					results: [
						{ path: '$', property: 'errors', value: String(errors) },
						{ path: '$', property: 'constructed', value: String(errors === 0) },
						{
							path: 'panel',
							property: 'shown',
							value: String(oracle.root.querySelector('#panel')?.classList.contains('show')),
						},
					],
				},
			]
			const actual = [
				{
					label,
					results: [
						{ path: '$', property: 'errors', value: '0' },
						{ path: '$', property: 'constructed', value: String(!component.isDisposed()) },
						{ path: 'panel', property: 'shown', value: String(host.classList.contains('show')) },
					],
				},
			]
			const rows = ledger.rows.filter((row) => row.scenario === label)
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			expect(ledger.compare(expected, actual, []).differences).toHaveLength(3)
			expect(ledger.compare(actual, actual, rows).unused).toHaveLength(3)
			expect(
				ledger.compare(
					expected,
					actual,
					rows.map((row) => ({ ...row, engine: 'Wrong value' })),
				).differences,
			).toHaveLength(6)
		} finally {
			component.dispose()
			root.remove()
			oracle.destroy()
		}
	})
	it.each(['0', '', 'null', 'false', 'true'])(
		'coerces collapse markup toggle %s',
		async (value) => {
			const root = render(
				`<div class="collapse" data-bs-toggle="${value}" style="transition:none">Panel</div>`,
			)
			const oracle = await createOracle({ plugin: 'Collapse', markup: root.innerHTML })
			document.body.append(root)
			const host = requireValue(root.querySelector<HTMLElement>('.collapse'))
			const expectedHost = requireValue(oracle.root.querySelector('.collapse'))
			const component = createBootstrapCollapse(host)
			try {
				oracle.construct(expectedHost, 'Collapse')
				await waitForDelay(40)
				expect(host.classList.contains('show')).toBe(expectedHost.classList.contains('show'))
				expect(resolveCollapseOptions(parseBootstrapInput(host)).toggle).toBe(value === 'true')
			} finally {
				component.dispose()
				root.remove()
				oracle.destroy()
			}
		},
	)
	it('matches dropdown keyboard item filtering', async () => {
		const root = render(
			'<div class="dropdown"><button data-bs-toggle="dropdown">Open</button><div class="dropdown-menu show"><a id="anchor" href="#" class="dropdown-item" disabled>Anchor</a><fieldset disabled><button id="fieldset" class="dropdown-item">Disabled</button></fieldset><button id="last" class="dropdown-item">Last</button></div></div>',
		)
		const oracle = await createOracle({ plugin: 'Dropdown', markup: root.innerHTML })
		document.body.append(root)
		try {
			const toggle = requireValue(root.querySelector<HTMLElement>('[data-bs-toggle]'))
			const expectedToggle = requireValue(
				oracle.root.querySelector<HTMLElement>('[data-bs-toggle]'),
			)
			const menu = requireValue(root.querySelector<HTMLElement>('.dropdown-menu'))
			const expected = oracle.construct(expectedToggle, 'Dropdown')
			const ids = ['anchor', 'last']
			for (const [index, id] of ids.entries()) {
				const previous = ids[index - 1] ?? ''
				expected.call('_selectMenuItem', [
					{
						key: 'ArrowDown',
						target: previous ? oracle.root.querySelector(`#${previous}`) : expectedToggle,
					},
				])
				const expectedId = oracle.document.activeElement?.id
				focusDropdownItem(
					menu,
					previous ? requireValue(root.querySelector<HTMLElement>(`#${previous}`)) : toggle,
					true,
				)
				expect(document.activeElement?.id).toBe(expectedId)
				expect(document.activeElement?.id).toBe(id)
			}
		} finally {
			root.remove()
			oracle.destroy()
		}
	})
	it('compares helper attributes, focusable members, and href targets', async () => {
		const root = render(
			'<main><a id="link" href=".target-panel" data-bs-keyboard="true" data-another="x" data-target-bs="x" data-in-bs-out="x" data-xxkeyboard="x">Link</a><button id="button">Button</button><input id="input"><textarea id="textarea"></textarea><select id="select"><option>Choice</option></select><details id="details"><summary>Details</summary></details><div id="bare" tabindex>bare</div><div id="zero" tabindex="0">zero</div><div id="positive" tabindex="10">positive</div><div id="editable" contenteditable="true">Editable</div><div contenteditable="false">Plain</div><span>Plain</span><div tabindex="-1">Negative</div><div id="first" class="target-panel"></div></main>',
		)
		const oracle = await createHelperOracle(root.innerHTML)
		document.body.append(root)
		try {
			const link = requireValue(root.querySelector<HTMLElement>('#link'))
			const expectedLink = requireValue(oracle.root.querySelector('#link'))
			expect(parseBootstrapAttributes(link)).toEqual(oracle.helper('attributes', [expectedLink]))
			expect(parseBootstrapAttributes(link)).toEqual({ keyboard: true })
			const expected = oracle.helper('focusable', [oracle.root])
			if (!Array.isArray(expected)) throw new Error('Missing focusable list')
			expect(collectFocusable(root).map((element) => element.id)).toEqual(
				expected.map((element: Element) => element.id),
			)
			expect(collectFocusable(root).map((element) => element.id)).toEqual([
				'link',
				'button',
				'input',
				'textarea',
				'select',
				'details',
				'bare',
				'zero',
				'positive',
				'editable',
			])
			for (const href of ['.target-panel', 'main']) {
				link.setAttribute('href', href)
				expectedLink.setAttribute('href', href)
				const targets = oracle.helper('targets', [expectedLink])
				if (!Array.isArray(targets)) throw new Error('Missing targets')
				expect(collectTargets(link).map((element) => element.id)).toEqual(
					targets.map((element: Element) => element.id),
				)
				const target = oracle.helper('target', [expectedLink])
				expect(collectTargets(link)[0]?.id).toBe(
					target && isObject(target) ? Reflect.get(target, 'id') : undefined,
				)
			}
			for (const container of [root, oracle.root]) {
				const panel = container.ownerDocument.createElement('div')
				panel.id = 'second'
				panel.className = 'target-panel'
				container.append(panel)
				requireValue(container.querySelector('#link')).setAttribute('href', '.target-panel')
			}
			const targets = oracle.helper('targets', [expectedLink])
			if (!Array.isArray(targets)) throw new Error('Missing targets')
			expect(collectTargets(link).map((element) => element.id)).toEqual(
				targets.map((element: Element) => element.id),
			)
			expect(collectTargets(link).map((element) => element.id)).toEqual(['first', 'second'])
		} finally {
			root.remove()
			oracle.destroy()
		}
	})
	it('compares slotless templates and empty sanitizer transforms', async () => {
		const oracle = await createHelperOracle('')
		const calls = createRecorder<readonly [string]>()
		try {
			const options = { template: '<div id="slotless"></div>', content: { '#absent': 'Saved' } }
			const expected = oracle.helper('template', [options])
			if (!isObject(expected)) throw new Error('Missing template')
			expect(renderTip(document, options)?.outerHTML).toBe(Reflect.get(expected, 'outerHTML'))
			expect(renderTip(document, options)?.outerHTML).toBe('<div id="slotless"></div>')
			expect(
				sanitizeMarkup('', {
					sanitizeFn: (html) => {
						calls.handler(html)
						return html
					},
				}),
			).toBe(
				oracle.helper('sanitize', [
					'',
					undefined,
					(html: string) => {
						calls.handler(html)
						return html
					},
				]),
			)
			expect(calls.count).toBe(0)
		} finally {
			oracle.destroy()
		}
	})
	it('compares allowed URLs, encoded script URLs, and multiple allowlist regexes', async () => {
		const oracle = await createHelperOracle('')
		try {
			for (const url of HELPER_SANITIZER_URLS) {
				const markup = `<div><a href="${url}">Link</a><span>Content</span></div>`
				expect(sanitizeMarkup(markup)).toBe(oracle.helper('sanitize', [markup]))
			}
			const markup =
				'<div aria-label="Name" data-label-text="Description" data-removed="Gone"></div>'
			const allowlist = { div: [], '*': [/^aria-/, /^data-label/] }
			const regexp = Reflect.get(oracle.window, 'RegExp')
			if (typeof regexp !== 'function') throw new Error('Missing realm RegExp')
			const expected = oracle.helper('sanitize', [
				markup,
				{
					div: [],
					'*': [Reflect.construct(regexp, ['^aria-']), Reflect.construct(regexp, ['^data-label'])],
				},
			])
			expect(sanitizeMarkup(markup, { allowList: allowlist })).toBe(expected)
			expect(expected).toBe('<div aria-label="Name" data-label-text="Description"></div>')
		} finally {
			oracle.destroy()
		}
	})
})

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'helpers')
describe('helpers', () => {
	it('consumes every selected departure', () => {
		expect(ledger.unused).toEqual([])
		expect(ledger.unproven).toEqual([])
	})

	it.each(DRAG_SLOT_CASES)(
		'resolves the $name slot without changing its inputs',
		({ horizontal, reversed, sources, coordinate, expected }) => {
			const boxes = reversed ? Object.freeze([...DRAG_SLOT_BOXES].reverse()) : DRAG_SLOT_BOXES
			const input = Object.freeze({
				boxes,
				point: Object.freeze({ x: coordinate, y: coordinate }),
				axis: Object.freeze({ horizontal, reversed }),
				sources,
			})
			expect(computeDragSlot(input)).toEqual(expected)
			expect(input.boxes).toEqual(reversed ? [...DRAG_SLOT_BOXES].reverse() : DRAG_SLOT_BOXES)
		},
	)

	it('excludes all group rectangles and refuses duplicate or invalid source indexes', () => {
		const input = {
			boxes: DRAG_SLOT_BOXES,
			point: { x: 10, y: 110 },
			axis: { horizontal: false, reversed: false },
			sources: [0, 2],
		}
		expect(computeDragSlot(input)).toEqual({ index: 1, edge: 'bottom' })
		for (const sources of [[0, 0], [-1], [3], [0.5], [Number.NaN], [Number.POSITIVE_INFINITY]])
			expect(computeDragSlot({ ...input, sources })).toBeUndefined()
	})

	it('holds drag sources that are distinct integers from 0 below the count and refuses a repeat, a fraction, or an index out of range', () => {
		expect(matchesDragSources([], 0)).toBe(true)
		expect(matchesDragSources([0, 2], 3)).toBe(true)
		expect(matchesDragSources([2, 0], 3)).toBe(true)
		// Negative zero is the integer 0, so it holds alone and repeats an index 0.
		expect(matchesDragSources([-0], 1)).toBe(true)
		for (const sources of [
			[0, 0],
			[0, -0],
			[-1],
			[3],
			[0.5],
			[Number.NaN],
			[Number.POSITIVE_INFINITY],
			[Number.NEGATIVE_INFINITY],
		])
			expect(matchesDragSources(sources, 3)).toBe(false)
		expect(matchesDragSources([0], 0)).toBe(false)
	})

	it('reads model drag keys from direct children and refuses missing, blank and repeated identity', () => {
		const host = render(
			'<div data-vn-key="a"><span data-vn-key="a"></span></div><div data-vn-key="b"></div>',
		)
		expect(readDragKeys(host)).toEqual(['a', 'b'])
		const second = requireValue(host.lastElementChild)
		second.removeAttribute('data-vn-key')
		expect(readDragKeys(host)).toBeUndefined()
		second.setAttribute('data-vn-key', ' ')
		expect(readDragKeys(host)).toBeUndefined()
		second.setAttribute('data-vn-key', 'a')
		expect(readDragKeys(host)).toBeUndefined()
		second.remove()
		requireValue(host.firstElementChild).remove()
		expect(readDragKeys(host)).toEqual([])
		host.remove()
	})

	it('refuses an invalid source and resolves the slot when all items are selected', () => {
		expect(
			computeDragSlot({
				boxes: [],
				point: { x: 0, y: 0 },
				axis: { horizontal: false, reversed: false },
				sources: [0],
			}),
		).toBeUndefined()
		expect(
			computeDragSlot({
				boxes: DRAG_SLOT_BOXES.slice(0, 1),
				point: { x: 100, y: 100 },
				axis: { horizontal: false, reversed: false },
				sources: [0],
			}),
		).toEqual({ index: 0, edge: 'bottom' })
	})

	it('counts every slot for a source from another list, including an empty list', () => {
		expect(
			computeDragSlot({
				boxes: [],
				point: { x: 0, y: 0 },
				axis: { horizontal: false, reversed: false },
				sources: [],
			}),
		).toEqual({ index: 0, edge: 'bottom' })
		expect(
			computeDragSlot({
				boxes: DRAG_SLOT_BOXES.slice(0, 1),
				point: { x: 100, y: 100 },
				axis: { horizontal: false, reversed: false },
				sources: [],
			}),
		).toEqual({ index: 1, edge: 'bottom' })
	})

	it('groups rectangles of varied heights into rendered rows by vertical overlap, where touching edges start a row', () => {
		// Centered tiles of three heights share no top, and still form one rendered row.
		const boxes = Object.freeze([
			{ top: 30, left: 0, width: 80, height: 40 },
			{ top: 0, left: 90, width: 80, height: 100 },
			{ top: 20, left: 180, width: 80, height: 60 },
			{ top: 110, left: 0, width: 80, height: 40 },
			{ top: 100, left: 90, width: 80, height: 60 },
			{ top: 160, left: 0, width: 80, height: 20 },
		])
		const rows = collectDragGridRows(boxes)
		expect(rows).toEqual([[0, 1, 2], [3, 4], [5]])
		expect(Object.isFrozen(rows) && rows.every((row) => Object.isFrozen(row))).toBe(true)
		expect(collectDragGridRows([])).toEqual([])
		// A row keeps the extent of its tallest member, and a return to an earlier height starts a row.
		expect(
			collectDragGridRows([
				{ top: 0, left: 0, width: 80, height: 100 },
				{ top: 0, left: 90, width: 80, height: 10 },
				{ top: 50, left: 180, width: 80, height: 10 },
				{ top: 100, left: 0, width: 80, height: 40 },
				{ top: 0, left: 270, width: 80, height: 40 },
			]),
		).toEqual([[0, 1, 2], [3], [4]])
	})

	it('slots a pointer into the nearest rendered row of a wrapped grid, before the first center at or past it, and ends a row on its last item', () => {
		// Seven 80 × 60 tiles, four to a row with 10-pixel gaps, leave an uneven last row of three.
		const boxes = Object.freeze(
			Array.from({ length: 7 }, (_, index) =>
				Object.freeze({
					top: Math.floor(index / 4) * 70,
					left: (index % 4) * 90,
					width: 80,
					height: 60,
				}),
			),
		)
		const input = Object.freeze({ boxes, point: { x: 100, y: 100 }, reversed: false, sources: [0] })
		expect(computeDragGridSlot(input)).toEqual({ index: 4, edge: 'left' })
		// The empty cell after the uneven last row ends that row on its last tile.
		expect(computeDragGridSlot({ ...input, point: { x: 300, y: 100 } })).toEqual({
			index: 6,
			edge: 'right',
		})
		expect(computeDragGridSlot({ ...input, point: { x: 10, y: 30 }, sources: [6] })).toEqual({
			index: 0,
			edge: 'left',
		})
		// A pointer past every center of the first row ends it, before the second row's first tile.
		expect(computeDragGridSlot({ ...input, point: { x: 340, y: 30 }, sources: [6] })).toEqual({
			index: 4,
			edge: 'right',
		})
		// An empty source collection counts every tile, as a crossing does.
		expect(computeDragGridSlot({ ...input, point: { x: 300, y: 100 }, sources: [] })).toEqual({
			index: 7,
			edge: 'right',
		})
		// A row that holds only source tiles resolves to its own place.
		expect(
			computeDragGridSlot({ ...input, point: { x: 300, y: 100 }, sources: [4, 5, 6] }),
		).toEqual({
			index: 4,
			edge: 'right',
		})
	})

	it('mirrors the inline direction for an RTL grid and gives each tie the earlier DOM position', () => {
		const boxes = Object.freeze(
			Array.from({ length: 7 }, (_, index) =>
				Object.freeze({
					top: Math.floor(index / 4) * 70,
					left: (index % 4) * 90,
					width: 80,
					height: 60,
				}),
			),
		)
		const mirrored = boxes.map((box) => ({ ...box, left: 270 - box.left }))
		// On an RTL host, DOM order runs from the right, so the leading edge is the right one.
		expect(
			computeDragGridSlot({
				boxes: mirrored,
				point: { x: 200, y: 30 },
				reversed: true,
				sources: [6],
			}),
		).toEqual({ index: 2, edge: 'right' })
		expect(
			computeDragGridSlot({
				boxes: mirrored,
				point: { x: 60, y: 100 },
				reversed: true,
				sources: [0],
			}),
		).toEqual({ index: 6, edge: 'left' })
		// A pointer on a tile's center inserts before that tile.
		expect(
			computeDragGridSlot({ boxes, point: { x: 130, y: 30 }, reversed: false, sources: [6] }),
		).toEqual({
			index: 1,
			edge: 'left',
		})
		expect(
			computeDragGridSlot({
				boxes: mirrored,
				point: { x: 220, y: 30 },
				reversed: true,
				sources: [6],
			}),
		).toEqual({ index: 1, edge: 'right' })
		// A pointer midway between two row centers takes the earlier row.
		expect(
			computeDragGridSlot({ boxes, point: { x: 300, y: 65 }, reversed: false, sources: [6] }),
		).toEqual({
			index: 3,
			edge: 'left',
		})
	})

	it('slots by vertical overlap among tiles of varied heights, not by a shared top', () => {
		// The pointer sits below the short tiles of the first row and inside its tall tile's extent.
		const boxes = Object.freeze([
			{ top: 30, left: 0, width: 80, height: 40 },
			{ top: 0, left: 90, width: 80, height: 100 },
			{ top: 20, left: 180, width: 80, height: 60 },
			{ top: 110, left: 0, width: 80, height: 40 },
		])
		expect(
			computeDragGridSlot({ boxes, point: { x: 200, y: 85 }, reversed: false, sources: [3] }),
		).toEqual({
			index: 2,
			edge: 'left',
		})
	})

	it('resolves an empty grid to index 0 and refuses duplicate, fractional, and out-of-range sources', () => {
		expect(
			computeDragGridSlot({ boxes: [], point: { x: 0, y: 0 }, reversed: false, sources: [] }),
		).toEqual({
			index: 0,
			edge: 'left',
		})
		expect(
			computeDragGridSlot({ boxes: [], point: { x: 0, y: 0 }, reversed: true, sources: [] }),
		).toEqual({
			index: 0,
			edge: 'right',
		})
		const boxes = [
			{ top: 0, left: 0, width: 80, height: 40 },
			{ top: 0, left: 90, width: 80, height: 40 },
		]
		for (const sources of [[0, 0], [-1], [2], [0.5], [Number.NaN], [Number.POSITIVE_INFINITY]])
			expect(
				computeDragGridSlot({ boxes, point: { x: 10, y: 10 }, reversed: false, sources }),
			).toBeUndefined()
	})

	it('steps an anchor into the place of the nearest center in the rendered row below or above, and nowhere past the first or last row', () => {
		const boxes = Object.freeze(
			Array.from({ length: 7 }, (_, index) =>
				Object.freeze({
					top: Math.floor(index / 4) * 70,
					left: (index % 4) * 90,
					width: 80,
					height: 60,
				}),
			),
		)
		// The second tile takes the second place of the next row, and back.
		expect(computeDragStep({ boxes, anchor: 1, forward: true, sources: [1] })).toBe(5)
		expect(computeDragStep({ boxes, anchor: 5, forward: false, sources: [5] })).toBe(1)
		// The last tile of the full row lands on the nearest center of the uneven row below it.
		expect(computeDragStep({ boxes, anchor: 3, forward: true, sources: [3] })).toBe(6)
		expect(computeDragStep({ boxes, anchor: 4, forward: true, sources: [4] })).toBeUndefined()
		expect(computeDragStep({ boxes, anchor: 2, forward: false, sources: [2] })).toBeUndefined()
		// A selection moves together, and a step never lands on a member.
		expect(computeDragStep({ boxes, anchor: 1, forward: true, sources: [1, 5] })).toBe(4)
		// A row that holds only members is passed over.
		const column = [0, 1, 2].map((index) => ({ top: index * 50, left: 0, width: 80, height: 40 }))
		expect(computeDragStep({ boxes: column, anchor: 0, forward: true, sources: [0, 1] })).toBe(1)
		expect(computeDragStep({ boxes: column, anchor: 2, forward: false, sources: [1, 2] })).toBe(0)
		for (const anchor of [-1, 7, 0.5, Number.NaN])
			expect(computeDragStep({ boxes, anchor, forward: true, sources: [] })).toBeUndefined()
		expect(computeDragStep({ boxes, anchor: 1, forward: true, sources: [1, 1] })).toBeUndefined()
		expect(computeDragStep({ boxes, anchor: 1, forward: true, sources: [7] })).toBeUndefined()
	})

	it('gives a row step between two equally near centers the earlier DOM position', () => {
		// The single tile's center sits midway between the two centers of the other row.
		const below = [
			{ top: 0, left: 45, width: 80, height: 40 },
			{ top: 50, left: 0, width: 80, height: 40 },
			{ top: 50, left: 90, width: 80, height: 40 },
		]
		expect(computeDragStep({ boxes: below, anchor: 0, forward: true, sources: [0] })).toBe(1)
		const above = [
			{ top: 0, left: 0, width: 80, height: 40 },
			{ top: 0, left: 90, width: 80, height: 40 },
			{ top: 50, left: 45, width: 80, height: 40 },
		]
		expect(computeDragStep({ boxes: above, anchor: 2, forward: false, sources: [2] })).toBe(0)
	})

	// Proves drag-72.
	it('skips zero-sized hidden tiles when grouping grid rows, resolving grid slots, and stepping between rows', () => {
		const boxes = Object.freeze([
			{ top: 100, left: 0, width: 80, height: 40 },
			{ top: 0, left: 0, width: 0, height: 0 },
			{ top: 100, left: 90, width: 80, height: 40 },
			{ top: 100, left: 180, width: 80, height: 40 },
			{ top: 150, left: 0, width: 80, height: 40 },
			{ top: 150, left: 90, width: 80, height: 40 },
		])
		expect(collectDragGridRows(boxes)).toEqual([
			[0, 2, 3],
			[4, 5],
		])
		// Dragging A past C resolves the end of the first row rather than index 0.
		expect(
			computeDragGridSlot({ boxes, point: { x: 250, y: 120 }, reversed: false, sources: [0] }),
		).toEqual({ index: 3, edge: 'right' })
		// Dropping D between B and C lands before C rather than right after A.
		expect(
			computeDragGridSlot({ boxes, point: { x: 175, y: 120 }, reversed: false, sources: [4] }),
		).toEqual({ index: 3, edge: 'left' })
		// Stepping down from A lands on D in the next rendered row rather than hidden H.
		expect(computeDragStep({ boxes, anchor: 0, forward: true, sources: [0] })).toBe(4)
		expect(computeDragStep({ boxes, anchor: 1, forward: true, sources: [1] })).toBeUndefined()
	})

	// Proves drag-75.
	it.each([
		{
			name: 'a list scrolled past the page origin',
			axis: { horizontal: false, reversed: false },
			boxes: [
				{ top: -80, left: 0, width: 80, height: 40 },
				{ top: -40, left: 0, width: 80, height: 40 },
				{ top: 0, left: 0, width: 0, height: 0 },
			],
			point: { x: 10, y: -10 },
			expected: { index: 2, edge: 'bottom' },
		},
		{
			name: 'a reversed row',
			axis: { horizontal: true, reversed: true },
			boxes: [
				{ top: 100, left: 300, width: 100, height: 40 },
				{ top: 100, left: 200, width: 100, height: 40 },
				{ top: 0, left: 0, width: 0, height: 0 },
			],
			point: { x: 150, y: 120 },
			expected: { index: 2, edge: 'left' },
		},
		{
			name: 'a list with a hidden item before the shown one',
			axis: { horizontal: false, reversed: false },
			boxes: [
				{ top: -80, left: 0, width: 80, height: 40 },
				{ top: 0, left: 0, width: 0, height: 0 },
				{ top: -40, left: 0, width: 80, height: 40 },
			],
			point: { x: 10, y: -30 },
			expected: { index: 1, edge: 'top' },
		},
	])(
		'passes over an empty rectangle and still counts it in $name',
		({ axis, boxes, point, expected }) => {
			expect(computeDragSlot({ boxes, point, axis, sources: [0] })).toEqual(expected)
		},
	)

	// Proves drag-76.
	it('ends a grid row at its last unselected tile before a hidden tile and a held one', () => {
		const boxes = [
			{ top: 0, left: 0, width: 80, height: 60 },
			{ top: 0, left: 0, width: 0, height: 0 },
			{ top: 0, left: 90, width: 80, height: 60 },
			{ top: 70, left: 0, width: 80, height: 60 },
			{ top: 70, left: 90, width: 80, height: 60 },
		]
		expect(
			computeDragGridSlot({ boxes, point: { x: 200, y: 30 }, reversed: false, sources: [2, 4] }),
		).toEqual({ index: 1, edge: 'right' })
	})

	it('ends a grid row of held tiles alone at its first tile before a hidden tile between them', () => {
		const boxes = [
			{ top: 0, left: 0, width: 80, height: 60 },
			{ top: 70, left: 0, width: 80, height: 60 },
			{ top: 0, left: 0, width: 0, height: 0 },
			{ top: 70, left: 90, width: 80, height: 60 },
		]
		expect(
			computeDragGridSlot({ boxes, point: { x: 200, y: 100 }, reversed: false, sources: [1, 3] }),
		).toEqual({ index: 1, edge: 'right' })
	})

	// Proves drag-80.
	it('gives the leading edge of a grid slot that only hidden tiles precede in either direction', () => {
		const boxes = [
			{ top: 0, left: 0, width: 0, height: 0 },
			{ top: 0, left: 0, width: 80, height: 60 },
			{ top: 70, left: 0, width: 80, height: 60 },
			{ top: 140, left: 0, width: 80, height: 60 },
		]
		const point = { x: 60, y: 30 }
		expect(computeDragGridSlot({ boxes, point, reversed: false, sources: [1, 3] })).toEqual({
			index: 1,
			edge: 'left',
		})
		expect(computeDragGridSlot({ boxes, point, reversed: true, sources: [1, 3] })).toEqual({
			index: 1,
			edge: 'right',
		})
	})

	it('reads only the declared sortable-list markup leaves', () => {
		const host = document.createElement('ul')
		expect(readDragMarkup(host)).toStrictEqual({})
		host.setAttribute('data-vn-limited', '')
		expect(readDragMarkup(host)).toStrictEqual({ limited: true })
		host.setAttribute('data-vn-limited', 'false')
		expect(readDragMarkup(host)).toStrictEqual({ limited: true })
		host.removeAttribute('data-vn-limited')
		for (const layout of ['grid', 'linear'] as const) {
			host.setAttribute('data-vn-layout', layout)
			expect(readDragMarkup(host)).toStrictEqual({ layout })
		}
		for (const value of ['', 'Grid', 'masonry', ' grid']) {
			host.setAttribute('data-vn-layout', value)
			expect(readDragMarkup(host)).toStrictEqual({})
		}
		host.setAttribute('data-vn-layout', 'grid')
		host.setAttribute('data-vn-limited', '')
		expect(readDragMarkup(host)).toStrictEqual({ limited: true, layout: 'grid' })
	})

	it('steps by the depth into each edge zone and holds still between the zones', () => {
		const { zone, step } = VENEER_DRAG_SCROLL
		const box = Object.freeze({ top: 100, left: 50, width: 300, height: 400 })
		const point = Object.freeze({ x: 200, y: 300 })
		const input = Object.freeze({ box, point })
		expect(computeDragScroll(input)).toEqual({ x: 0, y: 0 })
		expect(input).toEqual({
			box: { top: 100, left: 50, width: 300, height: 400 },
			point: { x: 200, y: 300 },
		})
		expect(computeDragScroll({ box, point: { x: 200, y: 100 + zone } })).toEqual({ x: 0, y: 0 })
		expect(computeDragScroll({ box, point: { x: 200, y: 500 - zone } })).toEqual({ x: 0, y: 0 })
		expect(computeDragScroll({ box, point: { x: 200, y: 100 + zone - 1 } })).toEqual({
			x: 0,
			y: -1,
		})
		expect(computeDragScroll({ box, point: { x: 350 - zone / 2, y: 300 } })).toEqual({
			x: step / 2,
			y: 0,
		})
		expect(computeDragScroll({ box, point: { x: 50, y: 100 } })).toEqual({ x: -step, y: -step })
		expect(computeDragScroll({ box, point: { x: 350, y: 500 } })).toEqual({ x: step, y: step })
	})

	it('takes the full step beyond an edge and splits an axis shorter than two zones', () => {
		const { zone, step } = VENEER_DRAG_SCROLL
		const box = { top: 0, left: 0, width: 300, height: zone }
		expect(computeDragScroll({ box, point: { x: -40, y: zone / 2 } })).toEqual({ x: -step, y: 0 })
		expect(computeDragScroll({ box, point: { x: 900, y: zone * 3 } })).toEqual({ x: step, y: step })
		expect(computeDragScroll({ box, point: { x: 150, y: 0 } })).toEqual({ x: 0, y: -step })
		expect(computeDragScroll({ box, point: { x: 150, y: zone / 4 } })).toEqual({
			x: 0,
			y: -step / 2,
		})
		expect(computeDragScroll({ box, point: { x: 150, y: (zone * 3) / 4 } })).toEqual({
			x: 0,
			y: step / 2,
		})
	})

	it('returns no step for an empty box or a coordinate that is not a number', () => {
		const result = computeDragScroll({
			box: { top: 0, left: 0, width: 0, height: Number.NaN },
			point: { x: 0, y: 0 },
		})
		expect(Object.is(result.x, 0) && Object.is(result.y, 0)).toBe(true)
		const unknown = computeDragScroll({
			box: { top: 0, left: 0, width: 300, height: 300 },
			point: { x: Number.NaN, y: -0 },
		})
		expect(Object.is(unknown.x, 0)).toBe(true)
		expect(unknown.y).toBe(-VENEER_DRAG_SCROLL.step)
	})

	it('projects owned class tokens idempotently and restores a token only while the projection holds', async () => {
		const element = document.createElement('input')
		element.className = 'authored is-invalid'
		const records = createRecorder<readonly [readonly MutationRecord[]]>()
		const observer = new MutationObserver(records.handler)
		observer.observe(element, { attributes: true })
		try {
			const first = projectVeneerProperty(
				projectVeneerProperty([], element, 'is-invalid', null, 'class'),
				element,
				'form-check-input',
				'',
				'class',
			)
			await waitForDelay()
			records.clear()
			const second = projectVeneerProperty(
				projectVeneerProperty(first, element, 'is-invalid', null, 'class'),
				element,
				'form-check-input',
				'',
				'class',
			)
			await waitForDelay()
			expect(records.count).toBe(0)
			expect(second).toHaveLength(2)
			expect(
				second.map((state) => [
					state.name,
					state.category,
					state.original.value,
					state.projected.value,
				]),
			).toEqual([
				['is-invalid', 'class', '', null],
				['form-check-input', 'class', null, ''],
			])
			expect(second.every((state) => Object.isFrozen(state))).toBe(true)
			// An author toggle after the projection survives: the token that no longer holds the projection stays as the author left it.
			element.classList.add('external', 'is-invalid')
			element.classList.remove('form-check-input')
			restoreVeneerProperties(second)
			expect(element.classList.contains('is-invalid')).toBe(true)
			expect(element.classList.contains('form-check-input')).toBe(false)
			expect(element.classList.contains('authored')).toBe(true)
			expect(element.classList.contains('external')).toBe(true)
			// While the projection holds, restoration returns the authored membership.
			const held = projectVeneerProperty(
				projectVeneerProperty([], element, 'is-invalid', null, 'class'),
				element,
				'form-check-input',
				'',
				'class',
			)
			expect(element.classList.contains('is-invalid')).toBe(false)
			expect(element.classList.contains('form-check-input')).toBe(true)
			restoreVeneerProperties(held)
			expect(element.classList.contains('is-invalid')).toBe(true)
			expect(element.classList.contains('form-check-input')).toBe(false)
			expect(element.classList.contains('external')).toBe(true)
		} finally {
			observer.disconnect()
		}
	})
})
describe('file and pane engine leaves', () => {
	it('matches a leading-dot exact MIME type rather than treating it as an extension', () => {
		const file = new File(['fixture'], 'review.bin', { type: '.review/x~draft' })
		expect(
			auditIntakeFiles([file], { accept: ['.review/x~draft'], multiple: true, disabled: false }),
		).toEqual([])
	})
	it('matches valid subtype punctuation under image wildcard', () => {
		const file = new File(['fixture'], 'review.bin', { type: 'image/x-review~draft' })
		expect(
			auditIntakeFiles([file], { accept: ['image/*'], multiple: true, disabled: false }),
		).toEqual([])
	})
	it('matches complete token punctuation literally and through permitted wildcard families', () => {
		for (const punctuation of "!#$%&'*+-.^_`|~") {
			const type = `${punctuation}REVIEW/X${punctuation}DRAFT`
			const exact = new File(['fixture'], 'review.bin', { type })
			const snapshot = { multiple: true, disabled: false, accept: [type.toLowerCase()] }
			expect(auditIntakeFiles([exact], snapshot)).toEqual([])
			const other = new File(['fixture'], 'other.bin', {
				type: type.replace('DRAFT', 'OTHER'),
			})
			expect(auditIntakeFiles([other], snapshot)).toEqual([
				{ reason: 'format', index: 0, file: expect.any(File) },
			])
			for (const family of ['image', 'audio', 'video']) {
				const file = new File(['fixture'], 'review.bin', {
					type: `${family}/X${punctuation}DRAFT`,
				})
				expect(auditIntakeFiles([file], { ...snapshot, accept: [`${family}/*`] })).toEqual([])
			}
		}
	})
	it('refuses malformed wildcard MIME candidates while preserving extensions and atomic issue order', () => {
		const snapshot = { accept: ['image/*'], multiple: true, disabled: false }
		for (const type of [
			'image/x:review',
			'image/x@review',
			'image/x review',
			'image/x/review',
			'image/',
			'image/x;v=1',
			'image/*',
			'*/review',
			'application/review',
			'',
		])
			expect(auditIntakeFiles([new File([''], 'a.bin', { type })], snapshot)).toEqual([
				{ reason: 'format', index: 0, file: expect.any(File) },
			])
		expect(
			auditIntakeFiles([new File([''], 'review.PDF')], { ...snapshot, accept: ['.pdf'] }),
		).toEqual([])
		expect(
			auditIntakeFiles(
				[
					new File(['abc'], 'valid.bin', { type: 'image/x-review~draft' }),
					new File(['abcd'], 'bad.bin', { type: 'image/x:review' }),
				],
				{ ...snapshot, size: 3, count: 1 },
			),
		).toEqual([
			{ reason: 'count' },
			{ reason: 'format', index: 1, file: expect.any(File) },
			{ reason: 'size', index: 1, file: expect.any(File) },
		])
	})
	it('reads frozen native constraints and audits file metadata without MIME or extension guesswork', () => {
		const { host, input } = renderIntakeFixture()
		try {
			input.accept = 'image/*'
			input.multiple = true
			const snapshot = readIntakeSnapshot(input, { size: 2, count: 2 })
			input.accept = '.txt'
			input.multiple = false
			expect(Object.isFrozen(snapshot)).toBe(true)
			expect(snapshot.accept).toEqual(['image/*'])
			expect(snapshot.multiple).toBe(true)
			expect(auditIntakeFiles([new File(['ab'], 'a', { type: 'image/png' })], snapshot)).toEqual([])
			expect(
				auditIntakeFiles([new File(['abc'], 'a', { type: 'image/png;bad' })], snapshot),
			).toEqual([
				{ reason: 'format', index: 0, file: expect.any(File) },
				{ reason: 'size', index: 0, file: expect.any(File) },
			])
			expect(auditIntakeFiles([new File([''], 'a')], snapshot)).toEqual([
				{ reason: 'format', index: 0, file: expect.any(File) },
			])
			expect(
				auditIntakeFiles([new File([''], 'a', { type: 'application/unknown' })], snapshot),
			).toEqual([{ reason: 'format', index: 0, file: expect.any(File) }])
			expect(
				auditIntakeFiles([new File([''], 'a.pdf')], {
					...snapshot,
					accept: ['.PDF'.toLowerCase()],
				}),
			).toEqual([])
			input.disabled = true
			expect(readIntakeSnapshot(input, {}).disabled).toBe(true)
		} finally {
			host.remove()
		}
	})

	it('reads only the intake limit leaves a host declares and leaves malformed text for validation', () => {
		const { host } = renderIntakeFixture()
		try {
			expect(readIntakeMarkup(host)).toEqual({})
			host.setAttribute('data-vn-limit-size', '2.5e3')
			expect(readIntakeMarkup(host)).toEqual({ size: 2500 })
			host.setAttribute('data-vn-limit-count', '3')
			expect(readIntakeMarkup(host)).toEqual({ size: 2500, count: 3 })
			host.removeAttribute('data-vn-limit-size')
			expect(readIntakeMarkup(host)).toEqual({ count: 3 })
			for (const text of ['', 'abc', '+4', ' 7', '0x10', 'Infinity', '4.'])
				for (const name of ['data-vn-limit-size', 'data-vn-limit-count']) {
					host.setAttribute(name, text)
					expect(readIntakeMarkup(host)[name === 'data-vn-limit-size' ? 'size' : 'count']).toBeNaN()
					host.removeAttribute(name)
				}
		} finally {
			host.remove()
		}
	})

	it('resolves the input an intake marker names by exact id, and nothing else', () => {
		const { host, input } = renderIntakeFixture()
		const text = document.createElement('div')
		try {
			expect(browser.readIntakeInput(host)).toBe(input)
			text.id = 'not-an-input'
			document.body.append(text)
			host.setAttribute('data-vn-intake', text.id)
			expect(browser.readIntakeInput(host)).toBeUndefined()
			host.setAttribute('data-vn-intake', `#${input.id}`)
			expect(browser.readIntakeInput(host)).toBeUndefined()
			host.setAttribute('data-vn-intake', '')
			expect(browser.readIntakeInput(host)).toBeUndefined()
			host.removeAttribute('data-vn-intake')
			expect(browser.readIntakeInput(host)).toBeUndefined()
		} finally {
			text.remove()
			host.remove()
		}
	})

	it('reads only the retained limit a host declares, and NaN for an invalid one', () => {
		const host = document.createElement('div')
		expect(browser.readAttachMarkup(host)).toEqual({})
		host.setAttribute('data-vn-limit', '3')
		expect(browser.readAttachMarkup(host)).toEqual({ limit: 3 })
		host.setAttribute('data-vn-limit', '1e1')
		expect(browser.readAttachMarkup(host)).toEqual({ limit: 10 })
		for (const text of ['', '2x', '+4', ' 7', '0x10', 'Infinity', '4.']) {
			host.setAttribute('data-vn-limit', text)
			expect(browser.readAttachMarkup(host).limit).toBeNaN()
		}
		host.setAttribute('data-vn-limit-count', '2')
		host.removeAttribute('data-vn-limit')
		expect(browser.readAttachMarkup(host)).toEqual({})
	})

	it('writes a file list to a native input and reports the read-back by File reference and order', () => {
		const input = document.createElement('input')
		input.type = 'file'
		input.multiple = true
		const alpha = new File(['same'], 'same.txt')
		const twin = new File(['same'], 'same.txt')
		expect(browser.matchesAttachFiles(input, [])).toBe(true)
		expect(browser.writeAttachFiles(input, [alpha, twin])).toBe(true)
		expect(input.files?.[0]).toBe(alpha)
		expect(input.files?.[1]).toBe(twin)
		expect(browser.matchesAttachFiles(input, [alpha, twin])).toBe(true)
		expect(browser.matchesAttachFiles(input, [twin, alpha])).toBe(false)
		expect(browser.matchesAttachFiles(input, [alpha, alpha])).toBe(false)
		expect(browser.matchesAttachFiles(input, [alpha])).toBe(false)
		expect(browser.writeAttachFiles(input, [])).toBe(true)
		expect(input.files).toHaveLength(0)
		const text = document.createElement('input')
		expect(browser.matchesAttachFiles(text, [])).toBe(false)
		expect(browser.writeAttachFiles(text, [alpha])).toBe(false)
		expect(text.files).toBeNull()
		expect(browser.describeAttachFile(alpha)).toBe('Remove same.txt')
	})

	it('distinguishes native file transfers and freezes synchronously read ordered payloads', () => {
		const empty = new DataTransfer()
		expect(hasIntakeFiles(empty)).toBe(false)
		expect(readIntakePayload(empty).issues).toEqual([{ reason: 'unreadable' }])
		const text = new DataTransfer()
		text.setData('text/plain', 'text')
		expect(hasIntakeFiles(text)).toBe(false)
		const files = new DataTransfer()
		files.setData('text/plain', 'ignored')
		const file = new File(['text'], 'text.txt')
		files.items.add(file)
		expect(hasIntakeFiles(files)).toBe(true)
		const payload = readIntakePayload(files)
		files.items.clear()
		expect(payload.files).toEqual([file])
		expect(payload.positions).toEqual([0])
		expect(payload.issues).toEqual([])
		expect(Object.isFrozen(payload)).toBe(true)
		expect(Object.isFrozen(payload.files)).toBe(true)
		expect(Object.isFrozen(payload.positions)).toBe(true)
	})

	it('dispatches frozen detail with explicit cancellation and restores properties conditionally', () => {
		const host = document.createElement('div')
		host.setAttribute('data-owned', 'original')
		host.style.setProperty('--owned', '10', 'important')
		const initial = projectVeneerProperty([], host, 'data-owned', '', 'attribute')
		const second = projectVeneerProperty(initial, host, '--owned', '20', 'style')
		const third = projectVeneerProperty(second, host, 'data-added', '', 'attribute')
		const fourth = projectVeneerProperty(third, host, 'data-owned', 'next', 'attribute')
		host.setAttribute('data-added', 'author')
		restoreVeneerProperties(fourth)
		expect(host.getAttribute('data-owned')).toBe('original')
		expect(host.getAttribute('data-added')).toBe('author')
		expect(host.style.getPropertyValue('--owned')).toBe('10')
		expect(host.style.getPropertyPriority('--owned')).toBe('important')
		host.addEventListener('proposal', (event) => event.preventDefault())
		expect(emitVeneerEvent(host, 'proposal', { size: 50 }, true).defaultPrevented).toBe(true)
		host.addEventListener('completion', (event) => event.preventDefault())
		const completed = emitVeneerEvent(host, 'completion', { size: 50 }, false)
		expect(completed.defaultPrevented).toBe(false)
		expect(Object.isFrozen(completed.detail)).toBe(true)
	})

	it('leaves an attribute that holds the projected value unwritten, and still owns it', () => {
		const host = document.createElement('div')
		host.title = 'Authored'
		const writes = new MutationObserver(() => undefined)
		writes.observe(host, { attributes: true })
		const first = projectVeneerProperty([], host, 'title', 'Held', 'attribute')
		const second = projectVeneerProperty(first, host, 'title', 'Held', 'attribute')
		expect(writes.takeRecords()).toHaveLength(1)
		expect(second.map(({ projected, original }) => [projected.value, original.value])).toEqual([
			['Held', 'Authored'],
		])
		restoreVeneerProperties(second)
		expect(host.title).toBe('Authored')
		writes.disconnect()
	})

	it('moves a projected slot to the end of a fresh frozen list and leaves the list it received', () => {
		const host = document.createElement('div')
		host.title = 'Authored'
		const first = projectVeneerProperty([], host, 'title', 'First', 'attribute')
		const second = projectVeneerProperty(first, host, 'title', '', 'class')
		const third = projectVeneerProperty(second, host, 'title', 'Third', 'attribute')
		expect(second.map(({ category, projected }) => [category, projected.value])).toEqual([
			['attribute', 'First'],
			['class', ''],
		])
		expect(third.map(({ category, projected }) => [category, projected.value])).toEqual([
			['class', ''],
			['attribute', 'Third'],
		])
		expect(third.map(({ original }) => original.value)).toEqual([null, 'Authored'])
		expect([first, second, third].every((states) => Object.isFrozen(states))).toBe(true)
		restoreVeneerProperties(third)
		expect(host.title).toBe('Authored')
		expect(host.classList.contains('title')).toBe(false)
	})

	it('projects an important inline width and restores a value the element serializes in its own form', () => {
		const host = document.createElement('div')
		document.body.append(host)
		try {
			const owned = projectVeneerProperty(
				[],
				host,
				'width',
				'12.205128205128205%',
				'style',
				'important',
			)
			expect(host.style.getPropertyValue('width')).not.toBe('12.205128205128205%')
			expect(requireValue(owned[0]).projected.value).toBe(host.style.getPropertyValue('width'))
			expect(host.style.getPropertyPriority('width')).toBe('important')
			restoreVeneerProperties(owned)
			expect(host.style.getPropertyValue('width')).toBe('')
			// Control: an author write after the projection keeps the author's value.
			const again = projectVeneerProperty([], host, 'width', '40%', 'style', 'important')
			host.style.setProperty('width', '50%')
			restoreVeneerProperties(again)
			expect(host.style.getPropertyValue('width')).toBe('50%')
		} finally {
			host.remove()
		}
	})

	it('reads named authored separators from the last header row and refuses unpaired, spanned, and unnamed ones', () => {
		const { host, table, cells, separators } = renderResizerFixture()
		try {
			const anatomy = readResizerAnatomy(table)
			expect(anatomy.cells).toEqual(cells)
			expect([...anatomy.separators]).toEqual(
				separators.map((separator, index) => [index, separator]),
			)
			expect(Object.isFrozen(anatomy)).toBe(true)
			const grouped = requireValue(table.tHead).insertRow(0)
			grouped.insertCell().colSpan = 4
			expect(readResizerAnatomy(table).cells).toEqual(cells)
			grouped.remove()
			const name = document.createElement('span')
			name.id = crypto.randomUUID()
			name.textContent = 'Shipment width'
			host.append(name)
			const first = requireValue(separators[0])
			first.removeAttribute('aria-label')
			first.setAttribute('aria-labelledby', name.id)
			expect(hasAuthoredName(first)).toBe(true)
			name.textContent = ' '
			expect(hasAuthoredName(first)).toBe(false)
			expect(() => readResizerAnatomy(table)).toThrow(
				expect.objectContaining({ code: 'RESIZER_NAME' }),
			)
			first.setAttribute('aria-label', 'Shipment column width')
			expect(hasAuthoredName(first)).toBe(true)
			const nested = document.createElement('span')
			nested.append(requireValue(separators[2]))
			requireValue(cells[2]).append(nested)
			expect([...readResizerAnatomy(table).separators.keys()]).toEqual([0, 1])
		} finally {
			host.remove()
		}
	})

	// Proves resizer-49.
	it('refuses an earlier header row cell that spans into the last row while keeping a colspan group row', () => {
		const { host, table, cells } = renderResizerFixture()
		try {
			const grouped = requireValue(table.tHead).insertRow(0)
			const groupCell = grouped.insertCell()
			groupCell.colSpan = 4
			expect(readResizerAnatomy(table).cells).toEqual(cells)
			groupCell.colSpan = 1
			groupCell.rowSpan = 2
			expect(() => readResizerAnatomy(table)).toThrow(
				expect.objectContaining({ code: 'RESIZER_ANATOMY' }),
			)
			groupCell.rowSpan = 0
			expect(() => readResizerAnatomy(table)).toThrow(
				expect.objectContaining({ code: 'RESIZER_ANATOMY' }),
			)
		} finally {
			host.remove()
		}
	})

	it('measures column percentages, content floors, and physical order without leaving a width behind', () => {
		const { host, table, cells } = renderResizerFixture()
		table.style.setProperty('width', '90%', 'important')
		try {
			const anatomy = readResizerAnatomy(table)
			const geometry = readResizerGeometry(table, anatomy, 0)
			const widths = cells.map((cell) => cell.getBoundingClientRect().width)
			const row = widths.reduce((total, width) => total + width, 0)
			expect(geometry.width).toBeCloseTo(row, 3)
			expect(geometry.sizes).toEqual(widths.map((width) => (width * 100) / row))
			expect(geometry.sign).toBe(1)
			expect(Object.isFrozen(geometry.sizes) && Object.isFrozen(geometry.floors)).toBe(true)
			// Each floor is the column's content minimum: under its share, and over its longest word.
			for (const [index, floor] of geometry.floors.entries()) {
				expect(floor).toBeLessThan(requireValue(geometry.sizes[index]))
				const word = document.createRange()
				const text = requireValue(table.tBodies[0]?.rows[0]?.cells[index]?.firstChild)
				const longest = requireValue(
					text.textContent
						?.split(' ')
						.reduce((best, entry) => (entry.length > best.length ? entry : best), ''),
				)
				const start = requireValue(text.textContent).indexOf(longest)
				word.setStart(text, start)
				word.setEnd(text, start + longest.length)
				expect((floor * row) / 100).toBeGreaterThanOrEqual(word.getBoundingClientRect().width)
			}
			expect(readResizerGeometry(table, anatomy, 200).floors[0]).toBeCloseTo((200 * 100) / row, 3)
			expect(table.style.getPropertyValue('width')).toBe('90%')
			expect(table.style.getPropertyPriority('width')).toBe('important')
			host.dir = 'rtl'
			expect(readResizerGeometry(table, anatomy, 0).sign).toBe(-1)
			host.hidden = true
			expect(readResizerGeometry(table, anatomy, 0).width).toBe(0)
		} finally {
			host.remove()
		}
	})

	// Proves resizer-44 and resizer-45.
	it('reads positive LTR sign when the last header cell is hidden and zero width without throwing when every header cell is hidden', () => {
		const { host, table, cells } = renderResizerFixture()
		host.style.paddingLeft = '16px'
		try {
			const anatomy = readResizerAnatomy(table)
			requireValue(cells.at(-1)).classList.add('d-none')
			const partial = readResizerGeometry(table, anatomy, 0)
			expect(partial.sign).toBe(1)
			expect(partial.width).toBeGreaterThan(0)
			for (const cell of cells) cell.classList.add('d-none')
			const hidden = readResizerGeometry(table, anatomy, 0)
			expect(hidden.width).toBe(0)
			expect(hidden.sign).toBe(1)
			expect(hidden.sizes).toEqual([0, 0, 0, 0])
		} finally {
			host.remove()
		}
	})

	// Proves resizer-48.
	it('clears an authored table min-width during floor measurement and restores its value and priority', () => {
		const { host, table } = renderResizerFixture()
		host.style.width = '360px'
		table.style.setProperty('min-width', '56rem', 'important')
		try {
			const anatomy = readResizerAnatomy(table)
			const geometry = readResizerGeometry(table, anatomy, 0)
			for (const [index, floor] of geometry.floors.entries())
				expect(floor).toBeLessThan(requireValue(geometry.sizes[index]))
			expect(table.style.getPropertyValue('min-width')).toBe('56rem')
			expect(table.style.getPropertyPriority('min-width')).toBe('important')
			table.style.removeProperty('min-width')
			readResizerGeometry(table, anatomy, 0)
			expect(table.style.getPropertyValue('min-width')).toBe('')
			expect(table.style.getPropertyPriority('min-width')).toBe('')
		} finally {
			host.remove()
		}
	})

	it('trades a column with the next one inside both floors and keeps every other column', () => {
		expect(computeResizerRange([30, 50, 20], [10, 10, 10], 0)).toEqual([10, 70])
		expect(computeResizerRange([30, 50, 20], [40, 60, 10], 0)).toEqual([30, 30])
		expect(computeResizerRange([30, 50, 20], [10, 10, 10], 1)).toEqual([10, 60])
		expect(computeResizerSizes([30, 50, 20], [10, 10, 10], 0, 75)).toEqual([70, 10, 20])
		expect(computeResizerSizes([30, 50, 20], [10, 10, 10], 0, 0)).toEqual([10, 70, 20])
		expect(computeResizerSizes([30, 50, 20], [10, 10, 10], 1, 55)).toEqual([30, 55, 15])
		const sizes = computeResizerSizes([30, 50, 20], [10, 10, 10], 1, 40)
		expect(Object.isFrozen(sizes)).toBe(true)
		expect(sizes.reduce((total, size) => total + size, 0)).toBe(100)
	})

	// Proves resizer-46 and resizer-47.
	it('trades width with the next rendered column past hidden cells and leaves a column with no rendered partner unchanged', () => {
		expect(computeResizerRange([50, 0, 50], [10, 0, 10], 0)).toEqual([10, 90])
		expect(computeResizerSizes([50, 0, 50], [10, 0, 10], 0, 70)).toEqual([70, 0, 30])
		expect(computeResizerSizes([50, 0, 50], [10, 0, 10], 0, 30)).toEqual([30, 0, 70])
		expect(computeResizerRange([50, 50, 0], [10, 10, 0], 1)).toEqual([50, 50])
		expect(computeResizerSizes([50, 50, 0], [10, 10, 0], 1, 70)).toEqual([50, 50, 0])
		expect(computeResizerSizes([50, 50, 0], [10, 10, 0], 1, 30)).toEqual([50, 50, 0])
	})

	it.each([-1, -5, 0.5, 3, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
		'names no partner and moves no width for the column index %s',
		(column) => {
			expect(computeResizerRange([30, 50, 20], [10, 10, 10], column)).toEqual([0, 0])
			const sizes = computeResizerSizes([30, 50, 20], [10, 10, 10], column, 20)
			expect(sizes).toEqual([30, 50, 20])
			expect(Object.isFrozen(sizes)).toBe(true)
		},
	)

	it('moves no width for a size that is not a number and clamps an infinite one', () => {
		const sizes = computeResizerSizes([30, 50, 20], [10, 10, 10], 0, Number.NaN)
		expect(sizes).toEqual([30, 50, 20])
		expect(Object.isFrozen(sizes)).toBe(true)
		expect(computeResizerSizes([30, 50, 20], [10, 10, 10], 0, Infinity)).toEqual([70, 10, 20])
		expect(computeResizerSizes([30, 50, 20], [10, 10, 10], 0, -Infinity)).toEqual([10, 70, 20])
	})

	// Proves resizer-52.
	it.each([
		{ sizes: [66.66666666666667, 33.333333333333336], floors: [66.66666666666667, 16], size: 0 },
		{ sizes: [33.333333333333336, 66.66666666666667], floors: [16, 16], size: 33.333333333333336 },
	])('returns the sizes $sizes as they are for a column that keeps its size', (row) => {
		const sizes = computeResizerSizes(row.sizes, row.floors, 0, row.size)
		expect(sizes).toStrictEqual(row.sizes)
		expect(Object.isFrozen(sizes)).toBe(true)
	})

	it('reads direct named anatomy and actual axis placement for RTL and reversed order', () => {
		const { host, primary, separator, secondary } = renderSplitterFixture()
		host.style.setProperty('--vn-splitter-size', '40')
		try {
			const anatomy = readSplitterAnatomy(host)
			expect(anatomy).toEqual({ primary, separator, secondary })
			expect(Object.isFrozen(anatomy)).toBe(true)
			expect(readSplitterGeometry(host, anatomy, false).span).toBeCloseTo(552, 1)
			expect(readSplitterGeometry(host, anatomy, false).sign).toBe(1)
			host.dir = 'rtl'
			expect(readSplitterGeometry(host, anatomy, false).sign).toBe(-1)
			host.dir = 'ltr'
			host.style.flexDirection = 'row-reverse'
			expect(readSplitterGeometry(host, anatomy, false).sign).toBe(-1)
			host.style.flexDirection = 'column'
			expect(readSplitterGeometry(host, anatomy, true).span).toBeCloseTo(252, 1)
			host.style.flexDirection = 'column-reverse'
			expect(readSplitterGeometry(host, anatomy, true).sign).toBe(-1)
			const name = document.createElement('span')
			name.id = crypto.randomUUID()
			name.textContent = 'Authored name'
			host.append(name)
			separator.removeAttribute('aria-label')
			separator.setAttribute('aria-labelledby', name.id)
			expect(readSplitterAnatomy(host).separator).toBe(separator)
		} finally {
			host.remove()
		}
	})
})

describe('listbox leaves', () => {
	it('reports a hidden ancestor below the listbox, and never the listbox itself, an ancestor above it, an element outside it, or the element’s own hidden', () => {
		const root = render(
			'<div hidden><div role="listbox" aria-label="Ports"><div role="group" hidden><div role="option">Kiel</div></div><div role="group"><div role="option" hidden>Rīga</div><div role="option">Tallinn</div></div></div><div role="option">Outside</div></div>',
		)
		try {
			const listbox = requireValue(root.querySelector<HTMLElement>('[role="listbox"]'))
			const [kiel, riga, tallinn, outside] = Array.from(
				root.querySelectorAll<HTMLElement>('[role="option"]'),
			)
			const group = requireValue(listbox.querySelector<HTMLElement>('[role="group"]'))
			expect(hasHiddenAncestor(requireValue(kiel), listbox)).toBe(true)
			expect(hasHiddenAncestor(requireValue(riga), listbox)).toBe(false)
			expect(hasHiddenAncestor(requireValue(tallinn), listbox)).toBe(false)
			expect(hasHiddenAncestor(group, listbox)).toBe(false)
			expect(hasHiddenAncestor(requireValue(outside), listbox)).toBe(false)
			expect(hasHiddenAncestor(listbox, listbox)).toBe(false)
			// An author who hides the listbox itself conceals no option through it.
			listbox.hidden = true
			expect(hasHiddenAncestor(requireValue(tallinn), listbox)).toBe(false)
			expect(hasHiddenAncestor(requireValue(kiel), listbox)).toBe(true)
		} finally {
			root.remove()
		}
	})

	it('folds case and decomposable marks and keeps each folded offset on its source character', () => {
		expect(computeFold('Gdańsk')).toEqual({ text: 'gdansk', offsets: [0, 1, 2, 3, 4, 5, 6] })
		expect(computeFold('Klaipėda').text).toBe('klaipeda')
		expect(computeFold('ŁÓDŹ').text).toBe('łodz')
		expect(computeFold('Straße').text).toBe('straße')
		expect(computeFold('İzmir').text).toBe('izmir')
		expect(computeFold('Gdańsk')).toEqual({
			text: 'gdansk',
			offsets: [0, 1, 2, 3, 5, 6, 7],
		})
		expect(computeFold('a😀b')).toEqual({ text: 'a😀b', offsets: [0, 1, 1, 3, 4] })
		expect(computeFold('')).toEqual({ text: '', offsets: [0] })
		expect(Object.isFrozen(computeFold('Kiel').offsets)).toBe(true)
		expect('Gdańsk'.toLocaleLowerCase('en').includes('gdansk')).toBe(false)
	})

	it('matches every query token in any order and merges overlapping ranges', () => {
		const text = 'Files Resizable and collapsible panes'
		expect(computeMatch(text, 'panes resizable')).toEqual([
			{ start: 6, end: 15 },
			{ start: 32, end: 37 },
		])
		expect(computeMatch(text, 'resizable panes')).toEqual(computeMatch(text, 'panes resizable'))
		expect(computeMatch(text, 'res resiz')).toEqual([{ start: 6, end: 11 }])
		expect(computeMatch(text, 'resiz able')).toEqual([{ start: 6, end: 15 }])
		// The last token starts past the end of the shorter range before it and still lies inside the first.
		expect(computeMatch(text, 'panes able res resizable')).toEqual([
			{ start: 6, end: 15 },
			{ start: 32, end: 37 },
		])
		expect(computeMatch(text, '  ')).toEqual([])
		expect(computeMatch(text, '')).toEqual([])
		expect(computeMatch(text, 'panes boards')).toBeUndefined()
		expect(computeMatch('Gdańsk', 'GDANSK')).toEqual([{ start: 0, end: 6 }])
		expect(computeMatch('Gdańsk', 'dan')).toEqual([{ start: 1, end: 5 }])
		expect(computeMatch('Århus', 'arh')).toEqual([{ start: 0, end: 3 }])
		expect(computeMatch('Łódź', 'lodz')).toBeUndefined()
		expect(computeMatch(text, computeFold('PANES resizable'))).toEqual(
			computeMatch(text, 'PANES resizable'),
		)
		expect(Object.isFrozen(computeMatch(text, 'panes'))).toBe(true)
	})

	it("reads an option's value and label from markers or collapsed text", () => {
		const option = document.createElement('div')
		option.innerHTML = '  Marta   Nowak\n<span class="small">marta@balticbroker.test</span> '
		expect(readListboxOption(option)).toEqual({
			value: 'Marta Nowak marta@balticbroker.test',
			label: 'Marta Nowak marta@balticbroker.test',
		})
		option.setAttribute('data-vn-value', 'marta@balticbroker.test')
		option.setAttribute('data-vn-label', 'Marta Nowak')
		expect(readListboxOption(option)).toEqual({
			value: 'marta@balticbroker.test',
			label: 'Marta Nowak',
		})
		option.setAttribute('data-vn-value', '')
		expect(readListboxOption(option).value).toBe('')
		expect(Object.isFrozen(readListboxOption(option))).toBe(true)
	})

	it('matches typed text to an option label once both fold and collapse their whitespace', () => {
		const option = document.createElement('div')
		option.innerHTML = 'Gdańsk  <span class="small">terminal@gdansk.test</span>'
		// The label is the collapsed text until a marker names it.
		expect(matchesListboxLabel(option, 'gdansk terminal@gdansk.test')).toBe(true)
		expect(matchesListboxLabel(option, 'Gdańsk')).toBe(false)
		option.setAttribute('data-vn-label', '  Gdańsk   terminal ')
		expect(matchesListboxLabel(option, ' GDANSK\tTERMINAL ')).toBe(true)
		// Control: a contained word, a longer text, and blank text name no label.
		expect(matchesListboxLabel(option, 'gdansk')).toBe(false)
		expect(matchesListboxLabel(option, 'gdansk terminal north')).toBe(false)
		expect(matchesListboxLabel(option, '   ')).toBe(false)
		option.setAttribute('data-vn-label', '')
		expect(matchesListboxLabel(option, '')).toBe(false)
	})

	it('reads the token field markup leaves, with strict only on the presence of data-vn-strict and min from valid numbers', () => {
		const host = document.createElement('div')
		expect(readTaggerMarkup(host)).toStrictEqual({})
		host.setAttribute('data-vn-limit', '2')
		expect(readTaggerMarkup(host)).toStrictEqual({ limit: 2 })
		host.setAttribute('data-vn-limit', 'two')
		expect(readTaggerMarkup(host)).toStrictEqual({ limit: Number.NaN })
		host.removeAttribute('data-vn-limit')
		host.setAttribute('data-vn-strict', 'false')
		expect(readTaggerMarkup(host)).toStrictEqual({ strict: true })
		host.removeAttribute('data-vn-strict')
		host.setAttribute('data-vn-min', '2')
		expect(readTaggerMarkup(host)).toStrictEqual({ min: 2 })
		host.setAttribute('data-vn-min', 'two')
		expect(readTaggerMarkup(host)).toStrictEqual({})
		host.removeAttribute('data-vn-min')
		host.setAttribute('data-vn-maximum', '2')
		expect(readTaggerMarkup(host)).toStrictEqual({})
	})

	it('reads the combobox markup leaf min from valid numbers and ignores malformed or unrelated attributes', () => {
		const host = document.createElement('div')
		expect(readComboboxMarkup(host)).toStrictEqual({})
		host.setAttribute('data-vn-min', '2')
		expect(readComboboxMarkup(host)).toStrictEqual({ min: 2 })
		host.setAttribute('data-vn-min', 'two')
		expect(readComboboxMarkup(host)).toStrictEqual({})
		host.removeAttribute('data-vn-min')
		host.setAttribute('data-vn-maximum', '2')
		expect(readComboboxMarkup(host)).toStrictEqual({})
	})

	it('reads the autocomplete markup leaves, with pressable only on its presence and min from valid numbers', () => {
		const host = document.createElement('div')
		expect(readAutocompleteMarkup(host)).toStrictEqual({})
		host.setAttribute('data-vn-pressable', 'false')
		expect(readAutocompleteMarkup(host)).toStrictEqual({ pressable: true })
		host.removeAttribute('data-vn-pressable')
		host.setAttribute('data-vn-min', '2')
		expect(readAutocompleteMarkup(host)).toStrictEqual({ min: 2 })
		host.setAttribute('data-vn-min', 'two')
		expect(readAutocompleteMarkup(host)).toStrictEqual({})
	})

	it('dispatches the query event, awaits a returned promise, and unbinds cleanly through bindListboxQuery', async () => {
		const host = document.createElement('div')
		const events = createRecorder<readonly [Event]>()
		host.addEventListener('query.vn.tagger', events.handler)
		const failure = new Error('Source down')
		const bound = browser.bindListboxQuery(host, browser.VENEER_TAGGER_EVENTS, {
			query: () => Promise.reject(failure),
		})
		const controller = new AbortController()
		await expect(bound.query({ query: 'ha', signal: controller.signal })).rejects.toBe(failure)
		expect(events.count).toBe(1)
		bound.unbind()
		expect(bound.query({ query: 'ha', signal: controller.signal })).toBeUndefined()
		expect(events.count).toBe(2)
	})

	it('reads the clock markup leaves, and refuses a unit or a dial id that names nothing with CLOCK_OPTIONS', () => {
		const root = render('<svg id="time-dial"></svg><time></time>')
		const host = requireValue(root.querySelector('time'))
		try {
			expect(readClockMarkup(host)).toStrictEqual({})
			host.setAttribute('data-vn-clock-unit', 'second')
			host.setAttribute('data-vn-clock-zone', 'Northline/Depot')
			host.setAttribute('data-vn-clock-dial', 'time-dial')
			expect(readClockMarkup(host)).toStrictEqual({
				unit: 'second',
				zone: 'Northline/Depot',
				dial: root.querySelector('#time-dial'),
			})
			for (const [name, value] of [
				['data-vn-clock-dial', 'time-face'],
				['data-vn-clock-unit', ''],
			] as const) {
				host.setAttribute(name, value)
				expect(() => readClockMarkup(host)).toThrow(
					expect.objectContaining({ code: 'CLOCK_OPTIONS' }),
				)
				host.removeAttribute(name)
			}
		} finally {
			root.remove()
		}
	})

	it('reads the timer markup leaves, and refuses an id of what follows that names nothing with TIMER_OPTIONS', () => {
		const root = render('<p id="timer-following"></p><div data-host></div>')
		const host = requireValue(root.querySelector<HTMLElement>('[data-host]'))
		try {
			expect(readTimerMarkup(host)).toStrictEqual({})
			host.setAttribute('data-vn-timer-duration', '300000')
			host.setAttribute('data-vn-timer-deadline', '2026-10-07T17:00:00Z')
			host.setAttribute('data-vn-timer-marks', ' 60000  ten ')
			host.setAttribute('data-vn-timer-next', 'timer-following')
			expect(readTimerMarkup(host)).toStrictEqual({
				duration: 300_000,
				deadline: new Date(Date.UTC(2026, 9, 7, 17)),
				marks: [60_000, NaN],
				next: root.querySelector('#timer-following'),
			})
			host.setAttribute('data-vn-timer-duration', '')
			host.setAttribute('data-vn-timer-deadline', 'Wednesday')
			host.setAttribute('data-vn-timer-marks', '')
			expect(readTimerMarkup(host)).toMatchObject({ duration: NaN, marks: [] })
			expect(readTimerMarkup(host).deadline?.getTime()).toBeNaN()
			host.setAttribute('data-vn-timer-next', 'timer-ending')
			expect(() => readTimerMarkup(host)).toThrow(
				expect.objectContaining({ code: 'TIMER_OPTIONS' }),
			)
		} finally {
			root.remove()
		}
	})

	it('reads the password duration, and leaves out one that is no number', () => {
		const host = document.createElement('div')
		expect(readPasswordMarkup(host)).toStrictEqual({})
		host.setAttribute('data-vn-password-duration', '8000')
		expect(readPasswordMarkup(host)).toStrictEqual({ duration: 8000 })
		host.setAttribute('data-vn-password-duration', 'a while')
		expect(readPasswordMarkup(host)).toStrictEqual({})
	})

	it('reads the sentence of a required password rule, or else its text without the state word, or else its name', () => {
		const rule = document.createElement('li')
		expect(readPasswordLabel(rule)).toBe('rule')
		rule.setAttribute('data-vn-password-rule', 'length')
		rule.innerHTML = 'At least\n\t<b>12</b> characters <span data-vn-password-word>Not met</span>'
		const markup = rule.innerHTML
		expect(readPasswordLabel(rule)).toBe('At least 12 characters')
		for (const value of ['', ' ']) {
			rule.setAttribute('data-vn-password-required', value)
			expect(readPasswordLabel(rule)).toBe('At least 12 characters')
		}
		rule.setAttribute('data-vn-password-required', ' Enter 12 characters or more. ')
		expect(readPasswordLabel(rule)).toBe('Enter 12 characters or more.')
		rule.removeAttribute('data-vn-password-required')
		expect(rule.innerHTML).toBe(markup)
		rule.innerHTML = '<span data-vn-password-word>Not met</span> '
		expect(readPasswordLabel(rule)).toBe('length')
	})

	it('reads the exclusive leaf of a player from the presence of its attribute', () => {
		const host = document.createElement('section')
		expect(readPlayerMarkup(host)).toStrictEqual({})
		host.setAttribute('data-vn-player-exclusive', 'false')
		expect(readPlayerMarkup(host)).toStrictEqual({ exclusive: true })
	})

	it('words a met rule, an unmet rule, and the count of the met rules', () => {
		expect(describePasswordNotice({ reason: 'met', level: 2, total: 6 })).toBe('Met')
		expect(describePasswordNotice({ reason: 'unmet', level: 2, total: 6 })).toBe('Not met')
		expect(describePasswordNotice({ reason: 'level', level: 2, total: 6 })).toBe('2 of 6 rules met')
		expect(describePasswordNotice({ reason: 'level', level: 0, total: 1 })).toBe('0 of 1 rule met')
	})

	it('reads the calendar markup leaves, counts the marked days of a list, and refuses a day or an id that names nothing with CALENDAR_OPTIONS', () => {
		const root = render(
			'<ul id="calendar-loads"><li><time datetime="2027-03-03">3</time></li><li><time datetime="2027-03-03T14:00">14:00</time></li><li><time datetime="08:00">08:00</time></li><li><time>2027-03-05</time></li></ul><div data-host></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-host]'))
		try {
			expect(readCalendarMarkup(host)).toStrictEqual({})
			for (const [name, value] of Object.entries({
				month: '2027-03',
				min: '2027-03-02',
				max: 'Friday',
				ranged: 'false',
				refuse: ' 2027-03-10  2027-03-11 ',
				marks: 'calendar-loads',
			}))
				host.setAttribute(`data-vn-calendar-${name}`, value)
			const { refuse, ...leaves } = readCalendarMarkup(host)
			expect(leaves).toStrictEqual({
				month: '2027-03',
				min: '2027-03-02',
				max: 'Friday',
				ranged: true,
				marks: new Map([['2027-03-03', 2]]),
			})
			expect(
				['2027-03-09', '2027-03-10', '2027-03-11', '2027-03-12'].map((day) => refuse?.(day)),
			).toStrictEqual([false, true, true, false])
			host.setAttribute('data-vn-calendar-refuse', '2027-02-30')
			expect(() => readCalendarMarkup(host)).toThrow(
				expect.objectContaining({ code: 'CALENDAR_OPTIONS' }),
			)
			host.setAttribute('data-vn-calendar-refuse', '')
			expect(readCalendarMarkup(host).refuse?.('')).toBe(false)
			host.setAttribute('data-vn-calendar-marks', 'calendar-nowhere')
			expect(() => readCalendarMarkup(host)).toThrow(
				expect.objectContaining({ code: 'CALENDAR_OPTIONS' }),
			)
		} finally {
			root.remove()
		}
	})

	it('counts the marked days of the list that a calendar host names, and reads none without the list', () => {
		const root = render(
			'<ul id="calendar-marked"><li><time datetime="2027-03-03">3</time></li><li><time datetime="2027-03-03T14:00">14:00</time></li><li><time datetime="2027-03-01">1</time></li><li><time datetime="08:00">08:00</time></li></ul><div data-host></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-host]'))
		try {
			expect(readCalendarMarks(host)).toBeUndefined()
			host.setAttribute('data-vn-calendar-marks', 'calendar-marked')
			expect([...(readCalendarMarks(host) ?? [])]).toStrictEqual([
				['2027-03-03', 2],
				['2027-03-01', 1],
			])
			requireValue(root.querySelector('ul')).replaceChildren()
			expect(readCalendarMarks(host)).toStrictEqual(new Map())
			requireValue(root.querySelector('ul')).remove()
			expect(readCalendarMarks(host)).toBeUndefined()
		} finally {
			root.remove()
		}
	})

	it.each([
		['2028-02-28', 1, '2028-02-29'],
		['2027-02-28', 1, '2027-03-01'],
		['2027-01-01', -1, '2026-12-31'],
		['2027-03-10', 0, '2027-03-10'],
		['9999-12-31', 1, '9999-12-31'],
		['0000-01-01', -1, '0000-01-01'],
	])('moves the day %s by %i days to %s', (day, count, moved) => {
		expect(shiftCalendarDay(day, count)).toBe(moved)
	})

	it.each([
		['2028-01-31', 1, '2028-02-29'],
		['2027-03-31', -1, '2027-02-28'],
		['2028-02-29', 12, '2029-02-28'],
		['2027-12-10', 1, '2028-01-10'],
		['9999-12-31', 1, '9999-12-31'],
		['9999-11-30', 1, '9999-12-30'],
		['0000-01-15', -1, '0000-01-15'],
	])('moves the day %s by %i months to %s', (day, count, moved) => {
		expect(shiftCalendarMonth(day, count)).toBe(moved)
	})

	it('describes a count of entries in the singular and the plural', () => {
		expect([0, 1, 2].map(describeCalendarCount)).toStrictEqual([
			'0 entries',
			'1 entry',
			'2 entries',
		])
	})

	it('describes a step with its place, a refusal with its count, and a finished step by one word', () => {
		const notice = { label: 'Pickup', position: 2, total: 4, refused: 0 }
		expect([
			describeWizardNotice({ ...notice, reason: 'step' }),
			describeWizardNotice({ ...notice, reason: 'refusal', refused: 1 }),
			describeWizardNotice({ ...notice, reason: 'refusal', refused: 3 }),
			describeWizardNotice({ ...notice, reason: 'completed' }),
		]).toStrictEqual([
			'Step 2 of 4: Pickup',
			'Pickup: 1 field needs attention.',
			'Pickup: 3 fields need attention.',
			'Completed',
		])
	})

	it.for([
		['Europe/Amsterdam', Date.UTC(2026, 6, 7, 22, 30, 5), [0, 30, 5, 120]],
		['Europe/Amsterdam', Date.UTC(2026, 11, 31, 23, 0, 0), [0, 0, 0, 60]],
		['America/New_York', Date.UTC(2027, 0, 1, 2, 0, 59), [21, 0, 59, -300]],
		['Asia/Kolkata', Date.UTC(2026, 9, 7, 17, 0, 0), [22, 30, 0, 330]],
		['UTC', -1, [23, 59, 59, 0]],
	] as const)('computes the time of day and the offset in %s at %i', ([zone, instant, fields]) => {
		const [hour, minute, second, offset] = fields
		expect(computeClockTime(instant, zone)).toStrictEqual({ hour, minute, second, offset })
	})

	it.each([
		['2026-01-31T12:00', '2026-02-28T12:00', 0],
		['2026-01-31T12:00', '2026-03-31T00:00', 2],
		['2026-12-15T12:00', '2027-01-14T23:59', 0],
		['2026-12-15T12:00', '2027-01-15T00:00', 1],
		['2024-02-29T12:00', '2027-02-28T12:00', 35],
		['2026-05-05T12:00', '2026-05-05T12:00', 0],
	])('counts the whole local months from %s to %s', (earlier, later, count) => {
		expect(computeMonthCount(new Date(earlier), new Date(later))).toBe(count)
	})

	it('reads the closest language, and the one of the window where the closest is empty or absent', () => {
		const root = render('<div lang="nl"><p>Loods</p><p lang=""><b>Loods</b></p></div>')
		const [first, second] = root.querySelectorAll('p')
		expect(
			[first, second?.firstElementChild, document.createElement('p')].map((element) =>
				readLanguage(requireValue(element)),
			),
		).toStrictEqual(['nl', navigator.language, navigator.language])
		expect(readLanguage(document.implementation.createHTMLDocument().body)).toBe(navigator.language)
		root.remove()
	})

	it('writes a text only where it differs, and keeps the node that holds an equal one', () => {
		const element = document.createElement('span')
		writeText(element, '0:05')
		const node = element.firstChild
		writeText(element, '0:05')
		expect([element.firstChild === node, element.textContent]).toStrictEqual([true, '0:05'])
		writeText(element, '')
		expect(element.childNodes).toHaveLength(0)
	})

	it("computes the time of day in the reader's zone, and refuses an unknown zone", () => {
		const now = new Date()
		const { offset, ...reading } = computeClockTime(now.getTime())
		expect(reading).toStrictEqual({
			hour: now.getHours(),
			minute: now.getMinutes(),
			second: now.getSeconds(),
		})
		expect(offset + now.getTimezoneOffset()).toBe(0)
		expect(() => computeClockTime(0, 'Northline/Depot')).toThrow(RangeError)
	})

	it.for([
		[0, 0, '00:00:00'],
		[-5, 1, '00:00:00.0'],
		[59_999, 0, '00:00:59'],
		[65_349, 1, '00:01:05.3'],
		[65_049, 3, '00:01:05.049'],
		[360_000_000, 0, '100:00:00'],
	] as const)('renders %i milliseconds to %i digits as %s', ([milliseconds, digits, text]) => {
		expect(renderTimerDuration(milliseconds, digits)).toBe(text)
	})

	it('reads listbox anatomy and refuses a missing or doubled input, listbox, frame, or empty row with LISTBOX_ANATOMY', () => {
		const fixture = renderListboxFixture({ empty: true })
		const inflow = renderListboxFixture({ popup: false })

		try {
			const anatomy = readListboxAnatomy(fixture.host)
			expect(anatomy).toEqual({
				host: fixture.host,
				input: fixture.input,
				frame: fixture.frame,
				listbox: fixture.listbox,
				empty: fixture.empty,
			})
			expect(Object.isFrozen(anatomy)).toBe(true)
			expect(readListboxAnatomy(inflow.host).frame).toBe(inflow.frame)
			expect(readListboxAnatomy(inflow.host).empty).toBeUndefined()
			const hidden = document.createElement('input')
			hidden.type = 'hidden'
			const box = document.createElement('input')
			box.type = 'checkbox'
			fixture.host.append(hidden, box)
			expect(readListboxAnatomy(fixture.host).input).toBe(fixture.input)
			const second = document.createElement('input')
			second.type = 'search'
			fixture.host.append(second)
			expect(() => readListboxAnatomy(fixture.host)).toThrow(
				expect.objectContaining({
					code: 'LISTBOX_ANATOMY',
					message: 'The listbox host requires exactly one text, search, email, url, or tel input',
				}),
			)
			second.remove()
			fixture.input.type = 'number'
			expect(() => readListboxAnatomy(fixture.host)).toThrow(
				expect.objectContaining({
					code: 'LISTBOX_ANATOMY',
					message: 'The listbox host requires exactly one text, search, email, url, or tel input',
				}),
			)
			fixture.input.type = 'email'
			fixture.input.setAttribute('autocomplete', 'email')
			expect(() => readListboxAnatomy(fixture.host)).toThrow(
				expect.objectContaining({
					code: 'LISTBOX_ANATOMY',
					message: 'The listbox input requires autocomplete="off"',
				}),
			)
			fixture.input.removeAttribute('autocomplete')
			expect(() => readListboxAnatomy(fixture.host)).toThrow(
				expect.objectContaining({
					code: 'LISTBOX_ANATOMY',
					message: 'The listbox input requires autocomplete="off"',
				}),
			)
			fixture.input.setAttribute('autocomplete', 'off')
			fixture.listbox.removeAttribute('role')
			expect(() => readListboxAnatomy(fixture.host)).toThrow(
				expect.objectContaining({
					code: 'LISTBOX_ANATOMY',
					message: 'The listbox host requires exactly one [role="listbox"] element',
				}),
			)
			fixture.listbox.setAttribute('role', 'listbox')
			const extra = document.createElement('ul')
			extra.setAttribute('role', 'listbox')
			fixture.frame.append(extra)
			expect(() => readListboxAnatomy(fixture.host)).toThrow(
				expect.objectContaining({
					code: 'LISTBOX_ANATOMY',
					message: 'The listbox host requires exactly one [role="listbox"] element',
				}),
			)
			extra.remove()
			fixture.frame.setAttribute('popover', 'auto')
			expect(() => readListboxAnatomy(fixture.host)).toThrow(
				expect.objectContaining({
					code: 'LISTBOX_ANATOMY',
					message: 'The listbox frame requires popover="manual"',
				}),
			)
			fixture.frame.setAttribute('popover', '')
			expect(() => readListboxAnatomy(fixture.host)).toThrow(
				expect.objectContaining({
					code: 'LISTBOX_ANATOMY',
					message: 'The listbox frame requires popover="manual"',
				}),
			)
			fixture.frame.setAttribute('popover', 'Manual')
			expect(readListboxAnatomy(fixture.host).frame).toBe(fixture.frame)
			fixture.frame.classList.add('input-group')
			expect(() => readListboxAnatomy(fixture.host)).toThrow(
				expect.objectContaining({
					code: 'LISTBOX_ANATOMY',
					message: 'The listbox cannot sit inside an input group',
				}),
			)
			fixture.frame.classList.remove('input-group')
			const row = requireValue(fixture.empty)
			fixture.listbox.append(row)
			expect(() => readListboxAnatomy(fixture.host)).toThrow(
				expect.objectContaining({
					code: 'LISTBOX_ANATOMY',
					message: 'The listbox frame holds at most one empty row, beside the listbox',
				}),
			)
			fixture.frame.append(row, row.cloneNode(true))
			expect(() => readListboxAnatomy(fixture.host)).toThrow(
				expect.objectContaining({
					code: 'LISTBOX_ANATOMY',
					message: 'The listbox frame holds at most one empty row, beside the listbox',
				}),
			)
			fixture.frame.lastElementChild?.remove()
			fixture.frame.removeAttribute('popover')
			fixture.host.append(fixture.listbox)
			expect(() => readListboxAnatomy(fixture.host)).toThrow(
				expect.objectContaining({
					code: 'LISTBOX_ANATOMY',
					message: 'The listbox requires a frame inside its host that does not hold the input',
				}),
			)
			fixture.frame.append(fixture.listbox, fixture.input)
			expect(() => readListboxAnatomy(fixture.host)).toThrow(
				expect.objectContaining({
					code: 'LISTBOX_ANATOMY',
					message: 'The listbox requires a frame inside its host that does not hold the input',
				}),
			)
			// Under `data-vn-caret` the field is a text area, and the host names its mark.
			const area = document.createElement('textarea')
			area.setAttribute('autocomplete', 'off')
			inflow.frame.setAttribute('popover', 'manual')
			inflow.host.setAttribute('data-vn-caret', '@')
			expect(() => browser.readAutocompleteAnatomy(inflow.host)).toThrow(
				expect.objectContaining({ code: 'LISTBOX_ANATOMY' }),
			)
			inflow.host.prepend(area)
			expect(browser.readAutocompleteAnatomy(inflow.host).input).toBe(area)
			area.after(area.cloneNode())
			expect(() => browser.readAutocompleteAnatomy(inflow.host)).toThrow(
				expect.objectContaining({ code: 'LISTBOX_ANATOMY' }),
			)
			area.nextSibling?.remove()
			area.removeAttribute('autocomplete')
			expect(() => browser.readAutocompleteAnatomy(inflow.host)).toThrow(
				expect.objectContaining({ code: 'LISTBOX_ANATOMY' }),
			)
			area.setAttribute('autocomplete', 'off')
			inflow.host.setAttribute('data-vn-caret', ' ')
			expect(() => browser.readAutocompleteAnatomy(inflow.host)).toThrow(
				expect.objectContaining({ code: 'LISTBOX_ANATOMY' }),
			)
		} finally {
			fixture.root.remove()
			inflow.root.remove()
		}
	})

	it('reads the frame of a manual popover in any case and of a listbox in flow', () => {
		const popup = renderListboxFixture()
		const inflow = renderListboxFixture({ popup: false })
		try {
			popup.frame.setAttribute('popover', 'MANUAL')
			expect(readListboxAnatomy(popup.host).frame).toBe(popup.frame)
			expect(readListboxAnatomy(inflow.host).frame.hasAttribute('popover')).toBe(false)
		} finally {
			popup.root.remove()
			inflow.root.remove()
		}
	})

	it('excludes empty parts inside a table in the frame and admits a listbox empty part nested under a wrapper in the frame', () => {
		const root = render(`
			<div id="combo-host">
				<input type="text" autocomplete="off" />
				<div popover="manual">
					<div role="listbox"></div>
					<table><tfoot><tr><td id="table-empty" data-vn-empty>No rows</td></tr></tfoot></table>
					<div class="wrapper"><p id="deep-empty" data-vn-empty>No options</p></div>
				</div>
			</div>
			<div id="caret-host" data-vn-caret="@">
				<textarea autocomplete="off"></textarea>
				<div popover="manual">
					<div role="listbox"></div>
					<table><tfoot><tr><td data-vn-empty>No rows</td></tr></tfoot></table>
					<div class="wrapper"><p id="deep-caret-empty" data-vn-empty>No mention</p></div>
				</div>
			</div>
		`)
		const comboHost = requireValue(root.querySelector<HTMLElement>('#combo-host'))
		const deepEmpty = requireValue(root.querySelector<HTMLElement>('#deep-empty'))
		const caretHost = requireValue(root.querySelector<HTMLElement>('#caret-host'))
		const deepCaretEmpty = requireValue(root.querySelector<HTMLElement>('#deep-caret-empty'))
		try {
			expect(readListboxAnatomy(comboHost).empty).toBe(deepEmpty)
			expect(browser.readAutocompleteAnatomy(caretHost).empty).toBe(deepCaretEmpty)
			deepEmpty.remove()
			deepCaretEmpty.remove()
			expect(readListboxAnatomy(comboHost).empty).toBeUndefined()
			expect(browser.readAutocompleteAnatomy(caretHost).empty).toBeUndefined()
		} finally {
			root.remove()
		}
	})

	it('describes a filter count as blank, none, one, or many', () => {
		expect(describeListboxCount(16, '')).toBe('')
		expect(describeListboxCount(16, '   ')).toBe('')
		expect(describeListboxCount(0, 'zz')).toBe('No results')
		expect(describeListboxCount(1, 'gda')).toBe('1 result')
		expect(describeListboxCount(3, 'g')).toBe('3 results')
	})
	it('describes tag labels, accepted changes, and refusals without markup', () => {
		expect(describeTaggerNotice({ reason: 'label', label: '<Desk>', count: 1 })).toBe(
			'Remove <Desk>',
		)
		expect(describeTaggerNotice({ reason: 'add', label: 'Desk', count: 1 })).toBe('Added Desk.')
		expect(describeTaggerNotice({ reason: 'remove', label: 'Desk', count: 0 })).toBe(
			'Removed Desk.',
		)
		expect(describeTaggerNotice({ reason: 'duplicate', label: 'Desk', count: 1 })).toBe(
			'Desk is already added.',
		)
		expect(describeTaggerNotice({ reason: 'limit', label: 'Desk', count: 0, limit: 0 })).toBe(
			'A maximum of 0 tags is allowed.',
		)
		expect(describeTaggerNotice({ reason: 'unlisted', label: 'Docked', count: 1 })).toBe(
			'Docked is not in the list.',
		)
		expect(describeTaggerNotice({ reason: 'reset', count: 1 })).toBe('Tags reset.')
		expect(describeTaggerNotice({ reason: 'suggestions', query: 'desk', count: 2 })).toBe(
			'2 results',
		)
	})
})

describe('immutable DOM walks', () => {
	it('`findSibling` continues beyond a detached root moved into the sibling chain', () => {
		const root = build('div')
		const container = build('div')
		const first = build('span')
		const middle = build('span')
		const tail = build('span')
		root.append(first, middle)
		container.append(tail)
		const inspected = createRecorder<readonly [Element]>()
		expect(
			browser.findSibling(first, 'nextElementSibling', (candidate) => {
				inspected.handler(candidate)
				if (candidate === middle) container.append(middle, root, tail)
				return candidate === tail
			}),
		).toBe(tail)
		expect(inspected.calls).toEqual([[first], [middle], [root], [tail]])
	})
	it('`findSibling` follows previous siblings beyond a moved detached root', () => {
		const root = build('div')
		const container = build('div')
		const first = build('span')
		const middle = build('span')
		const tail = build('span')
		root.append(middle, first)
		container.append(tail)
		const inspected = createRecorder<readonly [Element]>()
		expect(
			browser.findSibling(first, 'previousElementSibling', (candidate) => {
				inspected.handler(candidate)
				if (candidate === middle) container.append(tail, root, middle)
				return candidate === tail
			}),
		).toBe(tail)
		expect(inspected.calls).toEqual([[first], [middle], [root], [tail]])
	})
	it('`findSibling` revisits a candidate when a predicate moves its rejected sibling before it', () => {
		const root = build('div')
		const first = build('span')
		const middle = build('span')
		const tail = build('span')
		root.append(first, middle, tail)
		const inspected = createRecorder<readonly [Element]>()
		expect(
			browser.findSibling(first, 'nextElementSibling', (candidate) => {
				inspected.handler(candidate)
				if (candidate === middle) root.insertBefore(middle, first)
				return candidate === tail
			}),
		).toBe(tail)
		expect(inspected.calls).toEqual([[first], [middle], [first], [tail]])
	})
	it('`findSibling` follows reparented candidates past the original parent without repeated predicates', () => {
		const container = build('div')
		const root = build('div')
		const first = build('span')
		const middle = build('span')
		const tail = build('span')
		container.append(root, tail)
		root.append(first, middle)
		const inspected = createRecorder<readonly [Element]>()
		expect(
			browser.findSibling(first, 'nextElementSibling', (candidate) => {
				inspected.handler(candidate)
				if (candidate === middle) container.append(middle, root, tail)
				return candidate === tail
			}),
		).toBe(tail)
		expect(inspected.calls).toEqual([[first], [middle], [root], [tail]])
	})
	it('`findSibling` reads native relations when the start shadows parentNode', () => {
		const root = build('div')
		const first = build('span')
		const last = build('span')
		root.append(first, last)
		Object.defineProperty(first, 'parentNode', { value: null })
		expect(browser.findSibling(first, 'nextElementSibling', (element) => element === last)).toBe(
			last,
		)
	})
	it('reads native roots and documents despite own overrides during DOM walks', () => {
		const root = build('div')
		const first = build('span')
		const last = build('span')
		root.append(first, last)
		Object.defineProperties(first, {
			ownerDocument: { value: null },
			getRootNode: { value: null },
		})
		expect(browser.collectAncestors(first, undefined)).toEqual([first, root])
		expect(browser.findSibling(first, 'nextElementSibling', (element) => element === last)).toBe(
			last,
		)
	})
	it('`findSibling` returns the first accepted sibling in either direction and stops at the edge', () => {
		const root = render(
			'<button id="first"></button><span></span><button id="last"></button><button id="farther"></button>',
		)
		const first = requireValue(root.querySelector('#first'))
		const last = requireValue(root.querySelector('#last'))
		const inspected = createRecorder<readonly [Element]>()
		expect(
			browser.findSibling(first.nextElementSibling, 'nextElementSibling', (element) => {
				inspected.handler(element)
				return element.matches('button')
			}),
		).toBe(last)
		expect(inspected.calls).toEqual([[first.nextElementSibling], [last]])
		expect(
			browser.findSibling(last.previousElementSibling, 'previousElementSibling', (element) =>
				element.matches('button'),
			),
		).toBe(first)
		expect(browser.findSibling(null, 'nextElementSibling', () => true)).toBeUndefined()
		expect(browser.findSibling(first, 'nextElementSibling', () => false)).toBeUndefined()
	})
	it('`findSibling` completes a 20000-sibling search in either direction like a short chain', () => {
		const root = build('div')
		const siblings = Array.from({ length: 20000 }, () => build('span'))
		root.append(...siblings)
		const first = requireValue(siblings[0])
		const last = requireValue(siblings.at(-1))
		first.textContent = 'First'
		last.textContent = 'Last'
		const short = render('<span>First</span><span></span><span>Last</span>')
		short.remove()
		expect(browser.findSibling(first, 'nextElementSibling', (element) => element === last)).toBe(
			last,
		)
		expect(
			browser.findSibling(first, 'nextElementSibling', (element) => element.textContent === 'Last')
				?.textContent,
		).toBe(
			browser.findSibling(
				short.firstElementChild,
				'nextElementSibling',
				(element) => element.textContent === 'Last',
			)?.textContent,
		)
		expect(
			browser.findSibling(last, 'previousElementSibling', (element) => element === first),
		).toBe(first)
		expect(
			browser.findSibling(
				last,
				'previousElementSibling',
				(element) => element.textContent === 'First',
			)?.textContent,
		).toBe(
			browser.findSibling(
				short.lastElementChild,
				'previousElementSibling',
				(element) => element.textContent === 'First',
			)?.textContent,
		)
	})
	it('`findSibling` tests a parentless start exactly once', () => {
		const element = build('button')
		const inspected = createRecorder<readonly [Element]>()
		expect(
			browser.findSibling(element, 'nextElementSibling', (candidate) => {
				inspected.handler(candidate)
				return true
			}),
		).toBe(element)
		expect(inspected.calls).toEqual([[element]])
		inspected.clear()
		expect(
			browser.findSibling(element, 'previousElementSibling', (candidate) => {
				inspected.handler(candidate)
				return false
			}),
		).toBeUndefined()
		expect(inspected.calls).toEqual([[element]])
	})
	it('`findSibling` keeps fragment candidates nearest-first and stops after a match', () => {
		const root = document.createDocumentFragment()
		const first = build('span')
		const middle = build('span')
		const last = build('span')
		root.append(first, middle, last)
		const inspected = createRecorder<readonly [Element]>()
		expect(
			browser.findSibling(first, 'nextElementSibling', (candidate) => {
				inspected.handler(candidate)
				return candidate === middle
			}),
		).toBe(middle)
		expect(inspected.calls).toEqual([[first], [middle]])
		inspected.clear()
		expect(
			browser.findSibling(last, 'previousElementSibling', (candidate) => {
				inspected.handler(candidate)
				return candidate === middle
			}),
		).toBe(middle)
		expect(inspected.calls).toEqual([[last], [middle]])
	})
	it('`findSibling` stops when a rejected live candidate removes itself', () => {
		const root = document.createDocumentFragment()
		const first = build('span')
		const middle = build('span')
		const last = build('span')
		root.append(first, middle, last)
		const inspected = createRecorder<readonly [Element]>()
		expect(
			browser.findSibling(first, 'nextElementSibling', (candidate) => {
				inspected.handler(candidate)
				if (candidate === middle) candidate.remove()
				return candidate === last
			}),
		).toBeUndefined()
		expect(inspected.calls).toEqual([[first], [middle]])
		root.insertBefore(middle, last)
		inspected.clear()
		expect(
			browser.findSibling(last, 'previousElementSibling', (candidate) => {
				inspected.handler(candidate)
				if (candidate === middle) candidate.remove()
				return candidate === first
			}),
		).toBeUndefined()
		expect(inspected.calls).toEqual([[last], [middle]])
	})
	it('rejects transition listener setup failures through the returned Promise', async () => {
		const signal = new AbortController().signal
		const error = new TypeError('listener setup')
		Object.defineProperty(signal, 'addEventListener', {
			get() {
				throw error
			},
		})
		const result = attempt(() => awaitTransition(build('div'), true, signal))
		expect(result.success).toBe(true)
		if (!result.success) throw result.error
		await expect(result.value).rejects.toBe(error)
	})
	it('collects Scrollspy ancestor lists before activating their preceding links', () => {
		const root = render(
			'<nav id="navigation"><a id="outer" class="nav-link">Outer</a><div class="nav"><a id="preceding" class="nav-link">Parent</a><div id="nested" class="nav"><a id="selected" href="#section">Section</a></div></div></nav><div id="scroller" style="height:100px;overflow:auto"><section id="section" style="height:200px">Section</section></div>',
		)
		const navigation = requireValue(root.querySelector<HTMLElement>('#navigation'))
		const nested = requireValue(root.querySelector('#nested'))
		const preceding = requireValue(root.querySelector('#preceding'))
		const outer = requireValue(root.querySelector('#outer'))
		const selected = requireValue(root.querySelector('#selected'))
		const scroller = requireValue(root.querySelector<HTMLElement>('#scroller'))
		const plugin = browser.createBootstrapScrollspyPlugin()
		const registry = new VeneerRegistry(document)
		const events = createRecorder<readonly [Event]>()
		scroller.addEventListener('activate.bs.scrollspy', events.handler)
		const classes = preceding.classList
		Object.defineProperty(preceding, 'classList', {
			get() {
				root.append(nested)
				return classes
			},
		})
		try {
			const component = new browser.BootstrapScrollspy(scroller, registry.context(plugin), {
				target: navigation,
				edges: true,
			})
			expect(component.current).toBe(selected)
			expect(classes.contains('active')).toBe(true)
			expect(selected.classList.contains('active')).toBe(true)
			expect(outer.classList.contains('active')).toBe(true)
			expect(nested.parentElement).toBe(root)
			expect(events.count).toBe(1)
		} finally {
			registry.component(plugin, scroller)?.dispose()
			root.remove()
		}
	})
	it('`collectCommandButtons` lists the pressable buttons one command binds to a host, in each document asked for', () => {
		const root = render(
			'<section id="berth"></section><button id="plain" commandfor="berth" command="--wake"></button><button id="named" role="button" commandfor="berth" command="--wake"></button><button role="option" commandfor="berth" command="--wake"></button><button commandfor="berth" command="--popout"></button><button commandfor="yard" command="--wake"></button><button command="--wake"></button><a href="#berth" commandfor="berth" command="--wake"></a>',
		)
		const host = requireValue(root.querySelector('section'))
		const other = document.implementation.createHTMLDocument()
		try {
			expect(browser.collectCommandButtons(host, '--wake').map(({ id }) => id)).toEqual([
				'plain',
				'named',
			])
			expect(browser.collectCommandButtons(host, '--wake', [other])).toEqual([])
			expect(browser.collectCommandButtons(host, '--wake', [other, document])).toHaveLength(2)
			expect(browser.collectCommandButtons(host, '"], [command="--wake')).toEqual([])
		} finally {
			root.remove()
		}
	})
	it('`projectPressed` reads the state at each button, holds the authored values, and stops where its signal aborts', () => {
		const root = render(
			'<button aria-pressed="mixed">Crane</button><button class="btn">Ramp</button><button>Gate</button>',
		)
		const buttons = [...root.querySelectorAll('button')]
		const authored = root.innerHTML
		const hold = new browser.VeneerHold()
		const lifetime = new AbortController()
		const reads = createRecorder<readonly []>()
		try {
			browser.projectPressed(
				buttons,
				hold,
				() => root.children[0]?.ariaPressed !== 'true',
				lifetime.signal,
			)
			expect(buttons.map(({ ariaPressed, className }) => [ariaPressed, className])).toEqual([
				['true', 'active'],
				['false', 'btn'],
				['false', ''],
			])
			browser.projectPressed(
				buttons,
				hold,
				() => {
					reads.handler()
					if (reads.count === 3) lifetime.abort()
					return true
				},
				lifetime.signal,
			)
			expect(buttons.map(({ ariaPressed, className }) => [ariaPressed, className])).toEqual([
				['true', 'active'],
				['false', 'btn active'],
				['false', ''],
			])
			hold.release()
			expect(root.innerHTML).toBe(authored)
		} finally {
			hold.release()
			root.remove()
		}
	})
	it('`collectAncestors` keeps nearest-first order and excludes its boundary', () => {
		const root = render('<section><nav><button></button></nav></section>')
		root.remove()
		const button = requireValue(root.querySelector('button'))
		const nav = requireValue(root.querySelector('nav'))
		const section = requireValue(root.querySelector('section'))
		expect(browser.collectAncestors(button.parentElement, root)).toEqual([nav, section])
		expect(browser.collectAncestors(button, nav)).toEqual([button])
		expect(browser.collectAncestors(button, button)).toEqual([])
		expect(browser.collectAncestors(null)).toEqual([])
		expect(browser.collectAncestors(button)).toEqual([button, nav, section, root])
	})
	it('ignores own overrides of sibling and parent element properties during DOM walks', () => {
		const root = build('div')
		const first = build('span')
		const last = build('span')
		root.append(first, last)
		Object.defineProperties(first, {
			nextElementSibling: {
				get() {
					throw new TypeError('own nextElementSibling')
				},
			},
			parentElement: {
				get() {
					throw new TypeError('own parentElement')
				},
			},
		})
		Object.defineProperty(last, 'previousElementSibling', {
			get() {
				throw new TypeError('own previousElementSibling')
			},
		})
		expect(browser.findSibling(first, 'nextElementSibling', (element) => element === last)).toBe(
			last,
		)
		expect(
			browser.findSibling(last, 'previousElementSibling', (element) => element === first),
		).toBe(first)
		expect(browser.collectAncestors(first)).toEqual([first, root])
	})
	it('`collectAncestors` includes native SVG ancestors between HTML elements', () => {
		const root = build('div')
		const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
		const frame = document.createElementNS('http://www.w3.org/2000/svg', 'foreignObject')
		const element = build('div')
		root.append(svg)
		svg.append(frame)
		frame.append(element)
		expect(browser.collectAncestors(element)).toEqual([element, frame, svg, root])
		expect(browser.collectAncestors(element, root)).toEqual([element, frame, svg])
		expect(browser.collectAncestors(frame, undefined)).toEqual([frame, svg, root])
	})
	it('`collectAncestors` completes a 20000-deep chain with the same order as a short chain', () => {
		const ancestors = Array.from({ length: 20000 }, () => build('div'))
		// Every insertion walks its ancestors, so blocks of 100 build first and then join.
		for (const [index, element] of [...ancestors.entries()].toSorted(
			([left], [right]) => Number(left % 100 === 0) - Number(right % 100 === 0),
		))
			ancestors[index - 1]?.append(element)
		const first = requireValue(ancestors[0])
		const last = requireValue(ancestors.at(-1))
		const short = render('<section><nav><button></button></nav></section>')
		short.remove()
		const button = requireValue(short.querySelector('button'))
		const nav = requireValue(short.querySelector('nav'))
		const section = requireValue(short.querySelector('section'))
		expect(browser.collectAncestors(button, short)).toEqual([button, nav, section])
		expect(browser.collectAncestors(last)).toEqual(ancestors.toReversed())
		expect(browser.collectAncestors(last, first)).toEqual(ancestors.slice(1).toReversed())
		expect(browser.collectAncestors(last, last)).toEqual([])
	})
	it('`hasButtonText` owns its cursor regardless of an outside walker', () => {
		const root = render(
			'<p>Outside text</p><button id="icon"><span></span></button><button id="label">Copy</button>',
		)
		try {
			const icon = requireValue(root.querySelector('#icon'))
			const label = requireValue(root.querySelector('#label'))
			const outside = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
			const exhausted = document.createTreeWalker(label, NodeFilter.SHOW_TEXT)
			expect(exhausted.nextNode()?.textContent).toBe('Copy')
			expect(exhausted.nextNode()).toBeNull()
			expect(Reflect.apply(browser.hasButtonText, undefined, [icon, outside])).toBe(false)
			expect(Reflect.apply(browser.hasButtonText, undefined, [label, exhausted])).toBe(true)
		} finally {
			root.remove()
		}
	})
	it('`hasButtonText` skips hidden and blank text and checks connected rendering', () => {
		const root = render(
			'<button id="hidden"><span hidden>Hidden</span><span class="visually-hidden">Name</span> </button><button id="visible"><span hidden>Hidden</span><strong>Visible</strong></button><button id="rendered"><span style="display:none">Hidden</span></button><button id="blank"></button>',
		)
		root.remove()
		try {
			expect(browser.hasButtonText(requireValue(root.querySelector('#hidden')))).toBe(false)
			expect(browser.hasButtonText(requireValue(root.querySelector('#visible')))).toBe(true)
			expect(browser.hasButtonText(requireValue(root.querySelector('#blank')))).toBe(false)
			const rendered = requireValue(root.querySelector('#rendered'))
			expect(browser.hasButtonText(rendered)).toBe(true)
			document.body.append(root)
			expect(browser.hasButtonText(rendered)).toBe(false)
			expect(browser.hasButtonText(requireValue(root.querySelector('#visible')))).toBe(true)
		} finally {
			root.remove()
		}
	})
})

describe('structural tree pointer slots', () => {
	it.each(TREE_SLOT_CASES)(
		'finds the pointer slot for the case: $name',
		({ source, hidden, point, slot }) => {
			const shut = new Set<number>(hidden)
			const rows = TREE_SLOT_ROWS.map((row, at) =>
				shut.has(at) ? { ...row, box: undefined } : row,
			)
			expect(computeTreeSlot({ rows, source, point })).toStrictEqual(slot)
		},
	)

	it('drops a leaf with no children before or after the whole branch and never inside it', () => {
		// Archive grabbed; every pointer over the Install leaf drops beside it, under Guides.
		const parents = Array.from({ length: 40 }, (_, y) =>
			computeTreeSlot({ rows: TREE_SLOT_ROWS, source: 5, point: { x: 10, y: 80 + y } }),
		).map((slot) => slot?.parent)
		expect(new Set(parents)).toStrictEqual(new Set([0]))
	})
})

describe('structural tree resolver', () => {
	const outline = TREE_OUTLINE
	it.each(TREE_MOVE_CASES)(
		'resolves the tree move for the case: $name',
		({ rows, node, target, depth, expected }) => {
			const result = computeTreeMove(rows, node, target, depth)
			expect(
				result.success
					? result.value.rows.map((row) => `${row.node}(${row.level})`).join(', ')
					: `refused:${result.error}`,
			).toBe(expected)
		},
	)

	it('reads whole-branch membership, collapsed descendants included', () => {
		const levels = [
			{ node: 'A', level: 1 },
			{ node: 'B', level: 2 },
			{ node: 'C', level: 3 },
			{ node: 'D', level: 2 },
			{ node: 'E', level: 1 },
		]
		expect({
			leaf: outline.slice(2, computeTreeBranchEnd(outline, 2)).map((row) => row.node),
			branch: outline.slice(0, computeTreeBranchEnd(outline, 0)).map((row) => row.node),
			last: outline.slice(5, computeTreeBranchEnd(outline, 5)).map((row) => row.node),
			deep: levels.slice(0, computeTreeBranchEnd(levels, 0)).map((row) => row.node),
			absent: computeTreeBranchEnd(outline, 9),
		}).toStrictEqual({
			leaf: ['Install'],
			branch: ['Guides', 'Setup', 'Install'],
			last: ['Archive'],
			deep: ['A', 'B', 'C', 'D'],
			absent: 6,
		})
	})

	it('reports the members, placements, shift, and direct-sibling ranks of each worked case', () => {
		const worked: ReadonlyArray<readonly [string, VeneerTreeCommand]> = [
			['Guides', 'next'],
			['Archive', 'indent'],
			['Events', 'outdent'],
		]
		const read = worked.map(([node, command]) => {
			const result = computeTreeMove(outline, node, command)
			return result.success ? { ...result.value, rows: undefined } : result.error
		})
		expect(read).toEqual([
			{
				rows: undefined,
				members: ['Guides', 'Setup', 'Install'],
				source: { parent: undefined, before: 'Reference' },
				target: { parent: undefined, before: 'Archive' },
				delta: 0,
				from: 0,
				to: 2,
				position: 2,
				total: 3,
			},
			{
				rows: undefined,
				members: ['Archive'],
				source: { parent: undefined, before: undefined },
				target: { parent: 'Reference', before: undefined },
				delta: 1,
				from: 5,
				to: 5,
				position: 2,
				total: 2,
			},
			{
				rows: undefined,
				members: ['Events'],
				source: { parent: 'Reference', before: undefined },
				target: { parent: undefined, before: 'Archive' },
				delta: -1,
				from: 4,
				to: 4,
				position: 3,
				total: 4,
			},
		])
	})

	it('resolves each step to the placement the rows imply', () => {
		expect(
			TREE_STEP_CASES.map(([node, command]) => {
				const result = computeTreeStep(outline, node, command)
				return result.success ? result.value : result.error
			}),
		).toEqual(TREE_STEP_CASES.map(([, , expected]) => expected))
	})

	it('describes the output and each move in English with direct-sibling counts', () => {
		expect([
			describeTreeMove(),
			describeTreeMove({
				label: 'Archive',
				parent: 'Reference',
				position: 2,
				total: 2,
				descendants: 0,
			}),
			describeTreeMove({ label: 'Guides', parent: '', position: 2, total: 3, descendants: 1 }),
			describeTreeMove({ label: 'Guides', parent: '', position: 2, total: 3, descendants: 2 }),
		]).toStrictEqual([
			'Move status',
			'Moved Archive into Reference, position 2 of 2',
			'Moved Guides to the top level, position 2 of 3, with 1 nested item',
			'Moved Guides to the top level, position 2 of 3, with 2 nested items',
		])
	})
})

describe('placeNode', () => {
	it('keeps focus on a node the platform moves with its state', () => {
		const root = render('<p>Notes</p><button type="button">Save</button>')
		const button = requireValue(root.querySelector('button'))
		try {
			button.focus()
			expect(placeNode(root, button, root.firstElementChild)).toBe(true)
			expect([root.firstElementChild, document.activeElement]).toStrictEqual([button, button])
		} finally {
			root.remove()
		}
	})

	it('inserts a node the platform refuses to move, unless admits withholds the insertion', () => {
		const root = render('<p>Notes</p>')
		const placed = document.createElement('span')
		const withheld = document.createElement('em')
		const admits = createRecorder<readonly []>()
		try {
			// Control: the platform refuses a state-preserving move of a detached node.
			expect(() => root.moveBefore(document.createElement('i'), null)).toThrow(DOMException)
			expect(placeNode(root, placed, null)).toBe(true)
			expect(
				placeNode(root, withheld, null, () => {
					admits.handler()
					return false
				}),
			).toBe(false)
			expect([placed.parentNode, withheld.parentNode, admits.count]).toStrictEqual([root, null, 1])
		} finally {
			root.remove()
		}
	})

	it('rethrows the insertion failure when the reference is not a child', () => {
		const root = render('<p>Notes</p><button type="button">Save</button>')
		const button = requireValue(root.querySelector('button'))
		try {
			expect(() => placeNode(root, button, document.body)).toThrow(
				expect.objectContaining({ name: 'NotFoundError' }),
			)
		} finally {
			root.remove()
		}
	})
})

describe('floater helpers', () => {
	it('recognizes the nine grid places, valid points, and spot equality', () => {
		for (const place of [
			'top-start',
			'top',
			'top-end',
			'start',
			'center',
			'end',
			'bottom-start',
			'bottom',
			'bottom-end',
		])
			expect(isFloaterPlace(place)).toBe(true)
		for (const bad of ['', 'left', 'top-left', 0, null, undefined])
			expect(isFloaterPlace(bad)).toBe(false)
		expect(isFloaterPoint({ inline: 0, block: 1 })).toBe(true)
		expect(isFloaterPoint({ inline: 0.25, block: 0.75 })).toBe(true)
		for (const bad of [
			{ inline: -0.01, block: 0.5 },
			{ inline: 0.5, block: 1.01 },
			{ inline: NaN, block: 0.5 },
			{ inline: Infinity, block: 0.5 },
			{ inline: 0.5 },
			{ inline: 0.5, block: 0.5, extra: 1 },
			null,
			'bottom-end',
		])
			expect(isFloaterPoint(bad)).toBe(false)
		expect(resolveFloaterPoint('top-end')).toStrictEqual({ inline: 1, block: 0 })
		expect(Object.is(resolveFloaterPoint({ inline: -0, block: -0 }).inline, 0)).toBe(true)
		expect(matchesFloaterSpot('bottom-end', 'bottom-end')).toBe(true)
		expect(matchesFloaterSpot('bottom-end', 'top-end')).toBe(false)
		expect(matchesFloaterSpot({ inline: 0.5, block: 0.5 }, { inline: 0.5, block: 0.5 })).toBe(true)
		expect(matchesFloaterSpot('center', { inline: 0.5, block: 0.5 })).toBe(false)
	})

	it('merges layered floater options while keeping single-layer conflicts for validation', () => {
		expect(
			resolveFloaterOptions(
				{ place: 'top-start', step: 5 },
				{ free: true, point: { inline: 0.2, block: 0.8 } },
			),
		).toStrictEqual({ step: 5, free: true, point: { inline: 0.2, block: 0.8 } })
		expect(
			resolveFloaterOptions(
				{ free: true, point: { inline: 0.2, block: 0.8 } },
				{ place: 'bottom-end' },
			),
		).toStrictEqual({ free: true, place: 'bottom-end' })
		expect(
			resolveFloaterOptions(
				{ place: 'top-start', point: { inline: 0.2, block: 0.8 } },
				{ step: 10 },
			),
		).toStrictEqual({ place: 'top-start', point: { inline: 0.2, block: 0.8 }, step: 10 })
	})

	it('reads floater anatomy, markup, and free room geometry', () => {
		const valid = renderFloaterFixture({
			place: 'top-end',
			places: ['top-start', 'top-end', 'bottom-end'],
			free: true,
			step: 10,
		})
		try {
			const anatomy = readFloaterAnatomy(valid.host)
			expect(anatomy.grip).toBe(valid.grip)
			expect(anatomy.toolbar).toBe(valid.toolbar)
			expect(readFloaterMarkup(valid.host)).toStrictEqual({
				place: 'top-end',
				places: ['top-start', 'top-end', 'bottom-end'],
				free: true,
				step: 10,
			})
			valid.host.setAttribute('data-vn-captured', '')
			const ltr = readFloaterGeometry(valid.host)
			expect(ltr.inline).toBeGreaterThan(80)
			expect(ltr.block).toBeGreaterThan(150)
			expect(ltr.sign).toBe(1)
			expect(valid.host.hasAttribute('data-vn-inline')).toBe(false)
			expect(valid.host.hasAttribute('data-vn-block')).toBe(false)
			valid.box.dir = 'rtl'
			const rtl = readFloaterGeometry(valid.host)
			expect(rtl.sign).toBe(-1)
		} finally {
			valid.cleanup()
		}
		const badMarkup = renderFloaterFixture({ sheet: false })
		try {
			badMarkup.host.setAttribute('data-vn-place', 'nowhere')
			expect(() => readFloaterMarkup(badMarkup.host)).toThrow(
				expect.objectContaining({ code: 'FLOATER_OPTIONS' }),
			)
			badMarkup.host.removeAttribute('data-vn-place')
			badMarkup.host.setAttribute('data-vn-places', '  ')
			expect(() => readFloaterMarkup(badMarkup.host)).toThrow(
				expect.objectContaining({ code: 'FLOATER_OPTIONS' }),
			)
			badMarkup.host.removeAttribute('data-vn-places')
			badMarkup.host.setAttribute('data-vn-inline', '0.5')
			expect(Number.isNaN(readFloaterMarkup(badMarkup.host).point?.block)).toBe(true)
		} finally {
			badMarkup.cleanup()
		}
	})

	it.each([
		{ title: 'no trace', sign: 1, traces: [], time: 100, inline: 0.5, block: 0 },
		{
			title: 'a rest before the release',
			sign: 1,
			traces: [
				[0, 0],
				[20, -30],
			],
			time: 200,
			inline: 0.35,
			block: 0,
		},
		{
			title: 'a move to the left',
			sign: 1,
			traces: [
				[0, 0],
				[20, -30],
			],
			time: 30,
			inline: 0.2,
			block: 0,
		},
		{
			title: 'a move to the right',
			sign: 1,
			traces: [
				[0, 0],
				[20, 30],
			],
			time: 30,
			inline: 0.8,
			block: 0,
		},
		{
			title: 'a move to the left in RTL',
			sign: -1,
			traces: [
				[0, 0],
				[20, -30],
			],
			time: 30,
			inline: 0.8,
			block: 0,
		},
		{
			title: 'a fast move held to the limit',
			sign: 1,
			traces: [
				[0, 0],
				[20, -56],
			],
			time: 30,
			inline: 0.02,
			block: 0,
		},
		{
			title: 'a move past the edge',
			sign: 1,
			traces: [
				[0, 0],
				[20, 400],
			],
			time: 30,
			inline: 1,
			block: 0,
		},
		{
			title: 'only the last moment of a longer move',
			sign: 1,
			traces: [
				[0, 0],
				[90, 20],
				[110, 20],
			],
			time: 140,
			inline: 0.6,
			block: 0,
		},
	] as const)('measures a floater release with $title', ({ sign, traces, time, inline, block }) => {
		const point = computeFloaterRelease(
			{
				pointer: 1,
				x: 300,
				y: 40,
				origin: 'top',
				start: { inline: 0.5, block: 0 },
				current: { inline: 0.5, block: 0 },
				moved: true,
				geometry: { inline: 200, block: 0, sign },
				traces: traces.map(([at, travel]) => ({ time: at, x: 300 + travel, y: 40 })),
			},
			time,
		)
		expect(point.inline).toBeCloseTo(inline, 6)
		expect(point.block).toBe(block)
	})

	it('resolves nearest snap places, press order, and directional steps in LTR and RTL', () => {
		expect(
			computeFloaterNearest({ inline: 0.9, block: 0.1 }, ['top-start', 'top-end', 'bottom-end']),
		).toBe('top-end')
		expect(computeFloaterNearest({ inline: 0.5, block: 0 }, ['top-end', 'top-start'])).toBe(
			'top-end',
		)
		expect(() => computeFloaterNearest({ inline: 0.5, block: 0.5 }, [])).toThrow(
			expect.objectContaining({ code: 'FLOATER_OPTIONS' }),
		)
		expect(computeFloaterPress('top-start', ['top-start', 'top-end', 'bottom-end'])).toBe('top-end')
		expect(computeFloaterPress('bottom-end', ['top-start', 'top-end', 'bottom-end'])).toBe(
			'top-start',
		)
		expect(computeFloaterPress('center', ['top-start', 'bottom-end'])).toBe('top-start')
		expect(computeFloaterPress({ inline: 0.3, block: 0.4 }, ['top-start', 'bottom-end'])).toBe(
			'top-start',
		)
		expect(computeFloaterPress('bottom-end', ['bottom-end'])).toBeUndefined()
		expect(
			computeFloaterStep('bottom-start', 'ArrowRight', {
				places: ['top-start', 'top-end', 'bottom-end', 'bottom-start'],
				free: false,
				step: 5,
				rtl: false,
			}),
		).toBe('bottom-end')
		expect(
			computeFloaterStep('bottom-start', 'ArrowLeft', {
				places: ['top-start', 'top-end', 'bottom-end', 'bottom-start'],
				free: false,
				step: 5,
				rtl: true,
			}),
		).toBe('bottom-end')
		expect(
			computeFloaterStep('top-end', 'ArrowUp', {
				places: ['top-start', 'top-end', 'bottom-end'],
				free: false,
				step: 5,
				rtl: false,
			}),
		).toBeUndefined()
		expect(
			computeFloaterStep({ inline: 0.5, block: 0.5 }, 'ArrowRight', {
				places: ['bottom-end'],
				free: true,
				step: 10,
				rtl: false,
			}),
		).toStrictEqual({ inline: 0.6, block: 0.5 })
		expect(
			computeFloaterStep({ inline: 0.5, block: 0.5 }, 'ArrowRight', {
				places: ['bottom-end'],
				free: true,
				step: 10,
				rtl: true,
			}),
		).toStrictEqual({ inline: 0.4, block: 0.5 })
		expect(
			computeFloaterStep({ inline: 1, block: 0.5 }, 'ArrowRight', {
				places: ['bottom-end'],
				free: true,
				step: 10,
				rtl: false,
			}),
		).toBeUndefined()
	})
})

describe('interval helpers', () => {
	it('reads valid two-range anatomy and markup leaves and settles values along either anchor', () => {
		const { root, host, low, high } = renderIntervalFixture({
			min: 40,
			max: 100,
			step: '5',
			low: 50,
			high: 80,
			gap: 10,
		})
		try {
			expect(readIntervalAnatomy(host)).toStrictEqual({
				low,
				high,
				min: 40,
				max: 100,
				step: 5,
			})
			expect(readIntervalMarkup(host)).toStrictEqual({ gap: 10 })
			host.removeAttribute('data-vn-gap')
			expect(readIntervalMarkup(host)).toStrictEqual({})
			host.setAttribute('data-vn-gap', '+10')
			expect(Number.isNaN(readIntervalMarkup(host).gap)).toBe(true)
			expect(computeIntervalValues(80, 60, { min: 40, max: 100, step: 5 }, 10)).toStrictEqual([
				50, 60,
			])
			expect(computeIntervalValues(40, 45, { min: 40, max: 100, step: 5 }, 10)).toStrictEqual([
				40, 50,
			])
			expect(
				computeIntervalValues(50, 45, { min: 40, max: 100, step: 5 }, 10, 'low'),
			).toStrictEqual([50, 60])
			expect(computeIntervalValues(0.6, 0.7, { min: 0, max: 1, step: 0.1 }, 0.2)).toStrictEqual([
				0.5, 0.7,
			])
			expect(computeIntervalValues(8, 7.5, { min: 0, max: 10, step: 'any' }, 1.25)).toStrictEqual([
				6.25, 7.5,
			])
		} finally {
			root.remove()
		}
	})

	// Proves interval-16 and interval-17.
	it('preserves thirteen-digit step values and zero-crossing decimal steps without rounding drift', () => {
		expect(
			computeIntervalValues(
				1735689612345,
				1735689622345,
				{ min: 1735689612345, max: 1735689622345, step: 1000 },
				0,
			),
		).toStrictEqual([1735689612345, 1735689622345])
		expect(
			computeIntervalValues(
				1735689612346,
				1735689612355,
				{ min: 1735689612345, max: 1735689622345, step: 1 },
				0,
			),
		).toStrictEqual([1735689612346, 1735689612355])
		expect(computeIntervalValues(0.1, 10, { min: -100, max: 100, step: 0.1 }, 0)).toStrictEqual([
			0.1, 10,
		])
		expect(computeIntervalValues(0.6, 0.7, { min: 0, max: 1, step: 0.1 }, 0.2)).toStrictEqual([
			0.5, 0.7,
		])
		// Confirms both app/browser interval scales (Prices: 0..25 by 0.5; Fields: 40..100 by 1) hold exact values.
		expect(computeIntervalValues(3.5, 18.5, { min: 0, max: 25, step: 0.5 }, 0)).toStrictEqual([
			3.5, 18.5,
		])
		expect(computeIntervalValues(55, 85, { min: 40, max: 100, step: 1 }, 5)).toStrictEqual([55, 85])
	})

	it.each([
		{ value: 0, count: 0 },
		{ value: -0, count: 0 },
		{ value: 40, count: 0 },
		{ value: 0.125, count: 3 },
		{ value: -0.5, count: 1 },
		{ value: 1000000000000.125, count: 3 },
		{ value: 3e-16, count: 16 },
		{ value: 1.5e-7, count: 8 },
		{ value: 1e21, count: 0 },
		{ value: 1.25e21, count: 0 },
		{ value: Number.MIN_VALUE, count: 324 },
		{ value: Number.MAX_VALUE, count: 0 },
	])('counts $count decimal places in the canonical text of $value', ({ value, count }) => {
		expect(countDecimals(value)).toBe(count)
	})

	it('rounds a sum to a count of decimal places and keeps it as given past a hundred', () => {
		expect(roundDecimals(0.1 + 0.2, 1)).toBe(0.3)
		expect(roundDecimals(1000000000000.125, 3)).toBe(1000000000000.125)
		expect(roundDecimals(12.5, 0)).toBe(13)
		expect(roundDecimals(1e-100, 100)).toBe(1e-100)
		expect(roundDecimals(2e-102, 102)).toBe(2e-102)
	})

	// Proves interval-18, interval-19, and interval-20.
	it.each([
		{
			name: 'positive thirteen-digit decimal step',
			low: 1000000000000.125,
			high: 1000000000000.375,
			scale: { min: 1000000000000, max: 1000000000010, step: 0.125 },
			gap: 0,
			anchor: 'high' as const,
			expected: [1000000000000.125, 1000000000000.375],
		},
		{
			name: 'negative thirteen-digit decimal step',
			low: -1000000000000.375,
			high: -1000000000000.125,
			scale: { min: -1000000000010, max: -1000000000000, step: 0.125 },
			gap: 0,
			anchor: 'high' as const,
			expected: [-1000000000000.375, -1000000000000.125],
		},
		{
			name: 'wide thirteen-digit scale with small decimal step',
			low: 0.125,
			high: 0.375,
			scale: { min: 0, max: 2000000000000, step: 0.125 },
			gap: 0,
			anchor: 'high' as const,
			expected: [0.125, 0.375],
		},
		{
			name: 'sub-unit step finer than fifteen decimal places',
			low: 0,
			high: 6e-16,
			scale: { min: 0, max: 0.5, step: 3e-16 },
			gap: 0,
			anchor: 'high' as const,
			expected: [0, 6e-16],
		},
		{
			name: 'both bounds at zero',
			low: 0,
			high: 0,
			scale: { min: 0, max: 0, step: 1 },
			gap: 0,
			anchor: 'high' as const,
			expected: [0, 0],
		},
		{
			name: 'operand past a hundred decimal places keeps the plain sum',
			low: 0,
			high: 2e-102,
			scale: { min: 0, max: 1e-101, step: 1e-102 },
			gap: 0,
			anchor: 'high' as const,
			expected: [0, 2e-102],
		},
		{
			name: 'gap sum rounded by base and gap decimals on a large scale',
			low: 1000000000000.5,
			high: 1000000000000.375,
			scale: { min: 1000000000000, max: 1000000000010, step: 0.125 },
			gap: 0.25,
			anchor: 'high' as const,
			expected: [1000000000000.125, 1000000000000.375],
		},
		{
			name: 'gap sum above a held low value on a large scale',
			low: 1000000000000.125,
			high: 1000000000000.125,
			scale: { min: 1000000000000, max: 1000000000010, step: 0.125 },
			gap: 0.25,
			anchor: 'low' as const,
			expected: [1000000000000.125, 1000000000000.375],
		},
		{
			name: 'gap past a hundred decimal places on a continuous scale keeps the plain sum',
			low: 0,
			high: 0,
			scale: { min: 0, max: 1, step: 'any' as const },
			gap: 1e-101,
			anchor: 'low' as const,
			expected: [0, 1e-101],
		},
	])(
		'keeps interval values on the operand decimal grid for $name',
		({ low, high, scale, gap, anchor, expected }) => {
			expect(computeIntervalValues(low, high, scale, gap, anchor)).toStrictEqual(expected)
		},
	)

	// Proves interval-29.
	it.each([
		{ low: 9, high: 9, max: 11, step: 3, gap: 3, anchor: 'low' as const, expected: [6, 9] },
		{ low: 11, high: 11, max: 11, step: 3, gap: 3, anchor: 'high' as const, expected: [6, 9] },
		{ low: 11, high: 11, max: 10, step: 3, gap: 3, anchor: 'low' as const, expected: [6, 9] },
		{ low: 1, high: 1, max: 1, step: 0.3, gap: 0.3, anchor: 'low' as const, expected: [0.6, 0.9] },
		{
			low: 0.3,
			high: 0.3,
			max: 0.3,
			step: 0.1,
			gap: 0.1,
			anchor: 'low' as const,
			expected: [0.2, 0.3],
		},
		{ low: 2, high: 2, max: 2, step: 5, gap: 0, anchor: 'low' as const, expected: [0, 0] },
		{
			low: 3,
			high: 3,
			max: 2.9999999999,
			step: 1,
			gap: 1,
			anchor: 'low' as const,
			expected: [1, 2],
		},
		{
			low: 0,
			high: 1.1e-100,
			max: 1.1e-100,
			step: 1e-101,
			gap: 0,
			anchor: 'high' as const,
			expected: [0, 1.1e-100],
		},
	])(
		'keeps the gap of $gap under the last grid point from 0 to $max by $step with the $anchor value held',
		({ low, high, max, step, gap, anchor, expected }) => {
			expect(computeIntervalValues(low, high, { min: 0, max, step }, gap, anchor)).toStrictEqual(
				expected,
			)
		},
	)

	// Proves interval-30.
	it.each([
		{ low: 0, high: 2.1, scale: { min: -2.1, max: 2.1, step: 0.7 }, expected: [0, 2.1] },
		{ low: -2.1, high: 0, scale: { min: -2.1, max: 2.1, step: 0.7 }, expected: [-2.1, 0] },
		{ low: -0, high: -0, scale: { min: -1, max: 1, step: 'any' as const }, expected: [0, 0] },
		{ low: -0, high: -0, scale: { min: -1, max: -0, step: 1 }, expected: [0, 0] },
	])('returns no negative zero for $low and $high on $scale', ({ low, high, scale, expected }) => {
		expect(computeIntervalValues(low, high, scale, 0)).toStrictEqual(expected)
		expect(computeIntervalValues(low, high, scale, 0, 'low')).toStrictEqual(expected)
	})

	it('snaps every scale kind as interval.md rules', () => {
		const table = filterMatrixRows(
			parseMatrix('interval', intervalMatrixSource),
			(row) => row.section === 'Scale rounding',
		)
		const root = render(
			'<div data-vn-interval><input type="range" max="100" step="5" value="20"><input type="range" max="100" step="5" value="75"></div>',
		)
		try {
			const anatomy = readIntervalAnatomy(requireValue(root.querySelector('[data-vn-interval]')))
			const large = computeIntervalValues(
				1735689612346,
				1735689612355,
				{ min: 1735689612345, max: 1735689622345, step: 1 },
				0,
			)
			const crossZero = computeIntervalValues(0.1, 10, { min: -100, max: 100, step: 0.1 }, 0)
			const largeDecimal = computeIntervalValues(
				1000000000000.125,
				1000000000000.375,
				{ min: 1000000000000, max: 1000000000010, step: 0.125 },
				0,
			)
			const subUnit = computeIntervalValues(0, 6e-16, { min: 0, max: 0.5, step: 3e-16 }, 0)
			const overHundred = computeIntervalValues(0, 2e-102, { min: 0, max: 1e-101, step: 1e-102 }, 0)
			const offGrid = computeIntervalValues(9, 9, { min: 0, max: 11, step: 3 }, 3, 'low')
			const zero = computeIntervalValues(-0, -0, { min: -1, max: 1, step: 1 }, 0)
			const noMin = computeIntervalValues(20, 75, anatomy, 0)
			const cases: readonly MatrixCase[] = [
				{
					subject: { scale: 'large' },
					observed: {
						snapped: large[0] === 1735689612346 && large[1] === 1735689612355 ? 'exact' : 'drift',
					},
				},
				{
					subject: { scale: 'cross-zero' },
					observed: {
						snapped: crossZero[0] === 0.1 && crossZero[1] === 10 ? 'exact' : 'drift',
					},
				},
				{
					subject: { scale: 'large-decimal' },
					observed: {
						snapped:
							largeDecimal[0] === 1000000000000.125 && largeDecimal[1] === 1000000000000.375
								? 'exact'
								: 'drift',
					},
				},
				{
					subject: { scale: 'sub-unit' },
					observed: {
						snapped: subUnit[0] === 0 && subUnit[1] === 6e-16 ? 'exact' : 'drift',
					},
				},
				{
					subject: { scale: 'over-hundred' },
					observed: {
						snapped: overHundred[0] === 0 && overHundred[1] === 2e-102 ? 'plain' : 'drift',
					},
				},
				{
					subject: { scale: 'off-grid' },
					observed: {
						snapped: offGrid[0] === 6 && offGrid[1] === 9 ? 'last' : 'drift',
					},
				},
				{
					subject: { scale: 'zero' },
					observed: {
						snapped: Object.is(zero[0], 0) && Object.is(zero[1], 0) ? 'plus' : 'minus',
					},
				},
				{
					subject: { scale: 'no-min' },
					observed: {
						snapped: anatomy.min === 0 && noMin[0] === 20 && noMin[1] === 75 ? 'exact' : 'drift',
					},
				},
			]
			expect(scanMatrixCases(table, cases)).toStrictEqual([])
			// Control: the same cases contradict a table with one planted outcome.
			expect(
				scanMatrixCases(replaceMatrixOutcome(table, 'interval-16', 'snapped', 'plain'), cases),
			).toHaveLength(1)
		} finally {
			root.remove()
		}
	})
})

describe('wizard and reset helpers', () => {
	it('finds the first visible, enabled, non-inert Tab stop inside a container', () => {
		const root = render(`
			<div>
				<a>No href</a>
				<button type="button" tabindex="-1">Skip</button>
				<button type="button" disabled>Disabled</button>
				<span inert><button type="button">Inert</button></span>
				<fieldset disabled><input type="text"></fieldset>
				<button type="button" hidden>Hidden</button>
				<button type="button" data-stop>Reachable</button>
				<a href="#later">Later</a>
			</div>
		`)
		const host = requireValue(root.querySelector('div'))
		const stop = requireValue(host.querySelector<HTMLElement>('[data-stop]'))
		try {
			expect(findTabStop(host)).toBe(stop)
			stop.tabIndex = -1
			expect(findTabStop(host)).toBe(host.querySelector('a[href]'))
			host.innerHTML = '<span>Plain text</span>'
			expect(findTabStop(host)).toBeUndefined()
		} finally {
			root.remove()
		}
	})

	it('runs a scheduled reset callback for an allowed reset and a render-in-event reset, and skips canceled or aborted ones', async () => {
		const root = render('<form><input name="title" value="Alpha"></form>')
		const form = requireValue(root.querySelector('form'))
		const runs = createRecorder<readonly [string]>()
		const live = new AbortController()
		const canceled = new AbortController()
		try {
			document.addEventListener(
				'reset',
				(event) => scheduleFormReset(form, event, live.signal, () => runs.handler('allowed')),
				{ capture: true, once: true },
			)
			form.reset()
			await waitForDelay(5)
			expect(runs.calls).toStrictEqual([['allowed']])

			document.addEventListener(
				'reset',
				(event) => scheduleFormReset(form, event, live.signal, () => runs.handler('prevented')),
				{ capture: true, once: true },
			)
			form.addEventListener('reset', (event) => event.preventDefault(), { once: true })
			form.reset()
			await waitForDelay(5)
			expect(runs.calls).toStrictEqual([['allowed']])

			document.addEventListener(
				'reset',
				(event) => scheduleFormReset(form, event, live.signal, () => runs.handler('bound')),
				{ capture: true, once: true },
			)
			form.addEventListener(
				'reset',
				(event) => {
					event.preventDefault()
					form.dispatchEvent(new CustomEvent('render.vn.form', { bubbles: true }))
				},
				{ once: true },
			)
			form.reset()
			await waitForDelay(5)
			expect(runs.calls).toStrictEqual([['allowed'], ['bound']])

			document.addEventListener(
				'reset',
				(event) => scheduleFormReset(form, event, canceled.signal, () => runs.handler('aborted')),
				{ capture: true, once: true },
			)
			form.reset()
			canceled.abort()
			await waitForDelay(5)
			expect(runs.calls).toStrictEqual([['allowed'], ['bound']])
		} finally {
			live.abort()
			canceled.abort()
			root.remove()
		}
	})
})

describe('showPane', () => {
	it('moves active to the pane at the index and changes nothing without a level', () => {
		const root = render('<p class="level"><i class="active"></i><i></i><i></i></p>')
		try {
			const level = requireValue(root.querySelector('.level'))
			const panes = [...level.children]
			for (const index of [2, 0, 1]) {
				showPane(level, index)
				expect(panes.map((pane) => pane.classList.contains('active'))).toStrictEqual(
					panes.map((_, position) => position === index),
				)
			}
			const before = root.innerHTML
			showPane(null, 0)
			showPane(undefined, 0)
			expect(root.innerHTML).toBe(before)
		} finally {
			root.remove()
		}
	})
})

describe('readFormFeedback', () => {
	it('returns the first host of each named field and leaves out a host without a name', () => {
		const root = render(
			'<form><p id="first" data-vn-feedback="title"></p><p data-vn-feedback></p>' +
				'<p id="note" data-vn-feedback="note"></p><p id="second" data-vn-feedback="title"></p></form>',
		)
		const hosts = readFormFeedback(requireValue(root.querySelector('form')))
		expect([hosts.size, hosts.get('title')?.id, hosts.get('note')?.id]).toStrictEqual([
			2,
			'first',
			'note',
		])
	})
})

describe('readFormDocument', () => {
	it('reads markup into a form document, merges rules and messages, and refuses unreadable markup or unknown rules', () => {
		const root = render(
			'<form id="ok"><input name="title" value="Default" required><input name="note"></form>' +
				'<form id="empty"></form>',
		)
		const form = requireValue(root.querySelector<HTMLFormElement>('#ok'))
		const title = requireValue(form.querySelector<HTMLInputElement>('input[name="title"]'))
		const empty = requireValue(root.querySelector<HTMLFormElement>('#empty'))
		title.value = 'Restored'
		const doc = readFormDocument(form, {
			messages: { required: 'Fill title.' },
			rules: { note: { minimum: 3 } },
		})
		try {
			expect([
				doc.values.title,
				doc.baseline.title,
				doc.field('title')?.rule?.required,
				doc.field('note')?.rule?.minimum,
			]).toStrictEqual(['Restored', 'Restored', true, 3])
			doc.fill('title', undefined)
			expect(doc.prepare().success).toBe(false)
			expect(doc.errors.map(({ message }) => message)).toContain('Fill title.')
			const badMarkup = attempt(() => readFormDocument(empty))
			expect([
				badMarkup.success,
				!badMarkup.success && isVeneerError(badMarkup.error) ? badMarkup.error.code : undefined,
			]).toStrictEqual([false, 'FORM_MARKUP'])
			const badRules = attempt(() =>
				readFormDocument(form, { rules: { missing: { required: true } } }),
			)
			expect([
				badRules.success,
				!badRules.success && isVeneerError(badRules.error) ? badRules.error.code : undefined,
			]).toStrictEqual([false, 'FORM_OPTIONS'])
		} finally {
			doc.destroy()
			root.remove()
		}
	})

	it('declares a folder field multiple beside its rules and messages, and leaves a plain file field single', () => {
		const root = render(
			'<form><input type="file" name="crate" webkitdirectory><input type="file" name="seal"><input name="title"></form>',
		)
		const form = requireValue(root.querySelector('form'))
		const plain = readFormDocument(form)
		const ruled = readFormDocument(form, { rules: { crate: { required: true } } })
		try {
			for (const doc of [plain, ruled]) {
				doc.fill('crate', ['a.txt', 'b.txt'])
				expect(doc.values.crate).toStrictEqual(['a.txt', 'b.txt'])
				expect(
					doc.schema.fields.map((field) => 'multiple' in field && field.multiple),
				).toStrictEqual([true, false, false])
				expect(attempt(() => doc.fill('seal', ['a.txt', 'b.txt'])).success).toBe(false)
			}
			expect(ruled.field('crate')?.rule?.required).toBe(true)
		} finally {
			plain.destroy()
			ruled.destroy()
			root.remove()
		}
	})

	it('reads every file that a folder field holds as its saved value, and refuses two files on a plain file field using FORM_MARKUP', () => {
		const root = render(
			'<form><input type="file" name="crate" webkitdirectory><input type="file" name="seal"><input name="title" value="Load"><input type="number" name="weight"></form>',
		)
		const form = requireValue(root.querySelector('form'))
		const crate = requireValue(root.querySelector<HTMLInputElement>('[name="crate"]'))
		const seal = requireValue(root.querySelector<HTMLInputElement>('[name="seal"]'))
		const transfer = new DataTransfer()
		for (const name of ['a.txt', 'b.txt']) transfer.items.add(new File([name], name))
		crate.files = transfer.files
		const doc = readFormDocument(form)
		try {
			expect(doc.values).toStrictEqual({ crate: ['a.txt', 'b.txt'], seal: [], title: 'Load' })
			expect([doc.dirty, crate.files.length]).toStrictEqual([false, 2])
			seal.files = transfer.files
			const refused = attempt(() => readFormDocument(form))
			expect(
				!refused.success && isVeneerError(refused.error) ? refused.error.code : undefined,
			).toBe('FORM_MARKUP')
		} finally {
			doc.destroy()
			root.remove()
		}
	})

	it('reads no value from a number field that holds letters, and refuses a repeated choice using FORM_MARKUP beside rules', async () => {
		const root = render(
			'<form><input type="number" name="weight"><input name="title" value="Load"></form><form><input type="radio" name="crate" value="a"><input type="radio" name="crate" value="a"></form>',
		)
		const [form, repeated] = root.querySelectorAll('form')
		const weight = requireValue(root.querySelector<HTMLInputElement>('[name="weight"]'))
		weight.focus()
		await userEvent.keyboard('e')
		expect(weight.validity.badInput).toBe(true)
		const doc = readFormDocument(requireValue(form))
		try {
			expect(doc.values).toStrictEqual({ title: 'Load' })
			const refused = attempt(() =>
				readFormDocument(requireValue(repeated), { rules: { crate: { required: true } } }),
			)
			const error = !refused.success && isVeneerError(refused.error) ? refused.error : undefined
			expect([error?.code, isFormBindingError(error?.context?.cause)]).toStrictEqual([
				'FORM_MARKUP',
				true,
			])
		} finally {
			doc.destroy()
			root.remove()
		}
	})

	it('reads feedback host sentences into each field message, collapses whitespace, ignores blank hosts, and refuses an unknown host with text using FORM_MARKUP', () => {
		const root = render(
			'<form id="hosts">' +
				'<input name="title" required>' +
				'<input name="note">' +
				'<div data-vn-feedback="title">\n  Enter   a title.\n</div>' +
				'<div data-vn-feedback="title">Second title.</div>' +
				'<div data-vn-feedback="note">   </div>' +
				'</form>' +
				'<form id="unknown">' +
				'<input name="title" required>' +
				'<div data-vn-feedback="ghost">Missing field.</div>' +
				'</form>',
		)
		const form = requireValue(root.querySelector<HTMLFormElement>('#hosts'))
		const firstHost = requireValue(form.querySelector<HTMLElement>('[data-vn-feedback="title"]'))
		const unknownForm = requireValue(root.querySelector<HTMLFormElement>('#unknown'))
		const override = document.createElement('div')
		override.textContent = 'Override   title.'
		const blankGhost = document.createElement('div')
		blankGhost.textContent = '   '
		const textGhost = document.createElement('div')
		textGhost.textContent = 'Ghost text.'
		const fromMarkup = readFormDocument(form)
		const fromOption = readFormDocument(form, {
			feedback: new Map([
				['title', override],
				['ghost', blankGhost],
			]),
		})
		try {
			expect([
				fromMarkup.field('title')?.message,
				fromMarkup.field('note')?.message,
				firstHost.textContent?.includes('Enter'),
				fromOption.field('title')?.message,
				fromOption.field('note')?.message,
			]).toStrictEqual(['Enter a title.', undefined, true, 'Override title.', undefined])

			const badMarkupHost = attempt(() => readFormDocument(unknownForm))
			expect([
				badMarkupHost.success,
				!badMarkupHost.success && isVeneerError(badMarkupHost.error)
					? badMarkupHost.error.code
					: undefined,
				!badMarkupHost.success && isVeneerError(badMarkupHost.error)
					? badMarkupHost.error.context?.field
					: undefined,
			]).toStrictEqual([false, 'FORM_MARKUP', 'ghost'])

			const badOptionHost = attempt(() =>
				readFormDocument(form, { feedback: new Map([['ghost', textGhost]]) }),
			)
			expect([
				badOptionHost.success,
				!badOptionHost.success && isVeneerError(badOptionHost.error)
					? badOptionHost.error.code
					: undefined,
				!badOptionHost.success && isVeneerError(badOptionHost.error)
					? badOptionHost.error.context?.field
					: undefined,
			]).toStrictEqual([false, 'FORM_MARKUP', 'ghost'])
		} finally {
			fromMarkup.destroy()
			fromOption.destroy()
			root.remove()
		}
	})
})

describe('writeStatus', () => {
	it('writes tone, mark, and words only where each differs and skips lines without a words part', () => {
		const proof =
			'writes tone, mark, and words only where each differs and skips lines without a words part'
		const markKinds = {
			self: ['dot', 'spinner', 'absent'],
			descendant: ['dot', 'spinner', 'absent'],
			beside: ['dot', 'spinner'],
			absent: ['dot', 'spinner', 'absent'],
		} as const
		const busyValues = [true, false] as const
		const matches = ['same', 'changed'] as const
		const cases: MatrixCase[] = []
		for (const words of ['self', 'descendant', 'beside', 'absent'] as const) {
			for (const mark of markKinds[words]) {
				for (const busy of busyValues) {
					for (const toneMatch of matches) {
						for (const wordsMatch of matches) {
							const markHtml =
								mark === 'dot'
									? '<span class="status-dot" aria-hidden="true"></span>'
									: mark === 'spinner'
										? '<span class="spinner-border spinner-border-sm" aria-hidden="true"></span>'
										: ''
							const lineHtml =
								words === 'self'
									? `<p data-vn-tone="secondary" role="status">${markHtml}Ready</p>`
									: words === 'descendant'
										? `<p data-vn-tone="secondary">${markHtml}<span role="status">Ready</span></p>`
										: words === 'beside'
											? `<p data-vn-tone="secondary">${markHtml}<span>Ready</span></p>`
											: `<p data-vn-tone="secondary"><span>Ready</span>${markHtml}</p>`
							const root = render(lineHtml)
							const line = requireValue(root.querySelector<HTMLElement>('p'))
							const observer = new MutationObserver(() => {})
							observer.observe(line, {
								attributes: true,
								attributeFilter: ['data-vn-tone', 'class', 'aria-busy'],
								characterData: true,
								childList: true,
								subtree: true,
							})
							try {
								const nextTone: VeneerTone = toneMatch === 'same' ? 'secondary' : 'success'
								const nextText = wordsMatch === 'same' ? 'Ready' : 'Saved'
								writeStatus(line, nextText, nextTone, busy)
								const records = observer.takeRecords()
								const markElement = [...line.children].find(
									(child) =>
										child.classList.contains('status-dot') ||
										child.classList.contains('spinner-border'),
								)
								const toneWritten = records.some(
									(record) =>
										record.type === 'attributes' &&
										record.target === line &&
										record.attributeName === 'data-vn-tone',
								)
								const markWritten =
									markElement !== undefined &&
									records.some(
										(record) =>
											record.type === 'attributes' &&
											record.target === markElement &&
											record.attributeName === 'class',
									)
								const wordsTarget =
									words === 'self'
										? line
										: words === 'descendant'
											? requireValue(line.querySelector('[role="status"]'))
											: words === 'beside'
												? requireValue(markElement).nextElementSibling
												: null
								const wordsWritten =
									wordsTarget !== null &&
									records.some(
										(record) =>
											(record.type === 'childList' && record.target === wordsTarget) ||
											(record.type === 'characterData' && wordsTarget.contains(record.target)),
									)
								const markOutcome = !markWritten
									? 'no'
									: markElement.classList.contains('spinner-border') &&
										  markElement.classList.contains('spinner-border-sm') &&
										  !markElement.classList.contains('status-dot')
										? 'spinner'
										: markElement.classList.contains('status-dot') &&
											  !markElement.classList.contains('spinner-border') &&
											  !markElement.classList.contains('spinner-border-sm')
											? 'dot'
											: 'other'
								expect(line.hasAttribute('aria-busy')).toBe(false)
								cases.push({
									subject: {
										words,
										mark,
										busy,
										'tone-match': toneMatch,
										'words-match': wordsMatch,
									},
									observed: {
										'writes-tone': toneWritten ? 'yes' : 'no',
										'writes-mark': markOutcome,
										'writes-words': wordsWritten ? 'yes' : 'no',
										'helper-proof': proof,
									},
								})
							} finally {
								observer.disconnect()
								root.remove()
							}
						}
					}
				}
			}
		}
		expect(cases).toHaveLength(88)
		const matrix = filterMatrixRows(
			parseMatrix('status', statusMatrix),
			({ section }) => section === 'Helper',
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('repaints data-vn-tone across all eight keys and defaults without rewriting equal text, moving focus, or writing aria-busy', () => {
		const root = render(`
			<div>
				<button type="button">Action</button>
				<div id="line" data-vn-tone="secondary"><span class="status-dot" aria-hidden="true"></span><output>Idle</output></div>
				<div id="bare-spinner" data-vn-tone="info"><span class="spinner-border" aria-hidden="true"></span><span role="status">Working</span></div>
				<output id="self-output" data-vn-tone="secondary">Initial</output>
			</div>
		`)
		const button = requireValue(root.querySelector('button'))
		const line = requireValue(root.querySelector<HTMLElement>('#line'))
		const mark = requireValue(line.querySelector('span'))
		const output = requireValue(line.querySelector('output'))
		const bareLine = requireValue(root.querySelector<HTMLElement>('#bare-spinner'))
		const bareMark = requireValue(bareLine.querySelector('span'))
		const selfOutput = requireValue(root.querySelector<HTMLElement>('#self-output'))
		const observer = new MutationObserver(() => {})
		observer.observe(line, {
			attributes: true,
			characterData: true,
			childList: true,
			subtree: true,
		})
		try {
			button.focus()
			const keys: readonly VeneerTone[] = [
				'primary',
				'secondary',
				'success',
				'danger',
				'warning',
				'info',
				'light',
				'dark',
			]
			for (const key of keys) {
				writeStatus(line, 'Idle', key)
				expect([
					line.getAttribute('data-vn-tone'),
					output.textContent,
					mark.className,
					line.hasAttribute('aria-busy'),
					document.activeElement,
				]).toStrictEqual([key, 'Idle', 'status-dot', false, button])
			}
			const records = observer.takeRecords()
			expect(records.every((record) => record.type === 'attributes')).toBe(true)
			expect(records.every((record) => record.attributeName === 'data-vn-tone')).toBe(true)

			// Defaults: tone = 'secondary', busy = false, and empty text clears the words part.
			writeStatus(line, 'Loading', 'info', true)
			expect([
				line.getAttribute('data-vn-tone'),
				mark.classList.contains('spinner-border'),
				mark.classList.contains('spinner-border-sm'),
				mark.classList.contains('status-dot'),
				output.textContent,
			]).toStrictEqual(['info', true, true, false, 'Loading'])
			writeStatus(line, '')
			expect([
				line.getAttribute('data-vn-tone'),
				mark.classList.contains('status-dot'),
				mark.classList.contains('spinner-border'),
				mark.classList.contains('spinner-border-sm'),
				output.textContent,
				output.matches(':empty'),
			]).toStrictEqual(['secondary', true, false, false, '', true])

			// A bare spinner-border gains spinner-border-sm under busy = true.
			writeStatus(bareLine, 'Working', 'info', true)
			expect([
				bareMark.classList.contains('spinner-border'),
				bareMark.classList.contains('spinner-border-sm'),
			]).toStrictEqual([true, true])

			// An output element as the line itself writes tone and words directly.
			writeStatus(selfOutput, 'Done', 'success')
			expect([selfOutput.getAttribute('data-vn-tone'), selfOutput.textContent]).toStrictEqual([
				'success',
				'Done',
			])
		} finally {
			observer.disconnect()
			root.remove()
		}
	})

	it('repaints data-vn-tone with purple without rewriting equal text, moving focus, or writing aria-busy', () => {
		const root = render(`
			<div>
				<button type="button">Action</button>
				<div id="purple-line" data-vn-tone="secondary"><span class="status-dot" aria-hidden="true"></span><output>Idle</output></div>
			</div>
		`)
		const button = requireValue(root.querySelector('button'))
		const line = requireValue(root.querySelector<HTMLElement>('#purple-line'))
		const mark = requireValue(line.querySelector('span'))
		const output = requireValue(line.querySelector('output'))
		const observer = new MutationObserver(() => {})
		observer.observe(line, {
			attributes: true,
			characterData: true,
			childList: true,
			subtree: true,
		})
		try {
			button.focus()
			writeStatus(line, 'Idle', 'purple')
			expect([
				line.getAttribute('data-vn-tone'),
				output.textContent,
				mark.className,
				line.hasAttribute('aria-busy'),
				document.activeElement,
			]).toStrictEqual(['purple', 'Idle', 'status-dot', false, button])
			const records = observer.takeRecords()
			expect(records.every((record) => record.type === 'attributes')).toBe(true)
			expect(records.every((record) => record.attributeName === 'data-vn-tone')).toBe(true)
		} finally {
			observer.disconnect()
			root.remove()
		}
	})

	it('skips mark writes on a self-words line and replaces child nodes only when text differs', () => {
		const root = render(
			'<p data-vn-tone="secondary" role="status"><span class="status-dot" aria-hidden="true"></span>Ready</p>',
		)
		const line = requireValue(root.querySelector<HTMLElement>('p'))
		const childMark = requireValue(line.querySelector('span'))
		try {
			// Equal textContent: tone updates, mark classes stay untouched, and the child element survives.
			writeStatus(line, 'Ready', 'info', true)
			expect([
				line.getAttribute('data-vn-tone'),
				childMark.isConnected,
				childMark.classList.contains('status-dot'),
				childMark.classList.contains('spinner-border'),
				line.textContent,
			]).toStrictEqual(['info', true, true, false, 'Ready'])

			// Changed textContent: writeText writes line.textContent, replacing child elements with plain text.
			writeStatus(line, 'Saved', 'success', true)
			expect([
				line.getAttribute('data-vn-tone'),
				childMark.isConnected,
				line.querySelector('span'),
				line.textContent,
			]).toStrictEqual(['success', false, null, 'Saved'])
		} finally {
			root.remove()
		}
	})

	it('recognizes text inputs, textareas, and editable regions as editable targets and excludes non-text controls', () => {
		const root = render(
			'<div><textarea></textarea><div contenteditable="true"><span>Note</span><span contenteditable="false">Locked</span></div><button type="button">Action</button><select><option>One</option></select></div>',
		)
		const area = requireValue(root.querySelector('textarea'))
		const editable = requireValue(root.querySelector('[contenteditable="true"]'))
		const nested = requireValue(editable.querySelector('span'))
		const locked = requireValue(editable.querySelector('[contenteditable="false"]'))
		const button = requireValue(root.querySelector('button'))
		const select = requireValue(root.querySelector('select'))
		try {
			const textTypes = ['text', 'search', 'email', 'url', 'tel', 'password', 'number', 'date']
			const nonTextTypes = [
				'button',
				'checkbox',
				'color',
				'file',
				'hidden',
				'image',
				'radio',
				'range',
				'reset',
				'submit',
			]
			expect(
				textTypes.map((type) => {
					const input = document.createElement('input')
					input.type = type
					return matchesEditableTarget(input)
				}),
			).toStrictEqual(textTypes.map(() => true))
			expect(
				nonTextTypes.map((type) => {
					const input = document.createElement('input')
					input.type = type
					return matchesEditableTarget(input)
				}),
			).toStrictEqual(nonTextTypes.map(() => false))
			expect([
				matchesEditableTarget(area),
				matchesEditableTarget(editable),
				matchesEditableTarget(nested),
				matchesEditableTarget(nested.firstChild),
				matchesEditableTarget(locked),
				matchesEditableTarget(button),
				matchesEditableTarget(select),
				matchesEditableTarget(root),
				matchesEditableTarget(null),
				matchesEditableTarget(window),
			]).toStrictEqual([true, true, true, true, false, false, false, false, false, false])
		} finally {
			root.remove()
		}
	})

	it('counts a control inside a disabled fieldset as disabled with aria true and enabled with aria false', () => {
		const root = render(
			'<fieldset disabled><button type="button">Send</button><input type="text"></fieldset>',
		)
		const button = requireValue(root.querySelector('button'))
		const input = requireValue(root.querySelector('input'))
		try {
			expect([
				matchesDisabledElement(button, true),
				matchesDisabledElement(input, true),
				matchesDisabledElement(button),
				matchesDisabledElement(button, false),
				matchesDisabledElement(input, false),
			]).toStrictEqual([true, true, false, false, false])
		} finally {
			root.remove()
		}
	})

	it('hands non-record hooks to bindEventMap and admits undefined in bindListboxQuery', () => {
		const host = document.createElement('div')
		const faults = createRecorder<readonly [OptionFault]>()
		for (const value of [42, null, true]) {
			const error = captureError(() =>
				Reflect.apply(browser.bindListboxQuery, undefined, [
					host,
					browser.VENEER_COMBOBOX_EVENTS,
					value,
					(fault: OptionFault) => {
						faults.handler(fault)
						return new Error(fault.reason)
					},
				]),
			)
			expect(error).toBeInstanceOf(Error)
		}
		expect(faults.calls).toStrictEqual([
			[{ reason: 'record', path: ['on'], received: 42 }],
			[{ reason: 'record', path: ['on'], received: null }],
			[{ reason: 'record', path: ['on'], received: true }],
		])
		const allowed = browser.bindListboxQuery(
			host,
			browser.VENEER_COMBOBOX_EVENTS,
			undefined,
			(fault: OptionFault) => {
				faults.handler(fault)
				return new Error(fault.reason)
			},
		)
		expect(faults.count).toBe(3)
		allowed.unbind()
	})

	it('returns a promise from bindListboxQuery only when the query hook returns a promise', async () => {
		const controller = new AbortController()
		const payload = Object.freeze({ query: 'os', signal: controller.signal })
		const plain = browser.bindListboxQuery(
			document.createElement('div'),
			browser.VENEER_COMBOBOX_EVENTS,
			{ query: () => undefined },
		)
		const silent = browser.bindListboxQuery(
			document.createElement('div'),
			browser.VENEER_COMBOBOX_EVENTS,
			{},
		)
		const gate = Promise.withResolvers<string>()
		const asyncBound = browser.bindListboxQuery(
			document.createElement('div'),
			browser.VENEER_COMBOBOX_EVENTS,
			{ query: () => gate.promise },
		)
		const failure = new Error('Source failed')
		const failedBound = browser.bindListboxQuery(
			document.createElement('div'),
			browser.VENEER_COMBOBOX_EVENTS,
			{ query: () => Promise.reject(failure) },
		)
		try {
			expect(plain.query(payload)).toBeUndefined()
			expect(silent.query(payload)).toBeUndefined()
			const settled = asyncBound.query(payload)
			expect(settled).toBeInstanceOf(Promise)
			gate.resolve('done')
			await expect(settled).resolves.toBeUndefined()
			const rejected = failedBound.query(payload)
			expect(rejected).toBeInstanceOf(Promise)
			await expect(rejected).rejects.toBe(failure)
		} finally {
			plain.unbind()
			silent.unbind()
			asyncBound.unbind()
			failedBound.unbind()
		}
	})
})

import { requireValue } from '@orkestrel/test'
import { CLASS_NAMES } from '@src/core'
import { describe, expect, expectTypeOf, it } from 'vitest'
import { collectLeaves, isEngineRecord, joinKeys } from '../../setup.js'
import engine from '../../fixtures/bootstrap/engine.json?raw'
import carousel from 'bootstrap/js/src/carousel.js?raw'
import * as entry from '@src/browser'

describe('src browser entry', () => {
	it('exports collaborator ownership and construction deferral types', () => {
		expectTypeOf<entry.VeneerCollaborator<entry.ComponentInterface>>().toEqualTypeOf<{
			readonly component: entry.ComponentInterface
			readonly owned: boolean
		}>()
		expectTypeOf<entry.PluginInput<entry.ComponentInterface>['defer']>().toEqualTypeOf<
			((error: unknown) => boolean) | undefined
		>()
		expectTypeOf(entry.hasButtonText).parameters.toEqualTypeOf<[button: Element]>()
	})
	it('keeps additional engine behavior outside Bootstrap implementations and composition', () => {
		const sources = import.meta.glob<string>('../../../src/browser/bootstrap/*.ts', {
			query: '?raw',
			import: 'default',
			eager: true,
		})
		expect(Object.keys(sources).sort()).toEqual(
			[
				'BootstrapAlert',
				'BootstrapBackdrop',
				'BootstrapButton',
				'BootstrapCarousel',
				'BootstrapCollapse',
				'BootstrapDropdown',
				'BootstrapLock',
				'BootstrapModal',
				'BootstrapOffcanvas',
				'BootstrapPlacement',
				'BootstrapScrollspy',
				'BootstrapSwipe',
				'BootstrapTab',
				'BootstrapTip',
				'BootstrapToast',
				'BootstrapTrap',
			].map((name) => `../../../src/browser/bootstrap/${name}.ts`),
		)
		const additional =
			/ATTRIBUTE_NAMES\.veneer\.(?:drag|form|table|time|wake|listbox|autocomplete|palette|combobox|tags)\b|writeText|readText|--copy|commandfor|moveBefore|dataTransfer|data-vn-drag|requestFullscreen|exitFullscreen|fullscreenElement|--fullscreen|@orkestrel\/form|beforeunload|data-vn-form|@orkestrel\/table|aria-sort|data-vn-table|RelativeTimeFormat|data-vn-time|wakeLock|WakeLockSentinel|--wake|data-vn-wake|data-vn-listbox|data-vn-autocomplete|showPopover|hidePopover|CSS\.highlights|aria-activedescendant|insertReplacementText|data-vn-palette|aria-keyshortcuts|data-vn-combobox/u
		for (const source of Object.values(sources)) expect(source).not.toMatch(additional)
		const control = import.meta.glob<string>('../../../src/browser/VeneerDrag.ts', {
			query: '?raw',
			import: 'default',
			eager: true,
		})
		expect(requireValue(control['../../../src/browser/VeneerDrag.ts'])).toMatch(additional)
		const listbox = import.meta.glob<string>(
			[
				'../../../src/browser/VeneerListbox.ts',
				'../../../src/browser/VeneerAutocomplete.ts',
				'../../../src/browser/VeneerPalette.ts',
				'../../../src/browser/VeneerCombobox.ts',
				'../../../src/browser/VeneerTagger.ts',
			],
			{ query: '?raw', import: 'default', eager: true },
		)
		for (const source of Object.values(listbox))
			expect(source.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//gu, '')).toMatch(additional)
		expect(Object.keys(listbox)).toHaveLength(5)
		expect(entry.createBootstrapPlugins().map(({ name }) => name)).toEqual([
			'alert',
			'button',
			'carousel',
			'collapse',
			'dropdown',
			'modal',
			'offcanvas',
			'popover',
			'scrollspy',
			'tab',
			'toast',
			'tooltip',
		])
	})

	it('retains the frozen form and table contracts and keys without a secure-context API', () => {
		const sources = import.meta.glob<string>('../../../src/browser/*.ts', {
			query: '?raw',
			import: 'default',
			eager: true,
		})
		expect(sources).toHaveProperty('../../../src/browser/VeneerTable.ts')
		for (const source of Object.values(sources)) expect(source).not.toContain('randomUUID')
		expect(entry.VENEER_FORM_EVENTS).toEqual({
			dirty: 'dirty.vn.form',
			clean: 'clean.vn.form',
			render: 'render.vn.form',
		})
		expect(entry.VENEER_TAGGER_EVENTS).toEqual({ change: 'change.vn.tagger' })
		expect(entry.VENEER_TABLE_EVENTS).toEqual({
			sort: 'sort.vn.table',
			render: 'render.vn.table',
			error: 'error.vn.table',
		})
		expect(entry.VENEER_FORM_DEFAULTS).toEqual({ guard: true, reserve: false })
		expect(entry.VENEER_TABLE_DEFAULTS).toEqual({})
		for (const value of [
			entry.VENEER_FORM_EVENTS,
			entry.VENEER_TABLE_EVENTS,
			entry.VENEER_FORM_DEFAULTS,
			entry.VENEER_TABLE_DEFAULTS,
		]) {
			expect(Object.isFrozen(value)).toBe(true)
		}
	})

	it('exports the shared browser mechanics and their contracts at runtime', () => {
		expect(Object.keys(entry).sort()).toStrictEqual(
			[
				'VENEER_COMBOBOX_DEFAULTS',
				'VENEER_COMBOBOX_EVENTS',
				'VeneerCombobox',
				'VeneerTagger',
				'VENEER_TAGGER_EVENTS',
				'createVeneerTagger',
				'createVeneerTaggerPlugin',
				'describeTaggerNotice',
				'createVeneerCombobox',
				'createVeneerComboboxPlugin',
				'VeneerTree',
				'createVeneerTreePlugin',
				'readTreeEntries',
				'VENEER_TREE_EVENTS',
				'VENEER_TREE_SETTLE',
				'VENEER_PALETTE_DEFAULTS',
				'VENEER_PALETTE_EVENTS',
				'VENEER_PALETTE_RECENT',
				'VeneerPalette',
				'createVeneerPalette',
				'createVeneerPalettePlugin',
				'VENEER_AUTOCOMPLETE_DEFAULTS',
				'VENEER_AUTOCOMPLETE_EVENTS',
				'VeneerAutocomplete',
				'createVeneerAutocomplete',
				'createVeneerAutocompletePlugin',
				'VENEER_LISTBOX_SETTLE',
				'VeneerListbox',
				'computeFolding',
				'computeMatch',
				'readListboxOption',
				'readListboxAnatomy',
				'hasListboxPopover',
				'describeListboxCount',
				'VENEER_INTAKE_EVENTS',
				'VENEER_INTAKE_MIME',
				'VeneerIntake',
				'createVeneerIntake',
				'createVeneerIntakePlugin',
				'VENEER_ATTACH_EVENTS',
				'VeneerAttach',
				'createVeneerAttach',
				'createVeneerAttachPlugin',
				'readIntakeInput',
				'writeAttachFiles',
				'hasAttachFiles',
				'describeAttachFile',
				'readAttachMarkup',
				'VENEER_SPLITTER_DEFAULTS',
				'VENEER_SPLITTER_EVENTS',
				'VeneerSplitter',
				'createVeneerSplitter',
				'createVeneerSplitterPlugin',
				'parseIntakeAccept',
				'parseMarkupNumber',
				'emitEngineEvent',
				'executeCleanup',
				'projectEngineProperty',
				'restoreEngineProperties',
				'readIntakeMarkup',
				'readIntakeSnapshot',
				'hasIntakeFiles',
				'readIntakePayload',
				'auditIntakeFiles',
				'readSplitterAnatomy',
				'readSplitterGeometry',
				'readSplitterMarkup',
				'readToasterMarkup',
				'VENEER_RESIZER_DEFAULTS',
				'VENEER_RESIZER_EVENTS',
				'VeneerResizer',
				'createVeneerResizer',
				'createVeneerResizerPlugin',
				'readResizerAnatomy',
				'readResizerGeometry',
				'computeResizerRange',
				'computeResizerSizes',
				'hasAuthoredName',
				'VENEER_WAKE_DEFAULTS',
				'VENEER_WAKE_EVENTS',
				'VeneerWake',
				'createVeneerWake',
				'createVeneerWakePlugin',
				'VENEER_TABLE_DEFAULTS',
				'VENEER_TABLE_EVENTS',
				'VeneerTable',
				'createVeneerTable',
				'createVeneerTablePlugin',
				'VENEER_TIME_DEFAULTS',
				'VENEER_TIME_EVENTS',
				'VeneerTime',
				'createVeneerTime',
				'createVeneerTimePlugin',
				'VENEER_FORM_DEFAULTS',
				'VENEER_FORM_EVENTS',
				'VeneerForm',
				'createVeneerForm',
				'createVeneerFormPlugin',
				'VENEER_FULLSCREEN_DEFAULTS',
				'VENEER_FULLSCREEN_EVENTS',
				'VeneerFullscreen',
				'createVeneerFullscreen',
				'createVeneerFullscreenPlugin',
				'VENEER_DRAG_DEFAULTS',
				'VENEER_DRAG_EVENTS',
				'VENEER_DRAG_SCROLL',
				'VENEER_DRAG_SLOP',
				'VeneerDrag',
				'createVeneerDrag',
				'createVeneerDragPlugin',
				'readDragKeys',
				'findSlot',
				'computeScroll',
				'VENEER_COPIER_DEFAULTS',
				'VENEER_FOLLOW_EVENTS',
				'VeneerFollow',
				'createVeneerFollow',
				'createVeneerFollowPlugin',
				'VeneerSticky',
				'createVeneerSticky',
				'createVeneerStickyPlugin',
				'describeCopyResult',
				'resolveClearTargets',
				'VENEER_COPIER_EVENTS',
				'VENEER_COPIER_DURATION',
				'VeneerCopier',
				'createVeneerCopier',
				'createVeneerCopierPlugin',
				'buildButtonLabel',
				'inferCopierPaint',
				'holdWidth',
				'VENEER_CONFIRM_DEFAULTS',
				'VENEER_CONFIRM_DURATION',
				'VENEER_CONFIRM_EVENTS',
				'VENEER_CONFIRM_ICON',
				'VeneerConfirm',
				'buildConfirmIcon',
				'createVeneerConfirm',
				'createVeneerConfirmPlugin',
				'BOOTSTRAP_ALERT_EVENTS',
				'BootstrapAlert',
				'BOOTSTRAP_BUTTON_EVENTS',
				'BootstrapBackdrop',
				'BootstrapButton',
				'BOOTSTRAP_CAROUSEL_DEFAULTS',
				'BOOTSTRAP_CAROUSEL_EVENTS',
				'BOOTSTRAP_COLLAPSE_DEFAULTS',
				'BOOTSTRAP_COLLAPSE_EVENTS',
				'BootstrapCarousel',
				'BootstrapCollapse',
				'BOOTSTRAP_DROPDOWN_DEFAULTS',
				'BOOTSTRAP_DROPDOWN_EVENTS',
				'BOOTSTRAP_DROPDOWN_TOGGLE',
				'BootstrapDropdown',
				'Veneer',
				'HTML_ALLOWLIST',
				'HTML_URI_ATTRIBUTES',
				'HTML_URI_PATTERN',
				'VeneerHold',
				'BOOTSTRAP_LOCK_SELECTORS',
				'BootstrapLock',
				'BOOTSTRAP_MODAL_DEFAULTS',
				'BOOTSTRAP_MODAL_EVENTS',
				'BootstrapModal',
				'BOOTSTRAP_OFFCANVAS_DEFAULTS',
				'BOOTSTRAP_OFFCANVAS_EVENTS',
				'BootstrapOffcanvas',
				'BOOTSTRAP_PLACEMENT_NAMES',
				'BOOTSTRAP_PLACEMENT_PROPERTIES',
				'BootstrapPlacement',
				'VeneerRegistry',
				'BOOTSTRAP_SCROLLSPY_DEFAULTS',
				'BOOTSTRAP_SCROLLSPY_EVENTS',
				'BootstrapScrollspy',
				'BootstrapSwipe',
				'BOOTSTRAP_TAB_EVENTS',
				'BOOTSTRAP_TIP_DEFAULTS',
				'BOOTSTRAP_TIP_ARROWS',
				'BOOTSTRAP_TIP_CLASSES',
				'BOOTSTRAP_TIP_SLOTS',
				'BOOTSTRAP_TIP_EVENTS',
				'BOOTSTRAP_TIP_FALLBACK',
				'BOOTSTRAP_TIP_TEMPLATES',
				'BOOTSTRAP_TOAST_DEFAULTS',
				'BOOTSTRAP_TOAST_EVENTS',
				'VENEER_TOASTER_EVENTS',
				'VeneerToaster',
				'VENEER_TOASTER_DEFAULTS',
				'createVeneerToaster',
				'createVeneerToasterPlugin',
				'describeToasterCount',
				'describeDragMove',
				'BootstrapTab',
				'BootstrapTip',
				'BootstrapToast',
				'BootstrapTrap',
				'UNDECLARED_CLASS_NAMES',
				'activateOverlay',
				'awaitTransition',
				'bindEventMap',
				'bindTouch',
				'buildPlugin',
				'computeArrow',
				'computePlacementArea',
				'computePlacementBox',
				'computePlacementMargin',
				'createBootstrapAlert',
				'createBootstrapAlertPlugin',
				'createBootstrapPlugins',
				'createBootstrapButton',
				'createBootstrapButtonPlugin',
				'createBootstrapCarousel',
				'createBootstrapCarouselPlugin',
				'createBootstrapCollapse',
				'createBootstrapCollapsePlugin',
				'createBootstrapDropdown',
				'createBootstrapDropdownPlugin',
				'createVeneer',
				'createBootstrapModal',
				'createBootstrapModalPlugin',
				'createBootstrapOffcanvas',
				'createBootstrapOffcanvasPlugin',
				'createBootstrapPopover',
				'createBootstrapPopoverPlugin',
				'createBootstrapScrollspy',
				'createBootstrapScrollspyPlugin',
				'createBootstrapTab',
				'createBootstrapTabPlugin',
				'createBootstrapToast',
				'createBootstrapToastPlugin',
				'createBootstrapTooltip',
				'createBootstrapTooltipPlugin',
				'emitEvent',
				'findFocusable',
				'findOpener',
				'BOOTSTRAP_TIP_HOVER_DELAY',
				'returnFocus',
				'resolveFocusOptions',
				'findNext',
				'focusDropdownItem',
				'isBrowserButton',
				'isBrowserElement',
				'isBrowserForm',
				'isBrowserInput',
				'isBrowserRecord',
				'isBrowserTable',
				'isBrowserTextArea',
				'isBrowserSelect',
				'isBrowserOption',
				'isBrowserOptGroup',
				'isBrowserUList',
				'isBrowserTemplate',
				'isBrowserAnchor',
				'isBrowserArea',
				'isDisabled',
				'isFloatingPlacement',
				'isFloatingSide',
				'isInputAllowlist',
				'isRealmDocument',
				'isRealmElement',
				'isRealmKeyboardEvent',
				'isRealmNode',
				'isRealmDocumentFragment',
				'isRealmPointerEvent',
				'isRealmMouseEvent',
				'isRealmInputEvent',
				'isRealmFocusEvent',
				'isRealmDragEvent',
				'isRealmDOMException',
				'isRealmKeyframeEffect',
				'isRealmCSSTransition',
				'isVisible',
				'parseAttributes',
				'parseDatum',
				'parseInput',
				'parsePopper',
				'parseTipInput',
				'readPlacement',
				'reflow',
				'renderTip',
				'resolveCarouselOptions',
				'resolveCollaborator',
				'resolveCollapseOptions',
				'resolveDismiss',
				'resolveDropdownOptions',
				'resolveDropdownToggle',
				'findSibling',
				'collectAncestors',
				'hasButtonText',
				'resolveElement',
				'resolveModalOptions',
				'resolveOffcanvasOptions',
				'resolveOffset',
				'resolvePlacementFallbacks',
				'resolvePlacementInsets',
				'resolvePlacementOptions',
				'resolvePlacementOverflow',
				'resolvePlugins',
				'resolveScalar',
				'resolveScrollspyOptions',
				'resolveSelector',
				'resolveTargets',
				'resolveTipOptions',
				'resolveTipDelegate',
				'resolveToastOptions',
				'restoreFocus',
				'sanitizeMarkup',
				'valueToSerializable',
			].sort(),
		)
	})

	it('names exactly the engine reads and writes no sheet rule declares, keyed by their segments', () => {
		const parsed: unknown = JSON.parse(engine)
		const record = requireValue(isEngineRecord(parsed) ? parsed : undefined)
		const written = record.writes
			.filter(({ declared }) => declared === false)
			.map(({ name }) => name)
		// Bootstrap gates a carousel's transition wait on the host's `slide` class, which no rule styles.
		expect(carousel).toContain("const CLASS_NAME_SLIDE = 'slide'")
		expect(carousel).toContain('return this._element.classList.contains(CLASS_NAME_SLIDE)')
		const undeclared = [...written, 'slide'].sort()
		const leaves = collectLeaves(entry.UNDECLARED_CLASS_NAMES)
		expect(written.sort()).toEqual(['hide', 'modal-open'])
		expect(leaves.map(([, name]) => name).sort()).toEqual(undeclared)
		expect(leaves.filter(([path, name]) => name !== joinKeys(path))).toEqual([])
		expect(Object.isFrozen(entry.UNDECLARED_CLASS_NAMES)).toBe(true)
		expect(Object.isFrozen(entry.UNDECLARED_CLASS_NAMES.modal)).toBe(true)
		const declared = collectLeaves(CLASS_NAMES.bootstrap).map(([, name]) => name)
		expect(undeclared.filter((name) => declared.includes(name))).toEqual([])
		const control = collectLeaves({ ...entry.UNDECLARED_CLASS_NAMES, show: 'show' })
			.map(([, name]) => name)
			.sort()
		expect(control).not.toEqual(undeclared)
		expect(control.filter((name) => declared.includes(name))).toEqual(['show'])
	})
})

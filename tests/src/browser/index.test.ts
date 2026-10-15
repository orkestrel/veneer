import { requireValue } from '@orkestrel/test'
import { CLASS_NAMES } from '@src/core'
import { describe, expect, it } from 'vitest'
import { collectLeaves, isEngineRecord, joinKeys } from '../../setup.js'
import engine from '../../fixtures/bootstrap/engine.json?raw'
import carousel from 'bootstrap/js/src/carousel.js?raw'
import * as entry from '@src/browser'

describe('src browser entry', () => {
	it('keeps additional engine behavior outside Bootstrap implementations and composition', () => {
		const sources = import.meta.glob<string>('../../../src/browser/bootstrap/*.ts', {
			query: '?raw',
			import: 'default',
			eager: true,
		})
		expect(Object.keys(sources).sort()).toEqual(
			[
				'Alert',
				'Backdrop',
				'Button',
				'Carousel',
				'Collapse',
				'Dropdown',
				'Lock',
				'Modal',
				'Offcanvas',
				'Placement',
				'Scrollspy',
				'Swipe',
				'Tab',
				'Tip',
				'Toast',
				'Trap',
			].map((name) => `../../../src/browser/bootstrap/${name}.ts`),
		)
		const additional =
			/writeText|readText|--copy|commandfor|moveBefore|dataTransfer|data-vn-drag|requestFullscreen|exitFullscreen|fullscreenElement|--fullscreen|@orkestrel\/form|beforeunload|data-vn-form|@orkestrel\/table|aria-sort|data-vn-table|RelativeTimeFormat|data-vn-time|wakeLock|WakeLockSentinel|--wake|data-vn-wake|data-vn-listbox|data-vn-autocomplete|showPopover|hidePopover|CSS\.highlights|aria-activedescendant|insertReplacementText|data-vn-palette|aria-keyshortcuts|data-vn-combobox/u
		for (const source of Object.values(sources)) expect(source).not.toMatch(additional)
		const control = import.meta.glob<string>('../../../src/browser/Drag.ts', {
			query: '?raw',
			import: 'default',
			eager: true,
		})
		expect(requireValue(control['../../../src/browser/Drag.ts'])).toMatch(additional)
		const listbox = import.meta.glob<string>(
			[
				'../../../src/browser/Listbox.ts',
				'../../../src/browser/Autocomplete.ts',
				'../../../src/browser/Palette.ts',
				'../../../src/browser/Combobox.ts',
				'../../../src/browser/Tags.ts',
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
		expect(entry.FORM_EVENTS).toEqual({
			dirty: 'dirty.vn.form',
			clean: 'clean.vn.form',
			render: 'render.vn.form',
		})
		expect(entry.TABLE_EVENTS).toEqual({
			sort: 'sort.vn.table',
			render: 'render.vn.table',
			error: 'error.vn.table',
		})
		expect(entry.FORM_DEFAULTS).toEqual({})
		expect(entry.TABLE_DEFAULTS).toEqual({})
		for (const value of [
			entry.FORM_EVENTS,
			entry.TABLE_EVENTS,
			entry.FORM_DEFAULTS,
			entry.TABLE_DEFAULTS,
		]) {
			expect(Object.isFrozen(value)).toBe(true)
		}
	})

	it('exports the shared browser mechanics and their contracts at runtime', () => {
		expect(Object.keys(entry).sort()).toStrictEqual(
			[
				'COMBOBOX_DEFAULTS',
				'COMBOBOX_EVENTS',
				'Combobox',
				'Tags',
				'TAGS_EVENTS',
				'createTags',
				'createTagsPlugin',
				'describeTagsNotice',
				'createCombobox',
				'createComboboxPlugin',
				'Tree',
				'createTreePlugin',
				'readTreeEntries',
				'TREE_EVENTS',
				'TREE_SETTLE',
				'PALETTE_DEFAULTS',
				'PALETTE_EVENTS',
				'PALETTE_RECENT',
				'Palette',
				'createPalette',
				'createPalettePlugin',
				'AUTOCOMPLETE_DEFAULTS',
				'AUTOCOMPLETE_EVENTS',
				'Autocomplete',
				'createAutocomplete',
				'createAutocompletePlugin',
				'LISTBOX_SETTLE',
				'Listbox',
				'computeFolding',
				'computeMatch',
				'readListboxOption',
				'readListboxAnatomy',
				'describeListboxCount',
				'INTAKE_EVENTS',
				'INTAKE_MIME',
				'Intake',
				'createIntake',
				'createIntakePlugin',
				'SPLITTER_DEFAULTS',
				'SPLITTER_EVENTS',
				'Splitter',
				'createSplitter',
				'createSplitterPlugin',
				'parseIntakeAccept',
				'emitEngineEvent',
				'projectEngineProperty',
				'restoreEngineProperties',
				'readIntakeSnapshot',
				'hasIntakeFiles',
				'readIntakePayload',
				'auditIntakeFiles',
				'readSplitterAnatomy',
				'readSplitterGeometry',
				'RESIZER_DEFAULTS',
				'RESIZER_EVENTS',
				'Resizer',
				'createResizer',
				'createResizerPlugin',
				'readResizerAnatomy',
				'readResizerGeometry',
				'computeResizerRange',
				'computeResizerSizes',
				'hasAuthoredName',
				'WAKE_DEFAULTS',
				'WAKE_EVENTS',
				'Wake',
				'createWake',
				'createWakePlugin',
				'TABLE_DEFAULTS',
				'TABLE_EVENTS',
				'VeneerTable',
				'createVeneerTable',
				'createTablePlugin',
				'TIME_DEFAULTS',
				'TIME_EVENTS',
				'Time',
				'createTime',
				'createTimePlugin',
				'FORM_DEFAULTS',
				'FORM_EVENTS',
				'VeneerForm',
				'createVeneerForm',
				'createFormPlugin',
				'FULLSCREEN_DEFAULTS',
				'FULLSCREEN_EVENTS',
				'Fullscreen',
				'createFullscreen',
				'createFullscreenPlugin',
				'DRAG_DEFAULTS',
				'DRAG_EVENTS',
				'DRAG_SCROLL',
				'DRAG_SLOP',
				'Drag',
				'createDrag',
				'createDragPlugin',
				'readDragKeys',
				'findSlot',
				'computeScroll',
				'COPIER_DEFAULTS',
				'FOLLOW_EVENTS',
				'Follow',
				'createFollow',
				'createFollowPlugin',
				'describeCopyResult',
				'resolveClearTargets',
				'COPIER_EVENTS',
				'COPIER_DURATION',
				'Copier',
				'createCopier',
				'createCopierPlugin',
				'buildButtonLabel',
				'inferCopierPaint',
				'holdWidth',
				'CONFIRM_DEFAULTS',
				'CONFIRM_DURATION',
				'CONFIRM_EVENTS',
				'CONFIRM_ICON',
				'Confirm',
				'buildConfirmIcon',
				'createConfirm',
				'createConfirmPlugin',
				'ALERT_EVENTS',
				'Alert',
				'BUTTON_EVENTS',
				'Backdrop',
				'Button',
				'CAROUSEL_DEFAULTS',
				'CAROUSEL_EVENTS',
				'COLLAPSE_DEFAULTS',
				'COLLAPSE_EVENTS',
				'Carousel',
				'Collapse',
				'DROPDOWN_DEFAULTS',
				'DROPDOWN_EVENTS',
				'DROPDOWN_TOGGLE',
				'Dropdown',
				'Veneer',
				'HTML_ALLOWLIST',
				'HTML_URI_ATTRIBUTES',
				'HTML_URI_PATTERN',
				'Hold',
				'LOCK_SELECTORS',
				'Lock',
				'MODAL_DEFAULTS',
				'MODAL_EVENTS',
				'Modal',
				'OFFCANVAS_DEFAULTS',
				'OFFCANVAS_EVENTS',
				'Offcanvas',
				'PLACEMENT_NAMES',
				'PLACEMENT_PROPERTIES',
				'Placement',
				'Registry',
				'SCROLLSPY_DEFAULTS',
				'SCROLLSPY_EVENTS',
				'Scrollspy',
				'Swipe',
				'TAB_EVENTS',
				'TIP_DEFAULTS',
				'TIP_ARROWS',
				'TIP_CLASSES',
				'TIP_SLOTS',
				'TIP_EVENTS',
				'TIP_FALLBACK',
				'TIP_TEMPLATES',
				'TOAST_DEFAULTS',
				'TOAST_EVENTS',
				'TOASTER_EVENTS',
				'Toaster',
				'createToaster',
				'createToasterPlugin',
				'describeToasterCount',
				'describeDragMove',
				'Tab',
				'Tip',
				'Toast',
				'Trap',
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
				'createAlert',
				'createAlertPlugin',
				'createBootstrapPlugins',
				'createButton',
				'createButtonPlugin',
				'createCarousel',
				'createCarouselPlugin',
				'createCollapse',
				'createCollapsePlugin',
				'createDropdown',
				'createDropdownPlugin',
				'createVeneer',
				'createModal',
				'createModalPlugin',
				'createOffcanvas',
				'createOffcanvasPlugin',
				'createPopover',
				'createPopoverPlugin',
				'createScrollspy',
				'createScrollspyPlugin',
				'createTab',
				'createTabPlugin',
				'createToast',
				'createToastPlugin',
				'createTooltip',
				'createTooltipPlugin',
				'emitEvent',
				'projectVeneerClasses',
				'restoreVeneerClasses',
				'findFocusable',
				'findOpener',
				'TIP_HOVER_DELAY',
				'returnFocus',
				'resolveFocusOptions',
				'findNext',
				'focusDropdownItem',
				'isBrowserElement',
				'isBrowserRecord',
				'isDisabled',
				'isFloatingPlacement',
				'isFloatingSide',
				'isInputAllowlist',
				'isRealmElement',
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
				'resolveCollapseOptions',
				'resolveDismiss',
				'resolveDropdownOptions',
				'resolveDropdownToggle',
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

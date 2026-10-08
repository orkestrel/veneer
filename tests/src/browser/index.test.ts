import { requireValue } from '@orkestrel/test'
import { CLASS_NAMES } from '@src/core'
import { describe, expect, it } from 'vitest'
import { collectLeaves, isEngineRecord, joinKeys } from '../../setup.js'
import engine from '../../fixtures/bootstrap/engine.json?raw'
import carousel from 'bootstrap/js/src/carousel.js?raw'
import * as entry from '@src/browser'

describe('src browser entry', () => {
	it('exports the shared browser mechanics and their contracts at runtime', () => {
		expect(Object.keys(entry).sort()).toStrictEqual(
			[
				'TIME_DEFAULTS',
				'TIME_EVENTS',
				'Time',
				'createTime',
				'createTimePlugin',
				'SENTINEL_DEFAULTS',
				'SENTINEL_EVENTS',
				'Sentinel',
				'createSentinel',
				'createSentinelPlugin',
				'FULLSCREEN_DEFAULTS',
				'FULLSCREEN_EVENTS',
				'Fullscreen',
				'createFullscreen',
				'createFullscreenPlugin',
				'DRAG_DEFAULTS',
				'DRAG_EVENTS',
				'Drag',
				'createDrag',
				'createDragPlugin',
				'findSlot',
				'COPIER_DEFAULTS',
				'COPIER_EVENTS',
				'Copier',
				'createCopier',
				'createCopierPlugin',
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
				'findFocusable',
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

import engine from '../../fixtures/bootstrap/engine.json?raw'
import { requireValue } from '@orkestrel/test'
import * as entry from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { describe, expect, it } from 'vitest'
import { collectLeaves, isEngineRecord, joinKeys } from '../../setup.js'

describe('src browser entry', () => {
	it('exports the shared browser mechanics and their contracts at runtime', () => {
		expect(Object.keys(entry).sort()).toStrictEqual(
			[
				'Alert',
				'BROWSER_DEFAULTS',
				'Backdrop',
				'Button',
				'Carousel',
				'CONFIGURED',
				'Collapse',
				'DROPDOWN_ROUTES',
				'DROPDOWN_TOGGLE',
				'Dropdown',
				'ENGINE_ROUTES',
				'Engine',
				'HTML_ALLOWLIST',
				'HTML_URI_ATTRIBUTES',
				'HTML_URI_PATTERN',
				'LOCK_SELECTORS',
				'Lock',
				'Modal',
				'Offcanvas',
				'PLACEMENT_NAMES',
				'PLACEMENT_PROPERTIES',
				'Placement',
				'Popover',
				'Scrollspy',
				'Swipe',
				'TIP_TEMPLATES',
				'Tab',
				'TipRenderer',
				'Tip',
				'Tooltip',
				'Toast',
				'Trap',
				'UNDECLARED_CLASS_NAMES',
				'WIRE_EVENTS',
				'activateOverlay',
				'awaitTransition',
				'bindEventMap',
				'computeArrow',
				'computePlacementArea',
				'computePlacementBox',
				'computePlacementMargin',
				'configureComponent',
				'createAlert',
				'createButton',
				'createCarousel',
				'createCollapse',
				'createDropdown',
				'createEngine',
				'createModal',
				'createOffcanvas',
				'createPopover',
				'createScrollspy',
				'createTab',
				'createToast',
				'createTooltip',
				'emitEvent',
				'findFocusable',
				'findNext',
				'isBrowserElement',
				'isBrowserRecord',
				'isDisabled',
				'isFloatingPlacement',
				'isFloatingSide',
				'isInputAllowlist',
				'isTrigger',
				'isVisible',
				'parseDatum',
				'readInput',
				'readPlacement',
				'reflow',
				'resolveCarouselOptions',
				'resolveCollapseOptions',
				'resolveDropdownOptions',
				'resolveElement',
				'resolveModalOptions',
				'resolveOffcanvasOptions',
				'resolveOffset',
				'resolvePopper',
				'resolvePlacementFallbacks',
				'resolvePlacementInsets',
				'resolvePlacementOptions',
				'resolvePlacementOverflow',
				'resolveScalar',
				'resolveScrollspyOptions',
				'resolveSerializable',
				'resolveTargets',
				'resolveTipOptions',
				'resolveToastOptions',
				'restoreFocus',
				'sanitizeMarkup',
			].sort(),
		)
	})

	it('names exactly the engine writes no sheet rule declares, keyed by their segments', () => {
		const parsed: unknown = JSON.parse(engine)
		const record = requireValue(isEngineRecord(parsed) ? parsed : undefined)
		const undeclared = record.writes
			.filter(({ declared }) => declared === false)
			.map(({ name }) => name)
			.sort()
		const leaves = collectLeaves(entry.UNDECLARED_CLASS_NAMES)
		expect(undeclared).toEqual(['hide', 'modal-open'])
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

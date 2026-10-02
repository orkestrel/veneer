import type { ComponentInterface, DropdownInterface, EngineRoute } from './types.js'
import { CLASS_NAMES } from '../core/constants.js'

/** Connects dropdown lifetimes to document routing without expanding their public methods. */
export const DROPDOWN_ROUTES = Object.freeze(
	new WeakMap<DropdownInterface, (event: Event) => void>(),
)

/**
 * Names the classes the engine writes that no rule of Bootstrap's bundled sheet declares, keyed by hyphen segments.
 *
 * @remarks
 * `tests/fixtures/bootstrap/engine.json` marks each member `declared: false`: Bootstrap 5.3.8 adds `modal-open` to `document.body` while a modal shows (`node_modules/bootstrap/js/src/modal.js:116`) and adds `hide` to a hidden toast (`node_modules/bootstrap/js/src/toast.js:114`, deprecated in that source). Read every class a sheet rule declares from `CLASS_NAMES.bootstrap`, never from this group. Every group is frozen.
 *
 * @example
 * ```ts
 * UNDECLARED_CLASS_NAMES.modal.open // 'modal-open'
 * UNDECLARED_CLASS_NAMES.hide // 'hide'
 * ```
 */
export const UNDECLARED_CLASS_NAMES = /* @__PURE__ */ Object.freeze({
	hide: 'hide' as const,
	modal: /* @__PURE__ */ Object.freeze({
		open: 'modal-open' as const,
	}),
})

/** Maps one-word component hooks to Bootstrap wire events and the button notification. */
export const WIRE_EVENTS = Object.freeze({
	alert: Object.freeze({ close: 'close.bs.alert', remove: 'closed.bs.alert' }),
	button: Object.freeze({ toggle: 'toggle.vn.button' }),
	carousel: Object.freeze({ slide: 'slide.bs.carousel', change: 'slid.bs.carousel' }),
	collapse: Object.freeze({
		show: 'show.bs.collapse',
		open: 'shown.bs.collapse',
		hide: 'hide.bs.collapse',
		close: 'hidden.bs.collapse',
	}),
	dropdown: Object.freeze({
		show: 'show.bs.dropdown',
		open: 'shown.bs.dropdown',
		hide: 'hide.bs.dropdown',
		close: 'hidden.bs.dropdown',
	}),
	modal: Object.freeze({
		show: 'show.bs.modal',
		open: 'shown.bs.modal',
		hide: 'hide.bs.modal',
		close: 'hidden.bs.modal',
		prevent: 'hidePrevented.bs.modal',
	}),
	offcanvas: Object.freeze({
		show: 'show.bs.offcanvas',
		open: 'shown.bs.offcanvas',
		hide: 'hide.bs.offcanvas',
		close: 'hidden.bs.offcanvas',
		prevent: 'hidePrevented.bs.offcanvas',
	}),
	popover: Object.freeze({
		show: 'show.bs.popover',
		open: 'shown.bs.popover',
		hide: 'hide.bs.popover',
		close: 'hidden.bs.popover',
		insert: 'inserted.bs.popover',
	}),
	scrollspy: Object.freeze({ activate: 'activate.bs.scrollspy' }),
	tab: Object.freeze({
		show: 'show.bs.tab',
		open: 'shown.bs.tab',
		hide: 'hide.bs.tab',
		close: 'hidden.bs.tab',
	}),
	toast: Object.freeze({
		show: 'show.bs.toast',
		open: 'shown.bs.toast',
		hide: 'hide.bs.toast',
		close: 'hidden.bs.toast',
	}),
	tooltip: Object.freeze({
		show: 'show.bs.tooltip',
		open: 'shown.bs.tooltip',
		hide: 'hide.bs.tooltip',
		close: 'hidden.bs.tooltip',
		insert: 'inserted.bs.tooltip',
	}),
})

/** Selects an enabled dropdown toggle, as Bootstrap's data API and keyboard handler do (`node_modules/bootstrap/js/src/dropdown.js:55`). */
export const DROPDOWN_TOGGLE = '[data-bs-toggle="dropdown"]:not(.disabled):not(:disabled)'

/** Marks each component a factory built from explicit options, so a later factory call keeps it where it replaces one the boot or the data API built from markup alone. */
export const CONFIGURED: WeakSet<ComponentInterface> = new WeakSet()

/** Lists capture-phase routes and boot selectors whose plugin adapters the families install. */
export const ENGINE_ROUTES: readonly EngineRoute[] = Object.freeze([
	Object.freeze({
		plugin: 'alert',
		event: 'click',
		selector: '[data-bs-dismiss="alert"]',
		action: 'dismiss',
		target: 'dismiss',
		guard: true,
	}),
	Object.freeze({
		plugin: 'toast',
		event: 'click',
		selector: '[data-bs-dismiss="toast"]',
		action: 'dismiss',
		target: 'dismiss',
		guard: true,
	}),
	Object.freeze({
		plugin: 'modal',
		event: 'click',
		selector: '[data-bs-dismiss="modal"]',
		action: 'dismiss',
		target: 'dismiss',
		guard: true,
	}),
	Object.freeze({
		plugin: 'offcanvas',
		event: 'click',
		selector: '[data-bs-dismiss="offcanvas"]',
		action: 'dismiss',
		target: 'dismiss',
		guard: true,
	}),
	Object.freeze({
		plugin: 'button',
		event: 'click',
		selector: '[data-bs-toggle="button"]',
		action: 'toggle',
		target: 'self',
	}),
	Object.freeze({
		plugin: 'collapse',
		event: 'click',
		selector: '[data-bs-toggle="collapse"]',
		action: 'toggle',
		target: 'selector',
	}),
	Object.freeze({
		plugin: 'dropdown',
		event: 'click',
		selector: DROPDOWN_TOGGLE,
		action: 'toggle',
		target: 'self',
	}),
	Object.freeze({
		plugin: 'modal',
		event: 'click',
		selector: '[data-bs-toggle="modal"]',
		action: 'toggle',
		target: 'selector',
	}),
	Object.freeze({
		plugin: 'offcanvas',
		event: 'click',
		selector: '[data-bs-toggle="offcanvas"]',
		action: 'toggle',
		target: 'selector',
		guard: true,
	}),
	Object.freeze({
		plugin: 'tab',
		event: 'click',
		selector: '[data-bs-toggle="tab"], [data-bs-toggle="pill"], [data-bs-toggle="list"]',
		action: 'toggle',
		target: 'self',
		guard: true,
	}),
	Object.freeze({
		plugin: 'tooltip',
		event: 'click',
		selector: '[data-bs-toggle="tooltip"]',
		action: 'toggle',
		target: 'self',
	}),
	Object.freeze({
		plugin: 'popover',
		event: 'click',
		selector: '[data-bs-toggle="popover"]',
		action: 'toggle',
		target: 'self',
	}),
	Object.freeze({
		plugin: 'carousel',
		event: 'click',
		selector: '[data-bs-slide], [data-bs-slide-to]',
		action: 'slide',
		target: 'selector',
		gate: `.${CLASS_NAMES.bootstrap.components.carousel.base}`,
	}),
	Object.freeze({
		plugin: 'dropdown',
		event: 'keydown',
		selector: `${DROPDOWN_TOGGLE}, .${CLASS_NAMES.bootstrap.components.dropdown.menu.base}`,
		action: 'key',
		target: 'dropdown',
	}),
	Object.freeze({
		plugin: 'carousel',
		event: 'load',
		selector: '[data-bs-ride="carousel"]',
		action: 'load',
		target: 'self',
	}),
	Object.freeze({
		plugin: 'scrollspy',
		event: 'load',
		selector: '[data-bs-spy="scroll"]',
		action: 'load',
		target: 'self',
	}),
	Object.freeze({
		plugin: 'offcanvas',
		event: 'load',
		selector: `.${CLASS_NAMES.bootstrap.components.offcanvas.base}.${CLASS_NAMES.bootstrap.composables.show}`,
		action: 'load',
		target: 'self',
	}),
	Object.freeze({
		plugin: 'tab',
		event: 'load',
		selector: `[data-bs-toggle="tab"].${CLASS_NAMES.bootstrap.composables.active}, [data-bs-toggle="pill"].${CLASS_NAMES.bootstrap.composables.active}, [data-bs-toggle="list"].${CLASS_NAMES.bootstrap.composables.active}`,
		action: 'load',
		target: 'self',
	}),
	Object.freeze({
		plugin: 'tooltip',
		event: 'load',
		selector: '[data-bs-toggle="tooltip"]',
		action: 'load',
		target: 'self',
	}),
	Object.freeze({
		plugin: 'popover',
		event: 'load',
		selector: '[data-bs-toggle="popover"]',
		action: 'load',
		target: 'self',
	}),
])

/** Names Bootstrap's fixed and sticky content selectors for scrollbar compensation. */
export const LOCK_SELECTORS = Object.freeze({
	fixed: `.${CLASS_NAMES.bootstrap.components.fixed.top}, .${CLASS_NAMES.bootstrap.components.fixed.bottom}, .is-fixed, .${CLASS_NAMES.bootstrap.components.sticky.top}`,
	sticky: `.${CLASS_NAMES.bootstrap.components.sticky.top}`,
})

/** Lists Bootstrap's allowed HTML tags and attributes, including the aria attribute pattern. */
export const HTML_ALLOWLIST: Readonly<Record<string, ReadonlyArray<string | RegExp>>> =
	Object.freeze({
		'*': Object.freeze(['class', 'dir', 'id', 'lang', 'role', /^aria-[\w-]*$/i]),
		a: Object.freeze(['target', 'href', 'title', 'rel']),
		area: Object.freeze([]),
		b: Object.freeze([]),
		br: Object.freeze([]),
		col: Object.freeze([]),
		code: Object.freeze([]),
		dd: Object.freeze([]),
		div: Object.freeze([]),
		dl: Object.freeze([]),
		dt: Object.freeze([]),
		em: Object.freeze([]),
		hr: Object.freeze([]),
		h1: Object.freeze([]),
		h2: Object.freeze([]),
		h3: Object.freeze([]),
		h4: Object.freeze([]),
		h5: Object.freeze([]),
		h6: Object.freeze([]),
		i: Object.freeze([]),
		img: Object.freeze(['src', 'srcset', 'alt', 'title', 'width', 'height']),
		li: Object.freeze([]),
		ol: Object.freeze([]),
		p: Object.freeze([]),
		pre: Object.freeze([]),
		s: Object.freeze([]),
		small: Object.freeze([]),
		span: Object.freeze([]),
		sub: Object.freeze([]),
		sup: Object.freeze([]),
		strong: Object.freeze([]),
		u: Object.freeze([]),
		ul: Object.freeze([]),
	})

/** Lists attributes whose allowed values must also satisfy Bootstrap's URI pattern. */
export const HTML_URI_ATTRIBUTES: readonly string[] = Object.freeze([
	'background',
	'cite',
	'href',
	'itemtype',
	'longdesc',
	'poster',
	'src',
	'xlink:href',
])

/** Matches Bootstrap's accepted URI forms while refusing a javascript scheme. */
export const HTML_URI_PATTERN = /^(?!javascript:)(?:[a-z0-9+.-]+:|[^&:/?#]*(?:[/?#]|$))/i

/** Supplies Bootstrap tooltip and popover templates using the declared class registry. */
export const TIP_TEMPLATES = Object.freeze({
	tooltip: `<div class="${CLASS_NAMES.bootstrap.components.tooltip.base}" role="tooltip"><div class="${CLASS_NAMES.bootstrap.components.tooltip.arrow}"></div><div class="${CLASS_NAMES.bootstrap.components.tooltip.inner}"></div></div>`,
	popover: `<div class="${CLASS_NAMES.bootstrap.components.popover.base}" role="tooltip"><div class="${CLASS_NAMES.bootstrap.components.popover.arrow}"></div><h3 class="${CLASS_NAMES.bootstrap.components.popover.header}"></h3><div class="${CLASS_NAMES.bootstrap.components.popover.body}"></div></div>`,
})

/** Supplies Bootstrap scalar defaults used by the grouped option projections. */
export const BROWSER_DEFAULTS = Object.freeze({
	carousel: Object.freeze({
		interval: 5000,
		keyboard: true,
		pause: 'hover',
		ride: false,
		touch: true,
		wrap: true,
	}),
	collapse: Object.freeze({ toggle: true }),
	dropdown: Object.freeze({ distance: 2, display: 'dynamic', reference: 'toggle' }),
	modal: Object.freeze({ backdrop: true, keyboard: true, focus: true }),
	offcanvas: Object.freeze({ backdrop: true, keyboard: true, scroll: false }),
	scrollspy: Object.freeze({
		margin: '0px 0px -25%',
		threshold: Object.freeze([0.1, 0.5, 1]),
		smooth: false,
	}),
	toast: Object.freeze({ animation: true, autohide: true, delay: 5000 }),
	tooltip: Object.freeze({
		animation: true,
		placement: 'top',
		distance: 6,
		trigger: 'hover focus',
	}),
	popover: Object.freeze({ animation: true, placement: 'right', distance: 8, trigger: 'click' }),
	fallback: Object.freeze(['top', 'right', 'bottom', 'left'] as const),
})

/** Names the placement attribute and the physical sides used in fallback ranking. */
export const PLACEMENT_NAMES = Object.freeze({
	attribute: 'data-popper-placement',
	sides: Object.freeze(['top', 'bottom', 'right', 'left'] as const),
})

/** Lists inline properties restored after a floating lifetime ends. */
export const PLACEMENT_PROPERTIES = Object.freeze({
	reference: Object.freeze(['anchor-name']),
	element: Object.freeze([
		'position',
		'position-anchor',
		'position-area',
		'position-try-fallbacks',
		'top',
		'right',
		'bottom',
		'left',
		'margin-top',
		'margin-right',
		'margin-bottom',
		'margin-left',
		'translate',
		'width',
	]),
	arrow: Object.freeze(['position', 'top', 'left', 'translate']),
})

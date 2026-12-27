import type {
	BootstrapAlertEventMap,
	BootstrapButtonEventMap,
	BootstrapCarouselEventMap,
	BootstrapCollapseEventMap,
	BootstrapDropdownEventMap,
	BootstrapModalEventMap,
	BootstrapOffcanvasEventMap,
	BootstrapScrollspyEventMap,
	BootstrapTabEventMap,
	BootstrapToastEventMap,
	VeneerToasterEventMap,
	VeneerToasterOptions,
	BootstrapTooltipEventMap,
	BootstrapTipProfile,
	FloatingPlacement,
	VeneerCopierEventMap,
	VeneerCopierOptions,
	VeneerConfirmEventMap,
	VeneerConfirmOptions,
	VeneerFollowEventMap,
	VeneerDragEventMap,
	VeneerDragOptions,
	VeneerFullscreenEventMap,
	VeneerFullscreenOptions,
	VeneerModeChoice,
	VeneerModeEventMap,
	VeneerModeOptions,
	VeneerFormEventMap,
	VeneerFormOptions,
	VeneerTableEventMap,
	VeneerTableOptions,
	VeneerTimeEventMap,
	VeneerTimeOptions,
	VeneerTimerEventMap,
	VeneerTimerOptions,
	VeneerPasswordEventMap,
	VeneerPasswordOptions,
	VeneerPasswordRule,
	VeneerCalendarEventMap,
	VeneerCalendarOptions,
	VeneerWizardEventMap,
	VeneerWizardOptions,
	VeneerPlayerEventMap,
	VeneerPlayerOptions,
	VeneerPopoutEventMap,
	VeneerPopoutOptions,
	VeneerWakeEventMap,
	VeneerWakeOptions,
	VeneerIntakeEventMap,
	VeneerAttachEventMap,
	VeneerSplitterEventMap,
	VeneerTreeEventMap,
	VeneerSplitterOptions,
	VeneerResizerEventMap,
	VeneerResizerOptions,
	VeneerAutocompleteEventMap,
	VeneerAutocompleteOptions,
	VeneerPaletteEventMap,
	VeneerPaletteOptions,
	VeneerRoveOptions,
	VeneerOverflowEventMap,
	VeneerOverflowOptions,
	VeneerEditorCommand,
	VeneerEditorEventMap,
	VeneerEditorOptions,
	VeneerComboboxEventMap,
	VeneerComboboxOptions,
	VeneerTaggerEventMap,
} from './types.js'
import { CLASS_NAMES } from '@src/core'

/**
 * Names the classes the engine reads or writes that no rule of Bootstrap's bundled sheet declares, keyed by hyphen segments.
 *
 * @remarks
 * `tests/fixtures/bootstrap/engine.json` marks each written member `declared: false`: Bootstrap 5.3.8 adds `modal-open` to `document.body` while a modal shows (`node_modules/bootstrap/js/src/modal.js:116`) and adds `hide` to a hidden toast (`node_modules/bootstrap/js/src/toast.js:114`, deprecated in that source). The engine reads `slide` on a carousel host, and a slide waits for its item transition only when the host carries it (`node_modules/bootstrap/js/src/carousel.js:372`). Read every class a sheet rule declares from `CLASS_NAMES.bootstrap`, never from this group. Every group is frozen.
 *
 * @example
 * ```ts
 * UNDECLARED_CLASS_NAMES.modal.open // 'modal-open'
 * UNDECLARED_CLASS_NAMES.hide // 'hide'
 * UNDECLARED_CLASS_NAMES.slide // 'slide'
 * ```
 */
export const UNDECLARED_CLASS_NAMES = /* @__PURE__ */ Object.freeze({
	hide: 'hide' as const,
	modal: /* @__PURE__ */ Object.freeze({
		open: 'modal-open' as const,
	}),
	slide: 'slide' as const,
})

/** Maps alert hooks to their wire events. */
export const BOOTSTRAP_ALERT_EVENTS: Readonly<Record<keyof BootstrapAlertEventMap, string>> =
	Object.freeze({
		close: 'close.bs.alert',
		closed: 'closed.bs.alert',
	})

/** Maps button hooks to their wire events. */
export const BOOTSTRAP_BUTTON_EVENTS: Readonly<Record<keyof BootstrapButtonEventMap, string>> =
	Object.freeze({
		toggle: 'toggle.vn.button',
	})

/** Maps carousel hooks to their wire events. */
export const BOOTSTRAP_CAROUSEL_EVENTS: Readonly<Record<keyof BootstrapCarouselEventMap, string>> =
	Object.freeze({
		slide: 'slide.bs.carousel',
		slid: 'slid.bs.carousel',
	})

/** Supplies Bootstrap carousel option defaults. */
export const BOOTSTRAP_CAROUSEL_DEFAULTS = Object.freeze({
	interval: 5000,
	keyboard: true,
	pause: 'hover',
	ride: false,
	touch: true,
	wrap: true,
})

/** Maps collapse hooks to their wire events. */
export const BOOTSTRAP_COLLAPSE_EVENTS: Readonly<Record<keyof BootstrapCollapseEventMap, string>> =
	Object.freeze({
		show: 'show.bs.collapse',
		shown: 'shown.bs.collapse',
		hide: 'hide.bs.collapse',
		hidden: 'hidden.bs.collapse',
	})

/** Supplies Bootstrap collapse option defaults. */
export const BOOTSTRAP_COLLAPSE_DEFAULTS = Object.freeze({
	parent: null,
	toggle: true,
	searchable: false,
})

/** Maps dropdown hooks to their wire events. */
export const BOOTSTRAP_DROPDOWN_EVENTS: Readonly<Record<keyof BootstrapDropdownEventMap, string>> =
	Object.freeze({
		show: 'show.bs.dropdown',
		shown: 'shown.bs.dropdown',
		hide: 'hide.bs.dropdown',
		hidden: 'hidden.bs.dropdown',
	})

/** Supplies Bootstrap dropdown option defaults. */
export const BOOTSTRAP_DROPDOWN_DEFAULTS = Object.freeze({
	distance: 2,
	display: 'dynamic',
	reference: 'toggle',
})

/** Maps modal hooks to their wire events. */
export const BOOTSTRAP_MODAL_EVENTS: Readonly<Record<keyof BootstrapModalEventMap, string>> =
	Object.freeze({
		show: 'show.bs.modal',
		shown: 'shown.bs.modal',
		hide: 'hide.bs.modal',
		hidden: 'hidden.bs.modal',
		hidePrevented: 'hidePrevented.bs.modal',
	})

/** Supplies Bootstrap modal option defaults. */
export const BOOTSTRAP_MODAL_DEFAULTS = Object.freeze({
	backdrop: true,
	focus: true,
	keyboard: true,
	returnFocus: false,
})

/** Maps offcanvas hooks to their wire events. */
export const BOOTSTRAP_OFFCANVAS_EVENTS: Readonly<
	Record<keyof BootstrapOffcanvasEventMap, string>
> = Object.freeze({
	show: 'show.bs.offcanvas',
	shown: 'shown.bs.offcanvas',
	hide: 'hide.bs.offcanvas',
	hidden: 'hidden.bs.offcanvas',
	hidePrevented: 'hidePrevented.bs.offcanvas',
})

/** Supplies Bootstrap offcanvas option defaults. */
export const BOOTSTRAP_OFFCANVAS_DEFAULTS = Object.freeze({
	backdrop: true,
	keyboard: true,
	scroll: false,
	returnFocus: false,
})

/** Maps scrollspy hooks to their wire events. */
export const BOOTSTRAP_SCROLLSPY_EVENTS: Readonly<
	Record<keyof BootstrapScrollspyEventMap, string>
> = Object.freeze({
	activate: 'activate.bs.scrollspy',
})

/** Supplies Bootstrap scrollspy option defaults. */
export const BOOTSTRAP_SCROLLSPY_DEFAULTS = Object.freeze({
	offset: null,
	rootMargin: '0px 0px -25%',
	smoothScroll: false,
	target: null,
	threshold: Object.freeze([0.1, 0.5, 1]),
	edges: false,
})

/** Maps tab hooks to their wire events. */
export const BOOTSTRAP_TAB_EVENTS: Readonly<Record<keyof BootstrapTabEventMap, string>> =
	Object.freeze({
		show: 'show.bs.tab',
		shown: 'shown.bs.tab',
		hide: 'hide.bs.tab',
		hidden: 'hidden.bs.tab',
	})

/** Maps toast hooks to their wire events. */
export const BOOTSTRAP_TOAST_EVENTS: Readonly<Record<keyof BootstrapToastEventMap, string>> =
	Object.freeze({
		show: 'show.bs.toast',
		shown: 'shown.bs.toast',
		hide: 'hide.bs.toast',
		hidden: 'hidden.bs.toast',
	})

/** Supplies Bootstrap toast option defaults. */
export const BOOTSTRAP_TOAST_DEFAULTS = Object.freeze({
	animation: true,
	autohide: true,
	delay: 5000,
	overlay: false,
})

/** Supplies toast stack capacity, ordinary duration, and order defaults. */
export const VENEER_TOASTER_DEFAULTS: Required<
	Pick<VeneerToasterOptions, 'limit' | 'delay' | 'order'>
> = Object.freeze({ limit: 3, delay: 5000, order: 'ascending' })

/** Sets the shortest time in milliseconds that a toast keeps after a hold of the timers ends. */
export const VENEER_TOASTER_FLOOR = 2000

/** Sets the time in milliseconds that a live channel of a toast stack holds one text. */
export const VENEER_TOASTER_GAP = 100

/** Maps stack hooks to their wire events. */
export const VENEER_TOASTER_EVENTS: Readonly<Record<keyof VeneerToasterEventMap, string>> =
	Object.freeze({
		admit: 'admit.vn.toaster',
		release: 'release.vn.toaster',
	})

/** Maps tip profile hooks to Bootstrap wire events. */
export const BOOTSTRAP_TIP_EVENTS: Readonly<
	Record<BootstrapTipProfile, Readonly<Record<keyof BootstrapTooltipEventMap, string>>>
> = Object.freeze({
	tooltip: Object.freeze({
		show: 'show.bs.tooltip',
		shown: 'shown.bs.tooltip',
		hide: 'hide.bs.tooltip',
		hidden: 'hidden.bs.tooltip',
		inserted: 'inserted.bs.tooltip',
	}),
	popover: Object.freeze({
		show: 'show.bs.popover',
		shown: 'shown.bs.popover',
		hide: 'hide.bs.popover',
		hidden: 'hidden.bs.popover',
		inserted: 'inserted.bs.popover',
	}),
})

/** Supplies Bootstrap tip defaults by profile, and Veneer's 8 px of padding inside the boundary. */
export const BOOTSTRAP_TIP_DEFAULTS = Object.freeze({
	tooltip: Object.freeze({
		animation: true,
		placement: 'top',
		distance: 6,
		padding: 8,
		trigger: 'hover focus',
	}),
	popover: Object.freeze({
		animation: true,
		placement: 'right',
		distance: 8,
		padding: 8,
		trigger: 'click',
	}),
})

/** Lists Bootstrap tip fallback sides in preference order. */
export const BOOTSTRAP_TIP_FALLBACK: readonly FloatingPlacement[] = Object.freeze([
	'top',
	'right',
	'bottom',
	'left',
])

/** Selects an enabled dropdown toggle, as Bootstrap's data API and keyboard handler do (`node_modules/bootstrap/js/src/dropdown.js:55`). */
export const BOOTSTRAP_DROPDOWN_TOGGLE = '[data-bs-toggle="dropdown"]:not(.disabled):not(:disabled)'

/** Selects a dropdown item that opens a submenu: a toggle directly inside a `dropend` of its menu. */
export const BOOTSTRAP_DROPDOWN_SUBMENU = `.${CLASS_NAMES.bootstrap.components.dropdown.menu.base} .${CLASS_NAMES.bootstrap.components.dropend} > .${CLASS_NAMES.bootstrap.components.dropdown.item.base}[data-bs-toggle="dropdown"]`

/** Sets how long a pointer rests on a dropdown item before its submenu opens, in milliseconds. */
export const BOOTSTRAP_DROPDOWN_HOVER_DELAY = 150

/** Lists the classes a submenu takes while it opens under its item, because neither side has room for it. */
export const BOOTSTRAP_DROPDOWN_INLINE_CLASSES: readonly string[] = Object.freeze([
	CLASS_NAMES.bootstrap.utilities.position.static,
	CLASS_NAMES.bootstrap.utilities.ms['3'],
	CLASS_NAMES.bootstrap.utilities.py['0'],
	CLASS_NAMES.bootstrap.utilities.border['0'],
])

/** Names Bootstrap's fixed and sticky content selectors for scrollbar compensation. */
export const BOOTSTRAP_LOCK_SELECTORS = Object.freeze({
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
export const BOOTSTRAP_TIP_TEMPLATES = Object.freeze({
	tooltip: `<div class="${CLASS_NAMES.bootstrap.components.tooltip.base}" role="tooltip"><div class="${CLASS_NAMES.bootstrap.components.tooltip.arrow}"></div><div class="${CLASS_NAMES.bootstrap.components.tooltip.inner}"></div></div>`,
	popover: `<div class="${CLASS_NAMES.bootstrap.components.popover.base}" role="tooltip"><div class="${CLASS_NAMES.bootstrap.components.popover.arrow}"></div><h3 class="${CLASS_NAMES.bootstrap.components.popover.header}"></h3><div class="${CLASS_NAMES.bootstrap.components.popover.body}"></div></div>`,
})

/** Maps each tip profile to its content selectors and keys. */
export const BOOTSTRAP_TIP_SLOTS = Object.freeze({
	tooltip: Object.freeze([
		Object.freeze({
			selector: `.${CLASS_NAMES.bootstrap.components.tooltip.inner}`,
			key: 'title' as const,
		}),
	]),
	popover: Object.freeze([
		Object.freeze({
			selector: `.${CLASS_NAMES.bootstrap.components.popover.header}`,
			key: 'title' as const,
		}),
		Object.freeze({
			selector: `.${CLASS_NAMES.bootstrap.components.popover.body}`,
			key: 'body' as const,
		}),
	]),
})

/** Supplies the automatic placement class for each tip profile. */
export const BOOTSTRAP_TIP_CLASSES = Object.freeze({
	tooltip: CLASS_NAMES.bootstrap.components.bs.tooltip.auto,
	popover: CLASS_NAMES.bootstrap.components.bs.popover.auto,
})

/** Selects the placement arrow for each tip profile. */
export const BOOTSTRAP_TIP_ARROWS = Object.freeze({
	tooltip: `.${CLASS_NAMES.bootstrap.components.tooltip.arrow}`,
	popover: `.${CLASS_NAMES.bootstrap.components.popover.arrow}`,
})

/** Names the placement attribute and the physical sides used in fallback ranking. */
export const BOOTSTRAP_PLACEMENT_NAMES = Object.freeze({
	attribute: 'data-popper-placement',
	sides: Object.freeze(['top', 'bottom', 'right', 'left'] as const),
})

/** Lists inline properties restored after a floating lifetime ends. */
export const BOOTSTRAP_PLACEMENT_PROPERTIES = Object.freeze({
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

/** Maps copy hooks to their wire events. */
export const VENEER_COPIER_EVENTS: Readonly<Record<keyof VeneerCopierEventMap, string>> =
	Object.freeze({
		copy: 'copy.vn.copier',
		result: 'result.vn.copier',
	})

/** Supplies copy options with no initial hooks. */
export const VENEER_COPIER_DEFAULTS: VeneerCopierOptions &
	Required<Pick<VeneerCopierOptions, 'duration' | 'failure'>> = Object.freeze({
	duration: 2000,
	failure: 'Failed',
})

/** Sets how long a copy button shows its result label and paint, success or failure, in milliseconds. */
export const VENEER_COPIER_DURATION = VENEER_COPIER_DEFAULTS.duration

/** Sets how long a clipboard write runs before its button shows a spinner, in milliseconds. */
export const VENEER_COPIER_DELAY = 200

/**
 * Holds the glyph paths a copy button shows in the place of its icon: a check for `copied` and an x for `failed`, Bootstrap Icons `check-lg` and `x-lg` on a 16 by 16 grid.
 * @example
 * VENEER_COPIER_ICONS.copied.startsWith('M12.736') // true
 */
export const VENEER_COPIER_ICONS: Readonly<Record<'copied' | 'failed', string>> = Object.freeze({
	copied:
		'M12.736 3.97a.733.733 0 0 1 1.047 0c.286.289.29.756.01 1.05L7.88 12.01a.733.733 0 0 1-1.065.02L3.217 8.384a.757.757 0 0 1 0-1.06.733.733 0 0 1 1.047 0l3.052 3.093 5.4-6.425z',
	failed:
		'M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8z',
})

/** Maps confirmation hooks to their wire events. */
export const VENEER_CONFIRM_EVENTS: Readonly<Record<keyof VeneerConfirmEventMap, string>> =
	Object.freeze({
		arm: 'arm.vn.confirm',
		disarm: 'disarm.vn.confirm',
	})

/** Supplies confirmation options with no initial hooks. */
export const VENEER_CONFIRM_DEFAULTS: VeneerConfirmOptions &
	Required<Pick<VeneerConfirmOptions, 'duration' | 'kept'>> = Object.freeze({
	duration: 5000,
	kept: false,
})

/** Sets how long an armed button waits for its second press, in milliseconds. */
export const VENEER_CONFIRM_DURATION = VENEER_CONFIRM_DEFAULTS.duration

/**
 * Draws the armed button's warning glyph, Bootstrap Icons 1.13.2 `exclamation-triangle-fill`, on a 16 by 16 view box.
 * @example
 * VENEER_CONFIRM_ICON.startsWith('M8.982') // true
 */
export const VENEER_CONFIRM_ICON =
	'M8.982 1.566a1.13 1.13 0 0 0-1.96 0L.165 13.233c-.457.778.091 1.767.98 1.767h13.713c.889 0 1.438-.99.98-1.767zM8 5c.535 0 .954.462.9.995l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 5.995A.905.905 0 0 1 8 5m.002 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2'

/** Maps settled following hooks to their wire events. */
export const VENEER_FOLLOW_EVENTS: Readonly<Record<keyof VeneerFollowEventMap, string>> =
	Object.freeze({
		follow: 'follow.vn.follow',
		leave: 'leave.vn.follow',
	})

/** Maps sortable-list hooks to their wire events. */
export const VENEER_DRAG_EVENTS: Readonly<Record<keyof VeneerDragEventMap, string>> = Object.freeze(
	{
		start: 'start.vn.drag',
		move: 'move.vn.drag',
		end: 'end.vn.drag',
	},
)

/** Supplies sortable-list options with no initial hooks. */
export const VENEER_DRAG_DEFAULTS: VeneerDragOptions = Object.freeze({})

/** Sets the CSS pixel distance that a touch or pen press travels before its drag starts. */
export const VENEER_DRAG_SLOP = 15

/** Sets the auto-scroll edge-zone depth and the largest per-move step in CSS pixels. */
export const VENEER_DRAG_SCROLL: Readonly<{ zone: number; step: number }> = Object.freeze({
	zone: 48,
	step: 24,
})

/** Maps fullscreen hooks to their wire events. */
export const VENEER_FULLSCREEN_EVENTS: Readonly<Record<keyof VeneerFullscreenEventMap, string>> =
	Object.freeze({
		enter: 'enter.vn.fullscreen',
		exit: 'exit.vn.fullscreen',
		change: 'change.vn.fullscreen',
		error: 'error.vn.fullscreen',
	})

/** Supplies fullscreen options with no initial hooks. */
export const VENEER_FULLSCREEN_DEFAULTS: VeneerFullscreenOptions = Object.freeze({})

/**
 * Maps color mode hooks to their wire events.
 * @example
 * VENEER_MODE_EVENTS.change // 'change.vn.mode'
 */
export const VENEER_MODE_EVENTS: Readonly<Record<keyof VeneerModeEventMap, string>> = Object.freeze(
	{
		change: 'change.vn.mode',
	},
)

/**
 * Supplies the first color mode choice, the system's preference.
 * @example
 * VENEER_MODE_DEFAULTS.choice // 'system'
 */
export const VENEER_MODE_DEFAULTS: Required<Pick<VeneerModeOptions, 'choice'>> = Object.freeze({
	choice: 'system',
})

/**
 * Lists the color mode choices the engine reads from a host's `data-vn-mode`; any other value counts as absent.
 * @example
 * VENEER_MODE_CHOICES.includes('system') // true
 */
export const VENEER_MODE_CHOICES: readonly VeneerModeChoice[] = Object.freeze([
	'light',
	'dark',
	'system',
])

/** Maps unsaved-changes and render hooks to their wire events. */
export const VENEER_FORM_EVENTS: Readonly<Record<keyof VeneerFormEventMap, string>> = Object.freeze(
	{
		dirty: 'dirty.vn.form',
		clean: 'clean.vn.form',
		render: 'render.vn.form',
	},
)

/** Supplies unsaved-changes options with no initial hooks and no feedback reservation. */
export const VENEER_FORM_DEFAULTS: VeneerFormOptions = Object.freeze({
	guarded: true,
	reserved: false,
})

/** Maps native table hooks to their wire events. */
export const VENEER_TABLE_EVENTS: Readonly<Record<keyof VeneerTableEventMap, string>> =
	Object.freeze({
		sort: 'sort.vn.table',
		render: 'render.vn.table',
		error: 'error.vn.table',
	})

/** Supplies column sorting options with no initial hooks. */
export const VENEER_TABLE_DEFAULTS: VeneerTableOptions = Object.freeze({})

/** Maps relative-time hooks to their wire events. */
export const VENEER_TIME_EVENTS: Readonly<Record<keyof VeneerTimeEventMap, string>> = Object.freeze(
	{
		change: 'change.vn.time',
		tick: 'tick.vn.time',
		error: 'error.vn.time',
	},
)

/** Supplies relative-time options with no initial hooks. */
export const VENEER_TIME_DEFAULTS: VeneerTimeOptions = Object.freeze({})

/** Maps timer hooks to their wire events. */
export const VENEER_TIMER_EVENTS: Readonly<Record<keyof VeneerTimerEventMap, string>> =
	Object.freeze({
		start: 'start.vn.timer',
		pause: 'pause.vn.timer',
		resume: 'resume.vn.timer',
		lap: 'lap.vn.timer',
		mark: 'mark.vn.timer',
		end: 'end.vn.timer',
		clear: 'clear.vn.timer',
	})

/** Supplies timer options that count up, with no marks and no initial hooks. */
export const VENEER_TIMER_DEFAULTS: VeneerTimerOptions = Object.freeze({})

/** Maps password hooks to their wire events. */
export const VENEER_PASSWORD_EVENTS: Readonly<Record<keyof VeneerPasswordEventMap, string>> =
	Object.freeze({ state: 'state.vn.password' })

/** Supplies password options that hide revealed text 5 s after the focus leaves, with no initial hooks. */
export const VENEER_PASSWORD_DEFAULTS: VeneerPasswordOptions &
	Required<Pick<VeneerPasswordOptions, 'duration'>> = Object.freeze({ duration: 5000 })

/** Lists the rules a password field can state. */
export const VENEER_PASSWORD_RULES: readonly VeneerPasswordRule[] = Object.freeze([
	'length',
	'lower',
	'upper',
	'digit',
	'symbol',
	'differ',
	'match',
])

/** Maps calendar hooks to their wire events. */
export const VENEER_CALENDAR_EVENTS: Readonly<Record<keyof VeneerCalendarEventMap, string>> =
	Object.freeze({
		select: 'select.vn.calendar',
		change: 'change.vn.calendar',
		view: 'view.vn.calendar',
	})

/** Supplies calendar options that choose one day, with no limits, no marks, and no initial hooks. */
export const VENEER_CALENDAR_DEFAULTS: VeneerCalendarOptions = Object.freeze({ ranged: false })

/** Maps wizard hooks to their wire events. */
export const VENEER_WIZARD_EVENTS: Readonly<Record<keyof VeneerWizardEventMap, string>> =
	Object.freeze({
		show: 'move.vn.wizard',
		change: 'change.vn.wizard',
	})

/** Supplies wizard options with no initial hooks. */
export const VENEER_WIZARD_DEFAULTS: VeneerWizardOptions = Object.freeze({})

/** Maps player hooks to their wire events. */
export const VENEER_PLAYER_EVENTS: Readonly<Record<keyof VeneerPlayerEventMap, string>> =
	Object.freeze({
		play: 'play.vn.player',
		change: 'change.vn.player',
		end: 'end.vn.player',
		track: 'track.vn.player',
		error: 'error.vn.player',
	})

/** Supplies player options that let two players play at one time, with no initial hooks. */
export const VENEER_PLAYER_DEFAULTS: VeneerPlayerOptions = Object.freeze({ yielding: false })

/** Maps small window hooks to their wire events. */
export const VENEER_POPOUT_EVENTS: Readonly<Record<keyof VeneerPopoutEventMap, string>> =
	Object.freeze({
		enter: 'enter.vn.popout',
		exit: 'exit.vn.popout',
		change: 'change.vn.popout',
		error: 'error.vn.popout',
	})

/** Supplies small window options with no initial hooks. */
export const VENEER_POPOUT_DEFAULTS: VeneerPopoutOptions = Object.freeze({})

/** Lists the units a timer shows, largest first, with the milliseconds of each and the count at which it turns over. */
export const VENEER_TIMER_UNITS: ReadonlyArray<
	Readonly<{ unit: 'day' | 'hour' | 'minute' | 'second'; span: number; size: number }>
> = Object.freeze([
	Object.freeze({ unit: 'day', span: 86_400_000, size: Infinity }),
	Object.freeze({ unit: 'hour', span: 3_600_000, size: 24 }),
	Object.freeze({ unit: 'minute', span: 60_000, size: 60 }),
	Object.freeze({ unit: 'second', span: 1000, size: 60 }),
])

/** Maps screen wake lock hooks to their wire events. */
export const VENEER_WAKE_EVENTS: Readonly<Record<keyof VeneerWakeEventMap, string>> = Object.freeze(
	{
		acquire: 'acquire.vn.wake',
		release: 'release.vn.wake',
		change: 'change.vn.wake',
		error: 'error.vn.wake',
	},
)

/** Supplies screen wake lock options with no initial hooks. */
export const VENEER_WAKE_DEFAULTS: VeneerWakeOptions = Object.freeze({})

/** Maps file admission hooks to their wire events. */
export const VENEER_INTAKE_EVENTS: Readonly<Record<keyof VeneerIntakeEventMap, string>> =
	Object.freeze({
		intake: 'intake.vn.intake',
		accept: 'accept.vn.intake',
		refuse: 'refuse.vn.intake',
	})

/**
 * Matches normalized exact MIME spelling with HTTP token punctuation and no parameters.
 * @remarks
 * Uses the HTTP token code points defined by the MIME Sniffing Standard. Whole-component
 * wildcards are excluded here; Intake admits only its explicit image, audio, and video families.
 * @example
 * VENEER_INTAKE_MIME.test('application/x-review~draft') // true
 */
export const VENEER_INTAKE_MIME =
	/^(?!\*\/|[^/]+\/\*$)[a-z0-9!#$%&'*+.^_`|~-]+\/[a-z0-9!#$%&'*+.^_`|~-]+$(?![\s\S])/u

/** Maps retained file selection hooks to their wire events. */
export const VENEER_ATTACH_EVENTS: Readonly<Record<keyof VeneerAttachEventMap, string>> =
	Object.freeze({
		change: 'change.vn.attach',
		refuse: 'error.vn.attach',
	})

/** Maps pane interaction hooks to their wire events. */
export const VENEER_SPLITTER_EVENTS: Readonly<Record<keyof VeneerSplitterEventMap, string>> =
	Object.freeze({
		start: 'start.vn.splitter',
		resize: 'resize.vn.splitter',
		change: 'change.vn.splitter',
		end: 'end.vn.splitter',
	})

/** Maps column-width interaction hooks to their wire events. */
export const VENEER_RESIZER_EVENTS: Readonly<Record<keyof VeneerResizerEventMap, string>> =
	Object.freeze({
		start: 'start.vn.resizer',
		resize: 'resize.vn.resizer',
		change: 'change.vn.resizer',
		end: 'end.vn.resizer',
	})

/** Supplies the column minimum in CSS pixels and the keyboard percentage step. */
export const VENEER_RESIZER_DEFAULTS: Required<Omit<VeneerResizerOptions, 'on'>> = Object.freeze({
	min: 48,
	step: 2,
})

/** Maps lazy, filter, and structural move tree hooks to their wire events. */
export const VENEER_TREE_EVENTS: Readonly<Record<keyof VeneerTreeEventMap, string>> = Object.freeze(
	{
		request: 'request.vn.tree',
		load: 'load.vn.tree',
		error: 'error.vn.tree',
		filter: 'filter.vn.tree',
		move: 'move.vn.tree',
		change: 'change.vn.tree',
	},
)

/** Sets the idle milliseconds that clear a tree's typeahead prefix. */
export const VENEER_TREE_PREFIX_DURATION = 500

/** Supplies expanded pane bounds and physical interaction defaults. */
export const VENEER_SPLITTER_DEFAULTS: Required<Omit<VeneerSplitterOptions, 'on'>> = Object.freeze({
	size: 50,
	min: 10,
	max: 90,
	step: 5,
	vertical: false,
	collapsible: false,
})

/** Maps autocomplete hooks to their wire events. */
export const VENEER_AUTOCOMPLETE_EVENTS: Readonly<
	Record<keyof VeneerAutocompleteEventMap, string>
> = Object.freeze({
	select: 'select.vn.autocomplete',
	query: 'query.vn.autocomplete',
	change: 'change.vn.autocomplete',
	state: 'state.vn.autocomplete',
})

/** Supplies autocomplete options with the default status sentence and no initial hooks. */
export const VENEER_AUTOCOMPLETE_DEFAULTS: VeneerAutocompleteOptions = Object.freeze({})

/** Maps token change hooks to their wire events. */
export const VENEER_TAGGER_EVENTS: Readonly<Record<keyof VeneerTaggerEventMap, string>> =
	Object.freeze({
		change: 'change.vn.tagger',
		state: 'state.vn.tagger',
	})

/** Sets the milliseconds a listbox waits after its last filter before writing the status sentence. */
export const VENEER_LISTBOX_STATUS_DELAY = 500

/** Maps palette hooks to their wire events. */
export const VENEER_PALETTE_EVENTS: Readonly<Record<keyof VeneerPaletteEventMap, string>> =
	Object.freeze({
		query: 'query.vn.palette',
		select: 'select.vn.palette',
		state: 'state.vn.palette',
	})

/** Sets how many chosen options a palette's recent group lists by default, most recent first. */
export const VENEER_PALETTE_RECENT = 5

/** Supplies palette options with no shortcut, every match shown, a loading row after 150 ms, five recent rows and none to start with, the default status sentence, and no initial hooks. */
export const VENEER_PALETTE_DEFAULTS: VeneerPaletteOptions &
	Required<Pick<VeneerPaletteOptions, 'delay'>> & {
		readonly recent: Required<NonNullable<VeneerPaletteOptions['recent']>>
	} = Object.freeze({
	delay: 150,
	recent: Object.freeze({ limit: VENEER_PALETTE_RECENT, values: Object.freeze([]) }),
})

/** Supplies options for a group of controls whose arrow keys stay at its ends. */
export const VENEER_ROVE_DEFAULTS: VeneerRoveOptions = Object.freeze({ wrap: false })

/** Maps overflow hooks to their wire events. */
export const VENEER_OVERFLOW_EVENTS: Readonly<Record<keyof VeneerOverflowEventMap, string>> =
	Object.freeze({ change: 'change.vn.overflow' })

/** Supplies overflow options with no initial hooks. */
export const VENEER_OVERFLOW_DEFAULTS: VeneerOverflowOptions = Object.freeze({})

/** Maps editor hooks to their wire events. */
export const VENEER_EDITOR_EVENTS: Readonly<Record<keyof VeneerEditorEventMap, string>> =
	Object.freeze({ command: 'command.vn.editor', change: 'change.vn.editor' })

/** Supplies editor options with a second-level heading, no transform, and no initial hooks. */
export const VENEER_EDITOR_DEFAULTS: VeneerEditorOptions &
	Required<Pick<VeneerEditorOptions, 'level'>> = Object.freeze({ level: 2 })

/** Lists the commands of an editor, in the order that its state follows. */
export const VENEER_EDITOR_COMMANDS: readonly VeneerEditorCommand[] = Object.freeze([
	'--bold',
	'--italic',
	'--code',
	'--link',
	'--unlink',
	'--heading',
	'--quote',
	'--fence',
	'--list',
	'--ordered',
	'--undo',
	'--redo',
])

/** Names the elements the markup law admits as a block. */
export const VENEER_EDITOR_BLOCKS: readonly string[] = Object.freeze([
	'p',
	'h1',
	'h2',
	'h3',
	'h4',
	'h5',
	'h6',
	'ul',
	'ol',
	'blockquote',
	'pre',
])

/** Maps each inline element the markup law reads to the one it writes. */
export const VENEER_EDITOR_MARKS: Readonly<Record<string, string>> = Object.freeze({
	strong: 'strong',
	b: 'strong',
	em: 'em',
	i: 'em',
	code: 'code',
	a: 'a',
})

/** Selects the elements outside the markup law whose content takes a paragraph of its own. */
export const VENEER_EDITOR_WRAPPERS =
	'address, article, aside, caption, center, dd, details, dialog, dir, div, dl, dt, fieldset, figcaption, figure, footer, form, header, hgroup, legend, li, main, menu, nav, search, section, summary, table, tbody, td, tfoot, th, thead, tr'

/** Selects the elements the markup law removes with their content, because it is no text of the document. */
export const VENEER_EDITOR_REFUSED =
	'applet, audio, base, canvas, datalist, embed, frame, frameset, head, iframe, link, math, meta, noembed, noframes, noscript, object, picture, script, select, style, svg, template, textarea, title, video'

/** Lists the schemes that a link of an editor takes; an address without a scheme needs none. */
export const VENEER_EDITOR_SCHEMES: readonly string[] = Object.freeze([
	'http',
	'https',
	'mailto',
	'tel',
])

/** Names the Trusted Types policy that writes the markup of a tip, as a page's `trusted-types` directive lists it. */
export const TRUSTED_MARKUP_POLICY = 'veneer'

/** Sets the minimum pointer travel allowance between an opted-in trigger and its tip, in milliseconds. */
export const BOOTSTRAP_TIP_HIDE_DELAY = 100

/** Maps combobox hooks to their wire events. */
export const VENEER_COMBOBOX_EVENTS: Readonly<Record<keyof VeneerComboboxEventMap, string>> =
	Object.freeze({
		query: 'query.vn.combobox',
		select: 'select.vn.combobox',
		change: 'change.vn.combobox',
		refuse: 'refuse.vn.combobox',
		state: 'state.vn.combobox',
	})

/** Supplies combobox options with the default refusal message and no initial hooks. */
export const VENEER_COMBOBOX_DEFAULTS: Required<Pick<VeneerComboboxOptions, 'message'>> =
	Object.freeze({
		message: 'Choose an option from the list.',
	})

import type { GridInterface } from '@orkestrel/table'
import type {
	BootstrapAlertInterface,
	BootstrapAlertOptions,
	BootstrapButtonInterface,
	BootstrapButtonOptions,
	BootstrapCarouselInterface,
	BootstrapCarouselOptions,
	BootstrapCollapseInterface,
	BootstrapCollapseOptions,
	BootstrapDropdownInterface,
	BootstrapDropdownOptions,
	VeneerInterface,
	VeneerOptions,
	BootstrapModalInterface,
	BootstrapModalOptions,
	BootstrapOffcanvasInterface,
	BootstrapOffcanvasOptions,
	BootstrapPopoverInterface,
	BootstrapPopoverOptions,
	BootstrapScrollspyInterface,
	BootstrapScrollspyOptions,
	BootstrapTabInterface,
	BootstrapTabOptions,
	BootstrapToastInterface,
	BootstrapToastOptions,
	VeneerToasterInterface,
	VeneerToasterOptions,
	BootstrapTooltipInterface,
	BootstrapTooltipOptions,
	VeneerCopierInterface,
	VeneerCopierOptions,
	VeneerConfirmInterface,
	VeneerConfirmOptions,
	VeneerFollowInterface,
	VeneerFollowOptions,
	VeneerStickyInterface,
	VeneerDragInterface,
	VeneerDragOptions,
	VeneerFullscreenInterface,
	VeneerFullscreenOptions,
	VeneerModeInterface,
	VeneerModeOptions,
	VeneerFormInterface,
	VeneerFormOptions,
	VeneerTableInterface,
	VeneerTableOptions,
	VeneerClockInterface,
	VeneerClockOptions,
	VeneerTimeInterface,
	VeneerTimeOptions,
	VeneerTimerInterface,
	VeneerTimerOptions,
	VeneerTreeInterface,
	VeneerTreeOptions,
	VeneerPasswordInterface,
	VeneerPasswordOptions,
	VeneerCalendarInterface,
	VeneerCalendarOptions,
	VeneerWizardInterface,
	VeneerWizardOptions,
	VeneerPlayerInterface,
	VeneerPlayerOptions,
	VeneerOverflowInterface,
	VeneerOverflowOptions,
	VeneerEditorInterface,
	VeneerEditorOptions,
	VeneerPopoutInterface,
	VeneerPopoutOptions,
	VeneerWakeInterface,
	VeneerWakeOptions,
	VeneerIntakeInterface,
	VeneerIntakeOptions,
	VeneerAttachInterface,
	VeneerAttachOptions,
	VeneerSplitterInterface,
	VeneerSplitterOptions,
	VeneerFloaterInterface,
	VeneerFloaterOptions,
	VeneerIntervalInterface,
	VeneerIntervalOptions,
	VeneerResizerInterface,
	VeneerResizerOptions,
	VeneerAutocompleteInterface,
	VeneerAutocompleteOptions,
	VeneerPaletteInterface,
	VeneerPaletteOptions,
	VeneerComboboxInterface,
	VeneerComboboxOptions,
	VeneerTaggerInterface,
	VeneerTaggerOptions,
} from './types.js'
import { BootstrapAlert } from './bootstrap/BootstrapAlert.js'
import { BootstrapButton } from './bootstrap/BootstrapButton.js'
import { BootstrapCarousel } from './bootstrap/BootstrapCarousel.js'
import { BootstrapCollapse } from './bootstrap/BootstrapCollapse.js'
import { BootstrapDropdown } from './bootstrap/BootstrapDropdown.js'
import { BootstrapModal } from './bootstrap/BootstrapModal.js'
import { BootstrapOffcanvas } from './bootstrap/BootstrapOffcanvas.js'
import { BootstrapScrollspy } from './bootstrap/BootstrapScrollspy.js'
import { BootstrapTab } from './bootstrap/BootstrapTab.js'
import { BootstrapPopover } from './bootstrap/BootstrapPopover.js'
import { BootstrapTooltip } from './bootstrap/BootstrapTooltip.js'
import { BootstrapToast } from './bootstrap/BootstrapToast.js'
import { VeneerToaster } from './VeneerToaster.js'
import { VeneerConfirm } from './VeneerConfirm.js'
import { VeneerCopier } from './VeneerCopier.js'
import { VeneerFollow } from './VeneerFollow.js'
import { VeneerSticky } from './VeneerSticky.js'
import { VeneerDrag } from './VeneerDrag.js'
import { VeneerFullscreen } from './VeneerFullscreen.js'
import { VeneerMode } from './VeneerMode.js'
import {
	createBootstrapAlertPlugin,
	createBootstrapButtonPlugin,
	createBootstrapCarouselPlugin,
	createBootstrapCollapsePlugin,
	createBootstrapDropdownPlugin,
	createBootstrapModalPlugin,
	createBootstrapOffcanvasPlugin,
	createBootstrapPopoverPlugin,
	createBootstrapScrollspyPlugin,
	createBootstrapTabPlugin,
	createBootstrapToastPlugin,
	createVeneerToasterPlugin,
	createBootstrapTooltipPlugin,
	createVeneerCopierPlugin,
	createVeneerConfirmPlugin,
	createVeneerFollowPlugin,
	createVeneerStickyPlugin,
	createVeneerDragPlugin,
	createVeneerFullscreenPlugin,
	createVeneerModePlugin,
	createVeneerFormPlugin,
	createVeneerTablePlugin,
	createVeneerClockPlugin,
	createVeneerTimePlugin,
	createVeneerTimerPlugin,
	createVeneerPasswordPlugin,
	createVeneerCalendarPlugin,
	createVeneerWizardPlugin,
	createVeneerPlayerPlugin,
	createVeneerOverflowPlugin,
	createVeneerEditorPlugin,
	createVeneerPopoutPlugin,
	createVeneerWakePlugin,
	createVeneerIntakePlugin,
	createVeneerAttachPlugin,
	createVeneerSplitterPlugin,
	createVeneerFloaterPlugin,
	createVeneerIntervalPlugin,
	createVeneerResizerPlugin,
	createVeneerAutocompletePlugin,
	createVeneerPalettePlugin,
	createVeneerComboboxPlugin,
	createVeneerTaggerPlugin,
	createVeneerTreePlugin,
} from './plugins.js'
import { VeneerRegistry } from './VeneerRegistry.js'
import { VeneerForm } from './VeneerForm.js'
import { VeneerTable } from './VeneerTable.js'
import { VeneerClock } from './VeneerClock.js'
import { VeneerTime } from './VeneerTime.js'
import { VeneerTimer } from './VeneerTimer.js'
import { VeneerTree } from './VeneerTree.js'
import { VeneerPassword } from './VeneerPassword.js'
import { VeneerCalendar } from './VeneerCalendar.js'
import { VeneerPlayer } from './VeneerPlayer.js'
import { VeneerOverflow } from './VeneerOverflow.js'
import { VeneerEditor } from './VeneerEditor.js'
import { VeneerPopout } from './VeneerPopout.js'
import { Veneer } from './Veneer.js'
import { VeneerWake } from './VeneerWake.js'
import { isFunction } from '@orkestrel/contract'
import { VeneerError } from '@src/core'
import { isFormDocument } from './validators.js'
import { VeneerIntake } from './VeneerIntake.js'
import { VeneerAttach } from './VeneerAttach.js'
import { VeneerSplitter } from './VeneerSplitter.js'
import { VeneerFloater } from './VeneerFloater.js'
import { VeneerInterval } from './VeneerInterval.js'
import { VeneerResizer } from './VeneerResizer.js'
import { VeneerAutocomplete } from './VeneerAutocomplete.js'
import { VeneerPalette } from './VeneerPalette.js'
import { VeneerCombobox } from './VeneerCombobox.js'
import { VeneerTagger } from './VeneerTagger.js'

/** Creates or returns the registered popover with resolved markup and typed options.
 * @param element - Popover trigger.
 * @param options - Explicit leaves and hooks applied on creation.
 * @returns The trigger's live popover.
 * @example
 * createBootstrapPopover(trigger).show()
 */
export function createBootstrapPopover(
	element: HTMLElement,
	options: BootstrapPopoverOptions = {},
): BootstrapPopoverInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createBootstrapPopoverPlugin(),
		element,
		options,
		(context) => new BootstrapPopover(element, context, options),
	)
}

/** Creates or returns the registered tooltip with resolved markup and typed options.
 * @param element - Tooltip trigger.
 * @param options - Explicit leaves and hooks applied on creation.
 * @returns The trigger's live tooltip.
 * @example
 * createBootstrapTooltip(trigger).show()
 */
export function createBootstrapTooltip(
	element: HTMLElement,
	options: BootstrapTooltipOptions = {},
): BootstrapTooltipInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createBootstrapTooltipPlugin(),
		element,
		options,
		(context) => new BootstrapTooltip(element, context, options),
	)
}

/**
 * Creates or returns the registered section observer with resolved markup and typed options.
 * @param element - Container whose descendant sections are observed.
 * @param options - Explicit options overriding markup leaves on first creation.
 * @returns The live section observer registered for this container.
 * @example
 * const spy = createBootstrapScrollspy(document.body)
 * spy.refresh()
 */
export function createBootstrapScrollspy(
	element: HTMLElement,
	options: BootstrapScrollspyOptions = {},
): BootstrapScrollspyInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createBootstrapScrollspyPlugin(),
		element,
		options,
		(context) => new BootstrapScrollspy(element, context, options),
	)
}

/**
 * Creates or returns the registered carousel with resolved markup and typed options.
 * @param element - Bootstrap carousel host.
 * @param options - Typed leaves overriding markup on first creation.
 * @returns The host's live carousel controller.
 * @example
 * createBootstrapCarousel(document.body).next()
 */
export function createBootstrapCarousel(
	element: HTMLElement,
	options: BootstrapCarouselOptions = {},
): BootstrapCarouselInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createBootstrapCarouselPlugin(),
		element,
		options,
		(context) => new BootstrapCarousel(element, context, options),
	)
}

/** Creates or returns the registered dropdown with resolved markup and typed options.
 * @param element - Dropdown toggle.
 * @param options - Explicit leaves and hooks applied on creation.
 * @returns The toggle's live dropdown.
 * @example
 * createBootstrapDropdown(toggle).show()
 */
export function createBootstrapDropdown(
	element: HTMLElement,
	options: BootstrapDropdownOptions = {},
): BootstrapDropdownInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createBootstrapDropdownPlugin(),
		element,
		options,
		(context) => new BootstrapDropdown(element, context, options),
	)
}

/**
 * Creates or returns a root's scope with explicitly selected plugins.
 * @param root - Document or subtree to boot. Default: document.
 * @param options - Complete plugin list used on first creation. Default: none.
 * @returns The owning scope; destroy tears down only its owned instances.
 * @example
 * const veneer = createVeneer(document)
 * veneer.destroy()
 */
export function createVeneer(
	root: Document | HTMLElement = document,
	options: VeneerOptions = {},
): VeneerInterface {
	return Veneer.resolve(root, options)
}

/**
 * Creates or returns the registered tab with typed hooks and Bootstrap selection behavior.
 * @param element - Tab, pill, or list toggle.
 * @param options - Initial hooks used on first creation.
 * @returns The live tab registered for this toggle.
 * @example
 * const tab = createBootstrapTab(document.body)
 * tab.show()
 */
export function createBootstrapTab(
	element: HTMLElement,
	options: BootstrapTabOptions = {},
): BootstrapTabInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createBootstrapTabPlugin(),
		element,
		options,
		(context) => new BootstrapTab(element, context, options),
	)
}

/**
 * Creates or returns the panel's registered disclosure with resolved markup and typed options.
 * @param element - Bootstrap collapse panel.
 * @param options - Explicit options overriding markup on first creation.
 * @returns The live disclosure registered for this panel.
 * @example
 * const collapse = createBootstrapCollapse(document.body, { toggle: false })
 * collapse.show()
 */
export function createBootstrapCollapse(
	element: HTMLElement,
	options: BootstrapCollapseOptions = {},
): BootstrapCollapseInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createBootstrapCollapsePlugin(),
		element,
		options,
		(context) => new BootstrapCollapse(element, context, options),
	)
}

/**
 * Creates or returns the registered alert with cancellable dismissal and detached completion.
 * @param element - Bootstrap alert host.
 * @param options - Initial hooks, applied only when creating the lifetime.
 * @returns The host's live alert controller.
 * @example
 * const alert = createBootstrapAlert(document.body)
 * alert.close()
 */
export function createBootstrapAlert(
	element: HTMLElement,
	options: BootstrapAlertOptions = {},
): BootstrapAlertInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createBootstrapAlertPlugin(),
		element,
		options,
		(context) => new BootstrapAlert(element, context, options),
	)
}

/**
 * Creates or returns the registered button with synchronous pressed-state writes and notification.
 * @param element - Bootstrap toggle host.
 * @param options - Initial hooks, applied only when creating the lifetime.
 * @returns The host's live button controller.
 * @example
 * const button = createBootstrapButton(document.createElement('button'))
 * button.toggle()
 */
export function createBootstrapButton(
	element: HTMLElement,
	options: BootstrapButtonOptions = {},
): BootstrapButtonInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createBootstrapButtonPlugin(),
		element,
		options,
		(context) => new BootstrapButton(element, context, options),
	)
}

/**
 * Creates or returns the registered toast with transitions and automatic dismissal held by interaction.
 * @param element - Bootstrap toast host.
 * @param options - Typed leaves and initial hooks, applied only when creating the lifetime.
 * @returns The host's live toast controller.
 * @example
 * const toast = createBootstrapToast(document.createElement('div'), { autohide: false })
 * toast.show()
 */
export function createBootstrapToast(
	element: HTMLElement,
	options: BootstrapToastOptions = {},
): BootstrapToastInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createBootstrapToastPlugin(),
		element,
		options,
		(context) => new BootstrapToast(element, context, options),
	)
}

/**
 * Creates or returns the registered modal with resolved markup and typed options.
 * @param element - Bootstrap modal host.
 * @param options - Explicit options overriding markup leaves.
 * @returns The live modal registered in the document scope.
 * @example
 * createBootstrapModal(element, { backdrop: 'static' }).show()
 */
export function createBootstrapModal(
	element: HTMLElement,
	options: BootstrapModalOptions = {},
): BootstrapModalInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createBootstrapModalPlugin(),
		element,
		options,
		(context) => new BootstrapModal(element, context, options),
	)
}

/**
 * Creates or returns the registered panel with resolved markup and typed options.
 * @param element - Bootstrap offcanvas host.
 * @param options - Explicit options overriding markup leaves.
 * @returns The live panel registered in the document scope.
 * @example
 * createBootstrapOffcanvas(element, { scroll: true }).show()
 */
export function createBootstrapOffcanvas(
	element: HTMLElement,
	options: BootstrapOffcanvasOptions = {},
): BootstrapOffcanvasInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createBootstrapOffcanvasPlugin(),
		element,
		options,
		(context) => new BootstrapOffcanvas(element, context, options),
	)
}

/**
 * Creates or returns the registered copy controller for a text host.
 * @param element - Host whose value or trimmed text is copied.
 * @param options - Initial hooks, applied when configuring the lifetime.
 * @returns The host's live copy controller.
 * @example
 * const copier = createVeneerCopier(document.createElement('pre'))
 * await copier.copy()
 */
export function createVeneerCopier(
	element: HTMLElement,
	options: VeneerCopierOptions = {},
): VeneerCopierInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerCopierPlugin(),
		element,
		options,
		(context) => new VeneerCopier(element, context, options),
	)
}

/**
 * Creates or returns the registered two-press confirmation for a native button.
 * @param element - Native button whose action waits for a second press.
 * @param options - Armed label wording, window, kept resting content, initial hooks, and which presses arm, applied when configuring the lifetime. A `kept` here overrides the button's `data-vn-confirm-kept`.
 * @returns The button's live confirmation.
 * @throws Thrown when the element is not a native button: VeneerError with code CONFIRM_BUTTON.
 * @example
 * createVeneerConfirm(document.createElement('button')).armed // false
 */
export function createVeneerConfirm(
	element: HTMLButtonElement,
	options: VeneerConfirmOptions = {},
): VeneerConfirmInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerConfirmPlugin(),
		element,
		options,
		(context) => new VeneerConfirm(element, context, options),
	)
}

/**
 * Creates or returns the registered following controller for a scroll host.
 * @param element - Marked host with its final end sentinel.
 * @param options - Initial settled-transition hooks.
 * @returns The host's live following controller.
 * @example
 * createVeneerFollow(host).jump()
 */
export function createVeneerFollow(
	element: HTMLElement,
	options: VeneerFollowOptions = {},
): VeneerFollowInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerFollowPlugin(),
		element,
		options,
		(context) => new VeneerFollow(element, context, options),
	)
}

/**
 * Creates or returns the registered sticky size writer for a part fixed over the page.
 * @param element - The fixed part, such as a `fixed-top` banner.
 * @returns The part's live sticky size writer.
 * @example
 * createVeneerSticky(banner).size // 43
 */
export function createVeneerSticky(element: HTMLElement): VeneerStickyInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerStickyPlugin(),
		element,
		{},
		(context) => new VeneerSticky(element, context),
	)
}

/**
 * Creates or returns the registered sortable-list controller for a host.
 * @param element - List whose direct children are sortable items.
 * @param options - Initial hooks, applied when configuring the lifetime.
 * @returns The host's live sortable-list controller.
 * @example
 * const drag = createVeneerDrag(document.createElement('div'))
 * drag.abort()
 */
export function createVeneerDrag(
	element: HTMLElement,
	options: VeneerDragOptions = {},
): VeneerDragInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerDragPlugin(),
		element,
		options,
		(context) =>
			new VeneerDrag(element, context, registry.context(createVeneerTreePlugin()), options),
	)
}

/**
 * Creates or returns the registered navigation tree for a host.
 * @param element - Named `role="tree"` host whose direct children are `role="treeitem"` rows.
 * @param options - Event hooks, the filter matcher, structural reorder, and checkboxes, applied when configuring the lifetime.
 * @returns The host's live tree.
 * @throws Thrown for a host without the tree role or rows that are not its direct children, with code TREE_ANATOMY; levels with a gap, with code TREE_LEVEL; a grid layout beside reorder, with code TREE_LAYOUT; or a refused option, with code TREE_OPTIONS.
 * @example
 * const tree = createVeneerTree(host, { reorder: { depth: 3 } })
 * tree.filter('invoices')
 * tree.destroy()
 */
export function createVeneerTree(
	element: HTMLElement,
	options: VeneerTreeOptions = {},
): VeneerTreeInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerTreePlugin(),
		element,
		options,
		(context) =>
			new VeneerTree(element, context, registry.context(createVeneerDragPlugin()), options),
	)
}

/**
 * Creates or returns the registered fullscreen controller for a host.
 * @param element - Fullscreen host.
 * @param options - Initial hooks, applied when configuring the lifetime.
 * @returns The host's live fullscreen controller.
 * @example
 * const fullscreen = createVeneerFullscreen(document.createElement('section'))
 * fullscreen.active // false
 */
export function createVeneerFullscreen(
	element: HTMLElement,
	options: VeneerFullscreenOptions = {},
): VeneerFullscreenInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerFullscreenPlugin(),
		element,
		options,
		(context) => new VeneerFullscreen(element, context, options),
	)
}

/**
 * Creates or returns the registered color mode engine for a host.
 * @remarks
 * Construction writes the host's `data-bs-theme` before this function returns, so a call from a
 * classic script in a page's `head` paints the page's first frame in the resolved mode.
 * @param element - Host that carries the mode, such as the document element.
 * @param options - First choice, print mode, and initial hooks, applied when configuring the lifetime. A `choice` here overrides the host's `data-vn-mode`, and a `print` its `data-vn-mode-print`.
 * @returns The host's live color mode engine.
 * @example
 * const mode = createVeneerMode(document.documentElement, { choice: 'dark' })
 * mode.mode // 'dark'
 */
export function createVeneerMode(
	element: HTMLElement,
	options: VeneerModeOptions = {},
): VeneerModeInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerModePlugin(),
		element,
		options,
		(context) => new VeneerMode(element, context, options),
	)
}

/**
 * Creates or returns the registered Bootstrap adapter for a native form, reading a document from the markup when none is given.
 * @param element - The native form host.
 * @param options - Optional borrowed document or resolver, markup-read messages and rules, native binding, departure guard, feedback reservation, and DOM hooks.
 * @returns The form's live presentation adapter.
 * @throws Thrown when the markup cannot be read: VeneerError with code FORM_MARKUP.
 * @throws Thrown when the native binding refuses the host.
 * @throws Thrown when the host's retained adapter holds another document: VeneerError with code FORM_DOCUMENT.
 * @example
 * const adapter = createVeneerForm(formElement)
 * adapter.document.dirty
 */
export function createVeneerForm(
	element: HTMLFormElement,
	options: VeneerFormOptions = {},
): VeneerFormInterface {
	const { document: source, ...rest } = options
	const resolved = isFunction(source) ? source(element) : source
	if (resolved !== undefined && !isFormDocument(resolved))
		throw new VeneerError(
			isFunction(source)
				? 'The form document resolver must return a form document or undefined'
				: 'VeneerForm option "document" must be a form document or resolver',
			{ code: 'FORM_OPTIONS' },
		)
	const forwarded: VeneerFormOptions =
		source === undefined ? options : resolved === undefined ? rest : { ...rest, document: resolved }
	const registry = new VeneerRegistry(element.ownerDocument)
	const plugin = createVeneerFormPlugin(forwarded)
	const incumbent = registry.component(plugin, element)
	const result = registry.settle(
		plugin,
		element,
		options,
		(context) =>
			new VeneerForm(element, context, registry.context(createVeneerComboboxPlugin()), forwarded),
	)
	if (result === incumbent && resolved !== undefined && result.document !== resolved)
		throw new VeneerError('The form already holds another document', { code: 'FORM_DOCUMENT' })
	return result
}

/**
 * Creates or returns the registered Bootstrap adapter for a borrowed table document.
 * @param element - The native table host.
 * @param document - The caller-owned table document.
 * @param options - Native binding and DOM hooks.
 * @returns The table's live presentation adapter.
 * @throws Thrown when the native binding refuses the host.
 * @throws Thrown when the host already borrows another document: VeneerError with code TABLE_DOCUMENT.
 * @example
 * const adapter = createVeneerTable(tableElement, tableDocument)
 * adapter.document.sort.set({ column: 'name', direction: 'ascending' })
 */
export function createVeneerTable(
	element: HTMLTableElement,
	document: GridInterface,
	options: VeneerTableOptions = {},
): VeneerTableInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	const plugin = createVeneerTablePlugin(() => document)
	const incumbent = registry.component(plugin, element)
	if (incumbent !== undefined && incumbent.document !== document)
		throw new VeneerError('The table already borrows another document', { code: 'TABLE_DOCUMENT' })
	return registry.settle(
		plugin,
		element,
		options,
		(context) =>
			new VeneerTable(
				element,
				document,
				context,
				registry.context(createBootstrapCollapsePlugin()),
				options,
			),
	)
}

/**
 * Creates or returns the registered relative-time controller for a host.
 * @param element - Time host carrying an ISO datetime attribute.
 * @param options - Initial hooks, applied when configuring the lifetime.
 * @returns The host's live relative-time controller.
 * @example
 * const time = createVeneerTime(document.createElement('time'))
 * time.destroy()
 */
export function createVeneerTime(
	element: HTMLElement,
	options: VeneerTimeOptions = {},
): VeneerTimeInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerTimePlugin(),
		element,
		options,
		(context) => new VeneerTime(element, context, options),
	)
}

/**
 * Creates or returns the registered clock for a host.
 * @param element - Host whose text and `datetime` attribute take the time of day.
 * @param options - Unit, zone, dial, and initial hooks, applied when configuring the lifetime.
 * @returns The host's live clock.
 * @throws Thrown for a unit other than minute or second, a dial id that names no element, or a zone the browser does not know: VeneerError with code CLOCK_OPTIONS.
 * @example
 * const clock = createVeneerClock(document.createElement('time'), { unit: 'second' })
 * clock.destroy()
 */
export function createVeneerClock(
	element: HTMLElement,
	options: VeneerClockOptions = {},
): VeneerClockInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerClockPlugin(),
		element,
		options,
		(context) => new VeneerClock(element, context, options),
	)
}

/**
 * Creates or returns the registered timer for a host.
 * @param element - Host whose parts show the timer.
 * @param options - Length, deadline, marks, what follows, and initial hooks, applied when configuring the lifetime.
 * @returns The host's live timer.
 * @example
 * const timer = createVeneerTimer(document.createElement('div'), { duration: 300_000 })
 * timer.start()
 * timer.destroy()
 */
export function createVeneerTimer(
	element: HTMLElement,
	options: VeneerTimerOptions = {},
): VeneerTimerInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerTimerPlugin(),
		element,
		options,
		(context) => new VeneerTimer(element, context, options),
	)
}

/**
 * Creates or returns the registered password field for a host.
 * @param element - Host that holds the password input, its rules, its meter, and its hint.
 * @param options - Duration, words, and initial hooks, applied when configuring the lifetime.
 * @returns The host's live password field.
 * @example
 * const host = document.createElement('div')
 * host.innerHTML = '<input type="password">'
 * const password = createVeneerPassword(host)
 * password.reveal() // true
 * password.destroy()
 */
export function createVeneerPassword(
	element: HTMLElement,
	options: VeneerPasswordOptions = {},
): VeneerPasswordInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerPasswordPlugin(),
		element,
		options,
		(context) => new VeneerPassword(element, context, options),
	)
}

/**
 * Creates or returns the registered calendar for a host.
 * @param element - Host that takes the table of the month.
 * @param options - Month, limits, range, refusals, marks, words, and initial hooks, applied when configuring the lifetime.
 * @returns The host's live calendar.
 * @example
 * const calendar = createVeneerCalendar(document.createElement('div'), { month: '2027-03' })
 * calendar.select('2027-03-08') // true
 * calendar.destroy()
 */
export function createVeneerCalendar(
	element: HTMLElement,
	options: VeneerCalendarOptions = {},
): VeneerCalendarInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerCalendarPlugin(),
		element,
		options,
		(context) => new VeneerCalendar(element, context, options),
	)
}

/**
 * Creates or returns the registered wizard for a form.
 * @param element - Form whose direct or nested step fieldsets carry `data-vn-wizard-step`.
 * @param options - Wording and initial hooks, applied when configuring the lifetime.
 * @returns The form's live wizard.
 * @throws Thrown for a form without a step, a step without a legend, or markers that do not match the steps: VeneerError with code WIZARD_ANATOMY.
 * @example
 * const wizard = createVeneerWizard(form, { on: { change: ({ detail }) => save(detail.to.name) } })
 * wizard.destroy()
 */
export function createVeneerWizard(
	element: HTMLFormElement,
	options: VeneerWizardOptions = {},
): VeneerWizardInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	const plugin = createVeneerWizardPlugin(options)
	return registry.settle(plugin, element, options, () => plugin.create(element, registry))
}

/**
 * Creates or returns the registered player for a host.
 * @param element - Host that holds one `audio` or `video` element and the controls around it.
 * @param options - Whether another player pauses this one, and initial hooks, applied when configuring the lifetime.
 * @returns The host's live player.
 * @throws Thrown for a host without a single `audio` or `video` element: VeneerError with code PLAYER_ANATOMY.
 * @example
 * const host = document.createElement('div')
 * host.innerHTML = '<audio controls></audio>'
 * const player = createVeneerPlayer(host)
 * player.active // false
 * player.destroy()
 */
export function createVeneerPlayer(
	element: HTMLElement,
	options: VeneerPlayerOptions = {},
): VeneerPlayerInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerPlayerPlugin(),
		element,
		options,
		(context) => new VeneerPlayer(element, context, options),
	)
}

/**
 * Creates or returns the registered overflow controller for a row.
 * @param element - Row whose children before the `data-vn-overflow-more` part are its items.
 * @param options - Whether the current item stays in the row while its siblings fold, and initial hooks, applied when configuring the lifetime.
 * @returns The row's live overflow controller.
 * @throws Thrown when the row holds no More part with a Dropdown toggle and a `dropdown-menu`: VeneerError with code OVERFLOW_ANATOMY.
 * @throws Thrown for an option of another name or form: VeneerError with code OVERFLOW_OPTIONS.
 * @example
 * const overflow = createVeneerOverflow(row, { pinned: true })
 * overflow.destroy()
 */
export function createVeneerOverflow(
	element: HTMLElement,
	options: VeneerOverflowOptions = {},
): VeneerOverflowInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerOverflowPlugin(),
		element,
		options,
		(context) => new VeneerOverflow(element, context, options),
	)
}

/**
 * Creates or returns the registered editor for a host.
 * @param element - Host that holds the `data-vn-editor-region` part and can hold a `textarea` with `data-vn-editor-control`.
 * @param options - Heading level, transform of the markup the editor reads, and initial hooks, applied when configuring the lifetime.
 * @returns The host's live editor.
 * @throws Thrown for a host without a region, or with a control that is no `textarea`: VeneerError with code EDITOR_ANATOMY.
 * @throws Thrown for a level outside 1 to 6, a transform that is no function, or hooks that are no record: VeneerError with code EDITOR_OPTIONS.
 * @example
 * const host = document.createElement('div')
 * host.innerHTML = '<div contenteditable="true" data-vn-editor-region></div>'
 * const editor = createVeneerEditor(host)
 * editor.value // ''
 * editor.destroy()
 */
export function createVeneerEditor(
	element: HTMLElement,
	options: VeneerEditorOptions = {},
): VeneerEditorInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerEditorPlugin(),
		element,
		options,
		(context) => new VeneerEditor(element, context, options),
	)
}

/**
 * Creates or returns the registered small window controller for a host.
 * @param element - Host to move: a `video`, or any other element.
 * @param options - Initial hooks applied when configuring the lifetime.
 * @returns The host's live small window controller.
 * @example
 * const popout = createVeneerPopout(document.createElement('section'))
 * popout.active // false
 * popout.destroy()
 */
export function createVeneerPopout(
	element: HTMLElement,
	options: VeneerPopoutOptions = {},
): VeneerPopoutInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerPopoutPlugin(),
		element,
		options,
		(context) => new VeneerPopout(element, context, options),
	)
}

/**
 * Creates or returns the registered screen wake lock controller for a host.
 * @param element - Wake host.
 * @param options - Initial hooks, applied when configuring the lifetime.
 * @returns The host's live screen wake lock controller.
 * @example
 * const wake = createVeneerWake(document.createElement('section'))
 * wake.active // false
 */
export function createVeneerWake(
	element: HTMLElement,
	options: VeneerWakeOptions = {},
): VeneerWakeInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerWakePlugin(),
		element,
		options,
		(context) => new VeneerWake(element, context, options),
	)
}

/**
 * Creates or returns the registered intake of a host.
 * @param element - Host whose `data-vn-intake` holds the id of a native file input inside it.
 * @param options - Initial metadata limits and hooks.
 * @returns The host's live intake.
 * @throws Thrown when the marker names no file input of the host with code INTAKE_INPUT, another live intake owns the input with code INTAKE_OWNER, or a size or count from markup or options is invalid with code INTAKE_OPTIONS: VeneerError.
 * @example
 * createVeneerIntake(host, { limit: { count: 5 } }).input.type // 'file'
 */
export function createVeneerIntake(
	element: HTMLElement,
	options: VeneerIntakeOptions = {},
): VeneerIntakeInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerIntakePlugin(),
		element,
		options,
		(context) => new VeneerIntake(element, context, options),
	)
}

/**
 * Creates or returns the registered retained file selection on an intake host.
 * @param element - Host that carries `data-vn-attach` and `data-vn-intake` and holds one empty `ul[data-vn-files]`.
 * @param options - Initial retained limit, removal label, and hooks.
 * @returns The host's live retained selection, which borrows the host's live intake or constructs one from the marker's input.
 * @example
 * createVeneerAttach(host).files // the input's current files
 */
export function createVeneerAttach(
	element: HTMLElement,
	options: VeneerAttachOptions = {},
): VeneerAttachInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerAttachPlugin(),
		element,
		options,
		(context) =>
			new VeneerAttach(element, context, registry.context(createVeneerIntakePlugin()), options),
	)
}

/**
 * Creates or returns the registered paired-pane separator engine.
 * @param element - Explicit paired-pane host.
 * @param options - Initial ratio, bounds, axis, collapse, and hooks.
 * @returns The host's live splitter.
 * @example
 * createVeneerSplitter(host).resize(60)
 */
export function createVeneerSplitter(
	element: HTMLElement,
	options: VeneerSplitterOptions = {},
): VeneerSplitterInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerSplitterPlugin(),
		element,
		options,
		(context) => new VeneerSplitter(element, context, options),
	)
}

/**
 * Creates or returns the registered movable floater engine.
 * @param element - Marked positioned host holding one named button grip.
 * @param options - Initial rest, reachable places, free switch, keyboard step, and hooks.
 * @returns The host's live floater.
 * @example
 * createVeneerFloater(host).move('top-start')
 */
export function createVeneerFloater(
	element: HTMLElement,
	options: VeneerFloaterOptions = {},
): VeneerFloaterInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerFloaterPlugin(),
		element,
		options,
		(context) => new VeneerFloater(element, context, options),
	)
}

/**
 * Creates or returns the registered two-value range interval for a host.
 * @param element - Marked `data-vn-interval` host holding two direct horizontal range inputs.
 * @param options - Initial least distance between `low` and `high`, applied when configuring the lifetime.
 * @returns The host's live interval.
 * @throws Thrown for invalid anatomy (`INTERVAL_ANATOMY`) or invalid options (`INTERVAL_OPTIONS`): VeneerError.
 * @example
 * createVeneerInterval(host, { gap: 5 }).low
 */
export function createVeneerInterval(
	element: HTMLElement,
	options: VeneerIntervalOptions = {},
): VeneerIntervalInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerIntervalPlugin(),
		element,
		options,
		(context) => new VeneerInterval(element, context, options),
	)
}

/**
 * Creates or returns the registered resizable-columns engine for a native table.
 * @param element - Marked native table whose header cells hold separators.
 * @param options - Initial column minimum, keyboard step, and hooks.
 * @returns The table's live resizer.
 * @throws Thrown for an invalid header anatomy, an unnamed separator, or invalid options.
 * @example
 * createVeneerResizer(table).resize(1, 30)
 */
export function createVeneerResizer(
	element: HTMLTableElement,
	options: VeneerResizerOptions = {},
): VeneerResizerInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerResizerPlugin(),
		element,
		options,
		(context) => new VeneerResizer(element, context, options),
	)
}

/**
 * Creates or returns the registered autocomplete for a free-text field and its suggestion popup.
 * @param element - Marked `data-vn-autocomplete` host.
 * @param options - Initial press, least text, status wording, and hooks, applied when configuring the lifetime.
 * @returns The host's live autocomplete.
 * @example
 * createVeneerAutocomplete(host).show()
 */
export function createVeneerAutocomplete(
	element: HTMLElement,
	options: VeneerAutocompleteOptions = {},
): VeneerAutocompleteInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerAutocompletePlugin(),
		element,
		options,
		(context) => new VeneerAutocomplete(element, context, options),
	)
}

/**
 * Creates or returns the registered command palette for a modal host.
 * @param element - Marked `data-vn-palette` modal host.
 * @param options - Initial shortcut key, list length, source, recent rows, status wording, and hooks, applied when configuring the lifetime.
 * @returns The host's live palette.
 * @throws Thrown for a host that is not a `.modal`: VeneerError with code PALETTE_MODAL.
 * @throws Thrown for a key that is not one letter or digit, or that another live palette of the document claims: VeneerError with code PALETTE_KEY.
 * @example
 * createVeneerPalette(host, { shortcut: 'k' }).modal.show()
 */
export function createVeneerPalette(
	element: HTMLElement,
	options: VeneerPaletteOptions = {},
): VeneerPaletteInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerPalettePlugin(),
		element,
		options,
		(context) =>
			new VeneerPalette(
				element,
				context,
				registry.context(createBootstrapModalPlugin()),
				registry.context(createBootstrapDropdownPlugin()),
				options,
			),
	)
}

/**
 * Creates or returns the registered combobox for a native select and its searchable popup.
 * @param element - Marked `data-vn-combobox` host.
 * @param options - Initial refusal message, least text count (`min`), status wording, and hooks, applied when configuring the lifetime.
 * @returns The host's live combobox.
 * @throws Thrown for a host without exactly one single native select, a select inside the frame, or a select another live combobox owns: VeneerError with code COMBOBOX_CONTROL.
 * @throws Thrown for an unmarked host with code COMBOBOX_MARKER, a frame without `popover`, a missing empty row, or authored options with code COMBOBOX_PRESENTATION, an invalid option with code COMBOBOX_OPTIONS, or invalid shared anatomy with code LISTBOX_ANATOMY.
 * @example
 * createVeneerCombobox(host).show()
 */
export function createVeneerCombobox(
	element: HTMLElement,
	options: VeneerComboboxOptions = {},
): VeneerComboboxInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerComboboxPlugin(),
		element,
		options,
		(context) => new VeneerCombobox(element, context, options),
	)
}

/** Creates or returns the registered toast stack.
 * @param element - Stack host.
 * @param options - Capacity, order, timing, input, wording, and hooks.
 * @returns The live stack.
 * @throws Thrown for an invalid capacity, delay, order, or shortcut: VeneerError with code TOASTER_OPTIONS.
 * @example
 * createVeneerToaster(host).push({ text: 'Saved.' })
 */
export function createVeneerToaster(
	element: HTMLElement,
	options: VeneerToasterOptions = {},
): VeneerToasterInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerToasterPlugin(),
		element,
		options,
		(context) =>
			new VeneerToaster(element, context, registry.context(createBootstrapToastPlugin()), options),
	)
}

/** Creates or returns the registered token field over a native multiple select.
 * @param element - Marked `data-vn-tagger` host. It must have a parent node, because the status output is placed directly after it; a host inside a fragment qualifies.
 * @param options - Initial token limit, listed-values rule, wording, and hooks, laid over the host's `data-vn-strict` presence.
 * @returns The host's live token field.
 * @throws Thrown with `TAGGER_PARENT` for a host with no parent, before any work.
 * @example
 * createVeneerTagger(host, { limit: 5 }).add('desk@example.test')
 */
export function createVeneerTagger(
	element: HTMLElement,
	options: VeneerTaggerOptions = {},
): VeneerTaggerInterface {
	const registry = new VeneerRegistry(element.ownerDocument)
	return registry.settle(
		createVeneerTaggerPlugin(),
		element,
		options,
		(context) => new VeneerTagger(element, context, options),
	)
}

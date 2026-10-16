import type { FormInterface } from '@orkestrel/form'
import type { TableInterface } from '@orkestrel/table'
import type {
	AlertInterface,
	AlertOptions,
	ButtonInterface,
	ButtonOptions,
	CarouselInterface,
	CarouselOptions,
	CollapseInterface,
	CollapseOptions,
	DropdownInterface,
	DropdownOptions,
	VeneerInterface,
	VeneerOptions,
	ModalInterface,
	ModalOptions,
	OffcanvasInterface,
	OffcanvasOptions,
	PopoverInterface,
	PopoverOptions,
	ScrollspyInterface,
	ScrollspyOptions,
	TabInterface,
	TabOptions,
	ToastInterface,
	ToastOptions,
	ToasterInterface,
	ToasterOptions,
	TooltipInterface,
	TooltipOptions,
	CopierInterface,
	CopierOptions,
	ConfirmInterface,
	ConfirmOptions,
	FollowInterface,
	FollowOptions,
	DragInterface,
	DragOptions,
	FullscreenInterface,
	FullscreenOptions,
	VeneerFormInterface,
	VeneerFormOptions,
	VeneerTableInterface,
	VeneerTableOptions,
	TimeInterface,
	TimeOptions,
	WakeInterface,
	WakeOptions,
	IntakeInterface,
	IntakeOptions,
	SplitterInterface,
	SplitterOptions,
	ResizerInterface,
	ResizerOptions,
	AutocompleteInterface,
	AutocompleteOptions,
	PaletteInterface,
	PaletteOptions,
	ComboboxInterface,
	ComboboxOptions,
	TagsInterface,
	TagsOptions,
} from './types.js'
import { Alert } from './bootstrap/Alert.js'
import { Button } from './bootstrap/Button.js'
import { Carousel } from './bootstrap/Carousel.js'
import { Collapse } from './bootstrap/Collapse.js'
import { Dropdown } from './bootstrap/Dropdown.js'
import { Modal } from './bootstrap/Modal.js'
import { Offcanvas } from './bootstrap/Offcanvas.js'
import { Scrollspy } from './bootstrap/Scrollspy.js'
import { Tab } from './bootstrap/Tab.js'
import { Tip } from './bootstrap/Tip.js'
import { Toast } from './bootstrap/Toast.js'
import { Toaster } from './Toaster.js'
import {
	COPIER_DEFAULTS,
	CONFIRM_DEFAULTS,
	DRAG_DEFAULTS,
	FULLSCREEN_DEFAULTS,
	FORM_DEFAULTS,
	TABLE_DEFAULTS,
	TIME_DEFAULTS,
	WAKE_DEFAULTS,
	AUTOCOMPLETE_DEFAULTS,
	PALETTE_DEFAULTS,
} from './constants.js'
import { Confirm } from './Confirm.js'
import { Copier } from './Copier.js'
import { Follow } from './Follow.js'
import { Drag } from './Drag.js'
import { Fullscreen } from './Fullscreen.js'
import {
	createAlertPlugin,
	createButtonPlugin,
	createCarouselPlugin,
	createCollapsePlugin,
	createDropdownPlugin,
	createModalPlugin,
	createOffcanvasPlugin,
	createPopoverPlugin,
	createScrollspyPlugin,
	createTabPlugin,
	createToastPlugin,
	createToasterPlugin,
	createTooltipPlugin,
	createCopierPlugin,
	createConfirmPlugin,
	createFollowPlugin,
	createDragPlugin,
	createFullscreenPlugin,
	createFormPlugin,
	createTablePlugin,
	createTimePlugin,
	createWakePlugin,
	createIntakePlugin,
	createSplitterPlugin,
	createResizerPlugin,
	createAutocompletePlugin,
	createPalettePlugin,
	createComboboxPlugin,
	createTagsPlugin,
} from './plugins.js'
import { Registry } from './Registry.js'
import { VeneerForm } from './VeneerForm.js'
import { VeneerTable } from './VeneerTable.js'
import { Time } from './Time.js'
import { Veneer } from './Veneer.js'
import { Wake } from './Wake.js'
import { VeneerError } from '../core/errors.js'
import { Intake } from './Intake.js'
import { Splitter } from './Splitter.js'
import { Resizer } from './Resizer.js'
import { Autocomplete } from './Autocomplete.js'
import { Palette } from './Palette.js'
import { Combobox } from './Combobox.js'
import { Tags } from './Tags.js'

/** Creates or returns the registered popover with resolved markup and typed options.
 * @param element - Popover trigger.
 * @param options - Explicit leaves and hooks applied on creation.
 * @returns The trigger's live popover.
 * @example
 * createPopover(trigger).show()
 */
export function createPopover(
	element: HTMLElement,
	options: PopoverOptions = {},
): PopoverInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createPopoverPlugin(),
		element,
		options,
		(context) => new Tip(element, context, options, 'popover'),
	)
}

/** Creates or returns the registered tooltip with resolved markup and typed options.
 * @param element - Tooltip trigger.
 * @param options - Explicit leaves and hooks applied on creation.
 * @returns The trigger's live tooltip.
 * @example
 * createTooltip(trigger).show()
 */
export function createTooltip(
	element: HTMLElement,
	options: TooltipOptions = {},
): TooltipInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createTooltipPlugin(),
		element,
		options,
		(context) => new Tip(element, context, options, 'tooltip'),
	)
}

/**
 * Creates or returns the registered section observer with resolved markup and typed options.
 * @param element - Container whose descendant sections are observed.
 * @param options - Explicit options overriding markup leaves on first creation.
 * @returns The live section observer registered for this container.
 * @example
 * const spy = createScrollspy(document.body)
 * spy.refresh()
 */
export function createScrollspy(
	element: HTMLElement,
	options: ScrollspyOptions = {},
): ScrollspyInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createScrollspyPlugin(),
		element,
		options,
		(context) => new Scrollspy(element, context, options),
	)
}

/**
 * Creates or returns the registered carousel with resolved markup and typed options.
 * @param element - Bootstrap carousel host.
 * @param options - Typed leaves overriding markup on first creation.
 * @returns The host's live carousel controller.
 * @example
 * createCarousel(document.body).next()
 */
export function createCarousel(
	element: HTMLElement,
	options: CarouselOptions = {},
): CarouselInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createCarouselPlugin(),
		element,
		options,
		(context) => new Carousel(element, context, options),
	)
}

/** Creates or returns the registered dropdown with resolved markup and typed options.
 * @param element - Dropdown toggle.
 * @param options - Explicit leaves and hooks applied on creation.
 * @returns The toggle's live dropdown.
 * @example
 * createDropdown(toggle).show()
 */
export function createDropdown(
	element: HTMLElement,
	options: DropdownOptions = {},
): DropdownInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createDropdownPlugin(),
		element,
		options,
		(context) => new Dropdown(element, context, options),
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
	return Veneer.resolve(root, options.plugins ?? [])
}

/**
 * Creates or returns the registered tab with typed hooks and Bootstrap selection behavior.
 * @param element - Tab, pill, or list toggle.
 * @param options - Initial hooks used on first creation.
 * @returns The live tab registered for this toggle.
 * @example
 * const tab = createTab(document.body)
 * tab.show()
 */
export function createTab(element: HTMLElement, options: TabOptions = {}): TabInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createTabPlugin(),
		element,
		options,
		(context) => new Tab(element, context, options),
	)
}

/**
 * Creates or returns the panel's registered disclosure with resolved markup and typed options.
 * @param element - Bootstrap collapse panel.
 * @param options - Explicit options overriding markup on first creation.
 * @returns The live disclosure registered for this panel.
 * @example
 * const collapse = createCollapse(document.body, { toggle: false })
 * collapse.show()
 */
export function createCollapse(
	element: HTMLElement,
	options: CollapseOptions = {},
): CollapseInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createCollapsePlugin(),
		element,
		options,
		(context) => new Collapse(element, context, options),
	)
}

/**
 * Creates or returns the registered alert with cancellable dismissal and detached completion.
 * @param element - Bootstrap alert host.
 * @param options - Initial hooks, applied only when creating the lifetime.
 * @returns The host's live alert controller.
 * @example
 * const alert = createAlert(document.body)
 * alert.close()
 */
export function createAlert(element: HTMLElement, options: AlertOptions = {}): AlertInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createAlertPlugin(),
		element,
		options,
		(context) => new Alert(element, context, options),
	)
}

/**
 * Creates or returns the registered button with synchronous pressed-state writes and notification.
 * @param element - Bootstrap toggle host.
 * @param options - Initial hooks, applied only when creating the lifetime.
 * @returns The host's live button controller.
 * @example
 * const button = createButton(document.createElement('button'))
 * button.toggle()
 */
export function createButton(element: HTMLElement, options: ButtonOptions = {}): ButtonInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createButtonPlugin(),
		element,
		options,
		(context) => new Button(element, context, options),
	)
}

/**
 * Creates or returns the registered toast with transitions and automatic dismissal held by interaction.
 * @param element - Bootstrap toast host.
 * @param options - Typed leaves and initial hooks, applied only when creating the lifetime.
 * @returns The host's live toast controller.
 * @example
 * const toast = createToast(document.createElement('div'), { dismiss: { automatic: false } })
 * toast.show()
 */
export function createToast(element: HTMLElement, options: ToastOptions = {}): ToastInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createToastPlugin(),
		element,
		options,
		(context) => new Toast(element, context, options),
	)
}

/**
 * Creates or returns the registered modal with resolved markup and typed options.
 * @param element - Bootstrap modal host.
 * @param options - Explicit options overriding markup leaves.
 * @returns The live modal registered in the document scope.
 * @example
 * createModal(element, { dismiss: { backdrop: 'static' } }).show()
 */
export function createModal(element: HTMLElement, options: ModalOptions = {}): ModalInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createModalPlugin(),
		element,
		options,
		(context) => new Modal(element, context, options),
	)
}

/**
 * Creates or returns the registered panel with resolved markup and typed options.
 * @param element - Bootstrap offcanvas host.
 * @param options - Explicit options overriding markup leaves.
 * @returns The live panel registered in the document scope.
 * @example
 * createOffcanvas(element, { scroll: true }).show()
 */
export function createOffcanvas(
	element: HTMLElement,
	options: OffcanvasOptions = {},
): OffcanvasInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createOffcanvasPlugin(),
		element,
		options,
		(context) => new Offcanvas(element, context, options),
	)
}

/**
 * Creates or returns the registered copy controller for a text host.
 * @param element - Host whose value or trimmed text is copied.
 * @param options - Initial hooks, applied when configuring the lifetime.
 * @returns The host's live copy controller.
 * @example
 * const copier = createCopier(document.createElement('pre'))
 * await copier.copy()
 */
export function createCopier(
	element: HTMLElement,
	options: CopierOptions = COPIER_DEFAULTS,
): CopierInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createCopierPlugin(),
		element,
		options,
		(context) => new Copier(element, context, options),
	)
}

/**
 * Creates or returns the registered two-press confirmation for a native button.
 * @param element - Native button whose action waits for a second press.
 * @param options - Armed label wording, window, initial hooks, and which presses arm, applied when configuring the lifetime.
 * @returns The button's live confirmation.
 * @throws Thrown when the element is not a native button: VeneerError with code CONFIRM_BUTTON.
 * @example
 * createConfirm(document.createElement('button')).armed // false
 */
export function createConfirm(
	element: HTMLButtonElement,
	options: ConfirmOptions = CONFIRM_DEFAULTS,
): ConfirmInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createConfirmPlugin(),
		element,
		options,
		(context) => new Confirm(element, context, options),
	)
}

/**
 * Creates or returns the registered following controller for a scroll host.
 * @param element - Marked host with its final end sentinel.
 * @param options - Initial settled-transition hooks.
 * @returns The host's live following controller.
 * @example
 * createFollow(host).jump()
 */
export function createFollow(element: HTMLElement, options: FollowOptions = {}): FollowInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createFollowPlugin(),
		element,
		options,
		(context) => new Follow(element, context, options),
	)
}

/**
 * Creates or returns the registered sortable-list controller for a host.
 * @param element - List whose direct children are sortable items.
 * @param options - Initial hooks, applied when configuring the lifetime.
 * @returns The host's live sortable-list controller.
 * @example
 * const drag = createDrag(document.createElement('div'))
 * drag.end()
 */
export function createDrag(
	element: HTMLElement,
	options: DragOptions = DRAG_DEFAULTS,
): DragInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createDragPlugin(),
		element,
		options,
		(context) => new Drag(element, context, options),
	)
}

/**
 * Creates or returns the registered fullscreen controller for a host.
 * @param element - Fullscreen host.
 * @param options - Initial hooks, applied when configuring the lifetime.
 * @returns The host's live fullscreen controller.
 * @example
 * const fullscreen = createFullscreen(document.createElement('section'))
 * fullscreen.active // false
 */
export function createFullscreen(
	element: HTMLElement,
	options: FullscreenOptions = FULLSCREEN_DEFAULTS,
): FullscreenInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createFullscreenPlugin(),
		element,
		options,
		(context) => new Fullscreen(element, context, options),
	)
}

/**
 * Creates or returns the registered Bootstrap adapter for a borrowed form document.
 * @param element - The native form host.
 * @param document - The caller-owned form document.
 * @param options - Native binding, departure guard, and DOM hooks.
 * @returns The form's live presentation adapter.
 * @throws Thrown when the native binding refuses the host or another document is registered.
 * @example
 * const adapter = createVeneerForm(formElement, formDocument)
 * adapter.document.dirty
 */
export function createVeneerForm(
	element: HTMLFormElement,
	document: FormInterface,
	options: VeneerFormOptions = FORM_DEFAULTS,
): VeneerFormInterface {
	const registry = new Registry(element.ownerDocument)
	const plugin = createFormPlugin(() => document)
	const existing = registry.component(plugin, element)
	if (existing !== undefined && existing.document !== document)
		throw new VeneerError('REGISTRY_CONFLICT', 'The form already borrows another document')
	return registry.settle(
		plugin,
		element,
		options,
		(context) => new VeneerForm(element, document, context, options),
	)
}

/**
 * Creates or returns the registered Bootstrap adapter for a borrowed table document.
 * @param element - The native table host.
 * @param document - The caller-owned table document.
 * @param options - Native binding and DOM hooks.
 * @returns The table's live presentation adapter.
 * @throws Thrown when the native binding refuses the host or another document is registered.
 * @example
 * const adapter = createVeneerTable(tableElement, tableDocument)
 * adapter.document.sort.set({ column: 'name', direction: 'ascending' })
 */
export function createVeneerTable(
	element: HTMLTableElement,
	document: TableInterface,
	options: VeneerTableOptions = TABLE_DEFAULTS,
): VeneerTableInterface {
	const registry = new Registry(element.ownerDocument)
	const plugin = createTablePlugin(() => document)
	const existing = registry.component(plugin, element)
	if (existing !== undefined && existing.document !== document)
		throw new VeneerError('REGISTRY_CONFLICT', 'The table already borrows another document')
	return registry.settle(
		plugin,
		element,
		options,
		(context) =>
			new VeneerTable(
				element,
				document,
				context,
				registry.context(createCollapsePlugin()),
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
 * const time = createTime(document.createElement('time'))
 * time.destroy()
 */
export function createTime(
	element: HTMLElement,
	options: TimeOptions = TIME_DEFAULTS,
): TimeInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createTimePlugin(),
		element,
		options,
		(context) => new Time(element, context, options),
	)
}

/**
 * Creates or returns the registered screen wake lock controller for a host.
 * @param element - Wake host.
 * @param options - Initial hooks, applied when configuring the lifetime.
 * @returns The host's live screen wake lock controller.
 * @example
 * const wake = createWake(document.createElement('section'))
 * wake.active // false
 */
export function createWake(
	element: HTMLElement,
	options: WakeOptions = WAKE_DEFAULTS,
): WakeInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createWakePlugin(),
		element,
		options,
		(context) => new Wake(element, context, options),
	)
}

/**
 * Creates or returns the registered intake for an explicit borrowed native input.
 * @param element - Marked intake host.
 * @param input - Contained native file input.
 * @param options - Initial metadata limits and hooks.
 * @returns The host's live intake.
 * @throws Thrown when another input is already borrowed by this host.
 * @example
 * const intake = createIntake(host, input)
 * intake.input === input // true
 */
export function createIntake(
	element: HTMLElement,
	input: HTMLInputElement,
	options: IntakeOptions = {},
): IntakeInterface {
	const registry = new Registry(element.ownerDocument)
	const plugin = createIntakePlugin()
	const existing = registry.component(plugin, element)
	if (existing !== undefined && existing.input !== input)
		throw new VeneerError('INTAKE_OWNER', 'The host already borrows another input')
	return registry.settle(
		plugin,
		element,
		options,
		(context) => new Intake(element, input, context, options),
	)
}

/**
 * Creates or returns the registered paired-pane separator engine.
 * @param element - Explicit paired-pane host.
 * @param options - Initial ratio, bounds, axis, collapse, and hooks.
 * @returns The host's live splitter.
 * @example
 * createSplitter(host).resize(60)
 */
export function createSplitter(
	element: HTMLElement,
	options: SplitterOptions = {},
): SplitterInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createSplitterPlugin(),
		element,
		options,
		(context) => new Splitter(element, context, options),
	)
}

/**
 * Creates or returns the registered resizable-columns engine for a native table.
 * @param element - Marked native table whose header cells hold separators.
 * @param options - Initial column minimum, keyboard step, and hooks.
 * @returns The table's live resizer.
 * @throws Thrown for an invalid header anatomy, an unnamed separator, or invalid options.
 * @example
 * createResizer(table).resize(1, 30)
 */
export function createResizer(
	element: HTMLTableElement,
	options: ResizerOptions = {},
): ResizerInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createResizerPlugin(),
		element,
		options,
		(context) => new Resizer(element, context, options),
	)
}

/**
 * Creates or returns the registered autocomplete for a free-text field and its suggestion popup.
 * @param element - Marked `data-vn-autocomplete` host.
 * @param options - Initial status wording and hooks, applied when configuring the lifetime.
 * @returns The host's live autocomplete.
 * @example
 * createAutocomplete(host).show()
 */
export function createAutocomplete(
	element: HTMLElement,
	options: AutocompleteOptions = AUTOCOMPLETE_DEFAULTS,
): AutocompleteInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createAutocompletePlugin(),
		element,
		options,
		(context) => new Autocomplete(element, context, options),
	)
}

/**
 * Creates or returns the registered command palette for a modal host.
 * @param element - Marked `.modal[data-vn-palette]` host.
 * @param options - Initial shortcut key, status wording, and hooks, applied when configuring the lifetime.
 * @returns The host's live palette.
 * @throws Thrown for a host that is not a `.modal`: VeneerError with code PALETTE_MODAL.
 * @example
 * createPalette(host, { key: 'k' }).modal.show()
 */
export function createPalette(
	element: HTMLElement,
	options: PaletteOptions = PALETTE_DEFAULTS,
): PaletteInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createPalettePlugin(),
		element,
		options,
		(context) => new Palette(element, context, registry.context(createModalPlugin()), options),
	)
}

/**
 * Creates or returns the registered combobox for a native select and its searchable popup.
 * @param element - Marked `data-vn-combobox` host.
 * @param options - Initial refusal message, status wording, and hooks, applied when configuring the lifetime.
 * @returns The host's live combobox.
 * @throws Thrown for a host without exactly one single native select, or a select another live combobox owns: VeneerError with code COMBOBOX_CONTROL.
 * @example
 * createCombobox(host).show()
 */
export function createCombobox(
	element: HTMLElement,
	options: ComboboxOptions = {},
): ComboboxInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createComboboxPlugin(),
		element,
		options,
		(context) => new Combobox(element, context, options),
	)
}

/** Creates or returns the registered toast stack.
 * @param element - Stack host.
 * @param options - Capacity, timing, wording, and hooks.
 * @returns The live stack.
 * @example
 * createToaster(host).push({ text: 'Saved.' })
 */
export function createToaster(
	element: HTMLElement,
	options: ToasterOptions = {},
): ToasterInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createToasterPlugin(),
		element,
		options,
		(context) => new Toaster(element, context, registry.context(createToastPlugin()), options),
	)
}

/** Creates or returns the registered token field over a native multiple select.
 * @param element - Marked `data-vn-tags` host. It must have a parent node, because the status output is placed directly after it; a host inside a fragment qualifies.
 * @param options - Initial token limit, wording, and hooks.
 * @returns The host's live token field.
 * @throws Thrown with `LISTBOX_ANATOMY` for a host with no parent, before any work.
 * @example
 * createTags(host, { maximum: 5 }).add('desk@example.test')
 */
export function createTags(element: HTMLElement, options: TagsOptions = {}): TagsInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createTagsPlugin(),
		element,
		options,
		(context) => new Tags(element, context, options),
	)
}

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
	EngineInterface,
	EngineOptions,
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
	TooltipInterface,
	TooltipOptions,
} from './types.js'
import { Alert } from './Alert.js'
import { Button } from './Button.js'
import { Carousel } from './Carousel.js'
import { Collapse } from './Collapse.js'
import { Engine } from './Engine.js'
import { Dropdown } from './Dropdown.js'
import { Modal } from './Modal.js'
import { Offcanvas } from './Offcanvas.js'
import { Scrollspy } from './Scrollspy.js'
import { Tab } from './Tab.js'
import { Toast } from './Toast.js'
import { Tip } from './Tip.js'
import { Registry } from './Registry.js'
import {
	createBootstrapPlugins,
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
	createTooltipPlugin,
} from './plugins.js'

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
 * Boots one Bootstrap data API scope per root and returns the existing live scope on repeat calls.
 * @param root - Document or subtree to boot. Default: document.
 * @param options - Complete plugin list used on first creation. Default: the default collection.
 * @returns The owning scope; destroy tears down only its owned instances.
 * @example
 * const engine = createEngine(document)
 * engine.destroy()
 */
export function createEngine(
	root: Document | HTMLElement = document,
	options: EngineOptions = {},
): EngineInterface {
	return Engine.resolve(root, options.plugins ?? createBootstrapPlugins())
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

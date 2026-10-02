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
import { Popover } from './Popover.js'
import { Scrollspy } from './Scrollspy.js'
import { Tab } from './Tab.js'
import { Toast } from './Toast.js'
import { Tooltip } from './Tooltip.js'
import { Tip } from './Tip.js'
import {
	readInput,
	resolveCarouselOptions,
	resolveCollapseOptions,
	resolveModalOptions,
	resolveOffcanvasOptions,
	resolveScrollspyOptions,
} from './helpers.js'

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
	const owner = Engine.registry(element.ownerDocument)
	return owner.settle('popover', element, options, (existing) =>
		existing instanceof Tip ? existing : new Popover(element, owner, options),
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
	const owner = Engine.registry(element.ownerDocument)
	return owner.settle('tooltip', element, options, (existing) =>
		existing instanceof Tip ? existing : new Tooltip(element, owner, options),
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
	const owner = Engine.registry(element.ownerDocument)
	return owner.settle('scrollspy', element, options, (existing) => {
		if (existing instanceof Scrollspy) return existing
		return new Scrollspy(
			element,
			owner,
			resolveScrollspyOptions(readInput(element, 'scrollspy'), options, element.ownerDocument),
		)
	})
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
	const owner = Engine.registry(element.ownerDocument)
	return owner.settle('carousel', element, options, (existing) => {
		if (existing instanceof Carousel) return existing
		return new Carousel(
			element,
			owner,
			resolveCarouselOptions(readInput(element, 'carousel'), options),
		)
	})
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
	const owner = Engine.registry(element.ownerDocument)
	return owner.settle('dropdown', element, options, (existing) =>
		existing instanceof Dropdown ? existing : new Dropdown(element, owner, options),
	)
}

/**
 * Boots one Bootstrap data API scope per root and returns the existing live scope on repeat calls.
 * @param root - Document or subtree to boot. Default: document.
 * @returns The owning scope; destroy tears down only its owned instances.
 * @example
 * const engine = createEngine(document)
 * engine.destroy()
 */
export function createEngine(root: Document | HTMLElement = document): EngineInterface {
	return Engine.resolve(root)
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
	const owner = Engine.registry(element.ownerDocument)
	return owner.settle('tab', element, options, (existing) => {
		if (existing instanceof Tab) return existing
		return new Tab(element, owner, options)
	})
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
	const owner = Engine.registry(element.ownerDocument)
	return owner.settle('collapse', element, options, (existing) => {
		if (existing instanceof Collapse) return existing
		return new Collapse(
			element,
			owner,
			resolveCollapseOptions(readInput(element, 'collapse'), options, element.ownerDocument),
		)
	})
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
	const owner = Engine.registry(element.ownerDocument)
	return owner.settle('alert', element, options, (existing) => {
		if (existing instanceof Alert) return existing
		const component = new Alert(element, owner, options)
		return component
	})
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
	const owner = Engine.registry(element.ownerDocument)
	return owner.settle('button', element, options, (existing) => {
		if (existing instanceof Button) return existing
		const component = new Button(element, owner, options)
		return component
	})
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
	const owner = Engine.registry(element.ownerDocument)
	return owner.settle('toast', element, options, (existing) => {
		if (existing instanceof Toast) return existing
		const component = new Toast(element, owner, options)
		return component
	})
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
	const owner = Engine.registry(element.ownerDocument)
	return owner.settle('modal', element, options, (existing) => {
		if (existing instanceof Modal) return existing
		const component = new Modal(
			element,
			owner,
			resolveModalOptions(readInput(element, 'modal'), options),
		)
		return component
	})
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
	const owner = Engine.registry(element.ownerDocument)
	return owner.settle('offcanvas', element, options, (existing) => {
		if (existing instanceof Offcanvas) return existing
		return new Offcanvas(
			element,
			owner,
			resolveOffcanvasOptions(readInput(element, 'offcanvas'), options),
		)
	})
}

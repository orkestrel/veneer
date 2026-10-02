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
import { CLASS_NAMES } from '../core/constants.js'
import { DROPDOWN_ROUTES, WIRE_EVENTS } from './constants.js'
import { parseDatum } from './parsers.js'
import {
	activateOverlay,
	configureComponent,
	readInput,
	resolveCarouselOptions,
	resolveCollapseOptions,
	resolveModalOptions,
	resolveOffcanvasOptions,
	resolveScrollspyOptions,
} from './helpers.js'

Engine.install('scrollspy', {
	create: (element, owner) =>
		new Scrollspy(
			element,
			resolveScrollspyOptions(readInput(element, 'scrollspy'), {}, element.ownerDocument),
			owner,
		),
	dispatch: () => {},
})

Engine.install('tooltip', {
	create: (element, owner) => new Tooltip(element, owner),
	dispatch: () => {},
})

Engine.install('popover', {
	create: (element, owner) => new Popover(element, owner),
	dispatch: () => {},
})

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
	const owner = Engine.resolve(element.ownerDocument)
	const existing = owner.component(element, 'popover')
	return configureComponent(
		existing instanceof Popover ? existing : undefined,
		options,
		() => new Popover(element, owner, options),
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
	const owner = Engine.resolve(element.ownerDocument)
	const existing = owner.component(element, 'tooltip')
	return configureComponent(
		existing instanceof Tooltip ? existing : undefined,
		options,
		() => new Tooltip(element, owner, options),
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
	const owner = Engine.resolve(element.ownerDocument)
	const existing = owner.component(element, 'scrollspy')
	return configureComponent(existing instanceof Scrollspy ? existing : undefined, options, () => {
		return new Scrollspy(
			element,
			resolveScrollspyOptions(readInput(element, 'scrollspy'), options, element.ownerDocument),
			owner,
		)
	})
}

Engine.install('carousel', {
	create: (element, owner) =>
		new Carousel(element, owner, resolveCarouselOptions(readInput(element, 'carousel'))),
	dispatch(component, interaction) {
		if (!(component instanceof Carousel) || interaction.route.action === 'load') return
		const index = interaction.trigger.getAttribute('data-bs-slide-to')
		if (index) component.select(Number(index))
		else if (parseDatum(interaction.trigger.getAttribute('data-bs-slide')) === 'next')
			component.next()
		else component.previous()
		component.resume()
	},
})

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
	const owner = Engine.resolve(element.ownerDocument)
	const existing = owner.component(element, 'carousel')
	return configureComponent(existing instanceof Carousel ? existing : undefined, options, () => {
		return new Carousel(
			element,
			owner,
			resolveCarouselOptions(readInput(element, 'carousel'), options),
		)
	})
}

Engine.install('dropdown', {
	create: (element, owner) => new Dropdown(element, owner),
	dispatch(component, interaction) {
		if (!(component instanceof Dropdown)) return
		if (interaction.route.action === 'key' && interaction.event)
			DROPDOWN_ROUTES.get(component)?.(interaction.event)
		else component.toggle()
	},
	clear(event, owner) {
		for (const element of owner.root.querySelectorAll<HTMLElement>(
			'[data-bs-toggle="dropdown"].show',
		)) {
			const component = owner.component(element, 'dropdown')
			if (component instanceof Dropdown) DROPDOWN_ROUTES.get(component)?.(event)
		}
	},
})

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
	const owner = Engine.resolve(element.ownerDocument)
	const existing = owner.component(element, 'dropdown')
	return configureComponent(
		existing instanceof Dropdown ? existing : undefined,
		options,
		() => new Dropdown(element, owner, options),
	)
}

Engine.install('offcanvas', {
	create: (element, owner) =>
		new Offcanvas(element, owner, resolveOffcanvasOptions(readInput(element, 'offcanvas'))),
	dispatch(component, interaction) {
		if (!(component instanceof Offcanvas)) return
		if (interaction.route.action === 'dismiss') component.hide()
		else if (interaction.route.action === 'load') component.show()
		else {
			// Bootstrap hides another open panel, never the panel itself, before it toggles (offcanvas.js:272-285).
			const opened = component.element.ownerDocument.querySelector<HTMLElement>(
				`.${CLASS_NAMES.bootstrap.components.offcanvas.base}.${CLASS_NAMES.bootstrap.composables.show}`,
			)
			const previous =
				opened && opened !== component.element
					? Engine.resolve(component.element.ownerDocument).component(opened, 'offcanvas')
					: undefined
			activateOverlay(
				component,
				interaction.trigger,
				WIRE_EVENTS.offcanvas,
				previous instanceof Offcanvas ? previous : undefined,
				false,
			)
		}
	},
})

Engine.install('modal', {
	create: (element, owner) =>
		new Modal(element, owner, resolveModalOptions(readInput(element, 'modal'))),
	dispatch(component, interaction) {
		if (!(component instanceof Modal)) return
		if (interaction.route.action === 'dismiss') component.hide()
		else {
			// Bootstrap hides any open modal, this one included, before it toggles (modal.js:352-370).
			const opened = component.element.ownerDocument.querySelector<HTMLElement>(
				`.${CLASS_NAMES.bootstrap.components.modal.base}.${CLASS_NAMES.bootstrap.composables.show}`,
			)
			const previous = opened
				? Engine.resolve(component.element.ownerDocument).component(opened, 'modal')
				: undefined
			activateOverlay(
				component,
				interaction.trigger,
				WIRE_EVENTS.modal,
				previous instanceof Modal ? previous : undefined,
				true,
			)
		}
	},
})

/**
 * Boots one Bootstrap data API scope per root and returns the existing live scope on repeat calls.
 * @param root - Document or subtree to boot. Default: document.
 * @returns The owning scope; destroy tears down only its owned instances.
 * @example
 * const engine = createEngine(document)
 * engine.destroy()
 */
export function createEngine(root: Document | HTMLElement = document): EngineInterface {
	Engine.install('tab', {
		create: (element, owner) => new Tab(element, {}, owner),
		dispatch: (component, interaction) => {
			if (component instanceof Tab && interaction.route.action !== 'load') component.show()
		},
	})
	Engine.install('collapse', {
		create: (element, owner) =>
			new Collapse(
				element,
				resolveCollapseOptions(
					readInput(element, 'collapse'),
					{ toggle: false },
					element.ownerDocument,
				),
				owner,
			),
		dispatch: (component) => {
			if (component instanceof Collapse) component.toggle()
		},
	})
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
	const owner = Engine.resolve(element.ownerDocument)
	const existing = owner.component(element, 'tab')
	return configureComponent(existing instanceof Tab ? existing : undefined, options, () => {
		return new Tab(element, options, owner)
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
	const owner = Engine.resolve(element.ownerDocument)
	const existing = owner.component(element, 'collapse')
	return configureComponent(existing instanceof Collapse ? existing : undefined, options, () => {
		return new Collapse(
			element,
			resolveCollapseOptions(readInput(element, 'collapse'), options, element.ownerDocument),
			owner,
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
	const owner = Engine.resolve(element.ownerDocument)
	const existing = owner.component(element, 'alert')
	return configureComponent(existing instanceof Alert ? existing : undefined, options, () => {
		const component = new Alert(element, owner, options)
		owner.own('alert', component)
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
	const owner = Engine.resolve(element.ownerDocument)
	const existing = owner.component(element, 'button')
	return configureComponent(existing instanceof Button ? existing : undefined, options, () => {
		const component = new Button(element, owner, options)
		owner.own('button', component)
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
	const owner = Engine.resolve(element.ownerDocument)
	const existing = owner.component(element, 'toast')
	return configureComponent(existing instanceof Toast ? existing : undefined, options, () => {
		const component = new Toast(element, owner, options)
		owner.own('toast', component)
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
	const owner = Engine.resolve(element.ownerDocument)
	const existing = owner.component(element, 'modal')
	return configureComponent(existing instanceof Modal ? existing : undefined, options, () => {
		const component = new Modal(
			element,
			owner,
			resolveModalOptions(readInput(element, 'modal'), options),
		)
		owner.own('modal', component)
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
	const owner = Engine.resolve(element.ownerDocument)
	const existing = owner.component(element, 'offcanvas')
	return configureComponent(existing instanceof Offcanvas ? existing : undefined, options, () => {
		return new Offcanvas(
			element,
			owner,
			resolveOffcanvasOptions(readInput(element, 'offcanvas'), options),
		)
	})
}

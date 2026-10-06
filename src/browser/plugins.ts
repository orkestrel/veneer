import type { CollapsePluginOptions, PluginInterface, TipPluginOptions } from './types.js'
import { isInstance } from '@orkestrel/contract'
import { CLASS_NAMES } from '../core/constants.js'
import { DROPDOWN_TOGGLE, MODAL_EVENTS, OFFCANVAS_EVENTS } from './constants.js'
import {
	buildPlugin,
	resolveTargets,
	resolveDismiss,
	resolveDropdownToggle,
	activateOverlay,
	focusDropdownItem,
} from './helpers.js'
import { parseDatum } from './parsers.js'
import { isBrowserElement } from './validators.js'
import { Alert } from './Alert.js'
import { Button } from './Button.js'
import { Carousel } from './Carousel.js'
import { Collapse } from './Collapse.js'
import { Dropdown } from './Dropdown.js'
import { Modal } from './Modal.js'
import { Offcanvas } from './Offcanvas.js'
import { Scrollspy } from './Scrollspy.js'
import { Tab } from './Tab.js'
import { Toast } from './Toast.js'
import { Tip } from './Tip.js'

/**
 * Creates the alert plugin without registering components or listeners.
 * @returns The frozen alert plugin.
 * @example
 * createAlertPlugin()
 */
export function createAlertPlugin(): PluginInterface<Alert> {
	return buildPlugin<Alert>({
		name: 'alert',
		is: (value): value is Alert => isInstance(value, Alert),
		create: (element, context) => new Alert(element, context),
		routes: [
			{
				event: 'click',
				selector: '[data-bs-dismiss="alert"]',
				restricted: true,
				hosts: (trigger) => resolveDismiss(trigger, '.alert'),
				execute: (component) => component.close(),
			},
		],
	})
}

/**
 * Creates the button plugin without registering components or listeners.
 * @returns The frozen button plugin.
 * @example
 * createButtonPlugin()
 */
export function createButtonPlugin(): PluginInterface<Button> {
	return buildPlugin<Button>({
		name: 'button',
		is: (value): value is Button => isInstance(value, Button),
		create: (element, context) => new Button(element, context),
		routes: [
			{
				event: 'click',
				selector: '[data-bs-toggle="button"]',
				prevent: () => true,
				execute: (component) => component.toggle(),
			},
		],
	})
}

/**
 * Creates the carousel plugin without registering components or listeners.
 * @returns The frozen carousel plugin.
 * @example
 * createCarouselPlugin()
 */
export function createCarouselPlugin(): PluginInterface<Carousel> {
	return buildPlugin<Carousel>({
		name: 'carousel',
		is: (value): value is Carousel => isInstance(value, Carousel),
		create: (element, context) => new Carousel(element, context),
		routes: [
			{
				event: 'click',
				selector: '[data-bs-slide], [data-bs-slide-to]',
				gate: '.carousel',
				prevent: () => true,
				hosts: (trigger) => resolveTargets(trigger).slice(0, 1),
				execute: (component, interaction) => {
					const index = interaction.trigger.getAttribute('data-bs-slide-to')
					if (index) component.select(Number(index))
					else if (parseDatum(interaction.trigger.getAttribute('data-bs-slide')) === 'next')
						component.next()
					else component.previous()
					component.resume()
				},
			},
		],
		boot: { selector: '[data-bs-ride="carousel"]' },
	})
}

/**
 * Creates the collapse plugin without registering components or listeners.
 * @param options - Native surfaces copied when the factory runs.
 * @returns The frozen collapse plugin.
 * @example
 * createCollapsePlugin()
 */
export function createCollapsePlugin(options?: CollapsePluginOptions): PluginInterface<Collapse> {
	const intrinsic = options?.intrinsic ?? false
	return buildPlugin<Collapse>({
		name: 'collapse',
		is: (value): value is Collapse => isInstance(value, Collapse),
		create: (element, context) => new Collapse(element, context, { toggle: false, intrinsic }),
		routes: [
			{
				event: 'click',
				selector: '[data-bs-toggle="collapse"]',
				prevent: (trigger, event) =>
					trigger.tagName === 'A' ||
					(isBrowserElement(event.target) && event.target.tagName === 'A'),
				hosts: resolveTargets,
				execute: (component) => component.toggle(),
			},
		],
	})
}

/**
 * Creates the dropdown plugin without registering components or listeners.
 * @returns The frozen dropdown plugin.
 * @example
 * createDropdownPlugin()
 */
export function createDropdownPlugin(): PluginInterface<Dropdown> {
	return buildPlugin<Dropdown>({
		name: 'dropdown',
		is: (value): value is Dropdown => isInstance(value, Dropdown),
		create: (element, context) => new Dropdown(element, context),
		routes: [
			{
				event: 'keydown',
				selector: DROPDOWN_TOGGLE + ', .dropdown-menu',
				hosts: resolveDropdownToggle,
				execute: (component, interaction) => {
					const event = interaction.event
					const menu = component.menu
					if (!isInstance(event, KeyboardEvent) || !menu || component.destroyed) return
					const key = event.key
					if (!['ArrowUp', 'ArrowDown', 'Escape'].includes(key)) return
					if (
						isBrowserElement(event.target) &&
						/input|textarea/i.test(event.target.tagName) &&
						key !== 'Escape'
					)
						return
					event.preventDefault()
					if (key === 'Escape') {
						if (component.visible) {
							event.stopPropagation()
							component.hide()
							component.element.focus()
						}
						return
					}
					event.stopPropagation()
					component.show()
					focusDropdownItem(
						menu,
						isBrowserElement(event.target) ? event.target : component.element,
						key === 'ArrowDown',
					)
				},
			},
			{
				event: 'click',
				selector: DROPDOWN_TOGGLE,
				prevent: () => true,
				execute: (component) => component.toggle(),
			},
		],
		clear: {
			events: ['click', 'keyup'],
			execute: (event, context) => {
				const root = event.currentTarget
				if (!isInstance(root, Document)) return
				for (const element of root.querySelectorAll<HTMLElement>(
					'[data-bs-toggle="dropdown"].show',
				))
					context.component(element)?.dismiss(event)
			},
		},
	})
}

/**
 * Creates the modal plugin without registering components or listeners.
 * @returns The frozen modal plugin.
 * @example
 * createModalPlugin()
 */
export function createModalPlugin(): PluginInterface<Modal> {
	return buildPlugin<Modal>({
		name: 'modal',
		is: (value): value is Modal => isInstance(value, Modal),
		create: (element, context) => new Modal(element, context),
		routes: [
			{
				event: 'click',
				selector: '[data-bs-toggle="modal"]',
				hosts: (trigger) => resolveTargets(trigger).slice(0, 1),
				execute: (component, interaction) => {
					// Bootstrap hides any open modal, this one included, before it toggles (modal.js:339-368).
					const opened = component.element.ownerDocument.querySelector<HTMLElement>(
						`.${CLASS_NAMES.bootstrap.components.modal.base}.${CLASS_NAMES.bootstrap.composables.show}`,
					)
					const previous = opened ? interaction.context.component(opened) : undefined
					activateOverlay(component, interaction.trigger, MODAL_EVENTS, previous, true)
				},
			},
			{
				event: 'click',
				selector: '[data-bs-dismiss="modal"]',
				restricted: true,
				hosts: (trigger) => resolveDismiss(trigger, '.modal'),
				execute: (component) => component.hide(),
			},
		],
	})
}

/**
 * Creates the offcanvas plugin without registering components or listeners.
 * @returns The frozen offcanvas plugin.
 * @example
 * createOffcanvasPlugin()
 */
export function createOffcanvasPlugin(): PluginInterface<Offcanvas> {
	return buildPlugin<Offcanvas>({
		name: 'offcanvas',
		is: (value): value is Offcanvas => isInstance(value, Offcanvas),
		create: (element, context) => new Offcanvas(element, context),
		routes: [
			{
				event: 'click',
				selector: '[data-bs-toggle="offcanvas"]',
				restricted: true,
				hosts: (trigger) => resolveTargets(trigger).slice(0, 1),
				execute: (component, interaction) => {
					// Bootstrap hides another open panel, never the panel itself, before it toggles (offcanvas.js:232-258).
					const opened = component.element.ownerDocument.querySelector<HTMLElement>(
						`.${CLASS_NAMES.bootstrap.components.offcanvas.base}.${CLASS_NAMES.bootstrap.composables.show}`,
					)
					const previous =
						opened && opened !== component.element
							? interaction.context.component(opened)
							: undefined
					activateOverlay(component, interaction.trigger, OFFCANVAS_EVENTS, previous, false)
				},
			},
			{
				event: 'click',
				selector: '[data-bs-dismiss="offcanvas"]',
				restricted: true,
				hosts: (trigger) => resolveDismiss(trigger, '.offcanvas'),
				execute: (component) => component.hide(),
			},
		],
		boot: { selector: '.offcanvas.show', execute: (component) => component.show() },
	})
}

/**
 * Creates the popover plugin without registering components or listeners.
 * @param options - Optional boot initialization. Default: false.
 * @returns The frozen popover plugin.
 * @example
 * createPopoverPlugin()
 */
export function createPopoverPlugin(
	options: TipPluginOptions = {},
): PluginInterface<Tip<'popover'>> {
	return buildPlugin<Tip<'popover'>>({
		name: 'popover',
		is: (value): value is Tip<'popover'> => isInstance(value, Tip) && value.profile === 'popover',
		create: (element, context) => new Tip(element, context, {}, 'popover'),
		...(options.boot ? { boot: { selector: '[data-bs-toggle="popover"]' } } : {}),
	})
}

/**
 * Creates the scrollspy plugin without registering components or listeners.
 * @returns The frozen scrollspy plugin.
 * @example
 * createScrollspyPlugin()
 */
export function createScrollspyPlugin(): PluginInterface<Scrollspy> {
	return buildPlugin<Scrollspy>({
		name: 'scrollspy',
		is: (value): value is Scrollspy => isInstance(value, Scrollspy),
		create: (element, context) => new Scrollspy(element, context),
		routes: [],
		boot: { selector: '[data-bs-spy="scroll"]' },
	})
}

/**
 * Creates the tab plugin without registering components or listeners.
 * @returns The frozen tab plugin.
 * @example
 * createTabPlugin()
 */
export function createTabPlugin(): PluginInterface<Tab> {
	return buildPlugin<Tab>({
		name: 'tab',
		is: (value): value is Tab => isInstance(value, Tab),
		create: (element, context) => new Tab(element, context),
		routes: [
			{
				event: 'click',
				selector: '[data-bs-toggle="tab"], [data-bs-toggle="pill"], [data-bs-toggle="list"]',
				restricted: true,
				execute: (component) => component.show(),
			},
		],
		boot: {
			selector:
				'[data-bs-toggle="tab"].active, [data-bs-toggle="pill"].active, [data-bs-toggle="list"].active',
		},
	})
}

/**
 * Creates the toast plugin without registering components or listeners.
 * @returns The frozen toast plugin.
 * @example
 * createToastPlugin()
 */
export function createToastPlugin(): PluginInterface<Toast> {
	return buildPlugin<Toast>({
		name: 'toast',
		is: (value): value is Toast => isInstance(value, Toast),
		create: (element, context) => new Toast(element, context),
		routes: [
			{
				event: 'click',
				selector: '[data-bs-dismiss="toast"]',
				restricted: true,
				hosts: (trigger) => resolveDismiss(trigger, '.toast'),
				execute: (component) => component.hide(),
			},
		],
	})
}

/**
 * Creates the tooltip plugin without registering components or listeners.
 * @param options - Optional boot initialization. Default: false.
 * @returns The frozen tooltip plugin.
 * @example
 * createTooltipPlugin()
 */
export function createTooltipPlugin(
	options: TipPluginOptions = {},
): PluginInterface<Tip<'tooltip'>> {
	return buildPlugin<Tip<'tooltip'>>({
		name: 'tooltip',
		is: (value): value is Tip<'tooltip'> => isInstance(value, Tip) && value.profile === 'tooltip',
		create: (element, context) => new Tip(element, context, {}, 'tooltip'),
		...(options.boot ? { boot: { selector: '[data-bs-toggle="tooltip"]' } } : {}),
	})
}

/**
 * Creates Bootstrap's plugins in bundle order.
 * @returns The plugins for explicit scope composition.
 * @example
 * createBootstrapPlugins()
 */
export function createBootstrapPlugins(): readonly PluginInterface[] {
	return Object.freeze([
		createAlertPlugin(),
		createButtonPlugin(),
		createCarouselPlugin(),
		createCollapsePlugin(),
		createDropdownPlugin(),
		createModalPlugin(),
		createOffcanvasPlugin(),
		createPopoverPlugin(),
		createScrollspyPlugin(),
		createTabPlugin(),
		createToastPlugin(),
		createTooltipPlugin(),
	])
}

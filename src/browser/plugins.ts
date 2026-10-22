import type {
	BootstrapAlertInterface,
	BootstrapButtonInterface,
	BootstrapCarouselInterface,
	BootstrapCollapseInterface,
	BootstrapDropdownInterface,
	BootstrapModalInterface,
	BootstrapOffcanvasInterface,
	BootstrapScrollspyInterface,
	BootstrapTabInterface,
	BootstrapToastInterface,
	BootstrapTooltipInterface,
	BootstrapPopoverInterface,
	VeneerDragInterface,
	VeneerToasterInterface,
	VeneerTableInterface,
	VeneerPaletteInterface,
	VeneerWakeInterface,
	VeneerTreeInterface,
	VeneerTimeInterface,
	VeneerTaggerInterface,
	VeneerSplitterInterface,
	VeneerResizerInterface,
	VeneerIntakeInterface,
	VeneerFullscreenInterface,
	VeneerFormInterface,
	VeneerFollowInterface,
	VeneerCopierInterface,
	VeneerConfirmInterface,
	VeneerComboboxInterface,
	VeneerAutocompleteInterface,
	PluginInterface,
	VeneerInteraction,
	BootstrapTipPluginOptions,
	PluginRouteInput,
	PluginBootInterface,
	VeneerDragOptions,
	VeneerFormDocumentHandler,
	VeneerFormOptions,
	VeneerTableDocumentHandler,
	VeneerTableOptions,
	VeneerIntakeOptions,
	VeneerSplitterOptions,
	VeneerResizerOptions,
	VeneerAutocompleteOptions,
	VeneerPaletteOptions,
	VeneerComboboxOptions,
	VeneerCopierOptions,
	VeneerConfirmOptions,
	VeneerFollowOptions,
	VeneerToasterOptions,
	VeneerTaggerOptions,
	VeneerTreeOptions,
} from './types.js'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError, isVeneerError } from '@src/core'
import { BootstrapAlert } from './bootstrap/BootstrapAlert.js'
import { BootstrapButton } from './bootstrap/BootstrapButton.js'
import { BootstrapCarousel } from './bootstrap/BootstrapCarousel.js'
import { BootstrapCollapse } from './bootstrap/BootstrapCollapse.js'
import { BootstrapDropdown } from './bootstrap/BootstrapDropdown.js'
import { BootstrapModal } from './bootstrap/BootstrapModal.js'
import { BootstrapOffcanvas } from './bootstrap/BootstrapOffcanvas.js'
import { BootstrapScrollspy } from './bootstrap/BootstrapScrollspy.js'
import { BootstrapTab } from './bootstrap/BootstrapTab.js'
import { BootstrapTip } from './bootstrap/BootstrapTip.js'
import { BootstrapToast } from './bootstrap/BootstrapToast.js'
import {
	BOOTSTRAP_DROPDOWN_TOGGLE,
	BOOTSTRAP_MODAL_EVENTS,
	BOOTSTRAP_OFFCANVAS_EVENTS,
	VENEER_FULLSCREEN_EVENTS,
	VENEER_WAKE_EVENTS,
	VENEER_DRAG_DEFAULTS,
	VENEER_PALETTE_DEFAULTS,
	VENEER_CONFIRM_DEFAULTS,
} from './constants.js'
import { VeneerConfirm } from './VeneerConfirm.js'
import { VeneerCopier } from './VeneerCopier.js'
import { VeneerFollow } from './VeneerFollow.js'
import { VeneerDrag } from './VeneerDrag.js'
import { VeneerFullscreen } from './VeneerFullscreen.js'
import {
	buildPlugin,
	resolveTargets,
	resolveSelector,
	resolveDismiss,
	resolveDropdownToggle,
	activateOverlay,
	resolveClearTargets,
	focusDropdownItem,
	isDisabled,
} from './helpers.js'
import { parseDatum } from './parsers.js'
import { VeneerForm } from './VeneerForm.js'
import { VeneerTable } from './VeneerTable.js'
import { VeneerTime } from './VeneerTime.js'
import { isBrowserElement } from './validators.js'
import { VeneerWake } from './VeneerWake.js'
import { isInstance } from '@orkestrel/contract'
import { isFormError } from '@orkestrel/form'
import { isTableError } from '@orkestrel/table'
import { isFormBindingError } from '@orkestrel/form/browser'
import { isTableBindingError } from '@orkestrel/table/browser'
import { VeneerIntake } from './VeneerIntake.js'
import { VeneerSplitter } from './VeneerSplitter.js'
import { VeneerResizer } from './VeneerResizer.js'
import { VeneerAutocomplete } from './VeneerAutocomplete.js'
import { VeneerPalette } from './VeneerPalette.js'
import { VeneerCombobox } from './VeneerCombobox.js'
import { VeneerTagger } from './VeneerTagger.js'
import { VeneerToaster } from './VeneerToaster.js'

/** Creates the toast stack plugin without registering components or listeners.
 * @param options - Capacity, timing, wording, and hooks.
 * @returns The frozen stack plugin.
 * @example
 * createVeneerToasterPlugin({ overlay: true })
 */
export function createVeneerToasterPlugin(
	options: VeneerToasterOptions = {},
): PluginInterface<VeneerToasterInterface> {
	return buildPlugin<VeneerToasterInterface>({
		name: 'toaster',
		is: (value): value is VeneerToaster => isInstance(value, VeneerToaster),
		create: (element, context, registry) =>
			new VeneerToaster(element, context, registry.context(createBootstrapToastPlugin()), options),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.toaster.host}]` },
	})
}

import { VeneerTree } from './VeneerTree.js'

/**
 * Creates the flat navigation tree plugin without binding a host.
 * @param options - Lazy child event hooks.
 * @returns The frozen tree plugin.
 * @example
 * createVeneer(document, { plugins: [createVeneerTreePlugin()] })
 */
export function createVeneerTreePlugin(
	options: VeneerTreeOptions = {},
): PluginInterface<VeneerTreeInterface> {
	return buildPlugin<VeneerTreeInterface>({
		name: 'tree',
		is: (value): value is VeneerTree => isInstance(value, VeneerTree),
		create: (element, context) => new VeneerTree(element, context, options),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.tree.host}]` },
	})
}

/**
 * Creates the alert plugin without registering components or listeners.
 * @returns The frozen alert plugin.
 * @example
 * createBootstrapAlertPlugin()
 */
export function createBootstrapAlertPlugin(): PluginInterface<BootstrapAlertInterface> {
	return buildPlugin<BootstrapAlertInterface>({
		name: 'alert',
		is: (value): value is BootstrapAlert => isInstance(value, BootstrapAlert),
		create: (element, context) => new BootstrapAlert(element, context),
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
 * createBootstrapButtonPlugin()
 */
export function createBootstrapButtonPlugin(): PluginInterface<BootstrapButtonInterface> {
	return buildPlugin<BootstrapButtonInterface>({
		name: 'button',
		is: (value): value is BootstrapButton => isInstance(value, BootstrapButton),
		create: (element, context) => new BootstrapButton(element, context),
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
 * createBootstrapCarouselPlugin()
 */
export function createBootstrapCarouselPlugin(): PluginInterface<BootstrapCarouselInterface> {
	return buildPlugin<BootstrapCarouselInterface>({
		name: 'carousel',
		is: (value): value is BootstrapCarousel => isInstance(value, BootstrapCarousel),
		create: (element, context) => new BootstrapCarousel(element, context),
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
 * @returns The frozen collapse plugin.
 * @example
 * createBootstrapCollapsePlugin()
 */
export function createBootstrapCollapsePlugin(): PluginInterface<BootstrapCollapseInterface> {
	return buildPlugin<BootstrapCollapseInterface>({
		name: 'collapse',
		is: (value): value is BootstrapCollapse => isInstance(value, BootstrapCollapse),
		create: (element, context) => new BootstrapCollapse(element, context, { toggle: false }),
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
 * createBootstrapDropdownPlugin()
 */
export function createBootstrapDropdownPlugin(): PluginInterface<BootstrapDropdownInterface> {
	return buildPlugin<BootstrapDropdownInterface>({
		name: 'dropdown',
		is: (value): value is BootstrapDropdown => isInstance(value, BootstrapDropdown),
		create: (element, context) => new BootstrapDropdown(element, context),
		routes: [
			{
				event: 'keydown',
				selector: BOOTSTRAP_DROPDOWN_TOGGLE + ', .dropdown-menu',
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
				selector: BOOTSTRAP_DROPDOWN_TOGGLE,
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
					`${BOOTSTRAP_DROPDOWN_TOGGLE}.show`,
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
 * createBootstrapModalPlugin()
 */
export function createBootstrapModalPlugin(): PluginInterface<BootstrapModalInterface> {
	return buildPlugin<BootstrapModalInterface>({
		name: 'modal',
		is: (value): value is BootstrapModal => isInstance(value, BootstrapModal),
		create: (element, context) => new BootstrapModal(element, context),
		routes: [
			{
				event: 'click',
				selector: '[data-bs-toggle="modal"]',
				hosts: (trigger) => {
					const selector = resolveSelector(trigger)
					const host = selector ? trigger.ownerDocument.querySelector(selector) : undefined
					return isBrowserElement(host) ? [host] : []
				},
				execute: (component, interaction) => {
					// Bootstrap hides any open modal, this one included, before it toggles (modal.js:339-368).
					const opened = component.element.ownerDocument.querySelector<HTMLElement>(
						`.${CLASS_NAMES.bootstrap.components.modal.base}.${CLASS_NAMES.bootstrap.composables.show}`,
					)
					const previous = opened ? interaction.context.component(opened) : undefined
					activateOverlay(component, interaction.trigger, BOOTSTRAP_MODAL_EVENTS, previous, true)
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
 * createBootstrapOffcanvasPlugin()
 */
export function createBootstrapOffcanvasPlugin(): PluginInterface<BootstrapOffcanvasInterface> {
	return buildPlugin<BootstrapOffcanvasInterface>({
		name: 'offcanvas',
		is: (value): value is BootstrapOffcanvas => isInstance(value, BootstrapOffcanvas),
		create: (element, context) => new BootstrapOffcanvas(element, context),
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
					activateOverlay(
						component,
						interaction.trigger,
						BOOTSTRAP_OFFCANVAS_EVENTS,
						previous,
						false,
					)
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
 * createBootstrapPopoverPlugin()
 */
export function createBootstrapPopoverPlugin(
	options: BootstrapTipPluginOptions = {},
): PluginInterface<BootstrapPopoverInterface> {
	return buildPlugin<BootstrapPopoverInterface>({
		name: 'popover',
		is: (value): value is BootstrapTip<'popover'> =>
			isInstance(value, BootstrapTip) && value.profile === 'popover',
		create: (element, context) => new BootstrapTip(element, context, {}, 'popover'),
		...(options.boot ? { boot: { selector: '[data-bs-toggle="popover"]' } } : {}),
	})
}

/**
 * Creates the scrollspy plugin without registering components or listeners.
 * @returns The frozen scrollspy plugin.
 * @example
 * createBootstrapScrollspyPlugin()
 */
export function createBootstrapScrollspyPlugin(): PluginInterface<BootstrapScrollspyInterface> {
	return buildPlugin<BootstrapScrollspyInterface>({
		name: 'scrollspy',
		is: (value): value is BootstrapScrollspy => isInstance(value, BootstrapScrollspy),
		create: (element, context) => new BootstrapScrollspy(element, context),
		routes: [],
		boot: { selector: '[data-bs-spy="scroll"]' },
	})
}

/**
 * Creates the tab plugin without registering components or listeners.
 * @returns The frozen tab plugin.
 * @example
 * createBootstrapTabPlugin()
 */
export function createBootstrapTabPlugin(): PluginInterface<BootstrapTabInterface> {
	return buildPlugin<BootstrapTabInterface>({
		name: 'tab',
		is: (value): value is BootstrapTab => isInstance(value, BootstrapTab),
		create: (element, context) => new BootstrapTab(element, context),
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
 * createBootstrapToastPlugin()
 */
export function createBootstrapToastPlugin(): PluginInterface<BootstrapToastInterface> {
	return buildPlugin<BootstrapToastInterface>({
		name: 'toast',
		is: (value): value is BootstrapToast => isInstance(value, BootstrapToast),
		create: (element, context) => new BootstrapToast(element, context),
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
 * createBootstrapTooltipPlugin()
 */
export function createBootstrapTooltipPlugin(
	options: BootstrapTipPluginOptions = {},
): PluginInterface<BootstrapTooltipInterface> {
	return buildPlugin<BootstrapTooltipInterface>({
		name: 'tooltip',
		is: (value): value is BootstrapTip<'tooltip'> =>
			isInstance(value, BootstrapTip) && value.profile === 'tooltip',
		create: (element, context) => new BootstrapTip(element, context, {}, 'tooltip'),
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
		createBootstrapAlertPlugin(),
		createBootstrapButtonPlugin(),
		createBootstrapCarouselPlugin(),
		createBootstrapCollapsePlugin(),
		createBootstrapDropdownPlugin(),
		createBootstrapModalPlugin(),
		createBootstrapOffcanvasPlugin(),
		createBootstrapPopoverPlugin(),
		createBootstrapScrollspyPlugin(),
		createBootstrapTabPlugin(),
		createBootstrapToastPlugin(),
		createBootstrapTooltipPlugin(),
	])
}

/**
 * Creates the copy plugin without registering components or listeners.
 * @remarks
 * Routes the click of a `--copy` button to the element its `commandfor` attribute names, so a host
 * that receives any other command gains no copier; the browser still dispatches the native
 * `command` event on the host for the page's own listeners.
 * @returns The frozen copy plugin.
 * @param options - Result and success-label wording, success feedback duration, and initial event hooks.
 * @example
 * createVeneerCopierPlugin()
 */
export function createVeneerCopierPlugin(
	options: VeneerCopierOptions = {},
): PluginInterface<VeneerCopierInterface> {
	return buildPlugin<VeneerCopierInterface>({
		name: 'copier',
		is: (value): value is VeneerCopier => isInstance(value, VeneerCopier),
		create: (element, context) => new VeneerCopier(element, context, options),
		routes: [
			{
				event: 'click',
				selector: 'button[command="--copy"][commandfor]',
				restricted: true,
				hosts: (trigger) => {
					const host = trigger instanceof HTMLButtonElement ? trigger.commandForElement : null
					return host instanceof HTMLElement ? [host] : []
				},
				execute: (component, { trigger }) => {
					const realm = trigger.ownerDocument.defaultView ?? window
					if (trigger instanceof realm.HTMLButtonElement) void component.copy(trigger)
				},
			},
		],
	})
}

/**
 * Creates the two-press confirmation plugin without registering components or listeners.
 * @remarks
 * Adopts every button that carries the confirmation marker at boot. A marked button the page adds later is adopted
 * on its first pointer press, focus, or key press, so its gate already listens when the click
 * arrives; a click that reaches a button with no earlier contact arms it through the click route.
 * @param options - Armed label wording, window, initial hooks, and which presses arm, shared by adopted buttons.
 * @returns The frozen confirmation plugin.
 * @example
 * createVeneerConfirmPlugin({ describe: () => 'Remove now' })
 */
export function createVeneerConfirmPlugin(
	options: VeneerConfirmOptions = VENEER_CONFIRM_DEFAULTS,
): PluginInterface<VeneerConfirmInterface> {
	const selector = `button[${ATTRIBUTE_NAMES.veneer.confirm.host}]`
	return buildPlugin<VeneerConfirmInterface>({
		name: 'confirm',
		is: (value): value is VeneerConfirm => isInstance(value, VeneerConfirm),
		create: (element, context) => new VeneerConfirm(element, context, options),
		boot: { selector },
		routes: ['pointerdown', 'focusin', 'keydown', 'click'].map<
			PluginRouteInput<VeneerConfirmInterface>
		>((event) => ({
			event,
			selector,
			restricted: true,
			execute: (component, interaction) => {
				if (interaction.event) component.receive(interaction.event)
			},
		})),
	})
}

/**
 * Creates the following plugin with eager marked-host adoption and a Jump command route.
 * @param options - Initial settled-transition hooks.
 * @returns The frozen following plugin.
 * @example
 * createVeneerFollowPlugin()
 */
export function createVeneerFollowPlugin(
	options: VeneerFollowOptions = {},
): PluginInterface<VeneerFollowInterface> {
	return buildPlugin<VeneerFollowInterface>({
		name: 'follow',
		is: (value): value is VeneerFollow => isInstance(value, VeneerFollow),
		create: (element, context) => new VeneerFollow(element, context, options),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.follow.host}]` },
		routes: [
			{
				event: 'click',
				selector: 'button[command="--follow"][commandfor]',
				restricted: true,
				hosts: (trigger) => {
					const realm = trigger.ownerDocument.defaultView ?? window
					const host = trigger instanceof realm.HTMLButtonElement ? trigger.commandForElement : null
					return isBrowserElement(host) && host.hasAttribute(ATTRIBUTE_NAMES.veneer.follow.host)
						? [host]
						: []
				},
				execute: (component) => component.jump(),
			},
		],
	})
}

/**
 * Creates the sortable-list plugin without registering components or listeners.
 * @param options - Shared ownership and hooks for lists booted by this plugin. Default: DOM ownership.
 * @returns The frozen sortable-list plugin.
 * @example
 * createVeneerDragPlugin()
 */
export function createVeneerDragPlugin(
	options: VeneerDragOptions = VENEER_DRAG_DEFAULTS,
): PluginInterface<VeneerDragInterface> {
	const marker = `[${ATTRIBUTE_NAMES.veneer.drag.host}]`
	return buildPlugin<VeneerDragInterface>({
		name: 'drag',
		is: (value): value is VeneerDrag => isInstance(value, VeneerDrag),
		create: (element, context) => new VeneerDrag(element, context, options),
		boot: { selector: marker },
		routes: [
			{
				event: 'click',
				selector: 'button[command][commandfor]',
				restricted: true,
				hosts: (trigger) => {
					const realm = trigger.ownerDocument.defaultView ?? window
					if (!(trigger instanceof realm.HTMLButtonElement)) return []
					const host = Reflect.has(trigger, 'commandForElement')
						? trigger.commandForElement
						: trigger.ownerDocument.getElementById(trigger.getAttribute('commandfor') ?? '')
					if (!(host instanceof realm.HTMLElement) || !host.matches(marker)) return []
					// A transfer leaves the button naming the host the item left, so any host of the
					// named group that holds the button's item serves the command.
					const group = host.getAttribute(ATTRIBUTE_NAMES.veneer.drag.host)
					let item = trigger.parentElement
					while (item?.parentElement && !item.parentElement.matches(marker))
						item = item.parentElement
					const holder = item?.parentElement
					return group &&
						holder instanceof realm.HTMLElement &&
						holder.getAttribute(ATTRIBUTE_NAMES.veneer.drag.host) === group
						? [holder]
						: [host]
				},
				execute: (component, interaction) => {
					let item = interaction.trigger.parentElement
					while (item && item.parentElement !== component.element) item = item.parentElement
					if (interaction.event && isBrowserElement(item))
						component.receive(interaction.event, item)
				},
			},
			...[
				'pointerdown',
				'dragstart',
				'dragenter',
				'dragover',
				'dragleave',
				'drop',
				'dragend',
				'keydown',
			].map<PluginRouteInput<VeneerDragInterface>>((event) => ({
				event,
				selector: ['dragenter', 'dragover', 'dragleave', 'drop'].includes(event)
					? `${marker}, ${marker} > *`
					: `${marker} > *`,
				hosts: (trigger) => {
					const host = trigger.matches(marker) ? trigger : trigger.parentElement
					return isBrowserElement(host) ? [host] : []
				},
				execute: (component, interaction) => {
					if (interaction.event)
						component.receive(
							interaction.event,
							isBrowserElement(interaction.trigger) ? interaction.trigger : component.element,
						)
				},
			})),
		],
		clear: {
			events: ['drop', 'dragend', 'keydown'],
			execute: (event, context) => {
				if (
					event.type === 'keydown' &&
					(!(event instanceof KeyboardEvent) || event.key !== 'Escape')
				)
					return
				const target = event.target
				const document =
					target instanceof Node
						? (target.ownerDocument ?? (target instanceof Document ? target : undefined))
						: undefined
				for (const host of document?.querySelectorAll<HTMLElement>(marker) ?? [])
					context.component(host)?.end(event.type !== 'keydown')
			},
		},
	})
}

/**
 * Creates the fullscreen plugin without registering components or listeners.
 * @remarks
 * Routes a --fullscreen button through commandForElement, preserves its native command event,
 * and discovers every bound button in the host document after each change.
 * @returns The frozen fullscreen plugin.
 * @example
 * createVeneerFullscreenPlugin()
 */
export function createVeneerFullscreenPlugin(): PluginInterface<VeneerFullscreenInterface> {
	return buildPlugin<VeneerFullscreenInterface>({
		name: 'fullscreen',
		is: (value): value is VeneerFullscreen => isInstance(value, VeneerFullscreen),
		create: (element, context) => new VeneerFullscreen(element, context),
		routes: [
			{
				event: 'click',
				selector: 'button[command="--fullscreen"][commandfor]',
				restricted: true,
				hosts: (trigger) => {
					const host = trigger instanceof HTMLButtonElement ? trigger.commandForElement : null
					return host instanceof HTMLElement ? [host] : []
				},
				execute: (component) => {
					void component.toggle()
				},
			},
		],
		clear: {
			events: [VENEER_FULLSCREEN_EVENTS.change],
			execute: (event, context) => {
				const host = event.target
				if (!(host instanceof HTMLElement)) return
				const component = context.component(host)
				if (component === undefined) return
				for (const button of host.ownerDocument.querySelectorAll(
					'button[command="--fullscreen"][commandfor]',
				)) {
					// ARIA admits `aria-pressed` on a button only, so a bound button that wears another
					// role, such as a palette option, keeps its own state.
					const role = button.getAttribute('role')
					if (
						button instanceof HTMLButtonElement &&
						button.commandForElement === host &&
						(role === null || role === 'button')
					)
						button.setAttribute('aria-pressed', String(component.active))
				}
			},
		},
	})
}

/**
 * Creates the form presentation plugin with an explicit document resolver.
 * @param resolve - Supplies the caller-owned document for each admitted native form.
 * @param options - Native binding, departure guard, and DOM hooks.
 * @returns The frozen form presentation plugin.
 * @example
 * createVeneerFormPlugin((element) => forms.get(element))
 */
export function createVeneerFormPlugin(
	resolve: VeneerFormDocumentHandler,
	options?: VeneerFormOptions,
): PluginInterface<VeneerFormInterface> {
	const plugin = buildPlugin<VeneerFormInterface>({
		name: 'form',
		is: (value): value is VeneerForm => isInstance(value, VeneerForm),
		create: (element, context) => {
			const realm = element.ownerDocument.defaultView ?? window
			if (!(element instanceof realm.HTMLFormElement))
				throw new VeneerError('FORM_HOST', 'The form host must be a native form')
			return new VeneerForm(element, resolve(element), context, options)
		},
	})
	const boot = Object.freeze<PluginBootInterface>({
		selector: `form[${ATTRIBUTE_NAMES.veneer.form.host}]`,
		execute: (interaction) => {
			if (interaction.signal?.aborted || !isBrowserElement(interaction.trigger)) return
			try {
				if (interaction.registry.component(plugin, interaction.trigger) === undefined)
					plugin.create(interaction.trigger, interaction.registry)
			} catch (error) {
				if (!isFormError(error) && !isFormBindingError(error)) throw error
			}
		},
	})
	return Object.freeze({
		...plugin,
		boot,
		routes: Object.freeze(
			['focusin', 'pointerdown', 'beforeinput', 'input', 'change', 'reset', 'submit'].map((event) =>
				Object.freeze({ event, selector: boot.selector, execute: boot.execute }),
			),
		),
	})
}

/**
 * Creates the table presentation plugin with an explicit document resolver.
 * @param resolve - Supplies the caller-owned document for each admitted native table.
 * @param options - Native binding and DOM hooks.
 * @returns The frozen table presentation plugin.
 * @example
 * createVeneerTablePlugin((element) => tables.get(element))
 */
export function createVeneerTablePlugin(
	resolve: VeneerTableDocumentHandler,
	options?: VeneerTableOptions,
): PluginInterface<VeneerTableInterface> {
	const collapses = createBootstrapCollapsePlugin()
	const plugin = buildPlugin<VeneerTableInterface>({
		name: 'table',
		is: (value): value is VeneerTable => isInstance(value, VeneerTable),
		create: (element, context, registry) => {
			const realm = element.ownerDocument.defaultView ?? window
			if (!(element instanceof realm.HTMLTableElement))
				throw new VeneerError('TABLE_HOST', 'The table host must be a native table')
			return new VeneerTable(
				element,
				resolve(element),
				context,
				registry.context(collapses),
				options,
			)
		},
	})
	const boot = Object.freeze<PluginBootInterface>({
		selector: `table[${ATTRIBUTE_NAMES.veneer.table.host}]`,
		execute: (interaction) => {
			if (interaction.signal?.aborted || !isBrowserElement(interaction.trigger)) return
			try {
				if (interaction.registry.component(plugin, interaction.trigger) === undefined)
					plugin.create(interaction.trigger, interaction.registry)
			} catch (error) {
				if (
					!isTableError(error) &&
					!isTableBindingError(error) &&
					!(
						isVeneerError(error) &&
						(error.code === 'REGISTRY_COMPONENT' ||
							error.code === 'TABLE_HOST' ||
							error.code === 'TABLE_BINDING')
					)
				)
					throw error
			}
		},
	})
	return Object.freeze({
		...plugin,
		boot,
		routes: Object.freeze([
			Object.freeze({ event: 'click', selector: boot.selector, execute: boot.execute }),
		]),
	})
}

/**
 * Creates the relative-time plugin without registering components or listeners.
 * @returns The frozen relative-time plugin.
 * @example
 * createVeneerTimePlugin()
 */
export function createVeneerTimePlugin(): PluginInterface<VeneerTimeInterface> {
	return buildPlugin<VeneerTimeInterface>({
		name: 'time',
		is: (value): value is VeneerTime => isInstance(value, VeneerTime),
		create: (element, context) => new VeneerTime(element, context),
		boot: { selector: `time[${ATTRIBUTE_NAMES.veneer.time.host}]` },
	})
}

/**
 * Creates the screen wake lock plugin without registering components or listeners.
 * @remarks
 * Routes --wake clicks through commandForElement and preserves native command delivery.
 * @returns The frozen screen wake lock plugin.
 * @example
 * createVeneerWakePlugin()
 */
export function createVeneerWakePlugin(): PluginInterface<VeneerWakeInterface> {
	return buildPlugin<VeneerWakeInterface>({
		name: 'wake',
		is: (value): value is VeneerWake => isInstance(value, VeneerWake),
		create: (element, context) => new VeneerWake(element, context),
		routes: [
			{
				event: 'click',
				selector: 'button[command="--wake"][commandfor]',
				restricted: true,
				hosts: (trigger) => {
					if (!isBrowserElement(trigger)) return []
					const realm = trigger.ownerDocument.defaultView ?? window
					const host = trigger instanceof realm.HTMLButtonElement ? trigger.commandForElement : null
					return isBrowserElement(host) ? [host] : []
				},
				execute: (component) => {
					void component.toggle()
				},
			},
		],
		clear: {
			events: [VENEER_WAKE_EVENTS.change, VENEER_WAKE_EVENTS.error],
			execute: (event, context) => {
				const host = event.target
				if (!isBrowserElement(host)) return
				const component = context.component(host)
				if (component === undefined) return
				const realm = host.ownerDocument.defaultView ?? window
				for (const button of host.ownerDocument.querySelectorAll(
					'button[command="--wake"][commandfor]',
				)) {
					if (button instanceof realm.HTMLButtonElement && button.commandForElement === host)
						button.setAttribute('aria-pressed', String(component.pressed))
				}
			},
		},
	})
}

/**
 * Creates the intake plugin with exact native-input id resolution.
 * @param options - Metadata limits and admission hooks.
 * @returns The frozen intake plugin without registering components or listeners.
 * @example
 * createVeneerIntakePlugin({ limit: { count: 5 } })
 */
export function createVeneerIntakePlugin(
	options: VeneerIntakeOptions = {},
): PluginInterface<VeneerIntakeInterface> {
	return buildPlugin<VeneerIntakeInterface>({
		name: 'intake',
		is: (value): value is VeneerIntake => isInstance(value, VeneerIntake),
		create: (element, context) => {
			const realm = element.ownerDocument.defaultView ?? window
			const input = element.ownerDocument.getElementById(
				element.getAttribute(ATTRIBUTE_NAMES.veneer.intake.host) ?? '',
			)
			if (!(input instanceof realm.HTMLInputElement))
				throw new VeneerError('INTAKE_INPUT', 'The intake marker requires an exact native input id')
			return new VeneerIntake(element, input, context, options)
		},
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.intake.host}]` },
	})
}

/**
 * Creates the paired-pane plugin without registering components or listeners.
 * @param options - Ratio, bounds, axis, collapse, and interaction hooks.
 * @returns The frozen splitter plugin.
 * @example
 * createVeneerSplitterPlugin({ collapsible: true })
 */
export function createVeneerSplitterPlugin(
	options: VeneerSplitterOptions = {},
): PluginInterface<VeneerSplitterInterface> {
	return buildPlugin<VeneerSplitterInterface>({
		name: 'splitter',
		is: (value): value is VeneerSplitter => isInstance(value, VeneerSplitter),
		create: (element, context) => new VeneerSplitter(element, context, options),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.splitter.host}]` },
	})
}

/**
 * Creates the resizable-columns plugin without registering components or listeners.
 * @param options - Column minimum, keyboard step, and interaction hooks.
 * @returns The frozen resizer plugin.
 * @example
 * createVeneerResizerPlugin({ step: 5 })
 */
export function createVeneerResizerPlugin(
	options: VeneerResizerOptions = {},
): PluginInterface<VeneerResizerInterface> {
	return buildPlugin<VeneerResizerInterface>({
		name: 'resizer',
		is: (value): value is VeneerResizer => isInstance(value, VeneerResizer),
		create: (element, context) => {
			const realm = element.ownerDocument.defaultView ?? window
			if (!(element instanceof realm.HTMLTableElement))
				throw new VeneerError('RESIZER_ANATOMY', 'The resizer host must be a native table')
			return new VeneerResizer(element, context, options)
		},
		boot: { selector: `table[${ATTRIBUTE_NAMES.veneer.resizer.host}]` },
	})
}

/**
 * Creates the autocomplete plugin without registering components or listeners.
 * @param options - Status wording and selection hooks.
 * @returns The frozen autocomplete plugin.
 * @example
 * createVeneerAutocompletePlugin({ describe: (count) => `${count} contacts` })
 */
export function createVeneerAutocompletePlugin(
	options: VeneerAutocompleteOptions = {},
): PluginInterface<VeneerAutocompleteInterface> {
	const plugin = buildPlugin<VeneerAutocompleteInterface>({
		name: 'autocomplete',
		is: (value): value is VeneerAutocomplete => isInstance(value, VeneerAutocomplete),
		create: (element, context) => new VeneerAutocomplete(element, context, options),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.autocomplete.host}]` },
		routes: [
			{
				event: 'click',
				selector: 'button[command="--clear"][commandfor]',
				restricted: true,
				gate: `[${ATTRIBUTE_NAMES.veneer.autocomplete.host}]`,
				hosts: resolveClearTargets,
				execute: (component, { trigger }) => {
					const input = component.input
					const realm = input.ownerDocument.defaultView ?? window
					if (!(trigger instanceof realm.HTMLButtonElement) || trigger.commandForElement !== input)
						return
					input.value = ''
					input.dispatchEvent(
						new realm.InputEvent('input', { bubbles: true, inputType: 'deleteContentBackward' }),
					)
					if (component.destroyed) return
					input.dispatchEvent(new realm.Event('change', { bubbles: true }))
					if (!component.destroyed) input.focus()
				},
			},
		],
	})
	return Object.freeze({
		...plugin,
		routes: Object.freeze([
			...plugin.routes,
			Object.freeze({
				event: 'click',
				selector: 'button[command="--clear"][commandfor]',
				execute: ({ trigger, registry, signal }: VeneerInteraction) => {
					const realm = trigger.ownerDocument.defaultView ?? window
					if (
						signal?.aborted ||
						!(trigger instanceof realm.HTMLButtonElement) ||
						isDisabled(trigger, true)
					)
						return
					const input = trigger.commandForElement
					if (
						!(input instanceof realm.HTMLInputElement) ||
						(input.type !== 'text' && input.type !== 'search') ||
						input.closest(
							`[${ATTRIBUTE_NAMES.veneer.autocomplete.host}], [${ATTRIBUTE_NAMES.veneer.combobox.host}], [${ATTRIBUTE_NAMES.veneer.tags.host}]`,
						) ||
						input.readOnly ||
						input.matches(':disabled') ||
						isDisabled(input, true) ||
						!registry.context(plugin).admits(input)
					)
						return
					input.value = ''
					input.dispatchEvent(
						new realm.InputEvent('input', { bubbles: true, inputType: 'deleteContentBackward' }),
					)
					if (signal?.aborted) return
					if (input.type === 'search')
						input.dispatchEvent(new realm.Event('search', { bubbles: true }))
					if (!signal?.aborted) input.focus()
				},
			}),
		]),
	})
}

/**
 * Creates the command palette plugin without registering components or listeners.
 * @remarks
 * Each booted palette borrows the live modal on its host through the originating registry, or
 * constructs one owned by both its creator scope and the palette's early cleanup. A `key` claims the
 * shortcut for the first booted palette only; a second host reports `PALETTE_KEY` and stays inert.
 * @param options - Shortcut key, status wording, and activation hooks.
 * @returns The frozen palette plugin.
 * @example
 * createVeneerPalettePlugin({ key: 'k' })
 */
export function createVeneerPalettePlugin(
	options: VeneerPaletteOptions = VENEER_PALETTE_DEFAULTS,
): PluginInterface<VeneerPaletteInterface> {
	const modals = createBootstrapModalPlugin()
	return buildPlugin<VeneerPaletteInterface>({
		name: 'palette',
		is: (value): value is VeneerPalette => isInstance(value, VeneerPalette),
		create: (element, context, registry) =>
			new VeneerPalette(element, context, registry.context(modals), options),
		boot: { selector: `.modal[${ATTRIBUTE_NAMES.veneer.palette.host}]` },
	})
}

/**
 * Creates the combobox plugin without registering components or listeners.
 * @param options - Refusal message, status wording, and selection hooks.
 * @returns The frozen combobox plugin.
 * @example
 * createVeneerComboboxPlugin({ message: 'Choose a port from the list.' })
 */
export function createVeneerComboboxPlugin(
	options: VeneerComboboxOptions = {},
): PluginInterface<VeneerComboboxInterface> {
	return buildPlugin<VeneerComboboxInterface>({
		name: 'combobox',
		is: (value): value is VeneerCombobox => isInstance(value, VeneerCombobox),
		create: (element, context) => new VeneerCombobox(element, context, options),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.combobox.host}]` },
		routes: [
			{
				event: 'click',
				selector: 'button[command="--clear"][commandfor]',
				restricted: true,
				gate: `[${ATTRIBUTE_NAMES.veneer.combobox.host}]`,
				hosts: resolveClearTargets,
				execute: (component, { trigger }) => {
					const input = component.input
					const realm = input.ownerDocument.defaultView ?? window
					if (
						!(trigger instanceof realm.HTMLButtonElement) ||
						trigger.commandForElement !== input ||
						component.control.matches(':disabled')
					)
						return
					component.clear()
					if (!component.destroyed) input.focus()
				},
			},
		],
	})
}

/** Creates the token-field plugin without registering components or listeners.
 * @param options - Token limit, wording, and hooks shared by booted hosts.
 * @returns The frozen token-field plugin.
 * @example
 * createVeneerTaggerPlugin({ maximum: 5 })
 */
export function createVeneerTaggerPlugin(
	options: VeneerTaggerOptions = {},
): PluginInterface<VeneerTaggerInterface> {
	return buildPlugin<VeneerTaggerInterface>({
		name: 'tags',
		is: (value): value is VeneerTagger => isInstance(value, VeneerTagger),
		create: (element, context) => new VeneerTagger(element, context, options),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.tags.host}]` },
	})
}

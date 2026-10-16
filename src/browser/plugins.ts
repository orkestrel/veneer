import type {
	PluginInterface,
	VeneerInteraction,
	TipPluginOptions,
	PluginRouteInput,
	PluginBootInterface,
	DragOptions,
	VeneerFormDocumentHandler,
	VeneerFormOptions,
	VeneerTableDocumentHandler,
	VeneerTableOptions,
	IntakeOptions,
	SplitterOptions,
	ResizerOptions,
	AutocompleteOptions,
	PaletteOptions,
	ComboboxOptions,
	CopierOptions,
	ConfirmOptions,
	FollowOptions,
	ToasterOptions,
	TagsOptions,
	NavigationTreeOptions,
} from './types.js'
import { ATTRIBUTE_NAMES, CLASS_NAMES, TREE_ATTRIBUTES } from '../core/constants.js'
import { VeneerError, isVeneerError } from '../core/errors.js'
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
import {
	DROPDOWN_TOGGLE,
	MODAL_EVENTS,
	OFFCANVAS_EVENTS,
	FULLSCREEN_EVENTS,
	WAKE_EVENTS,
	DRAG_DEFAULTS,
	PALETTE_DEFAULTS,
	CONFIRM_DEFAULTS,
} from './constants.js'
import { Confirm } from './Confirm.js'
import { Copier } from './Copier.js'
import { Follow } from './Follow.js'
import { Drag } from './Drag.js'
import { Fullscreen } from './Fullscreen.js'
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
import { Time } from './Time.js'
import { isBrowserElement } from './validators.js'
import { Wake } from './Wake.js'
import { isInstance } from '@orkestrel/contract'
import { isFormError } from '@orkestrel/form'
import { isTableError } from '@orkestrel/table'
import { isFormBindingError } from '@orkestrel/form/browser'
import { isTableBindingError } from '@orkestrel/table/browser'
import { Intake } from './Intake.js'
import { Splitter } from './Splitter.js'
import { Resizer } from './Resizer.js'
import { Autocomplete } from './Autocomplete.js'
import { Palette } from './Palette.js'
import { Combobox } from './Combobox.js'
import { Tags } from './Tags.js'
import { Registry } from './Registry.js'
import { Toaster } from './Toaster.js'

/** Creates the toast stack plugin without registering components or listeners.
 * @param options - Capacity, timing, wording, and hooks.
 * @returns The frozen stack plugin.
 * @example
 * createToasterPlugin({ overlay: true })
 */
export function createToasterPlugin(options: ToasterOptions = {}): PluginInterface<Toaster> {
	return buildPlugin<Toaster>({
		name: 'toaster',
		is: (value): value is Toaster => isInstance(value, Toaster),
		create: (element, context) =>
			new Toaster(
				element,
				context,
				new Registry(element.ownerDocument).context(createToastPlugin()),
				options,
			),
		boot: { selector: '[data-vn-toaster]' },
	})
}

import { Tree } from './Tree.js'

/**
 * Creates the flat navigation tree plugin without binding a host.
 * @param options - Lazy child event hooks.
 * @returns The frozen tree plugin.
 * @example
 * createVeneer(document, { plugins: [createTreePlugin()] })
 */
export function createTreePlugin(options: NavigationTreeOptions = {}): PluginInterface<Tree> {
	return buildPlugin<Tree>({
		name: 'tree',
		is: (value): value is Tree => isInstance(value, Tree),
		create: (element, context) => new Tree(element, context, options),
		boot: { selector: `[${TREE_ATTRIBUTES.host}]` },
	})
}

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
 * @returns The frozen collapse plugin.
 * @example
 * createCollapsePlugin()
 */
export function createCollapsePlugin(): PluginInterface<Collapse> {
	return buildPlugin<Collapse>({
		name: 'collapse',
		is: (value): value is Collapse => isInstance(value, Collapse),
		create: (element, context) => new Collapse(element, context, { toggle: false }),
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
				for (const element of root.querySelectorAll<HTMLElement>(`${DROPDOWN_TOGGLE}.show`))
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

/**
 * Creates the copy plugin without registering components or listeners.
 * @remarks
 * Routes the click of a `--copy` button to the element its `commandfor` attribute names, so a host
 * that receives any other command gains no copier; the browser still dispatches the native
 * `command` event on the host for the page's own listeners.
 * @returns The frozen copy plugin.
 * @param options - Result and success-label wording, success feedback duration, and initial event hooks.
 * @example
 * createCopierPlugin()
 */
export function createCopierPlugin(options: CopierOptions = {}): PluginInterface<Copier> {
	return buildPlugin<Copier>({
		name: 'copier',
		is: (value): value is Copier => isInstance(value, Copier),
		create: (element, context) => new Copier(element, context, options),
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
 * Adopts every `button[data-vn-confirm]` at boot. A marked button the page adds later is adopted
 * on its first pointer press, focus, or key press, so its gate already listens when the click
 * arrives; a click that reaches a button with no earlier contact arms it through the click route.
 * @param options - Armed label wording, window, initial hooks, and which presses arm, shared by adopted buttons.
 * @returns The frozen confirmation plugin.
 * @example
 * createConfirmPlugin({ describe: () => 'Remove now' })
 */
export function createConfirmPlugin(
	options: ConfirmOptions = CONFIRM_DEFAULTS,
): PluginInterface<Confirm> {
	const selector = `button[${ATTRIBUTE_NAMES.confirm.host}]`
	return buildPlugin<Confirm>({
		name: 'confirm',
		is: (value): value is Confirm => isInstance(value, Confirm),
		create: (element, context) => new Confirm(element, context, options),
		boot: { selector },
		routes: ['pointerdown', 'focusin', 'keydown', 'click'].map<PluginRouteInput<Confirm>>(
			(event) => ({
				event,
				selector,
				restricted: true,
				execute: (component, interaction) => {
					if (interaction.event) component.receive(interaction.event)
				},
			}),
		),
	})
}

/**
 * Creates the following plugin with eager marked-host adoption and a Jump command route.
 * @param options - Initial settled-transition hooks.
 * @returns The frozen following plugin.
 * @example
 * createFollowPlugin()
 */
export function createFollowPlugin(options: FollowOptions = {}): PluginInterface<Follow> {
	return buildPlugin<Follow>({
		name: 'follow',
		is: (value): value is Follow => isInstance(value, Follow),
		create: (element, context) => new Follow(element, context, options),
		boot: { selector: '[data-vn-follow]' },
		routes: [
			{
				event: 'click',
				selector: 'button[command="--follow"][commandfor]',
				restricted: true,
				hosts: (trigger) => {
					const realm = trigger.ownerDocument.defaultView ?? window
					const host = trigger instanceof realm.HTMLButtonElement ? trigger.commandForElement : null
					return isBrowserElement(host) && host.hasAttribute('data-vn-follow') ? [host] : []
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
 * createDragPlugin()
 */
export function createDragPlugin(options: DragOptions = DRAG_DEFAULTS): PluginInterface<Drag> {
	return buildPlugin<Drag>({
		name: 'drag',
		is: (value): value is Drag => isInstance(value, Drag),
		create: (element, context) => new Drag(element, context, options),
		boot: { selector: '[data-vn-drag]' },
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
					if (!(host instanceof realm.HTMLElement) || !host.matches('[data-vn-drag]')) return []
					// A transfer leaves the button naming the host the item left, so any host of the
					// named group that holds the button's item serves the command.
					const group = host.getAttribute('data-vn-drag')
					let item = trigger.parentElement
					while (item?.parentElement && !item.parentElement.matches('[data-vn-drag]'))
						item = item.parentElement
					const holder = item?.parentElement
					return group &&
						holder instanceof realm.HTMLElement &&
						holder.getAttribute('data-vn-drag') === group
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
			].map<PluginRouteInput<Drag>>((event) => ({
				event,
				selector: ['dragenter', 'dragover', 'dragleave', 'drop'].includes(event)
					? '[data-vn-drag], [data-vn-drag] > *'
					: '[data-vn-drag] > *',
				hosts: (trigger) => {
					const host = trigger.matches('[data-vn-drag]') ? trigger : trigger.parentElement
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
				for (const host of document?.querySelectorAll<HTMLElement>('[data-vn-drag]') ?? [])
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
 * createFullscreenPlugin()
 */
export function createFullscreenPlugin(): PluginInterface<Fullscreen> {
	return buildPlugin<Fullscreen>({
		name: 'fullscreen',
		is: (value): value is Fullscreen => isInstance(value, Fullscreen),
		create: (element, context) => new Fullscreen(element, context),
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
			events: [FULLSCREEN_EVENTS.change],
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
 * createFormPlugin((element) => forms.get(element))
 */
export function createFormPlugin(
	resolve: VeneerFormDocumentHandler,
	options?: VeneerFormOptions,
): PluginInterface<VeneerForm> {
	const plugin = buildPlugin<VeneerForm>({
		name: 'form',
		is: (value): value is VeneerForm => isInstance(value, VeneerForm),
		create: (element, context) => {
			const realm = element.ownerDocument.defaultView ?? window
			if (!(element instanceof realm.HTMLFormElement))
				throw new VeneerError('REGISTRY_COMPONENT', 'The form host must be a native form')
			return new VeneerForm(element, resolve(element), context, options)
		},
	})
	const boot = Object.freeze<PluginBootInterface>({
		selector: 'form[data-vn-form]',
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
 * createTablePlugin((element) => tables.get(element))
 */
export function createTablePlugin(
	resolve: VeneerTableDocumentHandler,
	options?: VeneerTableOptions,
): PluginInterface<VeneerTable> {
	const collapses = createCollapsePlugin()
	const plugin = buildPlugin<VeneerTable>({
		name: 'table',
		is: (value): value is VeneerTable => isInstance(value, VeneerTable),
		create: (element, context) => {
			const realm = element.ownerDocument.defaultView ?? window
			if (!(element instanceof realm.HTMLTableElement))
				throw new VeneerError('REGISTRY_COMPONENT', 'The table host must be a native table')
			return new VeneerTable(
				element,
				resolve(element),
				context,
				new Registry(element.ownerDocument).context(collapses),
				options,
			)
		},
	})
	const boot = Object.freeze<PluginBootInterface>({
		selector: 'table[data-vn-table]',
		execute: (interaction) => {
			if (interaction.signal?.aborted || !isBrowserElement(interaction.trigger)) return
			try {
				if (interaction.registry.component(plugin, interaction.trigger) === undefined)
					plugin.create(interaction.trigger, interaction.registry)
			} catch (error) {
				if (
					!isTableError(error) &&
					!isTableBindingError(error) &&
					!(isVeneerError(error) && error.code === 'REGISTRY_COMPONENT')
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
 * createTimePlugin()
 */
export function createTimePlugin(): PluginInterface<Time> {
	return buildPlugin<Time>({
		name: 'time',
		is: (value): value is Time => isInstance(value, Time),
		create: (element, context) => new Time(element, context),
		boot: { selector: 'time[data-vn-time]' },
	})
}

/**
 * Creates the screen wake lock plugin without registering components or listeners.
 * @remarks
 * Routes --wake clicks through commandForElement and preserves native command delivery.
 * @returns The frozen screen wake lock plugin.
 * @example
 * createWakePlugin()
 */
export function createWakePlugin(): PluginInterface<Wake> {
	return buildPlugin<Wake>({
		name: 'wake',
		is: (value): value is Wake => isInstance(value, Wake),
		create: (element, context) => new Wake(element, context),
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
			events: [WAKE_EVENTS.change, WAKE_EVENTS.error],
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
 * createIntakePlugin({ limit: { count: 5 } })
 */
export function createIntakePlugin(options: IntakeOptions = {}): PluginInterface<Intake> {
	return buildPlugin<Intake>({
		name: 'intake',
		is: (value): value is Intake => isInstance(value, Intake),
		create: (element, context) => {
			const realm = element.ownerDocument.defaultView ?? window
			const input = element.ownerDocument.getElementById(
				element.getAttribute('data-vn-intake') ?? '',
			)
			if (!(input instanceof realm.HTMLInputElement))
				throw new VeneerError('INTAKE_INPUT', 'The intake marker requires an exact native input id')
			return new Intake(element, input, context, options)
		},
		boot: { selector: '[data-vn-intake]' },
	})
}

/**
 * Creates the paired-pane plugin without registering components or listeners.
 * @param options - Ratio, bounds, axis, collapse, and interaction hooks.
 * @returns The frozen splitter plugin.
 * @example
 * createSplitterPlugin({ collapsible: true })
 */
export function createSplitterPlugin(options: SplitterOptions = {}): PluginInterface<Splitter> {
	return buildPlugin<Splitter>({
		name: 'splitter',
		is: (value): value is Splitter => isInstance(value, Splitter),
		create: (element, context) => new Splitter(element, context, options),
		boot: { selector: '[data-vn-splitter]' },
	})
}

/**
 * Creates the resizable-columns plugin without registering components or listeners.
 * @param options - Column minimum, keyboard step, and interaction hooks.
 * @returns The frozen resizer plugin.
 * @example
 * createResizerPlugin({ step: 5 })
 */
export function createResizerPlugin(options: ResizerOptions = {}): PluginInterface<Resizer> {
	return buildPlugin<Resizer>({
		name: 'resizer',
		is: (value): value is Resizer => isInstance(value, Resizer),
		create: (element, context) => {
			const realm = element.ownerDocument.defaultView ?? window
			if (!(element instanceof realm.HTMLTableElement))
				throw new VeneerError('RESIZER_ANATOMY', 'The resizer host must be a native table')
			return new Resizer(element, context, options)
		},
		boot: { selector: 'table[data-vn-resizer]' },
	})
}

/**
 * Creates the autocomplete plugin without registering components or listeners.
 * @param options - Status wording and selection hooks.
 * @returns The frozen autocomplete plugin.
 * @example
 * createAutocompletePlugin({ describe: (count) => `${count} contacts` })
 */
export function createAutocompletePlugin(
	options: AutocompleteOptions = {},
): PluginInterface<Autocomplete> {
	const plugin = buildPlugin<Autocomplete>({
		name: 'autocomplete',
		is: (value): value is Autocomplete => isInstance(value, Autocomplete),
		create: (element, context) => new Autocomplete(element, context, options),
		boot: { selector: '[data-vn-autocomplete]' },
		routes: [
			{
				event: 'click',
				selector: 'button[command="--clear"][commandfor]',
				restricted: true,
				gate: '[data-vn-autocomplete]',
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
						input.closest('[data-vn-autocomplete], [data-vn-combobox], [data-vn-tags]') ||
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
 * Each booted palette borrows the live modal on its host through the document registry, or
 * constructs one there that it destroys with itself. A `key` in the shared options claims the
 * shortcut for the first booted palette only; a second host reports `PALETTE_KEY` and stays inert.
 * @param options - Shortcut key, status wording, and activation hooks.
 * @returns The frozen palette plugin.
 * @example
 * createPalettePlugin({ key: 'k' })
 */
export function createPalettePlugin(
	options: PaletteOptions = PALETTE_DEFAULTS,
): PluginInterface<Palette> {
	const modals = createModalPlugin()
	return buildPlugin<Palette>({
		name: 'palette',
		is: (value): value is Palette => isInstance(value, Palette),
		create: (element, context) =>
			new Palette(element, context, new Registry(element.ownerDocument).context(modals), options),
		boot: { selector: '.modal[data-vn-palette]' },
	})
}

/**
 * Creates the combobox plugin without registering components or listeners.
 * @param options - Refusal message, status wording, and selection hooks.
 * @returns The frozen combobox plugin.
 * @example
 * createComboboxPlugin({ message: 'Choose a port from the list.' })
 */
export function createComboboxPlugin(options: ComboboxOptions = {}): PluginInterface<Combobox> {
	return buildPlugin<Combobox>({
		name: 'combobox',
		is: (value): value is Combobox => isInstance(value, Combobox),
		create: (element, context) => new Combobox(element, context, options),
		boot: { selector: '[data-vn-combobox]' },
		routes: [
			{
				event: 'click',
				selector: 'button[command="--clear"][commandfor]',
				restricted: true,
				gate: '[data-vn-combobox]',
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
 * createTagsPlugin({ maximum: 5 })
 */
export function createTagsPlugin(options: TagsOptions = {}): PluginInterface<Tags> {
	return buildPlugin<Tags>({
		name: 'tags',
		is: (value): value is Tags => isInstance(value, Tags),
		create: (element, context) => new Tags(element, context, options),
		boot: { selector: '[data-vn-tags]' },
	})
}

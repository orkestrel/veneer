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
	VeneerClockInterface,
	VeneerClockOptions,
	VeneerTimeInterface,
	VeneerTimerInterface,
	VeneerPasswordInterface,
	VeneerCalendarInterface,
	VeneerWizardInterface,
	VeneerPlayerInterface,
	VeneerPlayerOptions,
	VeneerPopoutInterface,
	VeneerPopoutOptions,
	VeneerTaggerInterface,
	VeneerSplitterInterface,
	VeneerFloaterInterface,
	VeneerIntervalInterface,
	VeneerResizerInterface,
	VeneerIntakeInterface,
	VeneerAttachInterface,
	VeneerFullscreenInterface,
	VeneerModeInterface,
	VeneerFormInterface,
	VeneerFollowInterface,
	VeneerStickyInterface,
	VeneerCopierInterface,
	VeneerConfirmInterface,
	VeneerComboboxInterface,
	VeneerAutocompleteInterface,
	PluginInterface,
	VeneerInteraction,
	BootstrapTipPluginOptions,
	PluginRouteInput,
	VeneerDragOptions,
	VeneerFormOptions,
	VeneerFullscreenOptions,
	VeneerModeOptions,
	VeneerTimeOptions,
	VeneerTimerOptions,
	VeneerPasswordOptions,
	VeneerCalendarOptions,
	VeneerWizardOptions,
	VeneerWakeOptions,
	VeneerTableDocumentHandler,
	VeneerTableOptions,
	VeneerIntakeOptions,
	VeneerAttachOptions,
	VeneerSplitterOptions,
	VeneerFloaterOptions,
	VeneerIntervalOptions,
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
	VeneerMenuInterface,
	VeneerMenuOptions,
	VeneerRoveInterface,
	VeneerRoveOptions,
	VeneerOverflowInterface,
	VeneerOverflowOptions,
	VeneerEditorInterface,
	VeneerEditorOptions,
} from './types.js'
import { ATTRIBUTE_NAMES, CLASS_NAMES, isVeneerError, VeneerError } from '@src/core'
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
import {
	BOOTSTRAP_DROPDOWN_TOGGLE,
	BOOTSTRAP_MODAL_EVENTS,
	BOOTSTRAP_OFFCANVAS_EVENTS,
	BOOTSTRAP_OFFCANVAS_PANEL,
	VENEER_MODE_CHOICES,
	VENEER_POPOUT_EVENTS,
} from './constants.js'
import { VeneerConfirm } from './VeneerConfirm.js'
import { VeneerCopier } from './VeneerCopier.js'
import { VeneerFollow } from './VeneerFollow.js'
import { VeneerSticky } from './VeneerSticky.js'
import { VeneerDrag } from './VeneerDrag.js'
import { VeneerFullscreen } from './VeneerFullscreen.js'
import { VeneerMode } from './VeneerMode.js'
import {
	buildPlugin,
	collectTargets,
	resolveSelector,
	resolveDismissTarget,
	resolveDropdownToggle,
	toggleOverlay,
	resolveClearTarget,
	resolveCommandTarget,
	findParentMenu,
	focusDropdownItem,
	matchesDisabledElement,
	readCopierMarkup,
	readIntakeMarkup,
	readAttachMarkup,
	readSplitterMarkup,
	readFloaterMarkup,
	resolveFloaterOptions,
	readIntervalMarkup,
	readToasterMarkup,
	readAutocompleteMarkup,
	readComboboxMarkup,
	readMenuMarkup,
	readConfirmMarkup,
	readFormFeedback,
	readFormMarkup,
	readRoveMarkup,
	readOverflowMarkup,
	readPaletteMarkup,
	readTaggerMarkup,
	readClockMarkup,
	readTimerMarkup,
	readPasswordMarkup,
	readCalendarMarkup,
	readPlayerMarkup,
	readEditorMarkup,
	readDragMarkup,
	readModeMarkup,
	readTreeMarkup,
} from './helpers.js'
import { parseBootstrapAttribute } from './parsers.js'
import { VeneerForm } from './VeneerForm.js'
import { VeneerTable } from './VeneerTable.js'
import { VeneerClock } from './VeneerClock.js'
import { VeneerTime } from './VeneerTime.js'
import { VeneerTimer } from './VeneerTimer.js'
import { VeneerPassword } from './VeneerPassword.js'
import { VeneerCalendar } from './VeneerCalendar.js'
import { VeneerWizard } from './VeneerWizard.js'
import { VeneerPlayer } from './VeneerPlayer.js'
import { VeneerPopout } from './VeneerPopout.js'
import {
	isFormBindingOptions,
	isHTMLButtonElement,
	isHTMLElement,
	isHTMLFormElement,
	isHTMLInputElement,
	isHTMLTableElement,
	isRealmDocument,
	isRealmElement,
	isRealmKeyboardEvent,
	isRealmPointerEvent,
} from './validators.js'
import { VeneerWake } from './VeneerWake.js'
import { attempt, isInstance, isRecord } from '@orkestrel/contract'
import { isFormError } from '@orkestrel/form'
import { isGridError } from '@orkestrel/table'
import { isFormBindingError } from '@orkestrel/form/browser'
import { isTableBindingError } from '@orkestrel/table/browser'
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
import { VeneerToaster } from './VeneerToaster.js'
import { VeneerTree } from './VeneerTree.js'
import { VeneerMenu } from './VeneerMenu.js'
import { VeneerRove } from './VeneerRove.js'
import { VeneerOverflow } from './VeneerOverflow.js'
import { VeneerEditor } from './VeneerEditor.js'

/**
 * Creates the toast stack plugin without registering components or listeners.
 * @remarks
 * A host this plugin boots resolves each leaf as default, then these options, then the host's `data-vn-limit`, `data-vn-delay`, `data-vn-order`, `data-vn-swipeable`, `data-vn-shortcut`, and `data-vn-overlay`. A factory call that passes options on that host rebuilds the stack from the defaults, the host's markup, and its own options alone, so these options do not carry over.
 * @param options - Capacity, timing, wording, and hooks; the host's markup overrides them on the boot path.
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
		create: (element, context, registry) => {
			const toasts = registry.context(createBootstrapToastPlugin())
			return new VeneerToaster(element, context, toasts, {
				...options,
				...readToasterMarkup(element),
			})
		},
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.toaster.host}]` },
	})
}

/**
 * Creates the flat navigation tree plugin without registering components or listeners.
 * @remarks
 * A host this plugin boots resolves `reorder` and `checkable` as default, then these options, then the presence of the host's `data-vn-reorder` and `data-vn-checkable`. A `createVeneerTree` call that passes options on that host rebuilds the tree from the defaults, the host's markup, and its own options alone, so these options do not carry over.
 * @param options - Event hooks, the filter matcher, structural reorder, and checkboxes.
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
		create: (element, context, registry) => {
			const { reorder, ...markup } = readTreeMarkup(element)
			return new VeneerTree(element, context, registry.context(createVeneerDragPlugin()), {
				...options,
				...markup,
				// The attribute turns reorder on and names no leaf, so the plugin's own leaves stand.
				...(reorder === undefined ? {} : { reorder: { ...options.reorder, ...reorder } }),
			})
		},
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
				hosts: (trigger) => resolveDismissTarget(trigger, '.alert'),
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
				hosts: (trigger) => collectTargets(trigger).slice(0, 1),
				execute: (component, interaction) => {
					const index = interaction.trigger.getAttribute('data-bs-slide-to')
					if (index) component.to(Number(index))
					else if (
						parseBootstrapAttribute(interaction.trigger.getAttribute('data-bs-slide')) === 'next'
					)
						component.next()
					else component.prev()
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
					trigger.tagName === 'A' || (isHTMLElement(event.target) && event.target.tagName === 'A'),
				hosts: collectTargets,
				execute: (component) => component.toggle(),
			},
		],
		boot: {
			selector: `.collapse[${ATTRIBUTE_NAMES.bootstrap.collapse.searchable}="true"], .collapse[data-bs-config*='"searchable"']`,
		},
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
					if (!isRealmKeyboardEvent(event) || !menu || component.isDisposed()) return
					if (event.defaultPrevented || event.isComposing) return
					const key = event.key
					const parent = findParentMenu(component.element)
					const rtl = menu.ownerDocument.documentElement.dir === 'rtl'
					const seated = parent !== undefined && event.composedPath().includes(component.element)
					const plain = !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey
					const back = parent !== undefined && plain && key === (rtl ? 'ArrowRight' : 'ArrowLeft')
					const ahead =
						seated && plain && [rtl ? 'ArrowLeft' : 'ArrowRight', 'Enter', ' '].includes(key)
					if (!ahead && !back && !['ArrowUp', 'ArrowDown', 'Escape'].includes(key)) return
					if (
						isHTMLElement(event.target) &&
						/input|textarea/i.test(event.target.tagName) &&
						key !== 'Escape'
					)
						return
					if (back || key === 'Escape') {
						// A closed submenu passes the key to the menu its item stands in.
						const [owner] =
							parent === undefined || component.isShown()
								? [component.element]
								: resolveDropdownToggle(parent)
						if (back && (owner === undefined || findParentMenu(owner) === undefined)) return
						event.preventDefault()
						const incumbent = owner === undefined ? undefined : interaction.context.component(owner)
						if (incumbent?.isShown() === true) {
							event.stopPropagation()
							incumbent.hide()
							incumbent.element.focus()
						}
						return
					}
					event.preventDefault()
					event.stopPropagation()
					if (seated && !ahead) {
						component.hide()
						focusDropdownItem(parent, component.element, key === 'ArrowDown')
						return
					}
					component.show()
					focusDropdownItem(
						menu,
						isHTMLElement(event.target) ? event.target : component.element,
						ahead || key === 'ArrowDown',
					)
				},
			},
			{
				event: 'click',
				selector: BOOTSTRAP_DROPDOWN_TOGGLE,
				prevent: () => true,
				execute: (component, { event }) => {
					// The rest of a mouse opened the submenu, so its click never closes it.
					if (
						component.isShown() &&
						findParentMenu(component.element) !== undefined &&
						isRealmPointerEvent(event) &&
						event.pointerType === 'mouse'
					)
						return
					component.toggle()
				},
			},
		],
		dismiss: {
			events: ['click', 'keyup'],
			execute: (event, context) => {
				const root = event.currentTarget
				if (!isRealmDocument(root)) return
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
					return isHTMLElement(host) ? [host] : []
				},
				execute: (component, interaction) => {
					// Bootstrap hides any open modal, this one included, before it toggles (modal.js:339-368).
					const opened = component.element.ownerDocument.querySelector<HTMLElement>(
						`.${CLASS_NAMES.bootstrap.components.modal.base}.${CLASS_NAMES.bootstrap.composables.show}`,
					)
					const previous = opened ? interaction.context.component(opened) : undefined
					toggleOverlay(component, interaction.trigger, BOOTSTRAP_MODAL_EVENTS, previous, true)
				},
			},
			{
				event: 'click',
				selector: '[data-bs-dismiss="modal"]',
				restricted: true,
				hosts: (trigger) => resolveDismissTarget(trigger, '.modal'),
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
				hosts: (trigger) => collectTargets(trigger).slice(0, 1),
				execute: (component, interaction) => {
					// Bootstrap hides another open panel, never the panel itself, before it toggles (offcanvas.js:232-258).
					const opened = component.element.ownerDocument.querySelector<HTMLElement>(
						`.${CLASS_NAMES.bootstrap.components.offcanvas.base}.${CLASS_NAMES.bootstrap.composables.show}`,
					)
					const previous =
						opened && opened !== component.element
							? interaction.context.component(opened)
							: undefined
					toggleOverlay(component, interaction.trigger, BOOTSTRAP_OFFCANVAS_EVENTS, previous, false)
				},
			},
			{
				event: 'click',
				selector: '[data-bs-dismiss="offcanvas"]',
				restricted: true,
				hosts: (trigger) => resolveDismissTarget(trigger, BOOTSTRAP_OFFCANVAS_PANEL),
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
		is: (value): value is BootstrapPopover => isInstance(value, BootstrapPopover),
		create: (element, context) => new BootstrapPopover(element, context),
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
				hosts: (trigger) => resolveDismissTarget(trigger, '.toast'),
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
		is: (value): value is BootstrapTooltip =>
			isInstance(value, BootstrapTooltip) && !isInstance(value, BootstrapPopover),
		create: (element, context) => new BootstrapTooltip(element, context),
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
 * @param options - Clipboard format, result and success-label wording, the failure word, the success and failure feedback duration, and initial event hooks; a host's own attribute overrides the format.
 * @returns The frozen copy plugin.
 * @example
 * createVeneerCopierPlugin()
 */
export function createVeneerCopierPlugin(
	options: VeneerCopierOptions = {},
): PluginInterface<VeneerCopierInterface> {
	return buildPlugin<VeneerCopierInterface>({
		name: 'copier',
		is: (value): value is VeneerCopier => isInstance(value, VeneerCopier),
		create: (element, context) =>
			new VeneerCopier(element, context, { ...options, ...readCopierMarkup(element) }),
		routes: [
			{
				event: 'click',
				selector: 'button[command="--copy"][commandfor]',
				restricted: true,
				hosts: resolveCommandTarget,
				execute: (component, { trigger }) => {
					if (isHTMLButtonElement(trigger)) void component.copy(trigger)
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
 * On `enter.vn.popout`, the plugin adopts each marked button inside the host before the host moves to the small window,
 * where the root of its scope is the host or stands around it.
 * A button this plugin adopts resolves `kept` as default, then these options, then the presence of
 * the button's `data-vn-confirm-kept`. A factory call that passes options on that button rebuilds the
 * confirmation from the defaults, the button's markup, and its own options alone, so these options do
 * not carry over.
 * @param options - Armed label wording, window, kept resting content, surface guard, initial hooks, and which presses arm, shared by adopted buttons; the button's markup overrides `kept` and `guarded` on the boot path.
 * @returns The frozen confirmation plugin.
 * @example
 * createVeneerConfirmPlugin({ describe: () => 'Remove now' })
 */
export function createVeneerConfirmPlugin(
	options: VeneerConfirmOptions = {},
): PluginInterface<VeneerConfirmInterface> {
	// A palette gates its own options.
	const selector = `button[${ATTRIBUTE_NAMES.veneer.confirm.host}]:not([${ATTRIBUTE_NAMES.veneer.palette.host}] [role="option"])`
	return buildPlugin<VeneerConfirmInterface>({
		name: 'confirm',
		is: (value): value is VeneerConfirm => isInstance(value, VeneerConfirm),
		create: (element, context) =>
			new VeneerConfirm(element, context, { ...options, ...readConfirmMarkup(element) }),
		boot: { selector },
		routes: [
			...['pointerdown', 'focusin', 'keydown', 'click'].map<
				PluginRouteInput<VeneerConfirmInterface>
			>((event) => ({
				event,
				selector,
				restricted: true,
				execute: (component, interaction) => {
					if (interaction.event) component.receive(interaction.event)
				},
			})),
			// No route hears a press in the small window, so the buttons of a host take their gates before it moves.
			{
				event: VENEER_POPOUT_EVENTS.enter,
				selector: '*',
				hosts: (trigger) => [...trigger.querySelectorAll<HTMLButtonElement>(selector)],
			},
		],
	})
}

/**
 * Creates the following plugin without registering components or listeners.
 * @remarks
 * Adopts every marked host at boot and routes the click of a `--follow` button to the Jump of the
 * host its `commandfor` attribute names.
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
				hosts: (trigger) =>
					resolveCommandTarget(trigger).filter((host) =>
						host.hasAttribute(ATTRIBUTE_NAMES.veneer.follow.host),
					),
				execute: (component) => component.jump(),
			},
		],
	})
}

/**
 * Creates the sticky size plugin without registering components or listeners.
 * @remarks
 * Adopts every marked part at boot. Boot runs after document load, so a page whose fragment scroll
 * must clear the part composes `createVeneerSticky` as soon as the part is in the document instead.
 * @returns The frozen sticky size plugin.
 * @example
 * createVeneerStickyPlugin()
 */
export function createVeneerStickyPlugin(): PluginInterface<VeneerStickyInterface> {
	return buildPlugin<VeneerStickyInterface>({
		name: 'sticky',
		is: (value): value is VeneerSticky => isInstance(value, VeneerSticky),
		create: (element, context) => new VeneerSticky(element, context),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.sticky.host}]` },
	})
}

/**
 * Creates the sortable-list plugin without registering components or listeners.
 * @remarks
 * A host this plugin boots resolves `limited` and `layout` as default, then these options, then the host's `data-vn-limited` and `data-vn-layout`. A factory call that passes options on that host rebuilds the list from the defaults, the host's markup, and its own options alone, so these options do not carry over.
 * @param options - Shared ownership and hooks for lists booted by this plugin. Default: DOM ownership.
 * @returns The frozen sortable-list plugin.
 * @example
 * createVeneerDragPlugin()
 */
export function createVeneerDragPlugin(
	options: VeneerDragOptions = {},
): PluginInterface<VeneerDragInterface> {
	const marker = `[${ATTRIBUTE_NAMES.veneer.drag.host}]`
	return buildPlugin<VeneerDragInterface>({
		name: 'drag',
		is: (value): value is VeneerDrag => isInstance(value, VeneerDrag),
		create: (element, context, registry) =>
			new VeneerDrag(element, context, registry.context(createVeneerTreePlugin()), {
				...options,
				...readDragMarkup(element),
			}),
		boot: { selector: marker },
		routes: [
			{
				event: 'click',
				selector: 'button[command][commandfor]',
				restricted: true,
				hosts: (trigger) => {
					if (!isHTMLButtonElement(trigger)) return []
					const host = Reflect.has(trigger, 'commandForElement')
						? trigger.commandForElement
						: trigger.ownerDocument.getElementById(trigger.getAttribute('commandfor') ?? '')
					if (!isHTMLElement(host) || !host.matches(marker)) return []
					// A transfer leaves the button naming the host the item left, so any host of the
					// named group that holds the button's item serves the command.
					const group = host.getAttribute(ATTRIBUTE_NAMES.veneer.drag.host)
					const holder = trigger.parentElement?.closest(`${marker} > *`)?.parentElement
					return group &&
						isHTMLElement(holder) &&
						holder.getAttribute(ATTRIBUTE_NAMES.veneer.drag.host) === group
						? [holder]
						: [host]
				},
				execute: (component, interaction) => {
					const child = Array.from(component.element.children).find(
						(entry) => entry !== interaction.trigger && entry.contains(interaction.trigger),
					)
					if (interaction.event && isHTMLElement(child)) component.receive(interaction.event, child)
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
					return isHTMLElement(host) ? [host] : []
				},
				execute: (component, interaction) => {
					if (interaction.event)
						component.receive(
							interaction.event,
							isHTMLElement(interaction.trigger) ? interaction.trigger : component.element,
						)
				},
			})),
		],
		dismiss: {
			events: ['drop', 'dragend', 'keydown'],
			execute: (event, context) => {
				if (
					event.type === 'keydown' &&
					(!isRealmKeyboardEvent(event) ||
						event.key !== 'Escape' ||
						event.defaultPrevented ||
						event.isComposing)
				)
					return
				const target = event.target
				const document = isRealmElement(target)
					? target.ownerDocument
					: isRealmDocument(target)
						? target
						: undefined
				for (const host of document?.querySelectorAll<HTMLElement>(marker) ?? [])
					context.component(host)?.abort(event.type !== 'keydown')
			},
		},
	})
}

/**
 * Creates the fullscreen plugin without registering components or listeners.
 * @remarks
 * Routes a --fullscreen button through commandForElement and preserves its native command event.
 * @param options - Initial lifecycle hooks shared by hosts this plugin creates.
 * @returns The frozen fullscreen plugin.
 * @example
 * createVeneerFullscreenPlugin()
 */
export function createVeneerFullscreenPlugin(
	options: VeneerFullscreenOptions = {},
): PluginInterface<VeneerFullscreenInterface> {
	return buildPlugin<VeneerFullscreenInterface>({
		name: 'fullscreen',
		is: (value): value is VeneerFullscreen => isInstance(value, VeneerFullscreen),
		create: (element, context) => new VeneerFullscreen(element, context, options),
		routes: [
			{
				event: 'click',
				selector: 'button[command="--fullscreen"][commandfor]',
				restricted: true,
				hosts: resolveCommandTarget,
				execute: (component) => {
					void component.toggle()
				},
			},
		],
	})
}

/**
 * Creates the color mode plugin without registering components or listeners.
 * @remarks
 * Adopts every host that carries `data-vn-mode` at boot, which runs after document load. A page that
 * paints its first frame in the resolved mode calls `createVeneerMode` from its `head` instead. A
 * host this plugin boots resolves `choice` as default, then these options, then the host's
 * `data-vn-mode`, and `print` as these options, then the host's `data-vn-mode-print`. A factory call
 * that passes options on that host rebuilds the engine from the default, the host's markup, and its
 * own options alone, so these options do not carry over. Routes enabled `--mode` clicks carrying a
 * known `VeneerModeChoice` value through `commandForElement` to `select()`.
 * @param options - First choice, print mode, and initial hooks shared by hosts this plugin creates; a choice or a print mode in the host's markup overrides this one on the boot path.
 * @returns The frozen color mode plugin.
 * @example
 * createVeneerModePlugin({ choice: 'dark' })
 */
export function createVeneerModePlugin(
	options: VeneerModeOptions = {},
): PluginInterface<VeneerModeInterface> {
	return buildPlugin<VeneerModeInterface>({
		name: 'mode',
		is: (value): value is VeneerMode => isInstance(value, VeneerMode),
		create: (element, context) =>
			new VeneerMode(element, context, { ...options, ...readModeMarkup(element) }),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.mode.host}]` },
		routes: [
			{
				event: 'click',
				selector: 'button[command="--mode"][commandfor][value]',
				restricted: true,
				hosts: (trigger) =>
					isHTMLButtonElement(trigger) &&
					VENEER_MODE_CHOICES.some((candidate) => candidate === trigger.value)
						? resolveCommandTarget(trigger)
						: [],
				execute: (component, { trigger }) => {
					if (!isHTMLButtonElement(trigger)) return
					const choice = VENEER_MODE_CHOICES.find((candidate) => candidate === trigger.value)
					if (choice !== undefined) component.select(choice)
				},
			},
		],
	})
}

/**
 * Creates the form presentation plugin without registering components or listeners.
 * @remarks
 * Boots and routes every `form[data-vn-form]`. When `options.document` is absent or returns
 * `undefined` for a host, the adapter reads the document from the form's markup and owns it.
 * On the boot path, the host's `data-vn-reserved`, `data-vn-summary`, and `data-vn-feedback` win
 * over `options.reserved` and `options.binding`. A host whose markup or options refuse construction
 * with `FORM_MARKUP` or `FORM_OPTIONS` is reported once and left to its native checks.
 * @param options - Document or resolver, markup-read messages and rules, native binding, departure guard, feedback reservation, and DOM hooks.
 * @returns The frozen form presentation plugin.
 * @example
 * createVeneerFormPlugin()
 */
export function createVeneerFormPlugin(
	options: VeneerFormOptions = {},
): PluginInterface<VeneerFormInterface> {
	const selector = `form[${ATTRIBUTE_NAMES.veneer.form.host}]`
	const refused = new WeakSet<HTMLElement>()
	return buildPlugin<VeneerFormInterface>({
		name: 'form',
		is: (value): value is VeneerForm => isInstance(value, VeneerForm),
		create: (element, context, registry) => {
			if (!isHTMLFormElement(element))
				throw new VeneerError('The form host must be a native form', { code: 'FORM_HOST' })
			const { binding } = options
			const summary = element.querySelector<HTMLElement>(`[${ATTRIBUTE_NAMES.veneer.form.summary}]`)
			const built = attempt(
				() =>
					new VeneerForm(element, context, registry.context(createVeneerComboboxPlugin()), {
						...options,
						...(isFormBindingOptions(binding)
							? {
									binding: {
										...binding,
										feedback: new Map([...(binding.feedback ?? []), ...readFormFeedback(element)]),
										...(summary === null ? {} : { summary }),
									},
								}
							: {}),
						...readFormMarkup(element),
					}),
			)
			if (!built.success) {
				if (
					isVeneerError(built.error) &&
					(built.error.code === 'FORM_MARKUP' || built.error.code === 'FORM_OPTIONS')
				)
					refused.add(element)
				throw built.error
			}
			return built.value
		},
		defer: (error) => isFormError(error) || isFormBindingError(error),
		routes: ['focusin', 'pointerdown', 'beforeinput', 'input', 'change', 'reset', 'submit'].map(
			(event) => ({
				event,
				selector,
				hosts: (trigger) => (isHTMLElement(trigger) && !refused.has(trigger) ? [trigger] : []),
			}),
		),
		boot: {
			selector,
			hosts: (trigger) => (isHTMLElement(trigger) && !refused.has(trigger) ? [trigger] : []),
		},
	})
}

/**
 * Creates the table presentation plugin without registering components or listeners.
 * @remarks
 * Takes the caller-owned document for each admitted native table from an explicit resolver.
 * @param resolve - Supplies the caller-owned document for each admitted native table.
 * @param options - Native binding and DOM hooks.
 * @returns The frozen table presentation plugin.
 * @example
 * createVeneerTablePlugin((element) => tables.get(element))
 */
export function createVeneerTablePlugin(
	resolve: VeneerTableDocumentHandler,
	options: VeneerTableOptions = {},
): PluginInterface<VeneerTableInterface> {
	const collapses = createBootstrapCollapsePlugin()
	const selector = `table[${ATTRIBUTE_NAMES.veneer.table.host}]`
	return buildPlugin<VeneerTableInterface>({
		name: 'table',
		is: (value): value is VeneerTable => isInstance(value, VeneerTable),
		create: (element, context, registry) => {
			if (!isHTMLTableElement(element))
				throw new VeneerError('The table host must be a native table', { code: 'TABLE_HOST' })
			return new VeneerTable(
				element,
				resolve(element),
				context,
				registry.context(collapses),
				options,
			)
		},
		defer: (error) => isGridError(error) || isTableBindingError(error),
		routes: [{ event: 'click', selector }],
		boot: { selector },
	})
}

/**
 * Creates the relative-time plugin without registering components or listeners.
 * @param options - Initial notification hooks shared by hosts this plugin creates.
 * @returns The frozen relative-time plugin.
 * @example
 * createVeneerTimePlugin()
 */
export function createVeneerTimePlugin(
	options: VeneerTimeOptions = {},
): PluginInterface<VeneerTimeInterface> {
	return buildPlugin<VeneerTimeInterface>({
		name: 'time',
		is: (value): value is VeneerTime => isInstance(value, VeneerTime),
		create: (element, context) => new VeneerTime(element, context, options),
		boot: { selector: `time[${ATTRIBUTE_NAMES.veneer.time.host}]` },
	})
}

/**
 * Creates the clock plugin without registering components or listeners.
 * @param options - Unit, zone, dial, and initial notification hooks shared by hosts this plugin creates; a host's own attributes override the first three.
 * @returns The frozen clock plugin.
 * @example
 * createVeneerClockPlugin({ unit: 'second' })
 */
export function createVeneerClockPlugin(
	options: VeneerClockOptions = {},
): PluginInterface<VeneerClockInterface> {
	return buildPlugin<VeneerClockInterface>({
		name: 'clock',
		is: (value): value is VeneerClock => isInstance(value, VeneerClock),
		create: (element, context) =>
			new VeneerClock(element, context, { ...options, ...readClockMarkup(element) }),
		boot: { selector: `time[${ATTRIBUTE_NAMES.veneer.clock.host}]` },
	})
}

/**
 * Creates the timer plugin without registering components or listeners.
 * @param options - Length, marks, and initial hooks shared by hosts this plugin creates; a host's own attributes override each leaf.
 * @returns The frozen timer plugin.
 * @example
 * createVeneerTimerPlugin()
 */
export function createVeneerTimerPlugin(
	options: VeneerTimerOptions = {},
): PluginInterface<VeneerTimerInterface> {
	return buildPlugin<VeneerTimerInterface>({
		name: 'timer',
		is: (value): value is VeneerTimer => isInstance(value, VeneerTimer),
		create: (element, context) =>
			new VeneerTimer(element, context, { ...options, ...readTimerMarkup(element) }),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.timer.host}]` },
	})
}

/**
 * Creates the password plugin without registering components or listeners.
 * @param options - Duration, words, and initial hooks shared by hosts this plugin creates; a host's own attribute overrides the duration.
 * @returns The frozen password plugin.
 * @example
 * createVeneerPasswordPlugin()
 */
export function createVeneerPasswordPlugin(
	options: VeneerPasswordOptions = {},
): PluginInterface<VeneerPasswordInterface> {
	return buildPlugin<VeneerPasswordInterface>({
		name: 'password',
		is: (value): value is VeneerPassword => isInstance(value, VeneerPassword),
		create: (element, context) =>
			new VeneerPassword(element, context, { ...options, ...readPasswordMarkup(element) }),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.password.host}]` },
	})
}

/**
 * Creates the calendar plugin without registering components or listeners.
 * @param options - Month, limits, range, refusals, marks, words, and initial hooks shared by hosts this plugin creates; a host's own attributes override each leaf.
 * @returns The frozen calendar plugin.
 * @example
 * createVeneerCalendarPlugin()
 */
export function createVeneerCalendarPlugin(
	options: VeneerCalendarOptions = {},
): PluginInterface<VeneerCalendarInterface> {
	return buildPlugin<VeneerCalendarInterface>({
		name: 'calendar',
		is: (value): value is VeneerCalendar => isInstance(value, VeneerCalendar),
		create: (element, context) => {
			const { marks, ...shared } = options
			const { marks: counted, ...markup } = readCalendarMarkup(element)
			// The engine counts the marks of the attribute itself, so a refresh reads them again.
			return new VeneerCalendar(element, context, {
				...shared,
				...markup,
				...(marks === undefined || counted !== undefined ? {} : { marks }),
			})
		},
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.calendar.host}]` },
	})
}

/**
 * Creates the wizard plugin without registering components or listeners.
 * @param options - Wording and initial hooks shared by hosts this plugin creates.
 * @returns The frozen wizard plugin.
 * @example
 * createVeneerWizardPlugin()
 */
export function createVeneerWizardPlugin(
	options: VeneerWizardOptions = {},
): PluginInterface<VeneerWizardInterface> {
	const forms = createVeneerFormPlugin()
	return buildPlugin<VeneerWizardInterface>({
		name: 'wizard',
		is: (value): value is VeneerWizard => isInstance(value, VeneerWizard),
		create: (element, context, registry) => {
			if (!isHTMLFormElement(element))
				throw new VeneerError('The wizard host must be a native form', { code: 'WIZARD_ANATOMY' })
			return new VeneerWizard(element, context, registry.context(forms), options)
		},
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.wizard.host}]` },
	})
}

/**
 * Creates the player plugin without registering components or listeners.
 * @param options - Whether another player pauses each one, and initial hooks shared by hosts this plugin creates; a host's own attribute turns the first on.
 * @returns The frozen player plugin.
 * @example
 * createVeneerPlayerPlugin()
 */
export function createVeneerPlayerPlugin(
	options: VeneerPlayerOptions = {},
): PluginInterface<VeneerPlayerInterface> {
	return buildPlugin<VeneerPlayerInterface>({
		name: 'player',
		is: (value): value is VeneerPlayer => isInstance(value, VeneerPlayer),
		create: (element, context) =>
			new VeneerPlayer(element, context, { ...options, ...readPlayerMarkup(element) }),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.player.host}]` },
	})
}

/**
 * Creates the small window plugin without registering components or listeners.
 * @remarks
 * A --popout button names its host through `commandForElement`. The boot and a click each create the
 * controller of that host, and the host's native command event moves it, in the page and in the window.
 * @param options - Initial lifecycle hooks shared by hosts this plugin creates.
 * @returns The frozen small window plugin.
 * @example
 * createVeneerPopoutPlugin()
 */
export function createVeneerPopoutPlugin(
	options: VeneerPopoutOptions = {},
): PluginInterface<VeneerPopoutInterface> {
	const selector = 'button[command="--popout"][commandfor]'
	return buildPlugin<VeneerPopoutInterface>({
		name: 'popout',
		is: (value): value is VeneerPopout => isInstance(value, VeneerPopout),
		create: (element, context) => new VeneerPopout(element, context, options),
		boot: {
			selector,
			// The attribute that marks a host is its button's, so the boot too reads the host from the button.
			hosts: resolveCommandTarget,
		},
		routes: [
			{
				event: 'click',
				selector,
				restricted: true,
				hosts: resolveCommandTarget,
			},
		],
	})
}

/**
 * Creates the screen wake lock plugin without registering components or listeners.
 * @remarks
 * Routes --wake clicks through commandForElement and preserves native command delivery.
 * @param options - Initial lifecycle hooks shared by hosts this plugin creates.
 * @returns The frozen screen wake lock plugin.
 * @example
 * createVeneerWakePlugin()
 */
export function createVeneerWakePlugin(
	options: VeneerWakeOptions = {},
): PluginInterface<VeneerWakeInterface> {
	return buildPlugin<VeneerWakeInterface>({
		name: 'wake',
		is: (value): value is VeneerWake => isInstance(value, VeneerWake),
		create: (element, context) => new VeneerWake(element, context, options),
		routes: [
			{
				event: 'click',
				selector: 'button[command="--wake"][commandfor]',
				restricted: true,
				hosts: resolveCommandTarget,
				execute: (component) => {
					void component.toggle()
				},
			},
		],
	})
}

/**
 * Creates the intake plugin without registering components or listeners.
 * @remarks
 * Resolves the native input by the exact id its marker names. A host this plugin boots resolves each
 * `limit` leaf as default, then these options, then the host's `data-vn-limit-size` and `data-vn-limit-count`,
 * so hosts under one scope can differ. A factory call that passes options on that host rebuilds the
 * intake from the host's markup and its own options alone, so these options do not carry over.
 * @param options - Metadata limits and admission hooks; the host's markup overrides the limit leaves on the boot path.
 * @returns The frozen intake plugin.
 * @example
 * createVeneerIntakePlugin({ limit: { count: 5 } })
 */
export function createVeneerIntakePlugin(
	options: VeneerIntakeOptions = {},
): PluginInterface<VeneerIntakeInterface> {
	return buildPlugin<VeneerIntakeInterface>({
		name: 'intake',
		is: (value): value is VeneerIntake => isInstance(value, VeneerIntake),
		create: (element, context) =>
			new VeneerIntake(element, context, {
				...options,
				// A limit of another form passes through, so the engine refuses it.
				limit:
					options.limit === undefined || isRecord(options.limit)
						? { ...options.limit, ...readIntakeMarkup(element) }
						: options.limit,
			}),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.intake.host}]` },
	})
}

/**
 * Creates the retained file selection plugin without registering components or listeners.
 * @remarks
 * Boots each host that carries both `data-vn-attach` and `data-vn-intake`. Each booted selection
 * borrows the live intake on its host through the originating registry, or constructs one from the
 * marker's input, owned by both its creator scope and the selection's early cleanup, so the plugin
 * list can name this plugin before or after the intake plugin. The intake keeps its own limits;
 * these options carry only the retained limit, the removal label, and the hooks. A host this
 * plugin boots resolves `limit` as default, then these options, then the host's `data-vn-limit`,
 * so hosts under one scope can differ. A factory call that passes options on that host rebuilds
 * the selection from the host's markup and its own options alone, so these options do not carry over.
 * @param options - Retained limit, removal label, and selection hooks; the host's markup overrides the limit on the boot path.
 * @returns The frozen retained file selection plugin.
 * @example
 * createVeneerAttachPlugin({ limit: 10 })
 */
export function createVeneerAttachPlugin(
	options: VeneerAttachOptions = {},
): PluginInterface<VeneerAttachInterface> {
	const intakes = createVeneerIntakePlugin()
	return buildPlugin<VeneerAttachInterface>({
		name: 'attach',
		is: (value): value is VeneerAttach => isInstance(value, VeneerAttach),
		create: (element, context, registry) =>
			new VeneerAttach(element, context, registry.context(intakes), {
				...options,
				...readAttachMarkup(element),
			}),
		boot: {
			selector: `[${ATTRIBUTE_NAMES.veneer.attach.host}][${ATTRIBUTE_NAMES.veneer.intake.host}]`,
		},
	})
}

/**
 * Creates the paired-pane plugin without registering components or listeners.
 * @remarks
 * A host this plugin boots resolves each leaf as default, then these options, then the host's `data-vn-*` leaves. A factory call that passes options on that host rebuilds the splitter from the defaults, the host's markup, and its own options alone, so these options do not carry over.
 * @param options - Ratio, bounds, axis, collapse, and interaction hooks; the host's markup overrides them on the boot path.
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
		create: (element, context) =>
			new VeneerSplitter(element, context, { ...options, ...readSplitterMarkup(element) }),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.splitter.host}]` },
	})
}

/**
 * Creates the movable floater plugin without registering components or listeners.
 * @remarks
 * A host this plugin boots resolves each leaf as default, then these options, then the host's `data-vn-*` leaves. A factory call that passes options on that host rebuilds the floater from the defaults, the host's markup, and its own options alone, so these options do not carry over.
 * @param options - Initial rest, reachable places, free switch, keyboard step, and hooks; the host's markup overrides them on the boot path.
 * @returns The frozen floater plugin.
 * @example
 * createVeneerFloaterPlugin({ free: true })
 */
export function createVeneerFloaterPlugin(
	options: VeneerFloaterOptions = {},
): PluginInterface<VeneerFloaterInterface> {
	return buildPlugin<VeneerFloaterInterface>({
		name: 'floater',
		is: (value): value is VeneerFloater => isInstance(value, VeneerFloater),
		create: (element, context) =>
			new VeneerFloater(
				element,
				context,
				resolveFloaterOptions(options, readFloaterMarkup(element)),
			),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.floater.host}]` },
	})
}

/**
 * Creates the two-value range interval plugin without registering components or listeners.
 * @remarks
 * A host this plugin boots resolves `gap` as default `0`, then these options, then the host's
 * `data-vn-gap`. A factory call that passes options on that host rebuilds the interval from the
 * defaults, the host's markup, and its own options alone, so these options do not carry over.
 * @param options - Least gap shared by booted hosts; the host's `data-vn-gap` overrides it on the boot path.
 * @returns The frozen interval plugin.
 * @example
 * createVeneerIntervalPlugin({ gap: 5 })
 */
export function createVeneerIntervalPlugin(
	options: VeneerIntervalOptions = {},
): PluginInterface<VeneerIntervalInterface> {
	return buildPlugin<VeneerIntervalInterface>({
		name: 'interval',
		is: (value): value is VeneerInterval => isInstance(value, VeneerInterval),
		create: (element, context) =>
			new VeneerInterval(element, context, { ...options, ...readIntervalMarkup(element) }),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.interval.host}]` },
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
			if (!isHTMLTableElement(element))
				throw new VeneerError('The resizer host must be a native table', {
					code: 'RESIZER_ANATOMY',
				})
			return new VeneerResizer(element, context, options)
		},
		boot: { selector: `table[${ATTRIBUTE_NAMES.veneer.resizer.host}]` },
	})
}

/**
 * Creates the autocomplete plugin without registering components or listeners.
 * @remarks
 * A host this plugin boots resolves `pressable` and `min` as default, then these options, then the host's `data-vn-pressable` and `data-vn-min`. A factory call that passes options on that host rebuilds the field from the defaults, the host's markup, and its own options alone, so these options do not carry over.
 * @param options - Press, least text, status wording, and hooks shared by booted hosts; the host's markup overrides them on the boot path.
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
		create: (element, context) =>
			new VeneerAutocomplete(element, context, {
				...options,
				...readAutocompleteMarkup(element),
			}),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.autocomplete.host}]` },
		routes: [
			{
				event: 'click',
				selector: 'button[command="--clear"][commandfor]',
				restricted: true,
				gate: `[${ATTRIBUTE_NAMES.veneer.autocomplete.host}]`,
				hosts: resolveClearTarget,
				execute: (component, { trigger }) => {
					const input = component.input
					if (!isHTMLButtonElement(trigger) || trigger.commandForElement !== input) return
					component.clear()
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
						!isHTMLButtonElement(trigger) ||
						matchesDisabledElement(trigger, true)
					)
						return
					const input = trigger.commandForElement
					if (
						!isHTMLInputElement(input) ||
						(input.type !== 'text' && input.type !== 'search') ||
						input.closest(
							`[${ATTRIBUTE_NAMES.veneer.autocomplete.host}], [${ATTRIBUTE_NAMES.veneer.combobox.host}], [${ATTRIBUTE_NAMES.veneer.tagger.host}]`,
						) ||
						input.readOnly ||
						input.matches(':disabled') ||
						matchesDisabledElement(input, true) ||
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
 * constructs one owned by both its creator scope and the palette's early cleanup. The host's
 * `data-vn-shortcut` and `data-vn-limit` override the plugin's `shortcut` and `limit`. A host whose key another
 * live palette claims, or whose key is not one letter or digit, reports `PALETTE_KEY` through the
 * window's error event and comes to life without the shortcut.
 * @param options - Shortcut key, list length, source, recent rows, status wording, and activation hooks.
 * @returns The frozen palette plugin.
 * @example
 * createVeneerPalettePlugin({ shortcut: 'k' })
 */
export function createVeneerPalettePlugin(
	options: VeneerPaletteOptions = {},
): PluginInterface<VeneerPaletteInterface> {
	const modals = createBootstrapModalPlugin()
	const dropdowns = createBootstrapDropdownPlugin()
	return buildPlugin<VeneerPaletteInterface>({
		name: 'palette',
		is: (value): value is VeneerPalette => isInstance(value, VeneerPalette),
		create: (element, context, registry) => {
			const resolved = { ...options, ...readPaletteMarkup(element) }
			const peers = [registry.context(modals), registry.context(dropdowns)] as const
			try {
				return new VeneerPalette(element, context, ...peers, resolved)
			} catch (error) {
				if (!isVeneerError(error) || error.code !== 'PALETTE_KEY') throw error
				const realm = element.ownerDocument.defaultView ?? window
				realm.reportError(error)
				return new VeneerPalette(element, context, ...peers, { ...resolved, shortcut: undefined })
			}
		},
		boot: { selector: `.modal[${ATTRIBUTE_NAMES.veneer.palette.host}]` },
	})
}

/**
 * Creates the context menu plugin without registering components or listeners.
 * @remarks
 * Boots each Dropdown toggle that carries `data-vn-menu`. Each booted menu borrows the live Dropdown
 * on its toggle through the originating registry, or constructs one owned by both its creator scope
 * and the menu's early cleanup. A host this plugin boots resolves each option as default, then these
 * options, then the host's `data-vn-targets` ids and `data-vn-detached`, so hosts under one scope can
 * differ. A constructor call that passes options on that host resolves the defaults, the host's
 * markup, and its own options alone, so these options do not carry over.
 * @param options - Targets and placement for every booted host; the host's `data-vn-targets` and `data-vn-detached` override them on the boot path.
 * @returns The frozen menu plugin.
 * @example
 * createVeneer(document, { plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()] })
 */
export function createVeneerMenuPlugin(
	options: VeneerMenuOptions = {},
): PluginInterface<VeneerMenuInterface> {
	const dropdowns = createBootstrapDropdownPlugin()
	return buildPlugin<VeneerMenuInterface>({
		name: 'menu',
		is: (value): value is VeneerMenu => isInstance(value, VeneerMenu),
		create: (element, context, registry) =>
			new VeneerMenu(element, context, registry.context(dropdowns), {
				...options,
				...readMenuMarkup(element),
			}),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.menu.host}]` },
	})
}

/**
 * Creates the arrow-key plugin without registering components or listeners.
 * @remarks
 * Boots each host that carries `data-vn-rove`. On a menu bar the group borrows the live Dropdown of each
 * item through the originating registry. A host this plugin boots resolves `wrap` as default, then these
 * options, then the presence of the host's `data-vn-rove-wrap`.
 * @param options - Whether the arrow keys wrap for every booted host; the host's attribute turns it on.
 * @returns The frozen arrow-key plugin.
 * @example
 * createVeneer(document, { plugins: [...createBootstrapPlugins(), createVeneerRovePlugin()] })
 */
export function createVeneerRovePlugin(
	options: VeneerRoveOptions = {},
): PluginInterface<VeneerRoveInterface> {
	const dropdowns = createBootstrapDropdownPlugin()
	return buildPlugin<VeneerRoveInterface>({
		name: 'rove',
		is: (value): value is VeneerRove => isInstance(value, VeneerRove),
		create: (element, context, registry) =>
			new VeneerRove(element, context, registry.context(dropdowns), {
				...options,
				...readRoveMarkup(element),
			}),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.rove.host}]` },
	})
}

/**
 * Creates the overflow plugin without registering components or listeners.
 * @remarks
 * Boots each row that carries `data-vn-overflow`. The Dropdown plugin opens the menu of its More button. A host this plugin boots resolves `pinned` as default, then these options, then the presence of the host's `data-vn-overflow-pinned`. A factory call that passes options on that host rebuilds the row from the defaults, the host's markup, and its own options alone, so these options do not carry over.
 * @param options - Whether the current item stays in the row while its siblings fold, and initial hooks shared by the rows this plugin creates; the host's attribute turns it on.
 * @returns The frozen overflow plugin.
 * @example
 * createVeneer(document, { plugins: [...createBootstrapPlugins(), createVeneerOverflowPlugin()] })
 */
export function createVeneerOverflowPlugin(
	options: VeneerOverflowOptions = {},
): PluginInterface<VeneerOverflowInterface> {
	return buildPlugin<VeneerOverflowInterface>({
		name: 'overflow',
		is: (value): value is VeneerOverflow => isInstance(value, VeneerOverflow),
		create: (element, context) =>
			new VeneerOverflow(element, context, {
				...options,
				...readOverflowMarkup(element),
			}),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.overflow.host}]` },
	})
}

/**
 * Creates the editor plugin without registering components or listeners.
 * @remarks
 * Boots each host that carries `data-vn-editor`. The Popover plugin opens the prompt of its Link button.
 * @param options - Heading level, transform of the markup the editor reads, and initial hooks shared by the hosts this plugin creates; a host's own level overrides the first.
 * @returns The frozen editor plugin.
 * @example
 * createVeneer(document, { plugins: [...createBootstrapPlugins(), createVeneerEditorPlugin({ level: 3 })] })
 */
export function createVeneerEditorPlugin(
	options: VeneerEditorOptions = {},
): PluginInterface<VeneerEditorInterface> {
	return buildPlugin<VeneerEditorInterface>({
		name: 'editor',
		is: (value): value is VeneerEditor => isInstance(value, VeneerEditor),
		create: (element, context) =>
			new VeneerEditor(element, context, { ...options, ...readEditorMarkup(element) }),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.editor.host}]` },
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
		create: (element, context) =>
			new VeneerCombobox(element, context, { ...options, ...readComboboxMarkup(element) }),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.combobox.host}]` },
		routes: [
			{
				event: 'click',
				selector: 'button[command="--clear"][commandfor]',
				restricted: true,
				gate: `[${ATTRIBUTE_NAMES.veneer.combobox.host}]`,
				hosts: resolveClearTarget,
				execute: (component, { trigger }) => {
					const input = component.input
					if (
						!isHTMLButtonElement(trigger) ||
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

/**
 * Creates the token-field plugin without registering components or listeners.
 * @remarks
 * A host this plugin boots resolves `strict` as default, then these options, then the presence of the host's `data-vn-strict`. A factory call that passes options on that host rebuilds the field from the defaults, the host's markup, and its own options alone, so these options do not carry over.
 * @param options - Token limit, the listed-values rule, wording, and hooks shared by booted hosts; the host's markup overrides them on the boot path.
 * @returns The frozen token-field plugin.
 * @example
 * createVeneerTaggerPlugin({ limit: 5 })
 */
export function createVeneerTaggerPlugin(
	options: VeneerTaggerOptions = {},
): PluginInterface<VeneerTaggerInterface> {
	return buildPlugin<VeneerTaggerInterface>({
		name: 'tagger',
		is: (value): value is VeneerTagger => isInstance(value, VeneerTagger),
		create: (element, context) =>
			new VeneerTagger(element, context, { ...options, ...readTaggerMarkup(element) }),
		boot: { selector: `[${ATTRIBUTE_NAMES.veneer.tagger.host}]` },
	})
}

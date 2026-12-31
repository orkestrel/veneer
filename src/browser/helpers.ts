import type {
	FieldRule,
	FieldRuleName,
	FormField,
	FormInterface,
	FormSchema,
} from '@orkestrel/form'
import type {
	ComponentContext,
	VeneerCollaborator,
	VeneerDragNotice,
	ComponentHooks,
	VeneerInteraction,
	VeneerRegistryInterface,
	PluginInput,
	PluginInterface,
	PluginRouteInput,
	BootstrapTipRenderOptions,
	BootstrapTipContentHandler,
	BootstrapTipDelayOptions,
	BootstrapCarouselOptions,
	BootstrapCollapseOptions,
	ComponentContract,
	BootstrapDropdownOptions,
	BootstrapOffsetHandler,
	BootstrapModalInterface,
	PopperPlacement,
	PopperSide,
	BootstrapPlacementFallback,
	BootstrapPlacementInset,
	BootstrapPlacementOptions,
	BootstrapPlacementOverflowOptions,
	BootstrapPlacementResolvedOptions,
	BootstrapModalOptions,
	BootstrapOffcanvasInterface,
	BootstrapOffcanvasOptions,
	BootstrapPopoverOptions,
	PopperModifierInput,
	BootstrapScrollspyOptions,
	BootstrapTipSanitizeOptions,
	BootstrapToastOptions,
	VeneerDragScrollInput,
	VeneerDragScrollResult,
	VeneerDragSlotInput,
	VeneerDragSlotResult,
	VeneerDragGridSlotInput,
	VeneerDragStepInput,
	VeneerDragOptions,
	VeneerProjectionEntry,
	VeneerIntakeIssue,
	VeneerIntakePayload,
	VeneerIntakeOptions,
	VeneerAttachOptions,
	VeneerIntakeSnapshot,
	VeneerSplitterAnatomy,
	VeneerSplitterGeometry,
	VeneerSplitterOptions,
	VeneerFloaterAnatomy,
	VeneerFloaterGeometry,
	VeneerFloaterGesture,
	VeneerFloaterOptions,
	VeneerFloaterPlace,
	VeneerFloaterPoint,
	VeneerFloaterSpot,
	VeneerFloaterStepOptions,
	VeneerIntervalAnatomy,
	VeneerIntervalOptions,
	VeneerToasterOptions,
	VeneerResizerAnatomy,
	VeneerResizerGeometry,
	VeneerListboxAnatomy,
	VeneerListboxFold,
	VeneerListboxOption,
	VeneerListboxOptions,
	VeneerListboxQuery,
	VeneerListboxRange,
	VeneerListboxEntry,
	VeneerAutocompleteOptions,
	VeneerMenuOptions,
	VeneerRoveOptions,
	VeneerOverflowOptions,
	VeneerComboboxOptions,
	VeneerPaletteOptions,
	FocusReturnHandler,
	FocusReturnOptions,
	VeneerTaggerNotice,
	VeneerTaggerOptions,
	VeneerClockOptions,
	VeneerClockTime,
	VeneerTimerOptions,
	VeneerTone,
	VeneerPasswordNotice,
	VeneerPasswordOptions,
	VeneerCalendarOptions,
	VeneerWizardNotice,
	VeneerPlayerOptions,
	VeneerTreeNotice,
	VeneerTreeCommand,
	VeneerTreeEntry,
	VeneerTreeOptions,
	VeneerTreePlacement,
	VeneerTreeRefusal,
	VeneerTreeMoveResult,
	VeneerTreeRow,
	VeneerTreeSlotResult,
	VeneerTreeSlotInput,
	VeneerCopierOptions,
	VeneerCopierPaint,
	VeneerConfirmOptions,
	VeneerFormOptions,
	VeneerEditorLine,
	VeneerEditorOptions,
	VeneerEditorSeat,
	VeneerHoldInterface,
	VeneerModeOptions,
} from './types.js'

import { auditSchema, createForm } from '@orkestrel/form'
import {
	collectFormControls,
	FormBindingError,
	readFormControls,
	readFormField,
	readLabelText,
} from '@orkestrel/form/browser'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError } from '@src/core'
import {
	BOOTSTRAP_CAROUSEL_DEFAULTS,
	BOOTSTRAP_COLLAPSE_DEFAULTS,
	BOOTSTRAP_DROPDOWN_DEFAULTS,
	BOOTSTRAP_MODAL_DEFAULTS,
	BOOTSTRAP_OFFCANVAS_DEFAULTS,
	BOOTSTRAP_SCROLLSPY_DEFAULTS,
	BOOTSTRAP_TOAST_DEFAULTS,
	BOOTSTRAP_TOOLTIP_DEFAULTS,
	BOOTSTRAP_POPOVER_DEFAULTS,
	BOOTSTRAP_DROPDOWN_SUBMENU,
	BOOTSTRAP_DROPDOWN_TOGGLE,
	HTML_ALLOWLIST,
	HTML_URI_ATTRIBUTES,
	HTML_URI_PATTERN,
	BOOTSTRAP_PLACEMENT_NAMES,
	VENEER_DRAG_SCROLL,
	VENEER_INTAKE_MIME,
	VENEER_COPIER_ICONS,
	VENEER_EDITOR_BLOCKS,
	VENEER_EDITOR_MARKS,
	VENEER_EDITOR_REFUSED,
	VENEER_EDITOR_SCHEMES,
	VENEER_EDITOR_WRAPPERS,
	VENEER_FLOATER_LEAD,
	VENEER_FLOATER_PLACES,
	VENEER_FORM_EVENTS,
	VENEER_MODE_CHOICES,
} from './constants.js'
import { parseIntakeAccept, parseMarkupNumber, parsePopper } from './parsers.js'
import {
	isComponentHandler,
	isHTMLElement,
	isHTMLTextAreaElement,
	isHTMLButtonElement,
	isHTMLFormElement,
	isHTMLInputElement,
	isRealmElement,
	isRealmNode,
	isRealmCSSTransition,
	isRealmKeyframeEffect,
	isRealmDOMException,
	isInputRecord,
	isHTMLTemplateElement,
	isCalendarDay,
	isPopperPlacement,
} from './validators.js'
import { VeneerMarkupPolicy } from './VeneerMarkupPolicy.js'
import type { VeneerErrorCode } from '@src/core'
import type { OptionFault, Result } from '@orkestrel/contract'
import {
	attempt,
	isArray,
	isBoolean,
	isFiniteNumber,
	isNumber,
	isPromiseLike,
	isRecord,
	isString,
	isFunction,
	optionFaultToError,
	pickDefined,
} from '@orkestrel/contract'

/**
 * Builds the coded error of an option that an engine refuses.
 * @param fault - Refusal the option resolver reports.
 * @param door - Name of the engine that takes the options.
 * @param code - Options code of the engine's family.
 * @returns An error whose message names the option and what it takes, with the option's key and the reason in its context.
 * @example
 * buildVeneerError({ reason: 'missing', path: ['select'], key: 'select' }, 'VeneerListbox', 'LISTBOX_OPTIONS').code // 'LISTBOX_OPTIONS'
 */
export function buildVeneerError(
	fault: OptionFault,
	door: string,
	code: VeneerErrorCode,
): VeneerError {
	return new VeneerError(optionFaultToError(fault, door).message, {
		code,
		context: pickDefined({ key: fault.key, reason: fault.reason, received: fault.received }),
	})
}

/**
 * Executes every cleanup step in order and rethrows the first failure after all steps finish.
 * @param steps - Synchronous cleanup callbacks in execution order.
 * @returns Nothing after every callback succeeds.
 * @throws Thrown when a callback fails, preserving the first thrown value.
 * @example
 * executeCleanup([() => child.destroy(), () => context.release(component)])
 */
export function executeCleanup(steps: ReadonlyArray<() => void>): void {
	const failure = steps.map((step) => attempt(step)).find((result) => !result.success)
	if (failure?.success === false) throw failure.error
}

/**
 * Tears a component down through the method of its lifetime.
 * @param component - Component of either lifetime.
 * @example
 * destroyComponent(createBootstrapAlert(element))
 */
export function destroyComponent(component: ComponentContract): void {
	if ('dispose' in component) component.dispose()
	else component.destroy()
}

/**
 * Tests whether a component has ended, through the state of its lifetime.
 * @param component - Component of either lifetime.
 * @returns True after the teardown of the component; false while it lives.
 * @example
 * matchesDestroyedComponent(createBootstrapAlert(element)) // false
 */
export function matchesDestroyedComponent(component: ComponentContract): boolean {
	return 'isDisposed' in component ? component.isDisposed() : component.destroyed
}

/**
 * Resolves a live collaborator or constructs one through its context and records ownership.
 * @param element - Collaborator host.
 * @param context - Base-kind context from the originating registry.
 * @param build - Constructs and registers a missing component through the supplied context.
 * @returns A frozen record whose owned flag is true only when this call constructs the component.
 * @example
 * const modal = resolveCollaborator(host, modals, (context) => new BootstrapModal(host, context))
 */
export function resolveCollaborator<T extends ComponentContract>(
	element: HTMLElement,
	context: ComponentContext<T>,
	build: (context: ComponentContext<T>) => NoInfer<T>,
): VeneerCollaborator<T> {
	const component = context.component(element)
	return component !== undefined && !matchesDestroyedComponent(component)
		? Object.freeze({ component, owned: false })
		: Object.freeze({ component: build(context), owned: true })
}

/**
 * Finds or creates a plugin's component on each host in order and performs a handler on each live one.
 * @typeParam T - Component kind the plugin builds.
 * @param plugin - Plugin that keys and creates the components.
 * @param hosts - Hosts to adopt.
 * @param interaction - Trigger, registry, and optional event and signal; an aborted signal ends the walk before the next step.
 * @param execute - Handler called with no receiver on each live component. Default: creation only.
 * @param defer - Decides whether a construction failure waits for the next interaction, as `PluginInput.defer` states. Default: every failure is thrown.
 * @throws Rethrows a construction failure `defer` does not accept, a cleanup failure that leaves the component live, and any failure of `defer` or `execute`.
 * @example
 * adoptHosts(createBootstrapCollapsePlugin(), [host], { trigger: host, registry }, (collapse) => collapse.toggle())
 */
export function adoptHosts<T extends ComponentContract>(
	plugin: PluginInterface<T>,
	hosts: readonly HTMLElement[],
	interaction: VeneerInteraction,
	execute?: PluginRouteInput<T>['execute'],
	defer?: PluginInput<T>['defer'],
): void {
	const { trigger, event, registry, signal } = interaction
	for (const host of hosts) {
		if (signal?.aborted) return
		const incumbent = registry.component(plugin, host)
		if (signal?.aborted) return
		const created =
			incumbent === undefined ? attempt(() => plugin.create(host, registry)) : undefined
		if (created?.success === false) {
			const retained = registry.component(plugin, host)
			const deferred = attempt(() => defer?.(created.error) === true)
			const cleanup = retained === undefined ? undefined : attempt(() => destroyComponent(retained))
			if (!deferred.success) throw deferred.error
			if (!deferred.value) throw created.error
			if (cleanup?.success === false && retained && !matchesDestroyedComponent(retained))
				throw cleanup.error
			continue
		}
		if (signal?.aborted) return
		const component = created?.value ?? incumbent
		if (component !== undefined && !matchesDestroyedComponent(component))
			execute?.(component, {
				trigger,
				...(event ? { event } : {}),
				context: registry.context(plugin),
			})
	}
}

/**
 * Builds the visually hidden polite output an engine places beside its host.
 * @param document - Document that owns the output.
 * @param label - Accessible name of the output. Default: none.
 * @returns A detached, empty output with the status tooltip paint, which speaks its whole text.
 * @example
 * buildStatusOutput(document, 'Move status').ariaLabel // 'Move status'
 */
export function buildStatusOutput(document: Document, label?: string): HTMLOutputElement {
	const output = document.createElement('output')
	output.className = `${CLASS_NAMES.veneer.components.status.tooltip} ${CLASS_NAMES.bootstrap.components.visually.hidden.base}`
	output.setAttribute('aria-live', 'polite')
	output.setAttribute('aria-atomic', 'true')
	if (label !== undefined) output.setAttribute('aria-label', label)
	return output
}

/**
 * Binds typed plugin routes and boot work into executable descriptors.
 * @param input - Plugin identity, construction, and typed handlers.
 * @returns A frozen plugin with bound routing and boot work.
 * @example
 * const plugin = buildPlugin({ name: 'notice', is: isNotice, create: createNotice })
 */
export function buildPlugin<T extends ComponentContract>(
	input: PluginInput<T>,
): PluginInterface<T> {
	const { create, defer, boot, dismiss } = input
	const bootSelector = boot?.selector
	const bootHosts = boot?.hosts
	const bootExecute = boot?.execute
	const dismissEvents = dismiss?.events
	const dismissExecute = dismiss?.execute
	const plugin: PluginInterface<T> = Object.freeze({
		name: input.name,
		is: input.is,
		create: (element: HTMLElement, registry: VeneerRegistryInterface) =>
			create(element, registry.context(plugin), registry),
		routes: Object.freeze(
			(input.routes ?? []).map(
				({ event: name, selector, gate, prevent, restricted, hosts: resolve, execute }) =>
					Object.freeze({
						event: name,
						selector,
						execute: (interaction: VeneerInteraction) => {
							const { trigger, event, signal } = interaction
							if (signal?.aborted) return
							const hosts = (resolve ? resolve(trigger) : [trigger]).filter(isHTMLElement)
							if (signal?.aborted) return
							if (gate !== undefined && !hosts.some((host) => host.matches(gate))) return
							if (event?.type === 'click') {
								const prevented = prevent
									? prevent(trigger, event)
									: trigger.tagName === 'A' || trigger.tagName === 'AREA'
								if (signal?.aborted) return
								if (prevented) event.preventDefault()
							}
							if (restricted === true && matchesDisabledElement(trigger, true)) return
							adoptHosts(plugin, hosts, interaction, execute, defer)
						},
					}),
			),
		),
		...(bootSelector !== undefined
			? {
					boot: Object.freeze({
						selector: bootSelector,
						execute: (interaction: VeneerInteraction) => {
							const { trigger, signal } = interaction
							if (signal?.aborted) return
							const hosts = bootHosts ? bootHosts(trigger) : [trigger]
							adoptHosts(plugin, hosts.filter(isHTMLElement), interaction, bootExecute, defer)
						},
					}),
				}
			: {}),
		...(dismissEvents && dismissExecute
			? {
					dismiss: Object.freeze({
						events: Object.freeze([...dismissEvents]),
						execute: (event: Event, registry: VeneerRegistryInterface) =>
							dismissExecute(event, registry.context(plugin)),
					}),
				}
			: {}),
	})
	return plugin
}

/**
 * Resolves duplicate plugin names by replacing each earlier record in its original position.
 * @param plugins - Records in caller-specified order.
 * @returns A distinct record per name in first-occurrence order.
 * @example
 * resolvePlugins([original, replacement])
 */
export function resolvePlugins(plugins: readonly PluginInterface[]): readonly PluginInterface[] {
	const resolved = new Map<string, PluginInterface>()
	for (const plugin of plugins) resolved.set(plugin.name, plugin)
	return Object.freeze([...resolved.values()])
}

/**
 * Binds one lifetime's touch workaround to every body child until its signal aborts.
 * @param document - Document whose body children receive mouseover listeners.
 * @param signal - Lifetime cancellation signal.
 * @example
 * bindTouch(document, controller.signal)
 */
export function bindTouch(document: Document, signal: AbortSignal): void {
	for (const child of document.body.children)
		child.addEventListener('mouseover', () => {}, { signal })
}

/**
 * Resolves the host a command button names through `commandfor`.
 * @param trigger - Invoking button.
 * @returns The named host, or an empty collection for another element or a button that names no HTML element.
 * @example
 * resolveCommandTarget(button)[0]
 */
export function resolveCommandTarget(trigger: Element): readonly HTMLElement[] {
	const host = isHTMLButtonElement(trigger) ? trigger.commandForElement : null
	return isHTMLElement(host) ? [host] : []
}

/**
 * Resolves the part a dismiss trigger closes: its explicit target, or the nearest matching ancestor
 * where the trigger names none or names another part, such as the pane a tab in a drawer opens.
 * @param trigger - Dismiss trigger.
 * @param selector - Selector of the part the trigger closes.
 * @returns The resolved host, or an empty collection.
 * @example
 * resolveDismissTarget(trigger, '.alert')
 */
export function resolveDismissTarget(trigger: Element, selector: string): readonly HTMLElement[] {
	const [target] = collectTargets(trigger)
	if (target?.matches(selector) === true) return [target]
	const named = resolveSelector(trigger)
	// An unmatched selector permits ancestor dismissal; a parse failure refuses it.
	if (target === undefined && named && named !== '#') {
		try {
			trigger.ownerDocument.querySelector(named)
		} catch {
			return []
		}
	}
	const ancestor = trigger.closest(selector)
	if (isHTMLElement(ancestor)) return [ancestor]
	return target === undefined ? [] : [target]
}

/**
 * Resolves an enabled dropdown toggle from itself, siblings, or its parent.
 * @param trigger - Matched toggle or menu.
 * @returns The toggle, or an empty collection.
 * @example
 * resolveDropdownToggle(menu)
 */
export function resolveDropdownToggle(trigger: Element): readonly HTMLElement[] {
	if (trigger.matches(BOOTSTRAP_DROPDOWN_TOGGLE)) return isHTMLElement(trigger) ? [trigger] : []
	for (const direction of ['previousElementSibling', 'nextElementSibling'] as const) {
		const sibling = findSibling(
			trigger[direction],
			direction,
			(candidate) => isHTMLElement(candidate) && candidate.matches(BOOTSTRAP_DROPDOWN_TOGGLE),
		)
		if (isHTMLElement(sibling)) return [sibling]
	}
	const toggle = trigger.parentElement?.querySelector(BOOTSTRAP_DROPDOWN_TOGGLE)
	return isHTMLElement(toggle) ? [toggle] : []
}

/**
 * Finds the first sibling accepted by a predicate, starting at the supplied element.
 * @param element - First candidate, or null at the end of the sibling chain.
 * @param direction - Sibling direction followed after each rejected candidate.
 * @param accepts - Predicate selecting a candidate.
 * @returns The first accepted element, or undefined at the end of the chain.
 * @remarks
 * Walks the native DOM tree. An element's own overrides of `nextElementSibling`,
 * `previousElementSibling`, `parentElement`, `parentNode`, `ownerDocument`, or `getRootNode`
 * are not read. Each rejected candidate's live siblings determine the next step.
 * A predicate that moves candidates can cause revisits and owns termination of the walk.
 * @example
 * findSibling(trigger.nextElementSibling, 'nextElementSibling', (element) => element.matches('.dropdown-menu'))
 */
export function findSibling(
	element: Element | null,
	direction: 'nextElementSibling' | 'previousElementSibling',
	accepts: (element: Element) => boolean,
): Element | undefined {
	if (!element) return undefined
	const candidates = [element]
	for (const candidate of candidates) {
		if (accepts(candidate)) return candidate
		const sibling: unknown = Reflect.get(Element.prototype, direction, candidate)
		if (isRealmElement(sibling)) candidates.push(sibling)
	}
	return undefined
}

/**
 * Collects the buttons bound to a host by one command that can wear `aria-pressed`.
 * @param element - Host that `commandfor` names.
 * @param command - Value of the `command` attribute.
 * @param documents - Documents to search. Default: the host's own document.
 * @returns The buttons in document order. ARIA admits `aria-pressed` on a button only, so a button that wears another role, such as a palette option, is left out.
 * @example
 * collectCommandButtons(host, '--wake')
 */
export function collectCommandButtons(
	element: HTMLElement,
	command: string,
	documents: readonly Document[] = [element.ownerDocument],
): readonly HTMLButtonElement[] {
	return documents
		.flatMap((document) => [
			...document.querySelectorAll(`button[command="${CSS.escape(command)}"][commandfor]`),
		])
		.filter(isHTMLButtonElement)
		.filter(
			(button) =>
				button.commandForElement === element &&
				['button', null].includes(button.getAttribute('role')),
		)
}

/**
 * Projects a pressed state onto buttons as `aria-pressed`, with the class that paints it.
 * @param buttons - Buttons to write, in order.
 * @param hold - Restoration owner that takes each button's authored values first.
 * @param pressed - Reads the state at each button, so a page's reaction to one write can change the next.
 * @param signal - Lifetime of the owner; the projection stops where it ends.
 * @example
 * projectPressed(collectCommandButtons(host, '--wake'), hold, () => pressed, lifetime.signal)
 */
export function projectPressed(
	buttons: readonly HTMLButtonElement[],
	hold: VeneerHoldInterface,
	pressed: () => boolean,
	signal: AbortSignal,
): void {
	const paint = CLASS_NAMES.bootstrap.composables.active
	for (const button of buttons) {
		if (signal.aborted) return
		hold.attributes.acquire(button, 'aria-pressed')
		hold.classes.acquire(button, paint)
		button.classList.toggle(paint, pressed())
		// A reaction to the class can end the owner, whose hold has then restored the button.
		if (signal.aborted) return
		button.setAttribute('aria-pressed', String(pressed()))
	}
}

/**
 * Collects an element and its light-DOM ancestors, stopping before an optional boundary on that chain.
 * @param element - First element, or null for an empty chain.
 * @param boundary - Element excluded with its ancestors when it lies on the start's ancestor chain; otherwise the walk reaches the root, as with omission.
 * @returns The elements in nearest-first order.
 * @remarks
 * Walks the native DOM tree. An element's own overrides of `parentElement`, `parentNode`,
 * `ownerDocument`, or `getRootNode` are not read. The `Element` result type covers
 * the HTML, SVG, and MathML ancestors the traversal returns.
 * @example
 * collectAncestors(menu.parentElement, document.body)
 */
export function collectAncestors(element: Element | null, boundary?: Element): readonly Element[] {
	if (!element || element === boundary) return []
	const ancestors: Element[] = []
	const walker = document.createTreeWalker(
		Node.prototype.getRootNode.call(element),
		NodeFilter.SHOW_ELEMENT,
	)
	walker.currentNode = element
	do {
		const ancestor = walker.currentNode
		if (ancestor === boundary) break
		if (isRealmElement(ancestor)) ancestors.push(ancestor)
	} while (walker.parentNode())
	return ancestors
}

/**
 * Focuses the next visible enabled dropdown entry of one menu under Bootstrap's wrapping rules, leaving out the entries of its submenus.
 * @param menu - Menu containing dropdown entries.
 * @param target - Element that received the keyboard event.
 * @param forward - If true, advances; if false, moves backward.
 * @example
 * focusDropdownItem(menu, toggle, true)
 */
export function focusDropdownItem(menu: HTMLElement, target: HTMLElement, forward: boolean): void {
	const classes = CLASS_NAMES.bootstrap.components
	const entries = Array.from(
		menu.querySelectorAll<HTMLElement>(
			`.${classes.dropdown.item.base}:not(.${classes.disabled}):not(:disabled)`,
		),
	).filter(
		(entry) =>
			entry.closest(`.${classes.dropdown.menu.base}`) === menu && matchesVisibleElement(entry),
	)
	findNeighbor(entries, target, forward, !entries.includes(target))?.focus()
}

/**
 * Finds the menu that holds a submenu's toggle.
 * @param toggle - Dropdown toggle of any level.
 * @returns The parent menu, or undefined for a toggle that opens a root menu.
 * @example
 * findParentMenu(item) // the menu the item stands in
 */
export function findParentMenu(toggle: Element): HTMLElement | undefined {
	if (!toggle.matches(BOOTSTRAP_DROPDOWN_SUBMENU)) return undefined
	const menu = toggle.closest(`.${CLASS_NAMES.bootstrap.components.dropdown.menu.base}`)
	return isHTMLElement(menu) ? menu : undefined
}

/**
 * Collects the items of one menu that open a submenu, leaving out the items its submenus hold.
 * @param menu - Menu of any level.
 * @returns The submenu toggles in document order.
 * @example
 * collectSubmenus(menu) // [item]
 */
export function collectSubmenus(menu: HTMLElement): readonly HTMLElement[] {
	return Array.from(menu.querySelectorAll<HTMLElement>(BOOTSTRAP_DROPDOWN_SUBMENU)).filter(
		(toggle) => findParentMenu(toggle) === menu,
	)
}

/**
 * Resolves the side of its item a submenu fits at, the end side first.
 * @param toggle - Item that opens the submenu.
 * @param menu - Displayed submenu, whose width decides.
 * @returns The physical placement, or undefined when each side runs past the viewport or covers a menu behind the parent.
 * @example
 * findSubmenuPlacement(item, submenu) // 'right-start'
 */
export function findSubmenuPlacement(
	toggle: HTMLElement,
	menu: HTMLElement,
): 'left-start' | 'right-start' | undefined {
	const root = toggle.ownerDocument.documentElement
	const item = toggle.getBoundingClientRect()
	const width = menu.offsetWidth
	const behind = collectAncestors(findParentMenu(toggle)?.parentElement ?? null)
		.filter((ancestor) =>
			ancestor.matches(`.${CLASS_NAMES.bootstrap.components.dropdown.menu.base}`),
		)
		.map((ancestor) => ancestor.getBoundingClientRect())
	const sides = ['right-start', 'left-start'] as const
	return (root.dir === 'rtl' ? sides.toReversed() : sides).find((side) => {
		const left = side === 'right-start' ? item.right : item.left - width
		return (
			left >= 0 &&
			left + width <= root.clientWidth &&
			behind.every((box) => left + width <= box.left || left >= box.right)
		)
	})
}

/**
 * Renders a detached tip root with sanitized template and selector-addressed content.
 * @param document - Document that owns the rendered root.
 * @param options - Template, content, insertion mode, classes, and sanitizer.
 * @returns A fresh detached root, or undefined when sanitizing removes the template.
 * @example
 * renderTip(document, { template: '<div><span></span></div>', content: { span: 'Saved' } })
 */
export function renderTip(
	document: Document,
	options: BootstrapTipRenderOptions,
): HTMLElement | undefined {
	const wrapper = document.createElement('div')
	wrapper.innerHTML = new VeneerMarkupPolicy(document.defaultView ?? window).trust(
		sanitizeMarkup(options.template, options),
	)
	for (const [selector, content] of Object.entries(options.content)) {
		const slot = wrapper.querySelector(selector)
		if (slot) renderTipSlot(slot, content, options)
	}
	const root = wrapper.firstElementChild
	if (!isHTMLElement(root)) return undefined
	const classes = options.customClass ? options.customClass.split(' ') : []
	if (classes.length) root.classList.add(...classes)
	return root
}

/**
 * Renders one value into a tip's slot, or removes the slot for an empty value.
 * @param slot - Slot element inside the tip.
 * @param content - Text, HTML, or element to insert.
 * @param options - Insertion mode and sanitizer.
 * @example
 * renderTipSlot(document.createElement('div'), 'Saved')
 */
export function renderTipSlot(
	slot: Element,
	content: string | Element | null,
	options: Omit<BootstrapTipRenderOptions, 'template' | 'content' | 'customClass'> = {},
): void {
	if (!content) {
		slot.remove()
		return
	}
	if (isRealmElement(content)) {
		if (options.html) slot.replaceChildren(content)
		else slot.textContent = content.textContent
	} else if (options.html)
		slot.innerHTML = new VeneerMarkupPolicy(slot.ownerDocument.defaultView ?? window).trust(
			sanitizeMarkup(content, options),
		)
	else slot.textContent = content
}

/**
 * Clones the root of a document's named popover template, unsanitized.
 * @param document - Document that holds the template and owns the clone.
 * @param name - Value of the template's `data-vn-popover` attribute.
 * @returns A fresh detached root, or undefined when no template of the name holds one element.
 * @example
 * cloneTipTemplate(document, 'customs')
 */
export function cloneTipTemplate(document: Document, name: string): HTMLElement | undefined {
	const template = Array.from(
		document.querySelectorAll(`template[${ATTRIBUTE_NAMES.veneer.popover.template}]`),
	)
		.filter(isHTMLTemplateElement)
		.find((entry) => entry.getAttribute(ATTRIBUTE_NAMES.veneer.popover.template) === name)
	const root = template ? document.importNode(template.content, true).firstElementChild : undefined
	return isHTMLElement(root) ? root : undefined
}

/**
 * Resolves the name a tip gives a trigger that has none of its own.
 * @param element - Tip trigger.
 * @returns The trigger's trimmed `data-bs-title`, or undefined for a trigger with text, a label, or a labelled child, for a form field, and for a trigger with no such title.
 * @remarks A form field takes its name from its label, which a written name would hide.
 * @example
 * readTipLabel(document.body)
 */
export function readTipLabel(element: HTMLElement): string | undefined {
	if (
		element.textContent?.trim() ||
		element.getAttribute('aria-label') ||
		element.getAttribute('aria-labelledby') ||
		element.matches('input, select, textarea') ||
		element.querySelector('[aria-label]:not([aria-label=""]), img[alt]:not([alt=""])')
	)
		return undefined
	return element.getAttribute('data-bs-title')?.trim() || undefined
}

/**
 * Mirrors a requested tip placement for a right-to-left document.
 * @param placement - Requested side and alignment.
 * @param rtl - If true, mirrors the placement; if false, returns it as given.
 * @returns The physical placement: `left` and `right` trade places, and so do the edges a tip on the `top` or `bottom` aligns with.
 * @example
 * computeTipPlacement('bottom-start', true) // 'bottom-end'
 */
export function computeTipPlacement(placement: PopperPlacement, rtl: boolean): PopperPlacement {
	if (!rtl) return placement
	const mirrored = /^(?:left|right)/u.test(placement)
		? placement.replace(/left|right/u, (side) => (side === 'left' ? 'right' : 'left'))
		: placement.replace(/start|end/u, (edge) => (edge === 'start' ? 'end' : 'start'))
	return isPopperPlacement(mirrored) ? mirrored : placement
}

/**
 * Resolves a scalar against a default of the same primitive type.
 * @param value - Untrusted input leaf.
 * @param fallback - Default primitive.
 * @returns The input when its type matches, otherwise the default.
 * @example
 * resolveScalar('false', true) // true
 */
export function resolveScalar<T extends string | number | boolean>(
	value: unknown,
	fallback: T,
): T | (T extends boolean ? boolean : T extends number ? number : string)
export function resolveScalar(
	value: unknown,
	fallback: string | number | boolean,
): string | number | boolean {
	if (isBoolean(value) && isBoolean(fallback)) return value
	if (isNumber(value) && isNumber(fallback)) return value
	if (isString(value) && isString(fallback)) return value
	return fallback
}

/**
 * Escapes each ID of a selector, as Bootstrap's `parseSelector` does.
 * @param selector - Selector whose IDs can hold characters CSS reserves.
 * @returns The selector with every ID after a `#` escaped up to the next space, quotation mark, or `#`.
 * @example
 * escapeSelector('#123/target') // '#\\31 23\\/target'
 */
export function escapeSelector(selector: string): string {
	return selector.replace(/#([^\s"#']+)/gu, (_match, id: string) => `#${CSS.escape(id)}`)
}

/**
 * Resolves a Bootstrap selector input to an element in its document.
 * @param value - Selector or element.
 * @param root - Document to query. Default: document.
 * @returns The matching element, or undefined for absent and invalid selectors.
 * @example
 * resolveElement('body')
 */
export function resolveElement(value: unknown, root: Document = document): Element | undefined {
	if (isRealmElement(value)) return value
	if (!isString(value)) return undefined
	const match = attempt(() => root.querySelector(escapeSelector(value)))
	return match.success ? (match.value ?? undefined) : undefined
}

/**
 * Resolves carousel options over the markup record and Bootstrap's defaults.
 * @param input - Untrusted Bootstrap record.
 * @param options - Explicit typed options overriding markup.
 * @returns The options with every default filled, the interval in milliseconds, and the hooks preserved.
 * @example
 * resolveCarouselOptions({ ride: 'carousel' })
 */
export function resolveCarouselOptions(
	input: unknown,
	options: BootstrapCarouselOptions = {},
): BootstrapCarouselOptions &
	Required<Omit<BootstrapCarouselOptions, 'on'>> & { readonly interval: number } {
	const record = isInputRecord(input) ? input : {}
	const defaults = BOOTSTRAP_CAROUSEL_DEFAULTS
	const interval = options.interval ?? record.interval
	const { pause, ride } = record
	return {
		...options,
		interval: interval === false ? 0 : resolveScalar(interval, defaults.interval),
		keyboard: options.keyboard ?? resolveScalar(record.keyboard, defaults.keyboard),
		pause:
			options.pause ??
			(isBoolean(pause)
				? pause
				: isString(pause) && pause !== defaults.pause
					? false
					: defaults.pause),
		ride:
			options.ride ??
			(ride === 'carousel'
				? ride
				: isString(ride)
					? ride !== ''
					: resolveScalar(ride, defaults.ride)),
		touch: options.touch ?? resolveScalar(record.touch, defaults.touch),
		wrap: options.wrap ?? resolveScalar(record.wrap, defaults.wrap),
	}
}

/**
 * Resolves collapse options over the markup record and Bootstrap's defaults.
 * @param input - Untrusted Bootstrap record.
 * @param options - Explicit typed options overriding markup.
 * @param root - Document for parent resolution. Default: document.
 * @returns The options with every default filled, the parent as an element or null, and the hooks preserved.
 * @example
 * resolveCollapseOptions({ toggle: false })
 */
export function resolveCollapseOptions(
	input: unknown,
	options: BootstrapCollapseOptions = {},
	root: Document = document,
): BootstrapCollapseOptions &
	Required<Omit<BootstrapCollapseOptions, 'on'>> & { readonly parent: Element | null } {
	const record = isInputRecord(input) ? input : {}
	const defaults = BOOTSTRAP_COLLAPSE_DEFAULTS
	const parent = options.parent === undefined ? record.parent : options.parent
	return {
		...options,
		parent: resolveElement(parent, root) ?? defaults.parent,
		toggle:
			options.toggle ?? Boolean(record.toggle === undefined ? defaults.toggle : record.toggle),
		searchable: options.searchable ?? resolveScalar(record.searchable, defaults.searchable),
	}
}

/**
 * Resolves each modal option from its default, the markup record, and the typed options, the last winning.
 * @param input - Untrusted Bootstrap record.
 * @param options - Explicit typed leaves overriding markup.
 * @param root - Document containing fallback focus targets.
 * @returns Modal options with every leaf present.
 * @example
 * resolveModalOptions({ backdrop: 'static' })
 */
export function resolveModalOptions(
	input: unknown,
	options: BootstrapModalOptions = {},
	root: Document = document,
): BootstrapModalOptions {
	const record = isInputRecord(input) ? input : {}
	const defaults = BOOTSTRAP_MODAL_DEFAULTS
	const backdrop: unknown = options.backdrop ?? record.backdrop
	return {
		...options,
		backdrop:
			backdrop === 'static'
				? 'static'
				: isString(backdrop)
					? backdrop !== ''
					: resolveScalar(backdrop, defaults.backdrop),
		focus: resolveScalar(options.focus ?? record.focus, defaults.focus),
		keyboard: resolveScalar(options.keyboard ?? record.keyboard, defaults.keyboard),
		returnFocus: resolveFocusReturn(
			options.returnFocus ?? record.returnFocus ?? defaults.returnFocus,
			root,
		),
	}
}

/**
 * Resolves each offcanvas option from its default, the markup record, and the typed options, the last winning.
 * @param input - Untrusted Bootstrap record.
 * @param options - Explicit typed leaves overriding markup.
 * @param root - Document containing fallback focus targets.
 * @returns Offcanvas options with every leaf present.
 * @example
 * resolveOffcanvasOptions({ scroll: true })
 */
export function resolveOffcanvasOptions(
	input: unknown,
	options: BootstrapOffcanvasOptions = {},
	root: Document = document,
): BootstrapOffcanvasOptions {
	const record = isInputRecord(input) ? input : {}
	const defaults = BOOTSTRAP_OFFCANVAS_DEFAULTS
	const backdrop: unknown = options.backdrop ?? record.backdrop
	return {
		...options,
		backdrop:
			backdrop === 'static'
				? 'static'
				: isString(backdrop)
					? backdrop !== ''
					: resolveScalar(backdrop, defaults.backdrop),
		keyboard: resolveScalar(options.keyboard ?? record.keyboard, defaults.keyboard),
		scroll: resolveScalar(options.scroll ?? record.scroll, defaults.scroll),
		returnFocus: resolveFocusReturn(
			options.returnFocus ?? record.returnFocus ?? defaults.returnFocus,
			root,
		),
	}
}

/**
 * Resolves each toast option from its default, the markup record, and the typed options, the last winning.
 * @param input - Untrusted Bootstrap record.
 * @param options - Explicit typed leaves overriding markup.
 * @returns Toast options with every leaf present.
 * @example
 * resolveToastOptions({ autohide: false })
 */
export function resolveToastOptions(
	input: unknown,
	options: BootstrapToastOptions = {},
): BootstrapToastOptions {
	const record = isInputRecord(input) ? input : {}
	const defaults = BOOTSTRAP_TOAST_DEFAULTS
	return {
		...options,
		animation: resolveScalar(options.animation ?? record.animation, defaults.animation),
		autohide: resolveScalar(options.autohide ?? record.autohide, defaults.autohide),
		delay: resolveScalar(options.delay ?? record.delay, defaults.delay),
		overlay: resolveScalar(options.overlay ?? record.overlay, defaults.overlay),
	}
}

/** Describes a drag output or an accepted move in English.
 * @param move - Accepted position, count, total, and destination; absent for the output name.
 * @returns The output name or move sentence.
 * @example
 * describeDragMove() // 'Sort status'
 */
export function describeDragMove(move?: VeneerDragNotice): string {
	if (!move) return 'Sort status'
	const position =
		move.count === 1
			? `position ${move.position} of ${move.total}`
			: `${move.count} items, positions ${move.position}–${move.position + move.count - 1} of ${move.total}`
	return move.label ? `Moved to ${move.label}, ${position}` : `Moved to ${position}`
}

/** Describes a structural tree output or one verified branch move in English.
 * @param move - Branch label, destination parent label, position and count among direct siblings, and descendant count; absent for the output name.
 * @returns The output name or move sentence.
 * @example
 * describeTreeMove({ label: 'Archive', parent: 'Reference', position: 2, total: 2, descendants: 0 }) // 'Moved Archive into Reference, position 2 of 2'
 */
export function describeTreeMove(move?: VeneerTreeNotice): string {
	if (!move) return 'Move status'
	const place = move.parent ? `into ${move.parent}` : 'to the top level'
	const inside =
		move.descendants === 0
			? ''
			: `, with ${move.descendants} nested ${move.descendants === 1 ? 'item' : 'items'}`
	return `Moved ${move.label} ${place}, position ${move.position} of ${move.total}${inside}`
}

/** Describes the waiting toast count in English.
 * @param count - Toasts waiting for admission.
 * @returns Empty text for zero or the waiting count.
 * @example
 * describeToasterCount(2) // '2 more'
 */
export function describeToasterCount(count: number): string {
	return count ? `${count} more` : ''
}

/**
 * Resolves Bootstrap offset arrays and comma-separated integer strings.
 * @param value - Untrusted offset input.
 * @param fallback - Default `[skidding, distance]` pair in CSS pixels.
 * @returns A `[skidding, distance]` pair with non-finite parts set to zero; absent or refused input returns the default pair itself.
 * @example
 * resolveOffset('0,8', [0, 2]) // [0, 8]
 */
export function resolveOffset(
	value: unknown,
	fallback: readonly [number, number],
): readonly [number, number] {
	if (!isString(value) && !isArray(value)) return fallback
	const [skid, distance]: readonly unknown[] = isString(value)
		? value.split(',').map((part) => Number.parseInt(part, 10))
		: value
	return [
		isNumber(skid) && Number.isFinite(skid) ? skid : 0,
		isNumber(distance) && Number.isFinite(distance) ? distance : 0,
	]
}

/**
 * Copies JSON-shaped Popper leaves without functions, accessors, or cyclic descendants.
 * @param value - Untrusted configuration leaf.
 * @param ancestors - Ancestors used to refuse cycles. Default: empty.
 * @returns An owned serializable value, or undefined for a refused leaf.
 * @example
 * parseSerializable({ offset: [0, 8] })
 */
export function parseSerializable(value: unknown, ancestors: readonly unknown[] = []): unknown {
	if (value === null || isString(value) || isBoolean(value)) return value
	if (isNumber(value)) return Number.isFinite(value) ? value : undefined
	if (ancestors.length >= 32 || ancestors.includes(value)) return undefined
	try {
		if (isArray(value)) {
			const entries = value.map((entry: unknown) => parseSerializable(entry, [...ancestors, value]))
			return entries.includes(undefined) ? undefined : entries
		}
		if (!isInputRecord(value)) return undefined
		return Object.fromEntries(
			Object.entries(value)
				.map(([key, entry]) => [key, parseSerializable(entry, [...ancestors, value])])
				.filter(([, entry]) => entry !== undefined),
		)
	} catch {
		return undefined
	}
}

/**
 * Resolves dropdown options over Bootstrap's defaults and the markup record.
 * @param input - Untrusted Bootstrap record.
 * @param options - Explicit options overriding markup.
 * @param root - Document for the focus fallbacks. Default: document.
 * @returns Every option with a value; a markup offset is a pair, and a refused markup value reads as the default.
 * @example
 * resolveDropdownOptions({ autoClose: 'outside' }).autoClose // 'outside'
 */
export function resolveDropdownOptions(
	input: unknown,
	options: BootstrapDropdownOptions = {},
	root: Document = document,
): Required<Omit<BootstrapDropdownOptions, 'on' | 'offset'>> &
	Pick<BootstrapDropdownOptions, 'on'> & {
		readonly offset: readonly [number, number] | BootstrapOffsetHandler
	} {
	const record = isInputRecord(input) ? input : {}
	const defaults = BOOTSTRAP_DROPDOWN_DEFAULTS
	const close = options.autoClose ?? record.autoClose
	const reference = options.reference ?? record.reference
	return {
		...options,
		autoClose:
			close === false || close === 'inside' || close === 'outside' ? close : defaults.autoClose,
		boundary: options.boundary ?? resolveScalar(record.boundary, defaults.boundary),
		display: (options.display ?? record.display) === 'static' ? 'static' : defaults.display,
		offset:
			typeof options.offset === 'function'
				? options.offset
				: resolveOffset(options.offset ?? record.offset, defaults.offset),
		popperConfig:
			options.popperConfig === undefined
				? (parsePopper(record.popperConfig) ?? defaults.popperConfig)
				: options.popperConfig,
		reference: reference === 'parent' || isRealmElement(reference) ? reference : defaults.reference,
		returnFocus: resolveFocusReturn(options.returnFocus ?? record.returnFocus, root),
	}
}

/**
 * Resolves scrollspy options over the markup record and Bootstrap's defaults.
 * @param input - Untrusted Bootstrap record.
 * @param options - Explicit typed options overriding markup.
 * @param root - Document for navigation resolution. Default: document.
 * @returns The options with every default filled, the target as an element, a truthy offset merged into the root margin, the threshold as a list, and the hooks preserved.
 * @example
 * resolveScrollspyOptions({ smoothScroll: true })
 */
export function resolveScrollspyOptions(
	input: unknown,
	options: BootstrapScrollspyOptions = {},
	root: Document = document,
): BootstrapScrollspyOptions &
	Required<Omit<BootstrapScrollspyOptions, 'on'>> & {
		readonly target: Element
		readonly threshold: readonly number[]
	} {
	const record = isInputRecord(input) ? input : {}
	const defaults = BOOTSTRAP_SCROLLSPY_DEFAULTS
	const offset = options.offset === undefined ? record.offset : options.offset
	const target = options.target === undefined ? record.target : options.target
	const threshold = options.threshold ?? record.threshold
	const ratios: unknown = isString(threshold)
		? threshold.split(',').map((part) => Number.parseFloat(part))
		: threshold
	return {
		...options,
		offset: isNumber(offset) ? offset : defaults.offset,
		rootMargin:
			isNumber(offset) && offset
				? `${offset}px 0px -30%`
				: (options.rootMargin ?? resolveScalar(record.rootMargin, defaults.rootMargin)),
		smoothScroll: options.smoothScroll ?? resolveScalar(record.smoothScroll, defaults.smoothScroll),
		target: resolveElement(target, root) ?? root.body,
		threshold:
			isArray(ratios) &&
			ratios.every((ratio): ratio is number => isNumber(ratio) && Number.isFinite(ratio))
				? ratios
				: defaults.threshold,
		edges: options.edges ?? resolveScalar(record.edges, defaults.edges),
	}
}

/**
 * Resolves the options of a tooltip or a popover over Bootstrap's defaults and the markup record.
 * @param input - Untrusted Bootstrap record, which sets no sanitizer option.
 * @param options - Explicit options overriding markup.
 * @param name - Plugin whose defaults apply; a tooltip ignores the options a popover adds.
 * @param root - Document for the container and the focus fallbacks. Default: document.
 * @returns Every option with a value: a number as text, the container as an element, and the delay as a pair; a refused markup value reads as the default.
 * @example
 * resolveTipOptions({ title: 'Saved' }, {}, 'tooltip').title // 'Saved'
 */
export function resolveTipOptions(
	input: unknown,
	options: BootstrapPopoverOptions,
	name: 'tooltip' | 'popover',
	root: Document = document,
): Required<
	Omit<BootstrapPopoverOptions, 'on' | 'container' | 'content' | 'delay' | 'offset' | 'title'>
> &
	Pick<BootstrapPopoverOptions, 'on'> & {
		readonly container: Element
		readonly content: string | Element | BootstrapTipContentHandler | null
		readonly delay: Required<BootstrapTipDelayOptions>
		readonly offset: readonly [number, number] | BootstrapOffsetHandler
		readonly title: string | Element | BootstrapTipContentHandler
	} {
	const record = isInputRecord(input) ? input : {}
	const popover = name === 'popover'
	const defaults = popover ? BOOTSTRAP_POPOVER_DEFAULTS : BOOTSTRAP_TOOLTIP_DEFAULTS
	const title =
		options.title ??
		(isNumber(record.title) ? record.title : resolveScalar(record.title, defaults.title))
	const content =
		options.content === undefined
			? isNumber(record.content)
				? record.content
				: resolveScalar(record.content, BOOTSTRAP_POPOVER_DEFAULTS.content)
			: options.content
	const container = options.container ?? record.container
	const delay = options.delay ?? record.delay
	const waits = isInputRecord(delay) ? delay : { show: delay, hide: delay }
	const role = options.role ?? record.role
	return {
		...options,
		allowList: options.allowList ?? defaults.allowList,
		animation: options.animation ?? resolveScalar(record.animation, defaults.animation),
		autoClose:
			(options.autoClose ?? record.autoClose) === 'outside' ? 'outside' : defaults.autoClose,
		boundary: options.boundary ?? resolveScalar(record.boundary, defaults.boundary),
		container: isRealmElement(container)
			? container
			: (resolveElement(container, root) ?? root.body),
		content: isNumber(content) ? String(content) : content,
		customClass: options.customClass ?? resolveScalar(record.customClass, defaults.customClass),
		delay: {
			show: resolveScalar(waits.show, defaults.delay),
			hide: resolveScalar(waits.hide, defaults.delay),
		},
		fallbackPlacements:
			options.fallbackPlacements ??
			(isArray(record.fallbackPlacements) && record.fallbackPlacements.every(isPopperPlacement)
				? record.fallbackPlacements
				: defaults.fallbackPlacements),
		html: options.html ?? resolveScalar(record.html, defaults.html),
		offset:
			typeof options.offset === 'function'
				? options.offset
				: resolveOffset(options.offset ?? record.offset, defaults.offset),
		padding:
			[options.padding, record.padding]
				.filter(isNumber)
				.find((value) => Number.isFinite(value) && value >= 0) ?? defaults.padding,
		persistent: options.persistent ?? resolveScalar(record.persistent, defaults.persistent),
		placement:
			options.placement ??
			(isPopperPlacement(record.placement) ? record.placement : defaults.placement),
		popperConfig:
			options.popperConfig === undefined
				? (parsePopper(record.popperConfig) ?? defaults.popperConfig)
				: options.popperConfig,
		returnFocus: popover && resolveFocusReturn(options.returnFocus ?? record.returnFocus, root),
		role: popover && role === 'dialog' ? 'dialog' : BOOTSTRAP_POPOVER_DEFAULTS.role,
		sanitize: options.sanitize ?? defaults.sanitize,
		sanitizeFn: options.sanitizeFn ?? defaults.sanitizeFn,
		selector: options.selector ?? (isString(record.selector) ? record.selector : defaults.selector),
		template: options.template ?? resolveScalar(record.template, defaults.template),
		title: isNumber(title) ? String(title) : title,
		trigger: options.trigger ?? resolveScalar(record.trigger, defaults.trigger),
	}
}

/**
 * Selects the options a delegating tooltip or popover hands to the tip of one descendant.
 * @param options - Resolved options of the delegating component.
 * @param defaults - Defaults of its plugin.
 * @returns The options that differ from the defaults, with no selector, a manual trigger, and no hooks; the descendant's markup sets the others.
 * @example
 * resolveTipDelegate(resolveTipOptions({}, { html: true }, 'tooltip'), BOOTSTRAP_TOOLTIP_DEFAULTS).html // true
 */
export function resolveTipDelegate(
	options: ReturnType<typeof resolveTipOptions>,
	defaults: typeof BOOTSTRAP_TOOLTIP_DEFAULTS | typeof BOOTSTRAP_POPOVER_DEFAULTS,
): BootstrapPopoverOptions {
	const popover = BOOTSTRAP_POPOVER_DEFAULTS
	return {
		container: options.container,
		delay: options.delay,
		selector: false,
		trigger: 'manual',
		...(options.allowList === defaults.allowList ? {} : { allowList: options.allowList }),
		...(options.animation === defaults.animation ? {} : { animation: options.animation }),
		...(options.autoClose === defaults.autoClose ? {} : { autoClose: options.autoClose }),
		...(options.boundary === defaults.boundary ? {} : { boundary: options.boundary }),
		...(options.content === popover.content ? {} : { content: options.content }),
		...(options.customClass === defaults.customClass ? {} : { customClass: options.customClass }),
		...(options.fallbackPlacements === defaults.fallbackPlacements
			? {}
			: { fallbackPlacements: options.fallbackPlacements }),
		...(options.html === defaults.html ? {} : { html: options.html }),
		...(options.offset === defaults.offset ? {} : { offset: options.offset }),
		...(options.padding === defaults.padding ? {} : { padding: options.padding }),
		...(options.persistent === defaults.persistent ? {} : { persistent: options.persistent }),
		...(options.placement === defaults.placement ? {} : { placement: options.placement }),
		...(options.popperConfig === defaults.popperConfig
			? {}
			: { popperConfig: options.popperConfig }),
		...(options.returnFocus === popover.returnFocus ? {} : { returnFocus: options.returnFocus }),
		...(options.role === popover.role ? {} : { role: options.role }),
		...(options.sanitize === defaults.sanitize ? {} : { sanitize: options.sanitize }),
		...(options.sanitizeFn === defaults.sanitizeFn ? {} : { sanitizeFn: options.sanitizeFn }),
		...(options.template === defaults.template ? {} : { template: options.template }),
		...(options.title === defaults.title ? {} : { title: options.title }),
	}
}

/**
 * Resolves Bootstrap target and href selectors, escaping IDs in comma-separated selectors.
 * @param element - Trigger whose attributes select targets.
 * @returns Matching elements in document order; an invalid or unmatched selector returns an empty list.
 * @example
 * collectTargets(document.querySelector('a') ?? document.body)
 */
export function collectTargets(element: Element): readonly HTMLElement[] {
	try {
		const selector = resolveSelector(element)
		return selector
			? Array.from(element.ownerDocument.querySelectorAll(selector)).filter(isHTMLElement)
			: []
	} catch {
		return []
	}
}

/**
 * Resolves a Bootstrap target selector from trigger attributes, escaping each selector's IDs.
 * @param element - Trigger whose target or href selects component hosts.
 * @returns The selector, or undefined without one; invalid selector syntax remains readable by the caller's query.
 * @example
 * const selector = resolveSelector(trigger)
 * const target = selector ? trigger.ownerDocument.querySelector(selector) : undefined
 */
export function resolveSelector(element: Element): string | undefined {
	const target = element.getAttribute('data-bs-target')
	const href = target && target !== '#' ? undefined : element.getAttribute('href')
	if ((!target || target === '#') && (!href || (!href.includes('#') && !href.startsWith('.'))))
		return undefined
	const fragment = href?.includes('#') && !href.startsWith('#') ? `#${href.split('#')[1]}` : href
	const selector =
		target && target !== '#' ? target : fragment && fragment !== '#' ? fragment.trim() : undefined
	return selector
		? selector
				.split(',')
				.map((part) => escapeSelector(part))
				.join(',')
		: undefined
}

/**
 * Selects the next or previous member with Bootstrap's absent-member and wrapping rules.
 * @typeParam T - Member type.
 * @param list - Ordered candidates.
 * @param current - Active candidate, possibly absent from the list.
 * @param forward - If true, advances; if false, retreats.
 * @param cycle - If true, wraps at an end; if false, stops at that end.
 * @returns The selected member, or undefined for an empty list.
 * @example
 * findNeighbor([1, 2], 2, true, true) // 1
 */
export function findNeighbor<T>(
	list: readonly T[],
	current: T,
	forward: boolean,
	cycle: boolean,
): T | undefined {
	const currentIndex = list.indexOf(current)
	if (currentIndex === -1) return !forward && cycle ? list.at(-1) : list[0]
	const next = currentIndex + (forward ? 1 : -1)
	const index = cycle ? (next + list.length) % list.length : next
	return list[Math.max(0, Math.min(index, list.length - 1))]
}

/**
 * Finds Bootstrap focusable descendants that are visible and enabled.
 * @param element - Container to search.
 * @returns Descendants in document order, excluding negative tabindex values.
 * @example
 * collectFocusable(document.body)
 */
export function collectFocusable(element: HTMLElement): readonly HTMLElement[] {
	const selector = [
		'a',
		'button',
		'input',
		'textarea',
		'select',
		'details',
		'[tabindex]',
		'[contenteditable="true"]',
	]
		.map((part) => `${part}:not([tabindex^="-"])`)
		.join(',')
	return Array.from(element.querySelectorAll(selector))
		.filter(isHTMLElement)
		.filter(matchesVisibleElement)
		.filter((candidate) => !matchesDisabledElement(candidate))
}

/**
 * Finds the first visible, enabled, non-inert descendant that Tab reaches.
 * @param element - Container to search.
 * @returns The first descendant in document order with a non-negative `tabIndex`, or undefined where none stands.
 * @example
 * findTabStop(document.body)
 */
export function findTabStop(element: HTMLElement): HTMLElement | undefined {
	return collectFocusable(element).find(
		(candidate) =>
			candidate.tabIndex >= 0 &&
			!candidate.matches(':disabled, a:not([href]):not([tabindex]), details:not([tabindex])') &&
			candidate.closest('[inert]') === null,
	)
}

/**
 * Schedules a callback on the next task when a form's `reset` event takes effect, either natively or through a live `VeneerForm` render during that event.
 * @param form - Form whose reset event is in dispatch.
 * @param event - Reset event in dispatch on `form`.
 * @param signal - Lifetime signal whose abort cancels the scheduled callback and removes the temporary render listener.
 * @param callback - Action run on the next task when the reset took effect.
 * @param prevented - Optional action run on the next task when the reset was prevented without a live `VeneerForm` render.
 * @example
 * const form = document.createElement('form')
 * scheduleFormReset(form, new Event('reset'), new AbortController().signal, () => undefined)
 */
export function scheduleFormReset(
	form: HTMLFormElement,
	event: Event,
	signal: AbortSignal,
	callback: () => void,
	prevented?: () => void,
): void {
	if (signal.aborted) return
	const bound = new AbortController()
	const wait = new AbortController()
	form.addEventListener(
		VENEER_FORM_EVENTS.render,
		() => {
			if (event.eventPhase !== event.NONE) bound.abort()
		},
		{ signal: AbortSignal.any([signal, bound.signal]) },
	)
	const realm = form.ownerDocument.defaultView ?? window
	const timer = realm.setTimeout(() => {
		wait.abort()
		const rendered = bound.signal.aborted
		bound.abort()
		if (signal.aborted) return
		if (!event.defaultPrevented || rendered) callback()
		else prevented?.()
	}, 0)
	signal.addEventListener('abort', () => realm.clearTimeout(timer), {
		once: true,
		signal: wait.signal,
	})
}

/** Resolves the opt-in focus policy, its target function, its fallback targets, and its scroll option.
 * @param input - Boolean, or an object with an optional target function, an ordered list of selectors, elements, or functions, and an optional `preventScroll` flag.
 * @param root - Document containing fallback targets.
 * @returns Disabled policy or resolved target, fallback targets, and scroll option.
 * @example
 * resolveFocusReturn(true, document)
 */
export function resolveFocusReturn(input: unknown, root: Document): boolean | FocusReturnOptions {
	if (isBoolean(input)) return input
	if (!isInputRecord(input)) return false
	return {
		...(isComponentHandler<FocusReturnHandler>(input.target) ? { target: input.target } : {}),
		fallback: isArray(input.fallback)
			? input.fallback
					.map((target) =>
						isComponentHandler<FocusReturnHandler>(target) ? target : resolveElement(target, root),
					)
					.filter(
						(target): target is HTMLElement | FocusReturnHandler =>
							isHTMLElement(target) || isComponentHandler<FocusReturnHandler>(target),
					)
			: [],
		...(isBoolean(input.preventScroll) ? { preventScroll: input.preventScroll } : {}),
	}
}

/** Finds the related trigger outside an overlay, or the focused element outside it.
 * @param element - Surface about to open.
 * @param related - Explicit opener preferred over the focused element when outside the surface.
 * @returns The opener when an HTML element is available.
 * @example
 * findOpener(document.body)
 */
export function findOpener(element: HTMLElement, related?: Element): HTMLElement | undefined {
	if (isHTMLElement(related) && !element.contains(related)) return related
	const focused = element.ownerDocument.activeElement
	return isHTMLElement(focused) &&
		focused !== element.ownerDocument.body &&
		!element.contains(focused)
		? focused
		: undefined
}

/** Returns abandoned focus to a target, an available opener, or an ordered fallback.
 * @param element - Closed surface whose focus may be returned.
 * @param opener - Previously focused trigger.
 * @param options - Optional target function tried before the opener, fallback elements, selectors, or functions tried after the opener, and optional `preventScroll`.
 * @example
 * returnFocus(document.body, document.querySelector('button') ?? undefined)
 */
export function returnFocus(
	element: HTMLElement,
	opener?: HTMLElement,
	options: FocusReturnOptions = {},
): void {
	const root = element.ownerDocument
	const focused = root.activeElement
	if (focused !== null && focused !== root.body && !element.contains(focused)) return
	const focusOptions: FocusOptions = { preventScroll: options.preventScroll === true }
	const candidates = [
		...(isComponentHandler<FocusReturnHandler>(options.target) ? [options.target] : []),
		opener,
		...(options.fallback ?? []),
	]
	for (const value of candidates) {
		const outcome = isComponentHandler<FocusReturnHandler>(value) ? attempt(value) : undefined
		if (outcome && !outcome.success) {
			;(root.defaultView ?? window).reportError(outcome.error)
			continue
		}
		const target = outcome ? outcome.value : resolveElement(value, root)
		if (
			!isHTMLElement(target) ||
			!target.isConnected ||
			target.ownerDocument !== root ||
			element.contains(target) ||
			!matchesVisibleElement(target) ||
			matchesDisabledElement(target) ||
			target.matches(':disabled') ||
			target.closest('[inert]')
		)
			continue
		target.focus(focusOptions)
		if (root.activeElement === target) return
	}
}

/**
 * Dispatches a Bootstrap event whose own properties carry its data, as Bootstrap's `EventHandler.trigger` does.
 * @param element - Event host.
 * @param name - Wire name.
 * @param properties - Properties written on the event. Default: none.
 * @returns The bubbling, cancelable event after its dispatch.
 * @example
 * emitBootstrapEvent(document.body, 'show.bs.modal', { relatedTarget: document.body })
 */
export function emitBootstrapEvent(
	element: Element,
	name: string,
	properties: Readonly<Record<string, unknown>> = {},
): Event {
	const realm = element.ownerDocument.defaultView ?? window
	const event = new realm.Event(name, { bubbles: true, cancelable: true })
	for (const [property, value] of Object.entries(properties)) {
		try {
			if (!Reflect.set(event, property, value)) throw new TypeError('Readonly event property')
		} catch {
			Object.defineProperty(event, property, { configurable: true, get: () => value })
		}
	}
	element.dispatchEvent(event)
	return event
}

/**
 * Toggles an overlay from its Element trigger, hides another open overlay, and restores focus to a visible HTML trigger after close.
 * @param component - Modal or offcanvas the trigger targets.
 * @param trigger - Control the data API routed.
 * @param names - The plugin's wire names; show and hidden are read.
 * @param previous - Open overlay of the same plugin to hide first, when one exists.
 * @param deferred - If `true`, arms the focus restoration only after a show event nobody prevented, as Bootstrap's modal does; if `false`, arms it at once, as Bootstrap's offcanvas does.
 * @example
 * toggleOverlay(modal, trigger, BOOTSTRAP_MODAL_EVENTS, undefined, true)
 */
export function toggleOverlay(
	component: BootstrapModalInterface | BootstrapOffcanvasInterface,
	trigger: Element,
	names: { readonly show: string; readonly hidden: string },
	previous: BootstrapModalInterface | BootstrapOffcanvasInterface | undefined,
	deferred: boolean,
): void {
	if (deferred)
		component.element.addEventListener(
			names.show,
			(event) => {
				if (!event.defaultPrevented) bindFocusReturn(component, names.hidden, trigger)
			},
			{ once: true, signal: component.signal },
		)
	else bindFocusReturn(component, names.hidden, trigger)
	previous?.hide()
	component.toggle(trigger)
}

/**
 * Focuses a visible HTML trigger after a live component's next named completion; the disposal of the component removes the listener.
 * @param component - Overlay whose host emits the completion.
 * @param name - Wire name of the completion event.
 * @param trigger - Control that regains focus.
 * @example
 * bindFocusReturn(modal, 'hidden.bs.modal', opener)
 */
export function bindFocusReturn(
	component: BootstrapModalInterface | BootstrapOffcanvasInterface,
	name: string,
	trigger: Element,
): void {
	if (component.returnsFocus()) return
	component.element.addEventListener(
		name,
		() => {
			if (isHTMLElement(trigger) && matchesVisibleElement(trigger)) trigger.focus()
		},
		{ once: true, signal: component.signal },
	)
}

/**
 * Binds known hook keys to wire events with one idempotent teardown.
 * @param element - Event host.
 * @param map - Hook-to-wire-name map.
 * @param hooks - Typed component hook object, whose hooks are each read one time.
 * @param refuse - Builds the error of a value that is no record, a key that the map lacks, or a hook that is neither a function nor `undefined`. Default: none, so such a value, key, or hook binds nothing.
 * @returns A function that removes all bindings made by this call.
 * @throws Thrown for each value that `refuse` builds an error for, after the bindings of this call are removed.
 * @example
 * bindEventMap(document.body, { show: 'show.bs.modal' }, { show: (event: Event) => event.preventDefault() })
 */
export function bindEventMap<TMap>(
	element: Element,
	map: Readonly<Record<keyof TMap, string>>,
	hooks: ComponentHooks<TMap> | undefined,
	refuse?: (fault: OptionFault) => Error,
): () => void {
	const controller = new AbortController()
	try {
		if (refuse !== undefined && hooks !== undefined) {
			if (!isRecord(hooks)) throw refuse({ reason: 'record', path: ['on'], received: hooks })
			const stray = Reflect.ownKeys(hooks).find((key) => !Object.hasOwn(map, key))
			if (stray !== undefined) {
				const key = String(stray)
				throw refuse({ reason: 'unknown', path: ['on', key], key, known: Object.keys(map) })
			}
		}
		if (hooks) {
			for (const [key, hook] of Object.entries(hooks)) {
				const name = Object.hasOwn(map, key) ? Reflect.get(map, key) : undefined
				if (refuse !== undefined && hook !== undefined && !isFunction(hook))
					throw refuse({
						reason: 'invalid',
						path: ['on', key],
						key,
						limit: 'a function',
						received: hook,
					})
				if (isString(name) && isFunction(hook))
					element.addEventListener(
						name,
						(event) => {
							Reflect.apply(hook, undefined, [event])
						},
						{ signal: controller.signal },
					)
			}
		}
	} catch (error) {
		controller.abort()
		throw error
	}
	return () => controller.abort()
}

/**
 * Binds an engine's hooks and returns a listbox query callback that dispatches the `query` wire event and forwards a returned promise.
 * @param element - Event host.
 * @param map - Hook-to-wire-name map containing `query`.
 * @param hooks - Typed component hook object, whose hooks are each read one time.
 * @param refuse - Builds the error of a non-record or hook value that {@link bindEventMap} refuses.
 * @returns An idempotent teardown function and the `query` callback for `VeneerListbox`.
 * @throws Thrown for each value that `refuse` builds an error for.
 * @example
 * bindListboxQuery(document.body, VENEER_TAGGER_EVENTS, undefined)
 */
export function bindListboxQuery<TMap extends { readonly query: CustomEvent<VeneerListboxQuery> }>(
	element: HTMLElement,
	map: Readonly<Record<keyof TMap, string>>,
	hooks: ComponentHooks<TMap> | undefined,
	refuse?: (fault: OptionFault) => Error,
): Readonly<{
	unbind: () => void
	query: NonNullable<VeneerListboxOptions['query']>
}> {
	const read: ComponentHooks<TMap> | undefined = isRecord(hooks) ? { ...hooks } : hooks
	const ask = isRecord(read) ? read.query : undefined
	const answers = new WeakMap<Event, unknown>()
	// The event map drops what a hook returns, so the `query` hook takes a binding of its own.
	const unbind = bindEventMap<TMap>(
		element,
		map,
		isRecord(read) && isFunction(ask) ? { ...read, query: undefined } : read,
		refuse,
	)
	const controller = new AbortController()
	if (isFunction(ask))
		element.addEventListener(
			map.query,
			(event) => {
				answers.set(event, Reflect.apply(ask, undefined, [event]))
			},
			{ signal: controller.signal },
		)
	return Object.freeze({
		unbind: () => {
			unbind()
			controller.abort()
		},
		query: (query) => {
			const event = emitVeneerEvent(element, map.query, query, false)
			const answer = answers.get(event)
			return isPromiseLike(answer) ? Promise.resolve(answer).then(() => undefined) : undefined
		},
	})
}

/**
 * Reads the width the scrollbar of a document takes, as Bootstrap measures it.
 * @param root - Document whose window and root element are measured.
 * @returns The difference in pixels between the window and the root element; 0 for a document without a window.
 * @example
 * readScrollbar(document)
 */
export function readScrollbar(root: Document): number {
	const { clientWidth } = root.documentElement
	return Math.abs((root.defaultView?.innerWidth ?? clientWidth) - clientWidth)
}

/**
 * Flushes layout at the point Bootstrap separates its transition writes.
 * @param element - Element whose box must be resolved.
 * @returns The measured offset height.
 * @example
 * reflow(document.body)
 */
export function reflow(element: HTMLElement): number {
	return element.offsetHeight
}

/**
 * Waits for an element's own CSS transitions, bounded by the first computed duration and delay plus 5 ms.
 * @param element - Element immediately after the transition write.
 * @param animated - If true, observes CSS transitions and, with none running, still waits the computed duration and delay plus 5 ms, as Bootstrap's emulated completion does; if false, resolves immediately.
 * @param signal - Aborting before or during the wait resolves immediately and never rejects.
 * @returns Completion without synthetic transitionend events. The caller must read signal.aborted after awaiting and write nothing when it is true.
 * @example
 * await awaitTransition(document.body, true, new AbortController().signal)
 */
export function awaitTransition(
	element: HTMLElement,
	animated: boolean,
	signal: AbortSignal,
): Promise<void> {
	if (!animated || signal.aborted) return Promise.resolve()
	const transitions = element
		.getAnimations()
		.filter(
			(animation) =>
				isRealmCSSTransition(animation) &&
				isRealmKeyframeEffect(animation.effect) &&
				animation.effect.target === element &&
				!animation.effect.pseudoElement,
		)
	const style = getComputedStyle(element)
	// A host outside the rendered tree computes empty values, which Bootstrap reads as 0 s.
	const duration =
		((Number.parseFloat(style.transitionDuration) || 0) +
			(Number.parseFloat(style.transitionDelay) || 0)) *
			1000 +
		5
	const cleanup = new AbortController()
	return new Promise<void>((resolve) => {
		signal.addEventListener('abort', () => resolve(), { once: true, signal: cleanup.signal })
		// With nothing running, the padded timer alone completes, so the input that started the change finishes its default actions first.
		const timer = window.setTimeout(resolve, Math.max(0, duration))
		cleanup.signal.addEventListener('abort', () => window.clearTimeout(timer), { once: true })
		if (transitions.length > 0) {
			// Native event order matches Bootstrap; finished promises can settle in a different sibling order.
			element.addEventListener(
				'transitionend',
				(event) => {
					if (event.target === element) resolve()
				},
				{ signal: cleanup.signal },
			)
			for (const animation of transitions) void animation.finished.catch(() => resolve())
		}
	}).finally(() => cleanup.abort())
}

/**
 * Sanitizes HTML with Bootstrap's tag, attribute, and URI rules or the explicit typed replacement.
 * @param html - Markup to sanitize.
 * @param options - Sanitizing flag, allowlist, and optional function replacing the built-in walk.
 * @returns Markup safe under the selected policy; the function's result is returned unchanged.
 * @example
 * sanitizeMarkup('<b onclick="bad()">Text</b>') // '<b>Text</b>'
 */
export function sanitizeMarkup(html: string, options: BootstrapTipSanitizeOptions = {}): string {
	const { sanitize = true, allowList = HTML_ALLOWLIST, sanitizeFn } = options
	if (!html.length || !sanitize) return html
	if (sanitizeFn) return sanitizeFn(html)
	// The parser is a markup sink too, though its document runs nothing.
	const parsed = new DOMParser().parseFromString(
		new VeneerMarkupPolicy(window).trust(html),
		'text/html',
	)
	for (const element of parsed.body.querySelectorAll('*')) {
		const tag = element.nodeName.toLowerCase()
		if (!Object.hasOwn(allowList, tag)) {
			element.remove()
			continue
		}
		const allowed = [...(allowList['*'] ?? []), ...(allowList[tag] ?? [])]
		for (const attribute of Array.from(element.attributes)) {
			const name = attribute.nodeName.toLowerCase()
			const keep = allowed.includes(name)
				? !HTML_URI_ATTRIBUTES.includes(name) || HTML_URI_PATTERN.test(attribute.nodeValue ?? '')
				: allowed.some((rule) => rule instanceof RegExp && rule.test(name))
			if (!keep) element.removeAttribute(attribute.nodeName)
		}
	}
	return parsed.body.innerHTML
}

/**
 * Converts a physical Popper placement into logical anchor area keywords.
 * @param placement - Resolved physical side and alignment.
 * @param rtl - If true, reverses the horizontal logical axis; if false, keeps it.
 * @returns The position-area declaration; auto starts on the bottom side.
 * @example
 * computePlacementArea('bottom-start', false) // 'block-end span-inline-end'
 */
export function computePlacementArea(placement: PopperPlacement, rtl: boolean): string {
	const [side, alignment] = placement.split('-')
	const vertical = side !== 'left' && side !== 'right'
	const area = vertical
		? side === 'top'
			? 'block-start'
			: 'block-end'
		: (side === 'left') !== rtl
			? 'inline-start'
			: 'inline-end'
	if (!alignment) return area
	const end = (alignment === 'start') !== (vertical && rtl)
	return `${area} span-${vertical ? 'inline' : 'block'}-${end ? 'end' : 'start'}`
}

/**
 * Converts a resolved anchor area back to a physical Popper placement.
 * @param element - Anchored element whose style forces layout.
 * @returns The resolved physical placement, or undefined when no area is applied.
 * @example
 * readPlacement(document.body)
 */
export function readPlacement(element: HTMLElement): PopperPlacement | undefined {
	const style = getComputedStyle(element)
	const tokens = style
		.getPropertyValue('position-area')
		.split(' ')
		.map((token, index) => {
			const axis = index === 0 ? 'block' : 'inline'
			if (token === 'start' || token === 'end') return `${axis}-${token}`
			if (token === 'span-start' || token === 'span-end') return `span-${axis}-${token.slice(5)}`
			return token
		})
	const rtl = style.direction === 'rtl'
	const side: PopperSide | undefined =
		tokens.includes('block-start') || tokens.includes('top')
			? 'top'
			: tokens.includes('block-end') || tokens.includes('bottom')
				? 'bottom'
				: tokens.includes('inline-start')
					? rtl
						? 'right'
						: 'left'
					: tokens.includes('inline-end')
						? rtl
							? 'left'
							: 'right'
						: tokens.includes('left')
							? 'left'
							: tokens.includes('right')
								? 'right'
								: undefined
	if (!side) return undefined
	const vertical = side === 'top' || side === 'bottom'
	const axis = vertical ? 'inline' : 'block'
	const span = tokens.find((token) => token.startsWith(`span-${axis}-`))
	if (!span) return side
	const start = span.endsWith('end') !== (vertical && rtl)
	return `${side}-${start ? 'start' : 'end'}`
}

/**
 * Builds keyword flips for same-axis fallbacks and named rules for the fallbacks a flip cannot express.
 * @param placement - Requested physical placement.
 * @param fallback - Ordered fallback placements.
 * @param offset - Computes the `[skidding, distance]` pair of a placement; a pair of its own gives a fallback a named rule.
 * @param rtl - If true, reverses the inline axis; if false, keeps it.
 * @param name - Unique CSS identifier prefix for the lifetime.
 * @returns The fallback declaration and rules needed to avoid flip-start dimension swapping.
 * @example
 * buildPlacementFallback('bottom', ['top'], () => [0, 6], false, '--tip')
 */
export function buildPlacementFallback(
	placement: PopperPlacement,
	fallback: readonly PopperPlacement[],
	offset: (placement: PopperPlacement) => readonly [number, number],
	rtl: boolean,
	name: string,
): BootstrapPlacementFallback {
	const [side, alignment] = placement.split('-')
	const vertical = side === 'top' || side === 'bottom'
	const base = offset(placement)
	const values: string[] = []
	const rules: string[] = []
	for (const [index, candidate] of fallback.entries()) {
		if (candidate === placement || candidate === 'auto') continue
		const [next, variation] = candidate.split('-')
		const aligned = Boolean(alignment) === Boolean(variation)
		const pair = offset(candidate)
		if (
			vertical === (next === 'top' || next === 'bottom') &&
			aligned &&
			pair.every((part, axis) => part === base[axis])
		) {
			const flips: string[] = []
			if (side !== next) flips.push(vertical ? 'flip-block' : 'flip-inline')
			if (alignment !== variation) flips.push(vertical ? 'flip-inline' : 'flip-block')
			if (flips.length) values.push(flips.join(' '))
		} else {
			const identifier = `${name}-${index}`
			values.push(identifier)
			const margin = computePlacementMargin(candidate, pair)
			rules.push(
				`@position-try ${identifier} { position-area: ${computePlacementArea(candidate, rtl)}; margin: ${margin.top}px ${margin.right}px ${margin.bottom}px ${margin.left}px; }`,
			)
		}
	}
	return { value: values.join(', ') || 'none', rules }
}

/**
 * Maps physical separation and skidding to margins without changing the anchor box.
 * @param placement - Physical placement.
 * @param offset - `[skidding, distance]` pair in CSS pixels.
 * @returns Physical margins; opposite signed cross-axis margins preserve intrinsic size.
 * @example
 * computePlacementMargin('top', [0, 6])
 */
export function computePlacementMargin(
	placement: PopperPlacement,
	[skid, distance]: readonly [number, number],
): BootstrapPlacementInset {
	const side = placement.split('-')[0]
	const vertical = side !== 'left' && side !== 'right'
	return {
		top: vertical ? (side === 'bottom' || side === 'auto' ? distance : 0) : skid,
		right: vertical ? -skid : side === 'left' ? distance : 0,
		bottom: vertical ? (side === 'top' ? distance : 0) : -skid,
		left: vertical ? skid : side === 'right' ? distance : 0,
	}
}

/**
 * Narrows Popper padding into physical inset values.
 * @param value - Serializable padding input.
 * @returns Finite inset values with absent leaves defaulted to zero.
 * @example
 * resolvePlacementInset(4) // { top: 4, right: 4, bottom: 4, left: 4 }
 */
export function resolvePlacementInset(value: unknown): BootstrapPlacementInset {
	const record = isInputRecord(value)
		? value
		: { top: value, right: value, bottom: value, left: value }
	return {
		top: isNumber(record.top) && Number.isFinite(record.top) ? record.top : 0,
		right: isNumber(record.right) && Number.isFinite(record.right) ? record.right : 0,
		bottom: isNumber(record.bottom) && Number.isFinite(record.bottom) ? record.bottom : 0,
		left: isNumber(record.left) && Number.isFinite(record.left) ? record.left : 0,
	}
}

/**
 * Narrows the flip and overflow modifier leaves into the correction contract.
 * @param modifier - Popper modifier after same-name option merging.
 * @param alternate - If true, checks the alternate axis by default; if false, leaves it free.
 * @param boundary - Default overflow boundary from the owner. Default: `'clippingParents'`.
 * @param padding - Default inset from each boundary edge from the owner. Default: `0`.
 * @returns Normalized physical overflow settings.
 * @example
 * resolvePlacementOverflow(undefined, true)
 */
export function resolvePlacementOverflow(
	modifier: PopperModifierInput | undefined,
	alternate: boolean,
	boundary: string | Element = 'clippingParents',
	padding = 0,
): BootstrapPlacementOverflowOptions {
	const options = modifier?.options ?? {}
	const candidate = options.boundary ?? boundary
	return {
		enabled: modifier?.enabled !== false,
		main: options.mainAxis !== false,
		alternate: isBoolean(options.altAxis) ? options.altAxis : alternate,
		boundary: isRealmElement(candidate)
			? candidate
			: candidate === 'viewport'
				? 'viewport'
				: isString(candidate) && candidate !== 'clippingParents'
					? 'document'
					: 'clippingParents',
		root: options.rootBoundary === 'document' ? 'document' : 'viewport',
		reference: options.altBoundary === true,
		padding: resolvePlacementInset(options.padding ?? padding),
	}
}

/**
 * Narrows the Popper subset with Bootstrap's modifier-list replacement semantics.
 * @param options - Owner defaults and Popper overrides.
 * @returns The configuration consumed by placement and its correction pass.
 * @example
 * resolvePlacementOptions({ reference: trigger, element: menu, placement: 'bottom-start' })
 */
export function resolvePlacementOptions(
	options: BootstrapPlacementOptions,
): BootstrapPlacementResolvedOptions {
	const modifiers = new Map<string, PopperModifierInput>()
	for (const modifier of options.config?.modifiers ?? []) {
		const previous = modifiers.get(modifier.name)
		modifiers.set(modifier.name, {
			...previous,
			...modifier,
			options: { ...previous?.options, ...modifier.options },
		})
	}
	const replaced = options.config?.modifiers !== undefined
	const padding = replaced ? 0 : options.padding
	const placement = isPopperPlacement(options.config?.placement)
		? options.config.placement
		: (options.placement ?? 'bottom')
	const flip = modifiers.get('flip')
	const overflow = modifiers.get('preventOverflow')
	const modifier = modifiers.get('offset')
	const gap = modifier?.options?.offset
	const opposite = placement.replace(/top|bottom|left|right/u, (side) =>
		side === 'top' ? 'bottom' : side === 'bottom' ? 'top' : side === 'left' ? 'right' : 'left',
	)
	const variation = placement.endsWith('-start') || placement.endsWith('-end')
	const swapped = placement.replace(/start|end/u, (edge) => (edge === 'start' ? 'end' : 'start'))
	const oppositeSwapped = opposite.replace(/start|end/u, (edge) =>
		edge === 'start' ? 'end' : 'start',
	)
	const fallback: readonly PopperPlacement[] =
		isArray(flip?.options?.fallbackPlacements) &&
		flip.options.fallbackPlacements.every(isPopperPlacement)
			? flip.options.fallbackPlacements
			: !replaced && options.fallback
				? options.fallback
				: (variation && flip?.options?.flipVariations !== false
						? [swapped, opposite, oppositeSwapped]
						: [opposite]
					).filter(isPopperPlacement)
	const tetherOffset = overflow?.options?.tetherOffset
	return {
		placement,
		fallback,
		offset:
			replaced || !options.offset
				? modifier?.enabled !== false && isFunction(gap)
					? gap
					: resolveOffset(modifier?.enabled === false ? undefined : gap, [0, 0])
				: options.offset,
		flip: resolvePlacementOverflow(flip, true, undefined, padding),
		overflow: resolvePlacementOverflow(
			overflow,
			false,
			replaced ? undefined : options.boundary,
			padding,
		),
		variations: flip?.options?.flipVariations !== false,
		allowed:
			isArray(flip?.options?.allowedAutoPlacements) &&
			flip.options.allowedAutoPlacements.every(isPopperPlacement)
				? flip.options.allowedAutoPlacements
				: BOOTSTRAP_PLACEMENT_NAMES.sides,
		tether: overflow?.options?.tether !== false,
		shift: isNumber(tetherOffset)
			? { main: tetherOffset, alternate: tetherOffset }
			: {
					main:
						isInputRecord(tetherOffset) && isNumber(tetherOffset.mainAxis)
							? tetherOffset.mainAxis
							: 0,
					alternate:
						isInputRecord(tetherOffset) && isNumber(tetherOffset.altAxis)
							? tetherOffset.altAxis
							: 0,
				},
		arrow:
			Boolean(options.arrow) &&
			(!replaced || modifiers.has('arrow')) &&
			modifiers.get('arrow')?.enabled !== false,
	}
}

/**
 * Computes the unconstrained physical box Popper uses to test overflow.
 * @param reference - Reference border box in its viewport.
 * @param width - Floating border-box width.
 * @param height - Floating border-box height.
 * @param placement - Physical side and alignment.
 * @param offset - `[skidding, distance]` pair in CSS pixels.
 * @returns The candidate border box before clipping and tether correction.
 * @example
 * computePlacementBox(new DOMRect(100, 100, 40, 20), 80, 30, 'bottom', [0, 6])
 */
export function computePlacementBox(
	reference: DOMRectReadOnly,
	width: number,
	height: number,
	placement: PopperPlacement,
	[skid, distance]: readonly [number, number],
): DOMRect {
	const [side, variation] = placement.split('-')
	const centerX = reference.x + (reference.width - width) / 2
	const centerY = reference.y + (reference.height - height) / 2
	const vertical = side === 'top' || side === 'bottom' || side === 'auto'
	const main =
		side === 'top'
			? reference.top - height - distance
			: side === 'bottom' || side === 'auto'
				? reference.bottom + distance
				: side === 'left'
					? reference.left - width - distance
					: reference.right + distance
	const cross = vertical
		? (variation === 'start'
				? reference.left
				: variation === 'end'
					? reference.right - width
					: centerX) + skid
		: (variation === 'start'
				? reference.top
				: variation === 'end'
					? reference.bottom - height
					: centerY) + skid
	return new DOMRect(vertical ? cross : main, vertical ? main : cross, width, height)
}

/**
 * Computes Popper's anchor-relative arrow coordinate with edge clamping.
 * @param reference - Reference start and length on the cross axis.
 * @param popper - Popper start, border-box length, and client length.
 * @param arrow - Arrow length on the cross axis.
 * @returns The inline coordinate before device-pixel rounding.
 * @example
 * computeArrowCoordinate({ start: 100, length: 40 }, { start: 80, length: 80, client: 80 }, 8) // 36
 */
export function computeArrowCoordinate(
	reference: { readonly start: number; readonly length: number },
	popper: { readonly start: number; readonly length: number; readonly client: number },
	arrow: number,
): number {
	const center =
		popper.client / 2 -
		arrow / 2 +
		reference.start +
		reference.length / 2 -
		popper.start -
		popper.length / 2
	return Math.max(0, Math.min(center, popper.client - arrow))
}
/**
 * Checks whether an element occupies visible layout outside a closed details body.
 * @param value - Candidate DOM value.
 * @returns True if Bootstrap considers the element visible; false otherwise.
 * @example
 * matchesVisibleElement(document.body)
 */
export function matchesVisibleElement(value: HTMLElement): boolean {
	try {
		if (!isHTMLElement(value) || value.getClientRects().length === 0) return false
		if (getComputedStyle(value).visibility !== 'visible') return false
		const closed = value.closest('details:not([open])')
		if (!closed) return true
		if (closed === value) return true
		const summary = value.closest('summary')
		return summary !== null && summary.parentNode === closed
	} catch {
		return false
	}
}

/**
 * Checks whether a document's realm takes touch input, by Bootstrap's reading.
 * @param document - Document whose root element and navigator answer.
 * @returns True if the root element has `ontouchstart` or the navigator counts a touch point; false otherwise.
 * @example
 * supportsTouch(document)
 */
export function supportsTouch(document: Document): boolean {
	const realm = document.defaultView ?? window
	return 'ontouchstart' in document.documentElement || realm.navigator.maxTouchPoints > 0
}

/**
 * Checks whether a DOM candidate has Bootstrap's disabled state.
 * @param value - Candidate DOM value.
 * @param aria - If true, includes `aria-disabled` and `:disabled` for engine routes; if false, keeps Bootstrap's reading.
 * @returns True if missing, not an element, or disabled; false otherwise.
 * @example
 * matchesDisabledElement(document.body) // false
 */
export function matchesDisabledElement(value: Element, aria = false): boolean {
	try {
		if (!isRealmElement(value)) return true
		if (aria && (value.getAttribute('aria-disabled') === 'true' || value.matches(':disabled')))
			return true
		if (value.classList.contains(CLASS_NAMES.bootstrap.components.disabled)) return true
		if ('disabled' in value && isBoolean(value.disabled)) return value.disabled
		return value.hasAttribute('disabled') && value.getAttribute('disabled') !== 'false'
	} catch {
		return true
	}
}

/**
 * Checks whether a command event names a disabled source element, `aria-disabled="true"` included.
 * @param event - Command event to inspect.
 * @returns True if the event carries a disabled element as its `source`; false otherwise.
 * @example
 * matchesDisabledCommand(new Event('command')) // false
 */
export function matchesDisabledCommand(event: Event): boolean {
	return (
		'source' in event && isRealmElement(event.source) && matchesDisabledElement(event.source, true)
	)
}

/**
 * Checks whether an open modal surface holds the page away from an element.
 * @param element - Element that can stand inside the surface.
 * @returns True if a visible `[aria-modal="true"]` or `:modal` element does not contain the element; false otherwise.
 * @example
 * hasModalOutside(document.body) // false while no dialog is open
 */
export function hasModalOutside(element: HTMLElement): boolean {
	return Array.from(element.ownerDocument.querySelectorAll('[aria-modal="true"], :modal')).some(
		(surface) =>
			isHTMLElement(surface) && !surface.contains(element) && matchesVisibleElement(surface),
	)
}

/**
 * Checks whether a key press is Control or Meta with one letter or digit.
 * @param event - Key press to read.
 * @param key - Lowercase letter or digit.
 * @returns True if the press is new, unprevented, and outside composition, holds neither Alt nor Shift, and names the key; false otherwise.
 * @remarks
 * A letter also matches by its physical `event.code` when `event.key` is one character outside ASCII, as on a Cyrillic layout.
 * @example
 * matchesShortcut(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }), 'k') // true
 */
export function matchesShortcut(event: KeyboardEvent, key: string): boolean {
	if (
		event.defaultPrevented ||
		event.repeat ||
		event.isComposing ||
		event.altKey ||
		event.shiftKey ||
		!(event.ctrlKey || event.metaKey)
	)
		return false
	return (
		event.key.toLowerCase() === key ||
		(/^[a-z]$/u.test(key) &&
			/^\P{ASCII}$/u.test(event.key) &&
			event.code.toLowerCase() === `key${key}`)
	)
}

/**
 * Generates an id that no element of the document has.
 * @param document - Document whose elements the id differs from.
 * @param prefix - Text the id opens with, its separator included.
 * @returns The prefix followed by a random number.
 * @example
 * generateId(document, 'vn-listbox-').startsWith('vn-listbox-') // true
 */
export function generateId(document: Document, prefix: string): string {
	for (;;) {
		const id = `${prefix}${Math.floor(Math.random() * Number.MAX_SAFE_INTEGER)}`
		if (document.getElementById(id) === null) return id
	}
}

/**
 * Describes a clipboard result with English wording derived from its platform error name.
 * @param error - Platform failure, absent for success.
 * @returns The result sentence.
 * @example
 * describeCopierResult(undefined) // 'Copied'
 */
export function describeCopierResult(error: DOMException | undefined): string {
	if (!error) return 'Copied'
	if (error.name === 'NotAllowedError')
		return 'Clipboard access was denied. Select and copy the text instead.'
	if (error.name === 'NotSupportedError')
		return 'Clipboard copying is unavailable. Select and copy the text instead.'
	return 'The text could not be copied. Select and copy the text instead.'
}

/**
 * Builds the nodes that label a button with one word while keeping its icons.
 * @remarks
 * A direct child element that holds no text is an icon and stays. Every other child gives way to
 * the word. When the button shows no text, as an icon button whose name sits in a
 * `visually-hidden` span does, or whose text a breakpoint utility hides, the word takes a
 * `visually-hidden` span as well, so the button keeps its look. A connected button judges its text
 * by rendering; a detached one by the `visually-hidden` class and the `hidden` attribute. The returned icons are the button's own nodes, and the caller places them.
 * @param button - Button whose children supply the icons and the visible-text reading.
 * @param word - Label text.
 * @returns The icons in order, then the word.
 * @example
 * const button = document.createElement('button')
 * button.textContent = 'Copy'
 * buildButtonLabel(button, 'Copied').map((node) => node.textContent) // ['Copied']
 */
export function buildButtonLabel(button: Element, word: string): readonly Node[] {
	const document = button.ownerDocument
	const icons = Array.from(button.children).filter((child) => child.textContent.trim() === '')
	if (hasButtonText(button))
		return Object.freeze([...icons, document.createTextNode(icons.length ? ` ${word}` : word)])
	const span = document.createElement('span')
	span.className = CLASS_NAMES.bootstrap.components.visually.hidden.base
	span.textContent = word
	return Object.freeze([...icons, span])
}

/**
 * Checks whether a button has visible nonblank text.
 * @param button - Button whose hidden descendants and connected rendering determine visibility.
 * @returns True if the button contains visible nonblank text; false otherwise.
 * @example
 * hasButtonText(document.createElement('button')) // false
 */
export function hasButtonText(button: Element): boolean {
	const walker = button.ownerDocument.createTreeWalker(button, NodeFilter.SHOW_TEXT, {
		acceptNode(node) {
			const parent = node.parentElement
			const hidden = parent?.closest(
				`.${CLASS_NAMES.bootstrap.components.visually.hidden.base}, [hidden]`,
			)
			// A connected button judges text by rendering, including breakpoint utilities.
			return (node.textContent ?? '').trim() !== '' &&
				!(hidden && button.contains(hidden)) &&
				(!button.isConnected || parent?.checkVisibility() !== false)
				? NodeFilter.FILTER_ACCEPT
				: NodeFilter.FILTER_REJECT
		},
	})
	return walker.nextNode() !== null
}

/**
 * Keeps an element at no less than its rendered width until the owner releases its inline style.
 * @remarks
 * The rule joins the authored inline style through the attribute, not the style property: after a
 * property write, Chromium writes an empty `style` attribute back when the attribute is removed, so
 * a release would leave a trace on an element the author gave no style.
 * @param element - Element whose current width becomes its minimum.
 * @param hold - Owner that restores the authored `style` attribute, or its absence, on release.
 * @example
 * const button = document.createElement('button')
 * holdWidth(button, new VeneerHold())
 */
export function holdWidth(element: HTMLElement, hold: VeneerHoldInterface): void {
	const width = element.getBoundingClientRect().width
	if (width <= 0) return
	hold.attributes.acquire(element, 'style')
	const authored = element.getAttribute('style')
	element.setAttribute('style', `${authored ? `${authored}; ` : ''}min-width: ${width}px`)
}

/**
 * Builds a decorative SVG that draws one path on a 16 by 16 grid in the current text color.
 * @remarks
 * The icon takes no pointer events, so a press on it targets the button that holds it, which outlives the icon.
 * @param document - Document that owns the icon.
 * @param path - Path data to draw.
 * @param width - Rendered width in CSS pixels. Default: 16.
 * @param height - Rendered height in CSS pixels. Default: 16.
 * @returns The icon, hidden from assistive technology and out of the Tab order.
 * @example
 * buildIcon(document, 'M0 8h16', 24).getAttribute('width') // '24'
 */
export function buildIcon(
	document: Document,
	path: string,
	width = 16,
	height = 16,
): SVGSVGElement {
	const namespace = 'http://www.w3.org/2000/svg'
	const icon = document.createElementNS(namespace, 'svg')
	const line = document.createElementNS(namespace, 'path')
	for (const [name, value] of Object.entries({
		width: String(width),
		height: String(height),
		viewBox: '0 0 16 16',
		fill: 'currentColor',
		'aria-hidden': 'true',
		focusable: 'false',
		'pointer-events': 'none',
	}))
		icon.setAttribute(name, value)
	line.setAttribute('d', path)
	icon.append(line)
	return icon
}

/**
 * Builds the mark that takes the place of a copy button's icon while the button waits or reports.
 * @remarks
 * The mark takes the box, the alignment, and the layout classes of the icon, so the button keeps its
 * size and its look.
 * @param icon - Icon whose place the mark takes.
 * @param state - `wait` for a spinner, `copied` for a check, or `failed` for an x.
 * @returns A decorative spinner, or a decorative SVG drawn in the current text color.
 * @example
 * buildCopierIcon(icon, 'copied').querySelector('path')?.getAttribute('d') === VENEER_COPIER_ICONS.copied // true
 */
export function buildCopierIcon(icon: Element, state: 'wait' | 'copied' | 'failed'): Element {
	const document = icon.ownerDocument
	const box = icon.getBoundingClientRect()
	const width = box.width || 16
	const height = box.height || 16
	const align = document.defaultView?.getComputedStyle(icon).verticalAlign ?? ''
	const classes = [...icon.classList].filter((name) => !name.startsWith('bi'))
	if (state === 'wait') {
		const spinner = document.createElement('span')
		spinner.classList.add(CLASS_NAMES.bootstrap.components.spinner.border.base, ...classes)
		spinner.style.cssText = `--bs-spinner-width: ${width}px; --bs-spinner-height: ${height}px; --bs-spinner-border-width: 0.2em; vertical-align: ${align}`
		spinner.setAttribute('aria-hidden', 'true')
		return spinner
	}
	const mark = buildIcon(document, VENEER_COPIER_ICONS[state], width, height)
	mark.classList.add('bi', ...classes)
	mark.style.verticalAlign = align
	return mark
}

/**
 * Infers the classes a copy button wears in place of its resting variant while a write runs, succeeds, or fails.
 * @remarks
 * A button that rests in the success or the danger class of its fill names that class as its
 * resting one too, so the button keeps that class for that result. The neutral `btn-body` draws an
 * edge on the page's own fill, so it takes the outline classes.
 * @param button - Button whose classes are read.
 * @returns The resting `btn-KEY`, `btn-outline-KEY`, or `btn-body` class with its secondary, success, and
 * danger counterparts, or undefined when the button carries no variant.
 * @example
 * const button = document.createElement('button')
 * button.className = 'btn btn-outline-primary'
 * inferCopierPaint(button) // { rest: 'btn-outline-primary', wait: 'btn-outline-secondary', copied: 'btn-outline-success', failed: 'btn-outline-danger' }
 */
export function inferCopierPaint(button: Element): VeneerCopierPaint | undefined {
	const btn = CLASS_NAMES.bootstrap.components.btn
	const edge = {
		wait: btn.outline.secondary,
		copied: btn.outline.success,
		failed: btn.outline.danger,
	}
	const body = CLASS_NAMES.veneer.components.btn.body
	if (button.classList.contains(body)) return { rest: body, ...edge }
	for (const [key, outline] of Object.entries(btn.outline)) {
		if (button.classList.contains(outline)) return { rest: outline, ...edge }
		const fill = `${btn.base}-${key}`
		if (button.classList.contains(fill))
			return { rest: fill, wait: btn.secondary, copied: btn.success, failed: btn.danger }
	}
	return undefined
}

/**
 * Reads the copier format a host declares, for the layer between the plugin record and the instance record.
 * @param element - Copier host.
 * @returns The `data-vn-copier-format` value as the format leaf, or an empty record for an absent or unknown value.
 * @example
 * readCopierMarkup(host) // { format: 'text/html' }
 */
export function readCopierMarkup(element: HTMLElement): VeneerCopierOptions {
	const format = element.getAttribute(ATTRIBUTE_NAMES.veneer.copier.format)
	return format === 'text/html' || format === 'image/png' || format === 'image/svg+xml'
		? { format }
		: {}
}

/**
 * Resolves a clear command to the enabled input's nearest list-control host.
 * @param trigger - Invoking button carrying a native command target.
 * @returns The marked host, or an empty collection for a readonly, disabled, or unrelated target.
 * @example
 * resolveClearTarget(button)
 */
export function resolveClearTarget(trigger: Element): readonly HTMLElement[] {
	const input = isHTMLButtonElement(trigger) ? trigger.commandForElement : null
	if (
		!isHTMLInputElement(input) ||
		input.readOnly ||
		input.matches(':disabled') ||
		matchesDisabledElement(input, true)
	)
		return []
	const host = input.closest(
		`[${ATTRIBUTE_NAMES.veneer.autocomplete.host}], [${ATTRIBUTE_NAMES.veneer.combobox.host}]`,
	)
	return isHTMLElement(host) ? [host] : []
}

/**
 * Checks whether drag source indexes are distinct integers from 0 up to a rectangle count.
 * @param sources - Source indexes into an ordered rectangle list.
 * @param count - Number of rectangles the indexes address.
 * @returns True if every index is an integer at least 0 and below `count` and no index repeats; false otherwise. An empty collection holds, and `-0` repeats `0`.
 * @example
 * matchesDragSources([0, 2], 3) // true
 */
export function matchesDragSources(sources: readonly number[], count: number): boolean {
	return (
		new Set(sources).size === sources.length &&
		sources.every((index) => Number.isInteger(index) && index >= 0 && index < count)
	)
}

/**
 * Resolves a pointer to an insertion index and a physical edge without reading the DOM.
 * @param input - Ordered rectangles, pointer coordinates, resolved axis, and source indexes.
 * @returns The slot among unselected rectangles, or undefined for duplicate, fractional, or out-of-range source indexes. The slot never goes before a rectangle whose width and height are both 0, and its index still counts that rectangle. An empty collection counts every slot, and an empty list resolves to index 0.
 * @example
 * computeDragSlot({
 *   boxes: [{ top: 0, left: 0, width: 80, height: 40 }, { top: 60, left: 0, width: 80, height: 40 }],
 *   point: { x: 10, y: 110 },
 *   axis: { horizontal: false, reversed: false },
 *   sources: [0],
 * }) // { index: 1, edge: 'bottom' }
 */
export function computeDragSlot(input: VeneerDragSlotInput): VeneerDragSlotResult | undefined {
	const { sources } = input
	if (!matchesDragSources(sources, input.boxes.length)) return undefined
	const { horizontal, reversed } = input.axis
	const others = input.boxes.filter((_, index) => !sources.includes(index))
	const coordinate = horizontal ? input.point.x : input.point.y
	const next = others.findIndex((box) => {
		if (box.width === 0 && box.height === 0) return false
		const midpoint = horizontal ? box.left + box.width / 2 : box.top + box.height / 2
		return coordinate < midpoint !== reversed
	})
	const index = next === -1 ? others.length : next
	const head = index < others.length !== reversed
	return { index, edge: horizontal ? (head ? 'left' : 'right') : head ? 'top' : 'bottom' }
}

/**
 * Groups item rectangles into rendered rows by vertical overlap, walking them in DOM order.
 * @param boxes - Item rectangles in DOM order.
 * @returns The frozen rows, each a frozen list of rectangle indexes in DOM order. Rectangles whose width and height are both 0 are skipped so they join no row and do not split one. Each remaining rectangle joins the row before it when its vertical extent overlaps the union of that row's extents, and starts a row otherwise; touching edges do not overlap.
 * @example
 * collectDragGridRows([
 *   { top: 0, left: 0, width: 80, height: 40 },
 *   { top: 10, left: 90, width: 80, height: 80 },
 *   { top: 100, left: 0, width: 80, height: 40 },
 * ]) // [[0, 1], [2]]
 */
export function collectDragGridRows(
	boxes: VeneerDragSlotInput['boxes'],
): ReadonlyArray<readonly number[]> {
	const records: Array<{
		readonly index: number
		readonly row: number
		readonly top: number
		readonly bottom: number
	}> = []
	for (const [index, box] of boxes.entries()) {
		if (box.width === 0 && box.height === 0) continue
		const previous = records.at(-1)
		const bottom = box.top + box.height
		records.push(
			previous && box.top < previous.bottom && bottom > previous.top
				? {
						index,
						row: previous.row,
						top: Math.min(previous.top, box.top),
						bottom: Math.max(previous.bottom, bottom),
					}
				: { index, row: index, top: box.top, bottom },
		)
	}
	const rows = Map.groupBy(records, (record) => record.row).values()
	return Object.freeze(
		Array.from(rows, (members) => Object.freeze(members.map((member) => member.index))),
	)
}

/**
 * Resolves a pointer to an insertion index and a physical edge among wrapped rows without reading the DOM.
 * @param input - Ordered rectangles, pointer coordinates, the inline direction, and source indexes.
 * @returns The slot among unselected rectangles, or undefined for duplicate, fractional, or out-of-range source indexes. It takes the rendered row whose vertical center is nearest the pointer, the earlier row on a tie, and inserts before the first unselected rectangle in that row whose center lies at or past the pointer along the inline direction, so a pointer on a center takes the earlier DOM position. With none, it inserts after the row's last unselected rectangle, or at the row's first rectangle when the row holds only selected ones. The edge is the next rectangle's leading inline edge, or the trailing inline edge when the slot ends its row and an unselected rectangle with a size stands before it. The index counts every unselected rectangle, those whose width and height are both 0 included. An empty collection counts every slot, and an empty list resolves to index 0.
 * @example
 * computeDragGridSlot({
 *   boxes: [
 *     { top: 0, left: 0, width: 80, height: 40 },
 *     { top: 0, left: 90, width: 80, height: 40 },
 *     { top: 50, left: 0, width: 80, height: 40 },
 *   ],
 *   point: { x: 150, y: 20 },
 *   reversed: false,
 *   sources: [0],
 * }) // { index: 1, edge: 'right' }
 */
export function computeDragGridSlot(
	input: VeneerDragGridSlotInput,
): VeneerDragSlotResult | undefined {
	const { boxes, point, reversed, sources } = input
	if (!matchesDragSources(sources, boxes.length)) return undefined
	const head = reversed ? 'right' : 'left'
	const tail = reversed ? 'left' : 'right'
	const nearest = collectDragGridRows(boxes).reduce<
		{ readonly row: readonly number[]; readonly distance: number } | undefined
	>((best, row) => {
		const top = Math.min(...row.map((index) => boxes[index]?.top ?? Infinity))
		const bottom = Math.max(
			...row.map((index) => (boxes[index]?.top ?? -Infinity) + (boxes[index]?.height ?? 0)),
		)
		const distance = Math.abs(point.y - (top + bottom) / 2)
		return best && best.distance <= distance ? best : { row, distance }
	}, undefined)
	if (!nearest) return { index: 0, edge: head }
	const next = nearest.row.find((index) => {
		const box = boxes[index]
		if (!box || sources.includes(index)) return false
		const center = box.left + box.width / 2
		return reversed ? center <= point.x : center >= point.x
	})
	const last = nearest.row.findLast((index) => !sources.includes(index))
	const end = next ?? (last === undefined ? (nearest.row[0] ?? 0) : last + 1)
	const before = boxes.filter((_, position) => position < end && !sources.includes(position))
	const led = before.some((box) => box.width !== 0 || box.height !== 0)
	return { index: before.length, edge: next === undefined && led ? tail : head }
}

/**
 * Resolves the insertion index of one row step in a wrapped grid without reading the DOM.
 * @param input - Ordered rectangles, the anchor's index, the direction, and source indexes.
 * @returns The insertion index among unselected rectangles that puts the members in the place of the target, or undefined at the first or last row, for an out-of-range anchor, or for duplicate, fractional, or out-of-range source indexes. The target is the unselected rectangle whose horizontal center is nearest the anchor's in the nearest rendered row after or before the anchor's row that holds one, the earlier DOM position on a tie. A forward step inserts after the target and a backward step before it.
 * @example
 * computeDragStep({
 *   boxes: [
 *     { top: 0, left: 0, width: 80, height: 40 },
 *     { top: 0, left: 90, width: 80, height: 40 },
 *     { top: 50, left: 0, width: 80, height: 40 },
 *     { top: 50, left: 90, width: 80, height: 40 },
 *   ],
 *   anchor: 1,
 *   forward: true,
 *   sources: [1],
 * }) // 3
 */
export function computeDragStep(input: VeneerDragStepInput): number | undefined {
	const { boxes, anchor, forward, sources } = input
	const origin = boxes[anchor]
	if (!origin || !matchesDragSources(sources, boxes.length)) return undefined
	const rows = collectDragGridRows(boxes)
	const current = rows.findIndex((row) => row.includes(anchor))
	if (current === -1) return undefined
	const candidates = (forward ? rows.slice(current + 1) : rows.slice(0, current).toReversed())
		.map((row) => row.filter((index) => !sources.includes(index)))
		.find((row) => row.length > 0)
	const center = origin.left + origin.width / 2
	const target = candidates?.reduce((best, index) =>
		Math.abs((boxes[index]?.left ?? 0) + (boxes[index]?.width ?? 0) / 2 - center) <
		Math.abs((boxes[best]?.left ?? 0) + (boxes[best]?.width ?? 0) / 2 - center)
			? index
			: best,
	)
	if (target === undefined) return undefined
	return (
		boxes.filter((_, position) => position < target && !sources.includes(position)).length +
		(forward ? 1 : 0)
	)
}

/**
 * Computes one auto-scroll step from a pointer's depth into a container's edge zones.
 * @param input - The container's visible rectangle and the pointer.
 * @returns The step along each axis. It grows with the depth into an edge zone up to `VENEER_DRAG_SCROLL.step` and is 0 outside both zones of that axis. A pointer beyond an edge takes the full step, and an axis shorter than two zones splits its extent between them.
 * @example
 * computeDragScroll({
 *   box: { top: 0, left: 0, width: 300, height: 400 },
 *   point: { x: 150, y: 388 },
 * }) // { x: 0, y: 18 }
 */
export function computeDragScroll(input: VeneerDragScrollInput): VeneerDragScrollResult {
	const { box, point } = input
	const [x = 0, y = 0] = [
		{ coordinate: point.x, start: box.left, size: box.width },
		{ coordinate: point.y, start: box.top, size: box.height },
	].map(({ coordinate, start, size }) => {
		const zone = Math.min(VENEER_DRAG_SCROLL.zone, size / 2)
		const head = zone - (coordinate - start)
		const tail = zone - (start + size - coordinate)
		if (!(zone > 0)) return 0
		if (head > 0) return -Math.ceil((VENEER_DRAG_SCROLL.step * Math.min(head, zone)) / zone)
		if (tail > 0) return Math.ceil((VENEER_DRAG_SCROLL.step * Math.min(tail, zone)) / zone)
		return 0
	})
	return { x, y }
}

/**
 * Reads the unique nonempty keys of a model-owned drag host's direct children.
 * @param element - Host whose direct children carry data-vn-key.
 * @returns The ordered keys, or undefined when a child has a missing or repeated key.
 * @example
 * readDragKeys(document.createElement('div')) // []
 */
export function readDragKeys(element: HTMLElement): readonly string[] | undefined {
	const keys: string[] = []
	const seen = new Set<string>()
	for (const child of element.children) {
		const key = child.getAttribute(ATTRIBUTE_NAMES.veneer.drag.key)
		if (!key || !key.trim() || seen.has(key)) return undefined
		keys.push(key)
		seen.add(key)
	}
	return keys
}

/**
 * Reads the color mode leaves a host declares, for the layer between the plugin option and the instance option.
 * @param element - Color mode host.
 * @returns Only the leaves whose value the engine knows; any other value counts as absent.
 * @example
 * readModeMarkup(host) // { choice: 'dark', print: 'light' }
 */
export function readModeMarkup(element: HTMLElement): VeneerModeOptions {
	const authored = element.getAttribute(ATTRIBUTE_NAMES.veneer.mode.host)
	const choice = VENEER_MODE_CHOICES.find((candidate) => candidate === authored)
	const print = element.getAttribute(ATTRIBUTE_NAMES.veneer.mode.print)
	return {
		...(choice === undefined ? {} : { choice }),
		...(print === 'light' || print === 'dark' ? { print } : {}),
	}
}

/**
 * Reads the sortable-list leaves a host declares, for the layer between the plugin option and the instance option.
 * @param element - Sortable-list host.
 * @returns Only the declared leaves. The `data-vn-limited` presence only turns availability on, and `data-vn-layout` sets the layout only for the value `linear` or `grid`.
 * @example
 * readDragMarkup(document.querySelector(`[${ATTRIBUTE_NAMES.veneer.drag.host}]`))
 */
export function readDragMarkup(element: HTMLElement): VeneerDragOptions {
	const names = ATTRIBUTE_NAMES.veneer.drag
	const layout = element.getAttribute(names.layout)
	return {
		...(element.hasAttribute(names.limited) ? { limited: true } : {}),
		...(layout === 'linear' || layout === 'grid' ? { layout } : {}),
	}
}

/**
 * Emits an engine event with explicit cancellation semantics and frozen detail.
 * @param element - Owning host.
 * @param name - Wire event name.
 * @param detail - Notification payload.
 * @param cancelable - Whether prevention vetoes a proposal.
 * @returns The dispatched event.
 * @example
 * emitVeneerEvent(document.body, 'change.vn.splitter', { from: 50, to: 60, by: 'api' }, false)
 */
export function emitVeneerEvent<T>(
	element: HTMLElement,
	name: string,
	detail: T,
	cancelable: boolean,
): CustomEvent<T> {
	const realm = element.ownerDocument.defaultView ?? window
	const event = new realm.CustomEvent<T>(name, {
		bubbles: true,
		cancelable,
		detail: Object.freeze(detail),
	})
	element.dispatchEvent(event)
	return event
}

/**
 * Projects one DOM property while retaining its authored value and priority.
 * @param states - Previously owned properties.
 * @param element - Projection target.
 * @param name - Attribute name, inline style property, or class token.
 * @param value - Projection; null removes the property. A class takes any string to add the token and null to remove it.
 * @param category - Attribute, style, or class projection.
 * @param priority - Inline style priority, `important` or empty; an attribute and a class ignore it. Default: empty.
 * @returns The updated owned-property snapshots.
 * @remarks
 * A style snapshot holds the value as the element serializes it, such as `12.2051%` for a written
 * `12.205128205%`, so restoration compares it with what the element reports. A class snapshot
 * holds the empty string for a present token and `null` for an absent one; restoration restores the
 * authored membership only while the token's membership still equals the projected one.
 * @example
 * projectVeneerProperty([], document.body, ATTRIBUTE_NAMES.veneer.drag.over, '', 'attribute')
 */
export function projectVeneerProperty(
	states: readonly VeneerProjectionEntry[],
	element: HTMLElement,
	name: string,
	value: string | null,
	category: VeneerProjectionEntry['category'],
	priority = '',
): readonly VeneerProjectionEntry[] {
	// Scan a copy, because Chromium scans a frozen array many times slower than a plain one.
	const held = [...states]
	const position = held.findIndex(
		(state) => state.element === element && state.name === name && state.category === category,
	)
	const previous = held[position]
	const original = previous?.original ?? {
		value:
			category === 'attribute'
				? element.getAttribute(name)
				: category === 'style'
					? element.style.getPropertyValue(name)
					: element.classList.contains(name)
						? ''
						: null,
		priority: category === 'style' ? element.style.getPropertyPriority(name) : '',
	}
	if (category === 'attribute') {
		if (value === null) element.removeAttribute(name)
		else if (element.getAttribute(name) !== value) element.setAttribute(name, value)
	} else if (category === 'class') {
		if (element.classList.contains(name) !== (value !== null))
			element.classList.toggle(name, value !== null)
	} else if (value === null) element.style.removeProperty(name)
	else element.style.setProperty(name, value, priority)
	const state: VeneerProjectionEntry = Object.freeze({
		element,
		name,
		category,
		original: Object.freeze(original),
		projected: Object.freeze({
			value:
				value === null
					? null
					: category === 'style'
						? element.style.getPropertyValue(name)
						: category === 'class'
							? ''
							: value,
			priority: category === 'style' ? element.style.getPropertyPriority(name) : '',
		}),
	})
	return Object.freeze([...(previous ? held.toSpliced(position, 1) : held), state])
}

/**
 * Restores each property only while it still matches the latest projection.
 * @param states - Owned property snapshots.
 * @example
 * restoreVeneerProperties([])
 */
export function restoreVeneerProperties(states: readonly VeneerProjectionEntry[]): void {
	for (const state of states) {
		if (state.category === 'attribute') {
			if (state.element.getAttribute(state.name) !== state.projected.value) continue
			if (state.original.value === null) state.element.removeAttribute(state.name)
			else state.element.setAttribute(state.name, state.original.value)
		} else if (state.category === 'class') {
			if (state.element.classList.contains(state.name) !== (state.projected.value !== null))
				continue
			if (state.element.classList.contains(state.name) !== (state.original.value !== null))
				state.element.classList.toggle(state.name, state.original.value !== null)
		} else {
			if (
				state.element.style.getPropertyValue(state.name) !== (state.projected.value ?? '') ||
				state.element.style.getPropertyPriority(state.name) !== state.projected.priority
			)
				continue
			if (state.original.value === null || state.original.value === '')
				state.element.style.removeProperty(state.name)
			else
				state.element.style.setProperty(state.name, state.original.value, state.original.priority)
		}
	}
}

/**
 * Places a node before a reference child, preserving its state where the platform can, and falls back to an ordinary insertion.
 * @param parent - Element that receives the node.
 * @param node - Node to place.
 * @param reference - Child the node goes before, or null to append.
 * @param admits - Rechecked after the platform refuses the state-preserving move; a false return withholds the fallback insertion. Default: the fallback always runs.
 * @returns True if the node was placed; false if `admits` withheld the fallback.
 * @throws Rethrows a refusal of the state-preserving move that is not a DOMException, and any failure of the fallback insertion.
 * @remarks
 * `moveBefore` keeps focus, animations, and other state across the move. The platform refuses it with a DOMException, such as for a node outside the parent's document tree, and the ordinary `insertBefore` then places the node.
 * @example
 * placeNode(document.body, document.createElement('div'), null) // true
 */
export function placeNode(
	parent: Element,
	node: Node,
	reference: Node | null,
	admits?: () => boolean,
): boolean {
	if (typeof parent.moveBefore === 'function') {
		const moved = attempt(() => parent.moveBefore(node, reference))
		if (moved.success) return true
		if (!isRealmDOMException(moved.error)) throw moved.error
		if (admits !== undefined && !admits()) return false
	}
	parent.insertBefore(node, reference)
	return true
}

/**
 * Reads the intake limit leaves a host declares, for the layer between the plugin limit and the instance limit.
 * @param element - Intake host.
 * @returns Only the declared leaves; a size or count that is not a valid number reads as NaN so the constructor's validation refuses it.
 * @remarks
 * Both leaves read through {@link parseMarkupNumber}: `data-vn-limit-size` is bytes per file and `data-vn-limit-count` is files per batch.
 * @example
 * readIntakeMarkup(document.querySelector(`[${ATTRIBUTE_NAMES.veneer.intake.host}]`))
 */
export function readIntakeMarkup(element: HTMLElement): NonNullable<VeneerIntakeOptions['limit']> {
	const names = ATTRIBUTE_NAMES.veneer.intake
	return {
		...(element.hasAttribute(names.size)
			? { size: parseMarkupNumber(element.getAttribute(names.size)) ?? NaN }
			: {}),
		...(element.hasAttribute(names.count)
			? { count: parseMarkupNumber(element.getAttribute(names.count)) ?? NaN }
			: {}),
	}
}

/**
 * Finds the native input inside a host that its intake marker names by exact id, without selector interpolation.
 * @param element - Host carrying `data-vn-intake`.
 * @returns The first `input` descendant whose id equals the marker value, or undefined when the marker is absent or names none.
 * @example
 * readIntakeInput(document.createElement('div')) // undefined
 */
export function readIntakeInput(element: HTMLElement): HTMLInputElement | undefined {
	const id = element.getAttribute(ATTRIBUTE_NAMES.veneer.intake.host)
	if (id === null || id === '') return undefined
	return Array.from(element.querySelectorAll('input')).find((input) => input.id === id)
}

/**
 * Assigns a file list to a native file input and reports whether the input reads back exactly that list.
 * @param input - Native file input.
 * @param files - Ordered File references to submit.
 * @returns True when the input's files hold the same references in the same order; false when the input holds no file list or a different one.
 * @throws Thrown when the input's realm cannot build a `DataTransfer` file list or refuses the assignment; the platform's value is rethrown.
 * @example
 * writeAttachFiles(document.createElement('input'), []) // false, because a text input holds no file list
 */
export function writeAttachFiles(input: HTMLInputElement, files: readonly File[]): boolean {
	const realm = input.ownerDocument.defaultView ?? window
	const transfer = new realm.DataTransfer()
	for (const file of files) transfer.items.add(file)
	input.files = transfer.files
	return matchesAttachFiles(input, files)
}

/**
 * Reports whether a native input's files are exactly these File references in this order.
 * @param input - Native input.
 * @param files - Ordered File references to compare.
 * @returns True when the input holds a file list of the same references in the same order; false for a different list or an input that holds no file list.
 * @example
 * matchesAttachFiles(document.createElement('input'), []) // false, because a text input holds no file list
 */
export function matchesAttachFiles(input: HTMLInputElement, files: readonly File[]): boolean {
	const held = input.files
	return (
		held !== null &&
		held.length === files.length &&
		files.every((file, index) => held[index] === file)
	)
}

/**
 * Reads the retained selection leaves a host declares, for the layer between the plugin option and the instance option.
 * @param element - Selection host.
 * @returns Only the declared leaves; a limit that is not a valid number reads as NaN so the constructor's validation refuses it.
 * @remarks
 * The limit reads through {@link parseMarkupNumber}: `data-vn-limit` is the retained total, separate from the intake's per-batch `data-vn-limit-count`.
 * @example
 * readAttachMarkup(document.querySelector(`[${ATTRIBUTE_NAMES.veneer.attach.host}]`))
 */
export function readAttachMarkup(element: HTMLElement): VeneerAttachOptions {
	const names = ATTRIBUTE_NAMES.veneer.attach
	return element.hasAttribute(names.limit)
		? { limit: parseMarkupNumber(element.getAttribute(names.limit)) ?? NaN }
		: {}
}

/** Describes the removal control of one retained file in English.
 * @param file - Retained file.
 * @returns The removal button's accessible name.
 * @example
 * describeAttachFile(new File([], 'brief.pdf')) // 'Remove brief.pdf'
 */
export function describeAttachFile(file: File): string {
	return `Remove ${file.name}`
}

/**
 * Reads a file input's authoritative constraints for one atomic batch.
 * @param input - Borrowed native file input.
 * @param limit - Validated optional metadata limits.
 * @returns A frozen constraint snapshot.
 * @example
 * readIntakeSnapshot(document.createElement('input'), {})
 */
export function readIntakeSnapshot(
	input: HTMLInputElement,
	limit: { readonly size?: number; readonly count?: number },
): VeneerIntakeSnapshot {
	return Object.freeze({
		accept: parseIntakeAccept(input.accept),
		multiple: input.multiple,
		disabled: input.matches(':disabled'),
		...limit,
	})
}

/**
 * Recognizes declared file transfers without claiming text or unidentified drags.
 * @param transfer - Native drag payload.
 * @returns Whether file ownership applies.
 * @example
 * hasIntakeFiles(new DataTransfer()) // false
 */
export function hasIntakeFiles(transfer: DataTransfer): boolean {
	return (
		Array.from(transfer.types).includes('Files') ||
		Array.from(transfer.items).some((entry) => entry.kind === 'file')
	)
}

/**
 * Checks whether an event target is a text field, a textarea, or an editable region.
 * @param target - Event target to classify.
 * @returns True for a text-entry input, a textarea, or a node inside an editable region; false otherwise.
 * @example
 * matchesEditableTarget(document.createElement('textarea')) // true
 */
export function matchesEditableTarget(target: EventTarget | null): boolean {
	const element = isRealmElement(target)
		? target
		: isRealmNode(target)
			? target.parentElement
			: null
	if (element === null) return false
	if (isHTMLTextAreaElement(element)) return true
	if (isHTMLInputElement(element))
		return ![
			'button',
			'checkbox',
			'color',
			'file',
			'hidden',
			'image',
			'radio',
			'range',
			'reset',
			'submit',
		].includes(element.type)
	return isHTMLElement(element) && element.isContentEditable
}

/**
 * Reads native drop files synchronously and records unreadable file entries.
 * @param transfer - Readable drop transfer.
 * @returns Frozen files and unreadable entries in transfer order.
 * @example
 * readIntakePayload(new DataTransfer()).issues // [{ reason: 'unreadable' }]
 */
export function readIntakePayload(transfer: DataTransfer): VeneerIntakePayload {
	const entries = Array.from(transfer.items)
	const payload = (
		entries.length === 0
			? Array.from(transfer.files)
			: entries.flatMap((entry) => (entry.kind === 'file' ? [entry.getAsFile()] : []))
	).map((file, index) => ({ file, index }))
	const files = payload.flatMap(({ file }) => (file === null ? [] : [file]))
	const issues: readonly VeneerIntakeIssue[] = payload.flatMap(({ file, index }) =>
		file === null ? [Object.freeze({ reason: 'unreadable' as const, index })] : [],
	)
	const positions = payload.flatMap(({ file, index }) => (file === null ? [] : [index]))
	return Object.freeze({
		files: Object.freeze(files),
		issues: Object.freeze(
			files.length === 0 && issues.length === 0
				? [Object.freeze({ reason: 'unreadable' as const })]
				: issues,
		),
		positions: Object.freeze(positions),
	})
}

/**
 * Audits native file metadata against one immutable batch constraint snapshot.
 * @param files - Ordered native file references.
 * @param snapshot - Batch-start restrictions.
 * @returns Frozen deterministic issues, with batch count before indexed format and size; a malformed `accept` attribute gives a format issue without an index.
 * @example
 * auditIntakeFiles([], { accept: [], multiple: true, disabled: false }) // []
 */
export function auditIntakeFiles(
	files: readonly File[],
	snapshot: VeneerIntakeSnapshot,
): readonly VeneerIntakeIssue[] {
	const issues: VeneerIntakeIssue[] = []
	const count = snapshot.multiple ? snapshot.count : Math.min(1, snapshot.count ?? 1)
	if (count !== undefined && files.length > count) issues.push(Object.freeze({ reason: 'count' }))
	if (snapshot.accept === undefined) issues.push(Object.freeze({ reason: 'format' }))
	for (const [index, file] of files.entries()) {
		const tokens = snapshot.accept
		if (
			tokens !== undefined &&
			tokens.length > 0 &&
			!tokens.some((token) =>
				token.startsWith('.') && !token.includes('/')
					? file.name.toLowerCase().endsWith(token)
					: token.endsWith('/*')
						? file.type.toLowerCase().startsWith(token.slice(0, -1)) &&
							VENEER_INTAKE_MIME.test(file.type.toLowerCase())
						: file.type.toLowerCase() === token,
			)
		)
			issues.push(Object.freeze({ reason: 'format', index, file }))
		if (snapshot.size !== undefined && file.size > snapshot.size)
			issues.push(Object.freeze({ reason: 'size', index, file }))
	}
	return Object.freeze(issues)
}

/**
 * Validates the direct pane markers, primary identity, and authored separator name.
 * @param element - Splitter host.
 * @returns The required direct anatomy.
 * @throws Thrown when the anatomy, identity, or accessible name is invalid.
 * @example
 * readSplitterAnatomy(document.querySelector(`[${ATTRIBUTE_NAMES.veneer.splitter.host}]`))
 */
export function readSplitterAnatomy(element: HTMLElement): VeneerSplitterAnatomy {
	const children = Array.from(element.children)
	const primary = children.filter(
		(child) => child.getAttribute(ATTRIBUTE_NAMES.veneer.splitter.pane) === 'primary',
	)
	const secondary = children.filter(
		(child) => child.getAttribute(ATTRIBUTE_NAMES.veneer.splitter.pane) === 'secondary',
	)
	const separators = children.filter((child) =>
		child.hasAttribute(ATTRIBUTE_NAMES.veneer.splitter.separator),
	)
	const first = primary[0]
	const second = secondary[0]
	const separator = separators[0]
	if (
		!element.hasAttribute(ATTRIBUTE_NAMES.veneer.splitter.host) ||
		primary.length !== 1 ||
		secondary.length !== 1 ||
		separators.length !== 1 ||
		!isHTMLElement(first) ||
		!isHTMLElement(second) ||
		!isHTMLElement(separator) ||
		first === separator ||
		second === separator ||
		!first.id
	)
		throw new VeneerError(
			'The host requires distinct direct primary, separator, and secondary markers',
			{ code: 'SPLITTER_ANATOMY' },
		)
	if (
		Array.from(element.ownerDocument.querySelectorAll('[id]')).filter(
			(node) => node.id === first.id,
		).length !== 1
	)
		throw new VeneerError('The primary pane requires a unique document id', {
			code: 'SPLITTER_ID',
		})
	if (!hasAuthoredName(separator))
		throw new VeneerError('The separator requires an authored accessible name', {
			code: 'SPLITTER_NAME',
		})
	return Object.freeze({ primary: first, separator, secondary: second })
}

/**
 * Checks whether an element carries an authored accessible name: a nonblank `aria-label`, or an
 * `aria-labelledby` naming an element of its document with text.
 * @param element - The element to name.
 * @returns True if the element carries an authored name; false otherwise.
 * @example
 * hasAuthoredName(document.createElement('div')) // false
 */
export function hasAuthoredName(element: Element): boolean {
	if (element.getAttribute('aria-label')?.trim()) return true
	return (
		element
			.getAttribute('aria-labelledby')
			?.trim()
			.split(/\s+/u)
			.some((id) => Boolean(element.ownerDocument.getElementById(id)?.textContent.trim())) === true
	)
}

/**
 * Measures physical pane space and placement independently of logical direction.
 * @param element - Host container.
 * @param anatomy - Direct paired panes.
 * @param vertical - Whether panes stack vertically.
 * @returns The host's edges on the resizing axis, the pane-only distributable extent, and the sign of a growing primary pane.
 * @example
 * readSplitterGeometry(host, anatomy, false)
 */
export function readSplitterGeometry(
	element: HTMLElement,
	anatomy: VeneerSplitterAnatomy,
	vertical: boolean,
): VeneerSplitterGeometry {
	const host = element.getBoundingClientRect()
	const primary = anatomy.primary.getBoundingClientRect()
	const secondary = anatomy.secondary.getBoundingClientRect()
	const separator = anatomy.separator.getBoundingClientRect()
	const span = vertical ? primary.height + secondary.height : primary.width + secondary.width
	const hidden = primary.width === 0 && primary.height === 0
	const sign = vertical
		? (hidden ? separator.top <= secondary.top : primary.top <= separator.top)
			? 1
			: -1
		: (hidden ? separator.left <= secondary.left : primary.left <= separator.left)
			? 1
			: -1
	return Object.freeze({
		start: vertical ? host.top : host.left,
		end: vertical ? host.bottom : host.right,
		span,
		sign,
	})
}

/**
 * Words the primary size of a splitter by default.
 * @param size - Primary percentage, 0 while the pane is collapsed.
 * @returns `Collapsed` at 0; otherwise the rounded percentage.
 * @example
 * describeSplitterSize(33.4) // '33%'
 */
export function describeSplitterSize(size: number): string {
	return size === 0 ? 'Collapsed' : `${Math.round(size)}%`
}

/**
 * Reads the splitter leaves a host declares, for the layer between the plugin option and the instance option.
 * @param element - Splitter host.
 * @returns Only the declared leaves; a size, bound, or step that is not a valid number reads as NaN so the constructor's validation refuses it.
 * @remarks
 * Numbers read through {@link parseMarkupNumber}; the two presence leaves only turn their option on.
 * @example
 * readSplitterMarkup(document.querySelector(`[${ATTRIBUTE_NAMES.veneer.splitter.host}]`))
 */
export function readSplitterMarkup(element: HTMLElement): VeneerSplitterOptions {
	const names = ATTRIBUTE_NAMES.veneer.splitter
	return {
		...(element.hasAttribute(names.size)
			? { size: parseMarkupNumber(element.getAttribute(names.size)) ?? NaN }
			: {}),
		...(element.hasAttribute(names.min)
			? { min: parseMarkupNumber(element.getAttribute(names.min)) ?? NaN }
			: {}),
		...(element.hasAttribute(names.max)
			? { max: parseMarkupNumber(element.getAttribute(names.max)) ?? NaN }
			: {}),
		...(element.hasAttribute(names.step)
			? { step: parseMarkupNumber(element.getAttribute(names.step)) ?? NaN }
			: {}),
		...(element.hasAttribute(names.vertical) ? { vertical: true } : {}),
		...(element.hasAttribute(names.collapsible) ? { collapsible: true } : {}),
	}
}

/**
 * Checks whether a value names one of the nine floater grid places.
 * @param value - Untrusted place candidate.
 * @returns True if the value is a declared floater place; false otherwise.
 * @example
 * isFloaterPlace('bottom-end') // true
 */
export function isFloaterPlace(value: unknown): value is VeneerFloaterPlace {
	return isString(value) && Object.hasOwn(VENEER_FLOATER_PLACES, value)
}

/**
 * Checks whether a value is a floater point of two finite fractions from 0 to 1.
 * @param value - Untrusted point candidate.
 * @returns True if the value is a plain record carrying only `inline` and `block` in `[0, 1]`; false otherwise.
 * @example
 * isFloaterPoint({ inline: 0.25, block: 0.75 }) // true
 */
export function isFloaterPoint(value: unknown): value is VeneerFloaterPoint {
	if (!isRecord(value)) return false
	return (
		Object.keys(value).length === 2 &&
		isFiniteNumber(value.inline) &&
		value.inline >= 0 &&
		value.inline <= 1 &&
		isFiniteNumber(value.block) &&
		value.block >= 0 &&
		value.block <= 1
	)
}

/**
 * Resolves a floater rest to its frozen fraction pair.
 * @param spot - Named place or free point.
 * @returns The place's grid fractions or a frozen point with `-0` normalized to `0`.
 * @example
 * resolveFloaterPoint('top-end') // { inline: 1, block: 0 }
 */
export function resolveFloaterPoint(spot: VeneerFloaterSpot): VeneerFloaterPoint {
	if (isString(spot)) return VENEER_FLOATER_PLACES[spot]
	return Object.freeze({
		inline: spot.inline === 0 ? 0 : spot.inline,
		block: spot.block === 0 ? 0 : spot.block,
	})
}

/**
 * Checks whether two floater rests name the same place or hold the same fractions.
 * @param first - First rest.
 * @param second - Second rest.
 * @returns True if both are the same place name or both are points with equal fractions; false otherwise.
 * @example
 * matchesFloaterSpot('bottom-end', 'bottom-end') // true
 */
export function matchesFloaterSpot(first: VeneerFloaterSpot, second: VeneerFloaterSpot): boolean {
	if (isString(first) || isString(second)) return first === second
	return first.inline === second.inline && first.block === second.block
}

/**
 * Resolves layered floater options so a higher layer's rest replaces a lower layer's rest while keeping single-layer conflicts for validation.
 * @param base - Lower-precedence options.
 * @param override - Higher-precedence options.
 * @returns The merged options record.
 * @example
 * resolveFloaterOptions({ place: 'top-start' }, { free: true, point: { inline: 0.2, block: 0.8 } })
 */
export function resolveFloaterOptions(
	base: VeneerFloaterOptions,
	override: VeneerFloaterOptions,
): VeneerFloaterOptions {
	const picked = pickDefined(override)
	const both =
		(base.place !== undefined && base.point !== undefined) ||
		(picked.place !== undefined && picked.point !== undefined)
	if (both) return { ...base, ...picked }
	const { place, point, ...rest } = base
	return {
		...rest,
		...(picked.point === undefined && place !== undefined ? { place } : {}),
		...(picked.place === undefined && point !== undefined ? { point } : {}),
		...picked,
	}
}

/**
 * Validates the floater host's position, single named button grip, and optional direct toolbar.
 * @param element - Floater host.
 * @returns The validated grip button and optional direct toolbar.
 * @throws Thrown for missing or duplicate grips, a grip inside `data-vn-rove` or `focusgroup`, a static host, or an unnamed grip.
 * @example
 * readFloaterAnatomy(document.querySelector(`[${ATTRIBUTE_NAMES.veneer.floater.host}]`))
 */
export function readFloaterAnatomy(element: HTMLElement): VeneerFloaterAnatomy {
	const names = ATTRIBUTE_NAMES.veneer.floater
	const grips = Array.from(element.querySelectorAll(`[${names.grip}]`))
	const grip = grips[0]
	if (!element.hasAttribute(names.host) || grips.length !== 1 || !isHTMLButtonElement(grip))
		throw new VeneerError('The floater host requires one button grip', {
			code: 'FLOATER_ANATOMY',
		})
	const group = grip.closest(`[${ATTRIBUTE_NAMES.veneer.rove.host}], [focusgroup]`)
	if (group !== null && element.contains(group))
		throw new VeneerError('The floater grip cannot stand inside a roving or focusgroup toolbar', {
			code: 'FLOATER_ANATOMY',
		})
	const realm = element.ownerDocument.defaultView ?? window
	if (realm.getComputedStyle(element).position === 'static')
		throw new VeneerError('The floater host requires a non-static CSS position', {
			code: 'FLOATER_ANATOMY',
		})
	const walker = grip.ownerDocument.createTreeWalker(grip, NodeFilter.SHOW_TEXT, (node) => {
		const parent = node.parentElement
		const hidden = parent?.closest('[aria-hidden="true"], [hidden]')
		return (node.textContent ?? '').trim() !== '' && !(hidden && grip.contains(hidden))
			? NodeFilter.FILTER_ACCEPT
			: NodeFilter.FILTER_REJECT
	})
	if (!hasAuthoredName(grip) && walker.nextNode() === null)
		throw new VeneerError('The floater grip requires an authored accessible name', {
			code: 'FLOATER_NAME',
		})
	const toolbar = Array.from(element.children).find(
		(child): child is HTMLElement =>
			isHTMLElement(child) && child.getAttribute('role') === 'toolbar',
	)
	return Object.freeze({ grip, toolbar })
}

/**
 * Measures a floater host's free room in CSS pixels by reading it at fractions 0 and 1, then restores its attributes.
 * @param element - Floater host with transitions suspended.
 * @returns The free inline and block spans in CSS pixels and the physical inline sign.
 * @example
 * readFloaterGeometry(host)
 */
export function readFloaterGeometry(element: HTMLElement): VeneerFloaterGeometry {
	const previousInline = element.getAttribute(ATTRIBUTE_NAMES.veneer.floater.inline)
	const previousBlock = element.getAttribute(ATTRIBUTE_NAMES.veneer.floater.block)
	try {
		element.setAttribute(ATTRIBUTE_NAMES.veneer.floater.inline, '0')
		element.setAttribute(ATTRIBUTE_NAMES.veneer.floater.block, '0')
		const start = element.getBoundingClientRect()
		element.setAttribute(ATTRIBUTE_NAMES.veneer.floater.inline, '1')
		element.setAttribute(ATTRIBUTE_NAMES.veneer.floater.block, '1')
		const end = element.getBoundingClientRect()
		const dx = end.left - start.left
		const dy = end.top - start.top
		const realm = element.ownerDocument.defaultView ?? window
		const sign =
			dx < -0.5 ? -1 : dx > 0.5 ? 1 : realm.getComputedStyle(element).direction === 'rtl' ? -1 : 1
		return Object.freeze({
			inline: Math.abs(dx),
			block: Math.abs(dy),
			sign,
		})
	} finally {
		if (previousInline === null) element.removeAttribute(ATTRIBUTE_NAMES.veneer.floater.inline)
		else element.setAttribute(ATTRIBUTE_NAMES.veneer.floater.inline, previousInline)
		if (previousBlock === null) element.removeAttribute(ATTRIBUTE_NAMES.veneer.floater.block)
		else element.setAttribute(ATTRIBUTE_NAMES.veneer.floater.block, previousBlock)
	}
}

/**
 * Reads the floater leaves a host declares, for the layer between the plugin option and the instance option.
 * @param element - Floater host.
 * @returns Only the declared leaves; invalid numbers read as NaN so constructor validation refuses them.
 * @throws Thrown for an unknown place or an empty or unknown places list: VeneerError with code FLOATER_OPTIONS.
 * @example
 * readFloaterMarkup(document.querySelector(`[${ATTRIBUTE_NAMES.veneer.floater.host}]`))
 */
export function readFloaterMarkup(element: HTMLElement): VeneerFloaterOptions {
	const names = ATTRIBUTE_NAMES.veneer.floater
	const rawPlace = element.getAttribute(names.place)
	if (rawPlace !== null && !isFloaterPlace(rawPlace))
		throw new VeneerError('The floater place must name one of the nine grid places', {
			code: 'FLOATER_OPTIONS',
			context: { place: rawPlace },
		})
	const rawPlaces = element.getAttribute(names.places)
	const tokens = rawPlaces === null ? undefined : rawPlaces.trim().split(/\s+/u).filter(Boolean)
	if (tokens !== undefined && (tokens.length === 0 || !tokens.every(isFloaterPlace)))
		throw new VeneerError('The floater places list must name one or more valid grid places', {
			code: 'FLOATER_OPTIONS',
			context: { places: rawPlaces },
		})
	const places = tokens?.filter(isFloaterPlace)
	const hasInline = element.hasAttribute(names.inline)
	const hasBlock = element.hasAttribute(names.block)
	const point =
		hasInline || hasBlock
			? Object.freeze({
					inline: hasInline ? (parseMarkupNumber(element.getAttribute(names.inline)) ?? NaN) : NaN,
					block: hasBlock ? (parseMarkupNumber(element.getAttribute(names.block)) ?? NaN) : NaN,
				})
			: undefined
	return {
		...(rawPlace !== null ? { place: rawPlace } : {}),
		...(point !== undefined ? { point } : {}),
		...(places !== undefined ? { places: Object.freeze(places) } : {}),
		...(element.hasAttribute(names.free) ? { free: true } : {}),
		...(element.hasAttribute(names.step)
			? { step: parseMarkupNumber(element.getAttribute(names.step)) ?? NaN }
			: {}),
	}
}

/**
 * Computes the point that a snap release is measured from: the pointer's whole travel, led by its last movement.
 * @param gesture - Moved gesture with its start, geometry, and traces.
 * @param time - Time of the release event in milliseconds. A trace older than `VENEER_FLOATER_LEAD.time` adds no lead, so a pointer that rests before it lets go adds none.
 * @returns A frozen point of two fractions from 0 to 1.
 * @example
 * computeFloaterRelease(gesture, event.timeStamp)
 */
export function computeFloaterRelease(
	gesture: Omit<VeneerFloaterGesture, 'observers'>,
	time: number,
): VeneerFloaterPoint {
	const { geometry, start, traces } = gesture
	const last = traces.at(-1)
	if (last === undefined) return start
	const first = traces.find((trace) => time - trace.time <= VENEER_FLOATER_LEAD.time) ?? last
	const [inline, block] = (
		[
			[start.inline, last.x - gesture.x, last.x - first.x, geometry.inline * geometry.sign],
			[start.block, last.y - gesture.y, last.y - first.y, geometry.block],
		] as const
	).map(([origin, travel, lead, room]) => {
		if (room === 0) return origin
		const { limit } = VENEER_FLOATER_LEAD
		const share = Math.max(-limit, Math.min(limit, lead / room))
		return Math.max(0, Math.min(1, origin + travel / room + share))
	})
	return Object.freeze({ inline: inline ?? start.inline, block: block ?? start.block })
}

/**
 * Computes the listed floater place nearest to a fraction pair, breaking ties by list order.
 * @param point - Release fractions from 0 to 1.
 * @param places - Nonempty ordered reachable places.
 * @returns The nearest listed place, or the earlier one on a tie.
 * @throws Thrown when `places` is empty: VeneerError with code FLOATER_OPTIONS.
 * @example
 * computeFloaterNearest({ inline: 0.9, block: 0.1 }, ['top-start', 'top-end', 'bottom-end']) // 'top-end'
 */
export function computeFloaterNearest(
	point: VeneerFloaterPoint,
	places: readonly VeneerFloaterPlace[],
): VeneerFloaterPlace {
	const best = places.reduce<
		{ readonly place: VeneerFloaterPlace; readonly distance: number } | undefined
	>((winner, candidate) => {
		const target = VENEER_FLOATER_PLACES[candidate]
		const di = target.inline - point.inline
		const db = target.block - point.block
		const distance = di * di + db * db
		return winner !== undefined && winner.distance <= distance
			? winner
			: { place: candidate, distance }
	}, undefined)
	if (best === undefined)
		throw new VeneerError('The floater places list must not be empty', { code: 'FLOATER_OPTIONS' })
	return best.place
}

/**
 * Computes the next listed floater place for a grip press.
 * @param from - Current rest.
 * @param places - Ordered reachable places.
 * @returns The next place wrapping to the first, the first for an unlisted place or point, or undefined when `places` holds only `from`.
 * @example
 * computeFloaterPress('top-start', ['top-start', 'bottom-end']) // 'bottom-end'
 */
export function computeFloaterPress(
	from: VeneerFloaterSpot,
	places: readonly VeneerFloaterPlace[],
): VeneerFloaterPlace | undefined {
	const first = places[0]
	if (first === undefined) return undefined
	if (!isString(from)) return first
	const index = places.indexOf(from)
	if (index < 0) return first
	const next = places[(index + 1) % places.length]
	return next === undefined || next === from ? undefined : next
}

/**
 * Computes the floater rest reached by one arrow key in either snap or free form.
 * @param from - Current rest.
 * @param key - Arrow key name.
 * @param options - Reachable places, free switch, percentage step, and RTL flag.
 * @returns The next place or clamped point, or undefined when nothing lies in the key's direction.
 * @example
 * computeFloaterStep('bottom-end', 'ArrowLeft', { places: ['bottom-start', 'bottom', 'bottom-end'], free: false, step: 5, rtl: false }) // 'bottom'
 */
export function computeFloaterStep(
	from: VeneerFloaterSpot,
	key: string,
	options: VeneerFloaterStepOptions,
): VeneerFloaterSpot | undefined {
	const direction = new Map<string, readonly ['inline' | 'block', 1 | -1]>([
		['ArrowRight', ['inline', options.rtl ? -1 : 1]],
		['ArrowLeft', ['inline', options.rtl ? 1 : -1]],
		['ArrowUp', ['block', -1]],
		['ArrowDown', ['block', 1]],
	]).get(key)
	if (direction === undefined) return undefined
	const [axis, delta] = direction
	const origin = resolveFloaterPoint(from)
	if (options.free) {
		const shift = (delta * options.step) / 100
		const inline =
			axis === 'inline'
				? Math.max(0, Math.min(1, Math.round((origin.inline + shift) * 1_000_000) / 1_000_000))
				: origin.inline
		const block =
			axis === 'block'
				? Math.max(0, Math.min(1, Math.round((origin.block + shift) * 1_000_000) / 1_000_000))
				: origin.block
		if (inline === origin.inline && block === origin.block) return undefined
		return Object.freeze({ inline: inline === 0 ? 0 : inline, block: block === 0 ? 0 : block })
	}
	const best = options.places.reduce<
		| { readonly place: VeneerFloaterPlace; readonly cross: number; readonly along: number }
		| undefined
	>((winner, candidate) => {
		const target = VENEER_FLOATER_PLACES[candidate]
		const along =
			axis === 'inline'
				? (target.inline - origin.inline) * delta
				: (target.block - origin.block) * delta
		if (along <= 0) return winner
		const cross =
			axis === 'inline'
				? Math.abs(target.block - origin.block)
				: Math.abs(target.inline - origin.inline)
		if (
			winner !== undefined &&
			(winner.cross < cross || (winner.cross === cross && winner.along <= along))
		)
			return winner
		return { place: candidate, cross, along }
	}, undefined)
	return best?.place
}

/**
 * Validates the direct two-range anatomy and shared numeric scale of an interval host.
 * @param element - Marked `data-vn-interval` host.
 * @returns The validated low and high inputs with their shared `min`, `max`, and `step`.
 * @throws Thrown when the host lacks the marker, carries `range-vertical`, holds anything other than two direct range inputs, declares invalid or unequal bounds or steps, or omits `min` beside a `value` attribute off the multiples of a numeric step: VeneerError with code INTERVAL_ANATOMY.
 * @example
 * readIntervalAnatomy(host) // { low, high, min: 40, max: 100, step: 1 }
 */
export function readIntervalAnatomy(element: HTMLElement): VeneerIntervalAnatomy {
	const children = Array.from(element.children)
	const first = children[0]
	const second = children[1]
	const vertical = CLASS_NAMES.veneer.components.range.vertical
	if (
		!element.hasAttribute(ATTRIBUTE_NAMES.veneer.interval.host) ||
		element.classList.contains(vertical) ||
		children.length !== 2 ||
		!isHTMLInputElement(first) ||
		!isHTMLInputElement(second) ||
		first.type !== 'range' ||
		second.type !== 'range' ||
		first.classList.contains(vertical) ||
		second.classList.contains(vertical)
	)
		throw new VeneerError('The interval host requires exactly two direct horizontal range inputs', {
			code: 'INTERVAL_ANATOMY',
		})
	const [minLow, minHigh] = [first.min, second.min].map((raw) =>
		raw === '' ? 0 : parseMarkupNumber(raw),
	)
	const [maxLow, maxHigh] = [first.max, second.max].map((raw) =>
		raw === '' ? 100 : parseMarkupNumber(raw),
	)
	const [stepLow, stepHigh] = [first.step, second.step].map((raw): number | 'any' | undefined => {
		if (raw === '') return 1
		if (raw.toLowerCase() === 'any') return 'any'
		const parsed = parseMarkupNumber(raw)
		return parsed !== undefined && parsed > 0 ? parsed : undefined
	})
	if (
		minLow === undefined ||
		minHigh === undefined ||
		maxLow === undefined ||
		maxHigh === undefined ||
		stepLow === undefined ||
		stepHigh === undefined ||
		minLow !== minHigh ||
		maxLow !== maxHigh ||
		stepLow !== stepHigh ||
		maxLow <= minLow
	)
		throw new VeneerError(
			'Both interval range inputs must share a valid min, max, and step with max over min',
			{ code: 'INTERVAL_ANATOMY' },
		)
	// A range input without `min` steps from its `value` attribute, not from 0. The tolerance covers
	// the binary error of the product alone, so it holds at every size of value.
	if (
		stepLow !== 'any' &&
		[first, second]
			.filter((input) => input.min === '')
			.map((input) => parseMarkupNumber(input.defaultValue) ?? 0)
			.some(
				(value) =>
					Math.abs(value - Math.round(value / stepLow) * stepLow) >
					2 * Number.EPSILON * Math.abs(value),
			)
	)
		throw new VeneerError(
			'An interval range input without a min must carry a value that is a multiple of the step',
			{ code: 'INTERVAL_ANATOMY' },
		)
	return Object.freeze({ low: first, high: second, min: minLow, max: maxLow, step: stepLow })
}

/**
 * Reads the interval leaves a host declares, for the layer between the plugin option and the instance option.
 * @param element - Interval host.
 * @returns Only the declared leaves; a `data-vn-gap` that is not a valid number reads as NaN so the constructor's validation refuses it.
 * @remarks
 * Reads `data-vn-gap` through {@link parseMarkupNumber}.
 * @example
 * readIntervalMarkup(host) // { gap: 5 }
 */
export function readIntervalMarkup(element: HTMLElement): VeneerIntervalOptions {
	const name = ATTRIBUTE_NAMES.veneer.interval.gap
	return element.hasAttribute(name)
		? { gap: parseMarkupNumber(element.getAttribute(name)) ?? NaN }
		: {}
}

/**
 * Counts the decimal places in the canonical text of a finite number, its exponent included.
 * @param value - Finite number.
 * @returns The count of decimal places, and 0 for an integer.
 * @example
 * countDecimals(0.125) // 3
 * countDecimals(3e-16) // 16
 */
export function countDecimals(value: number): number {
	const [digits = '', exponent = '0'] = String(value).split('e')
	const fraction = digits.split('.')[1] ?? ''
	return Math.max(0, fraction.length - Number(exponent))
}

/**
 * Rounds a number to a count of decimal places.
 * @param value - Number to round.
 * @param count - Integer count of decimal places, 0 or more.
 * @returns The rounded number, or `value` as given for a count past 100, the most that `Number.prototype.toFixed` takes.
 * @example
 * roundDecimals(0.1 + 0.2, 1) // 0.3
 */
export function roundDecimals(value: number, count: number): number {
	return count > 100 ? value : Number(value.toFixed(count))
}

/**
 * Settles two interval values against the scale and least gap, holding one end and yielding the other.
 * @param low - Candidate low value.
 * @param high - Candidate high value.
 * @param scale - Shared `min`, `max`, and `step` of both inputs.
 * @param gap - Validated nonnegative gap.
 * @param anchor - Which end holds when the two values cross: `'high'` for boot, refresh, reset, or low moves, and `'low'` for high moves. Default: `'high'`.
 * @returns The frozen `[low, high]` pair satisfying `low <= high - gap` inside `[min, max]`, each sum rounded to the larger decimal count of its operands. For a numeric step, neither value passes the last grid point at or under `max`. A zero is never negative.
 * @example
 * computeIntervalValues(80, 60, { min: 40, max: 100, step: 5 }, 10) // [50, 60]
 */
export function computeIntervalValues(
	low: number,
	high: number,
	scale: Pick<VeneerIntervalAnatomy, 'min' | 'max' | 'step'>,
	gap: number,
	anchor: 'low' | 'high' = 'high',
): readonly [number, number] {
	const { min, max, step } = scale
	const digits = step === 'any' ? 0 : Math.max(countDecimals(min), countDecimals(step))
	const spare = countDecimals(gap)
	const safeLow = Number.isFinite(low) ? low : min
	const safeHigh = Number.isFinite(high) ? high : max
	// The nearest grid point to `max` can stand past it. Decimal rounding makes that comparison exact,
	// and a plain sum past a hundred places takes a tolerance for its binary error.
	const slack = step === 'any' || digits <= 100 ? 0 : step * 1e-6
	const steps = step === 'any' ? 0 : Math.round((max - min) / step)
	const nearest = step === 'any' ? max : roundDecimals(min + steps * step, digits)
	const last =
		step === 'any' || nearest - max <= slack
			? Math.min(max, nearest)
			: roundDecimals(min + (steps - 1) * step, digits)
	const [primaryCandidate, secondaryOffset] =
		anchor === 'low'
			? [Math.min(safeLow, roundDecimals(last - gap, Math.max(countDecimals(last), spare))), gap]
			: [Math.max(roundDecimals(min + gap, Math.max(countDecimals(min), spare)), safeHigh), -gap]
	const primaryBounded = Math.max(min, Math.min(last, primaryCandidate))
	const primary =
		step === 'any'
			? primaryBounded
			: Math.min(
					last,
					roundDecimals(min + Math.round((primaryBounded - min) / step) * step, digits),
				)
	const limit = roundDecimals(primary + secondaryOffset, Math.max(countDecimals(primary), spare))
	const secondaryCandidate = anchor === 'low' ? Math.max(limit, safeHigh) : Math.min(safeLow, limit)
	const secondaryBounded = Math.max(min, Math.min(last, secondaryCandidate))
	const secondary =
		step === 'any'
			? secondaryBounded
			: Math.min(
					last,
					roundDecimals(min + Math.round((secondaryBounded - min) / step) * step, digits),
				)
	// Adding 0 turns a negative zero into 0 and keeps every other number.
	return Object.freeze(
		anchor === 'low' ? [primary + 0, secondary + 0] : [secondary + 0, primary + 0],
	)
}

/**
 * Reads the toast stack leaves a host declares, for the layer between the plugin option and the instance option.
 * @param element - Stack host.
 * @returns Only the declared leaves; a limit or a delay that is not a valid number reads as NaN so the constructor's validation refuses it.
 * @throws Thrown for an order other than ascending or descending: VeneerError with code TOASTER_OPTIONS.
 * @remarks
 * The limit and the delay read through {@link parseMarkupNumber}; the swipe and overlay presences only turn their options on.
 * @example
 * readToasterMarkup(document.querySelector(`[${ATTRIBUTE_NAMES.veneer.toaster.host}]`))
 */
export function readToasterMarkup(element: HTMLElement): VeneerToasterOptions {
	const names = ATTRIBUTE_NAMES.veneer.toaster
	const order = element.getAttribute(names.order)
	if (order !== null && order !== 'ascending' && order !== 'descending')
		throw new VeneerError('Toast order must be ascending or descending', {
			code: 'TOASTER_OPTIONS',
			context: { order },
		})
	return {
		...(element.hasAttribute(names.limit)
			? { limit: parseMarkupNumber(element.getAttribute(names.limit)) ?? NaN }
			: {}),
		...(element.hasAttribute(names.delay)
			? { delay: parseMarkupNumber(element.getAttribute(names.delay)) ?? NaN }
			: {}),
		...(order === null ? {} : { order }),
		...(element.hasAttribute(names.swipeable) ? { swipeable: true } : {}),
		...(element.hasAttribute(names.shortcut)
			? { shortcut: element.getAttribute(names.shortcut) ?? '' }
			: {}),
		...(element.hasAttribute(names.overlay) ? { overlay: true } : {}),
	}
}

/**
 * Reads the clock leaves a host declares, for the layer between the plugin option and the instance option.
 * @param element - Clock host.
 * @returns Only the declared leaves; the constructor's validation refuses an unknown zone.
 * @throws Thrown for a unit other than minute or second, or a dial id that names no element: VeneerError with code CLOCK_OPTIONS.
 * @example
 * readClockMarkup(host) // { unit: 'second', zone: 'Europe/Amsterdam' }
 */
export function readClockMarkup(element: HTMLElement): VeneerClockOptions {
	const names = ATTRIBUTE_NAMES.veneer.clock
	const unit = element.getAttribute(names.unit)
	const zone = element.getAttribute(names.zone)
	const id = element.getAttribute(names.dial)
	const dial = id === null ? null : element.ownerDocument.getElementById(id)
	if ((unit !== null && unit !== 'minute' && unit !== 'second') || (id !== null && dial === null))
		throw new VeneerError(
			'The unit of a clock must be minute or second, and its dial must be the id of an element',
			{ code: 'CLOCK_OPTIONS', context: { unit, dial: id } },
		)
	return {
		...(unit === null ? {} : { unit }),
		...(zone === null ? {} : { zone }),
		...(dial === null ? {} : { dial }),
	}
}

/**
 * Computes the time of day in a zone and the zone's offset from UTC at an instant.
 * @param instant - Epoch milliseconds.
 * @param zone - IANA time zone name. Default: the reader's zone.
 * @returns The hour, the minute, the second, and the offset in minutes.
 * @throws Thrown when the browser knows no such zone: RangeError.
 * @example
 * computeClockTime(Date.UTC(2026, 9, 7, 12, 30), 'Europe/Amsterdam') // { hour: 14, minute: 30, second: 0, offset: 120 }
 */
export function computeClockTime(instant: number, zone?: string): VeneerClockTime {
	const parts = new Map(
		new Intl.DateTimeFormat('en-US-u-ca-gregory-nu-latn', {
			timeZone: zone,
			hourCycle: 'h23',
			year: 'numeric',
			month: 'numeric',
			day: 'numeric',
			hour: 'numeric',
			minute: 'numeric',
			second: 'numeric',
		})
			.formatToParts(instant)
			.map(({ type, value }) => [type, Number(value)]),
	)
	const [year = 0, month = 0, day = 0, hour = 0, minute = 0, second = 0] = (
		['year', 'month', 'day', 'hour', 'minute', 'second'] as const
	).map((name) => parts.get(name))
	const local = Date.UTC(year, month - 1, day, hour, minute, second)
	return Object.freeze({
		hour,
		minute,
		second,
		offset: (local - Math.floor(instant / 1000) * 1000) / 60_000,
	})
}

/**
 * Reads the language that governs an element's text.
 * @param element - Element whose text the language formats.
 * @returns The closest `lang` attribute, or the language of the document's window where that one is empty or absent.
 * @example
 * readLanguage(document.body) // 'en'
 */
export function readLanguage(element: Element): string {
	return (
		element.closest('[lang]')?.getAttribute('lang') ||
		(element.ownerDocument.defaultView ?? window).navigator.language
	)
}

/**
 * Writes an element's text only where it differs, so an equal text replaces no node.
 * @param element - Element that takes the text.
 * @param text - Text to hold.
 * @example
 * writeText(document.createElement('span'), '0:05')
 */
export function writeText(element: Element, text: string): void {
	if (element.textContent !== text) element.textContent = text
}

/**
 * Writes a toned status line's `data-vn-tone`, direct mark classes, and words part, each only where it differs.
 * @param line - Status line element that takes `data-vn-tone`. The words part is `line` where it matches `[role="status"], output`, else its first such descendant, else the element after its mark; a line with no words part changes nothing.
 * @param text - Sentence to write through {@link writeText}. An empty line is `''` (empty string with no text or child nodes), which matches CSS `:empty` and hides a leading `.status-dot`; white space alone does not match `:empty`.
 * @param tone - Theme-color key written to `data-vn-tone`. Default: `'secondary'`.
 * @param busy - If `true`, switches a direct child `.status-dot` or `.spinner-border` mark to `spinner-border spinner-border-sm`; if `false`, to `status-dot`. Default: `false`.
 * @remarks
 * Never writes `aria-busy`, moves focus, or holds state. When `line` itself is the words part, no direct child mark is written because writing `line.textContent` replaces child nodes when the text differs.
 * @example
 * writeStatus(document.createElement('output'), 'Saved', 'success')
 */
export function writeStatus(
	line: HTMLElement,
	text: string,
	tone: VeneerTone = 'secondary',
	busy = false,
): void {
	const dot = CLASS_NAMES.veneer.components.status.dot
	const spinner = CLASS_NAMES.bootstrap.components.spinner.border.base
	const small = CLASS_NAMES.bootstrap.components.spinner.border.sm
	const mark = [...line.children].find(
		(child) => child.classList.contains(dot) || child.classList.contains(spinner),
	)
	const words = line.matches('[role="status"], output')
		? line
		: (line.querySelector('[role="status"], output') ?? mark?.nextElementSibling)
	if (words === null || words === undefined) return
	const toneAttribute = ATTRIBUTE_NAMES.veneer.tone
	if (line.getAttribute(toneAttribute) !== tone) line.setAttribute(toneAttribute, tone)
	if (mark !== undefined && words !== line) {
		if (busy) {
			if (mark.classList.contains(dot)) mark.classList.remove(dot)
			if (!mark.classList.contains(spinner)) mark.classList.add(spinner)
			if (!mark.classList.contains(small)) mark.classList.add(small)
		} else {
			if (mark.classList.contains(spinner)) mark.classList.remove(spinner)
			if (mark.classList.contains(small)) mark.classList.remove(small)
			if (!mark.classList.contains(dot)) mark.classList.add(dot)
		}
	}
	writeText(words, text)
}

/**
 * Computes the whole local months between two dates.
 * @param earlier - Earlier date.
 * @param later - Later date.
 * @returns The count; a month is whole from the day of the month that the earlier date holds.
 * @example
 * computeMonthCount(new Date(2026, 0, 31), new Date(2026, 2, 30)) // 1
 */
export function computeMonthCount(earlier: Date, later: Date): number {
	return (
		(later.getFullYear() - earlier.getFullYear()) * 12 +
		later.getMonth() -
		earlier.getMonth() -
		Number(later.getDate() < earlier.getDate())
	)
}

/**
 * Reads the timer leaves a host declares, for the layer between the plugin option and the instance option.
 * @param element - Timer host.
 * @returns Only the declared leaves; a duration or a mark that is not a valid number reads as NaN, and a deadline that is no date as an invalid date, so the constructor's validation refuses it.
 * @throws Thrown when the id of what follows names no element: VeneerError with code TIMER_OPTIONS.
 * @remarks
 * The duration and the marks read through {@link parseMarkupNumber}.
 * @example
 * readTimerMarkup(host) // { duration: 300000, marks: [60000, 10000] }
 */
export function readTimerMarkup(element: HTMLElement): VeneerTimerOptions {
	const names = ATTRIBUTE_NAMES.veneer.timer
	const deadline = element.getAttribute(names.deadline)
	const marks = element.getAttribute(names.marks)
	const id = element.getAttribute(names.next)
	const next = id === null ? null : element.ownerDocument.getElementById(id)
	if (id !== null && next === null)
		throw new VeneerError('What follows a timer must be the id of an element', {
			code: 'TIMER_OPTIONS',
			context: { next: id },
		})
	return {
		...(element.hasAttribute(names.duration)
			? { duration: parseMarkupNumber(element.getAttribute(names.duration)) ?? NaN }
			: {}),
		...(deadline === null ? {} : { deadline: new Date(deadline) }),
		...(marks === null
			? {}
			: {
					marks: marks
						.split(/\s+/u)
						.filter(Boolean)
						.map((mark) => parseMarkupNumber(mark) ?? NaN),
				}),
		...(next === null ? {} : { next }),
	}
}

/**
 * Reads the password leaves a host declares, for the layer between the plugin option and the instance option.
 * @param element - Password host.
 * @returns Only the declared leaves: `duration` when `data-vn-password-duration` holds a valid number.
 * @remarks
 * The duration reads through {@link parseMarkupNumber}.
 * @example
 * readPasswordMarkup(host) // { duration: 8000 }
 */
export function readPasswordMarkup(element: HTMLElement): VeneerPasswordOptions {
	const duration = parseMarkupNumber(element.getAttribute(ATTRIBUTE_NAMES.veneer.password.duration))
	return duration === undefined ? {} : { duration }
}

/**
 * Reads what a password rule says in the validation message of the browser while it is unmet.
 * @param element - Rule that carries `data-vn-password-rule`.
 * @returns The sentence that `data-vn-password-required` holds, or else the text of the rule on one line without its state word; the name of the rule where no text stands, because an empty message lets the form submit.
 * @example
 * readPasswordLabel(rule) // 'At least 12 characters'
 */
export function readPasswordLabel(element: HTMLElement): string {
	const names = ATTRIBUTE_NAMES.veneer.password
	const sentence = element.getAttribute(names.required)?.trim() ?? ''
	if (sentence !== '') return sentence
	const copy = element.cloneNode(true)
	if (isHTMLElement(copy))
		for (const word of copy.querySelectorAll(`[${names.word}]`)) word.remove()
	const text = (copy.textContent ?? '').replaceAll(/\s+/gu, ' ').trim()
	return text === '' ? (element.getAttribute(names.rule) ?? 'rule') : text
}

/**
 * Describes the state of a password rule, or the count of met rules, in English.
 * @param notice - Word to write, with the count of met rules and of all rules.
 * @returns The word of one rule, or the sentence of the level.
 * @example
 * describePasswordNotice({ reason: 'level', level: 3, total: 6 }) // '3 of 6 rules met'
 */
export function describePasswordNotice(notice: VeneerPasswordNotice): string {
	switch (notice.reason) {
		case 'met':
			return 'Met'
		case 'unmet':
			return 'Not met'
		case 'level':
			return `${notice.level} of ${notice.total} ${notice.total === 1 ? 'rule' : 'rules'} met`
	}
}

/**
 * Reads how many entries each day holds in the list that a calendar host names.
 * @param element - Calendar host.
 * @returns The count of each marked day; undefined where the host names no list or its id names no element.
 * @remarks
 * A mark counts each `time` element whose `datetime` starts with a day; a time of day alone counts for none.
 * @example
 * readCalendarMarks(host)?.get('2027-03-03') // 2
 */
export function readCalendarMarks(element: HTMLElement): ReadonlyMap<string, number> | undefined {
	const id = element.getAttribute(ATTRIBUTE_NAMES.veneer.calendar.marks)
	const list = id === null ? null : element.ownerDocument.getElementById(id)
	if (list === null) return undefined
	const days = Array.from(list.querySelectorAll('time[datetime]'), (time) =>
		time.getAttribute('datetime')?.slice(0, 10),
	).filter(isCalendarDay)
	return new Map(
		Array.from(
			Map.groupBy(days, (day) => day),
			([day, entries]) => [day, entries.length],
		),
	)
}

/**
 * Moves a calendar day by a count of days.
 * @param day - Day as `YYYY-MM-DD`.
 * @param count - Days to move by; a negative count moves back.
 * @returns The day reached; the same day where the move leaves the years 0000 to 9999.
 * @example
 * shiftCalendarDay('2028-02-28', 1) // '2028-02-29'
 */
export function shiftCalendarDay(day: string, count: number): string {
	const date = new Date(`${day}T00:00:00Z`)
	date.setUTCDate(date.getUTCDate() + count)
	const moved = date.toISOString().slice(0, 10)
	return isCalendarDay(moved) ? moved : day
}

/**
 * Moves a calendar day by a count of months.
 * @param day - Day as `YYYY-MM-DD`.
 * @param count - Months to move by; a negative count moves back.
 * @returns The same day of the month reached, or the last day of a shorter month; the day itself where the move leaves the years 0000 to 9999.
 * @example
 * shiftCalendarMonth('2027-03-31', -1) // '2027-02-28'
 */
export function shiftCalendarMonth(day: string, count: number): string {
	const first = new Date(`${day.slice(0, 7)}-01T00:00:00Z`)
	first.setUTCMonth(first.getUTCMonth() + count)
	const month = first.toISOString().slice(0, 7)
	if (!isCalendarDay(`${month}-01`)) return day
	first.setUTCMonth(first.getUTCMonth() + 1, 0)
	return `${month}-${String(Math.min(Number(day.slice(8)), first.getUTCDate())).padStart(2, '0')}`
}

/**
 * Reads the calendar leaves a host declares, for the layer between the plugin option and the instance option.
 * @param element - Calendar host.
 * @returns Only the declared leaves; the `data-vn-calendar-ranged` presence only turns the range on.
 * @throws Thrown when the id of the marks names no element, or a refused day is no date: VeneerError with code CALENDAR_OPTIONS.
 * @remarks
 * The marks read through {@link readCalendarMarks}.
 * @example
 * readCalendarMarkup(host).month // '2027-03'
 */
export function readCalendarMarkup(element: HTMLElement): VeneerCalendarOptions {
	const names = ATTRIBUTE_NAMES.veneer.calendar
	const month = element.getAttribute(names.month)
	const min = element.getAttribute(names.min)
	const max = element.getAttribute(names.max)
	const refuse = element.getAttribute(names.refuse)
	const refused = new Set(refuse?.split(/\s+/u).filter(Boolean))
	const id = element.getAttribute(names.marks)
	const marks = readCalendarMarks(element)
	if ((id !== null && marks === undefined) || ![...refused].every(isCalendarDay))
		throw new VeneerError(
			'The marks of a calendar must be the id of an element, and each refused day a date',
			{ code: 'CALENDAR_OPTIONS', context: { marks: id, refuse } },
		)
	return {
		...(month === null ? {} : { month }),
		...(min === null ? {} : { min }),
		...(max === null ? {} : { max }),
		...(element.hasAttribute(names.ranged) ? { ranged: true } : {}),
		...(refuse === null ? {} : { refuse: refused.has.bind(refused) }),
		...(marks === undefined ? {} : { marks }),
	}
}

/**
 * Describes the count of entries of a marked day in English.
 * @param count - Entries of the day.
 * @returns The count and its noun.
 * @example
 * describeCalendarCount(2) // '2 entries'
 */
export function describeCalendarCount(count: number): string {
	return `${count} ${count === 1 ? 'entry' : 'entries'}`
}

/**
 * Describes the step a wizard shows, a move it refuses, or a finished marker in English.
 * @param notice - Occasion with the step's label, its position, and the count of refused fields.
 * @returns The status sentence, or the word a finished marker adds to its name.
 * @example
 * describeWizardNotice({ reason: 'step', label: 'Pickup', position: 2, total: 4, refused: 0 }) // 'Step 2 of 4: Pickup'
 */
export function describeWizardNotice(notice: VeneerWizardNotice): string {
	switch (notice.reason) {
		case 'step':
			return `Step ${notice.position} of ${notice.total}: ${notice.label}`
		case 'refusal':
			return notice.refused === 1
				? `${notice.label}: 1 field needs attention.`
				: `${notice.label}: ${notice.refused} fields need attention.`
		case 'completed':
			return 'Completed'
	}
}

/**
 * Reads the player leaves a host declares, for the layer between the plugin option and the instance option.
 * @param element - Player host.
 * @returns Only the declared leaves: `exclusive` when the host carries `data-vn-player-exclusive`, whose presence only turns it on.
 * @example
 * readPlayerMarkup(host) // { exclusive: true }
 */
export function readPlayerMarkup(element: HTMLElement): VeneerPlayerOptions {
	return element.hasAttribute(ATTRIBUTE_NAMES.veneer.player.exclusive) ? { exclusive: true } : {}
}

/**
 * Reads the heading level an editor host declares, for the layer between the plugin option and the instance option.
 * @param element - Editor host.
 * @returns The level when `data-vn-editor-level` names 1 to 6; no leaf otherwise.
 * @example
 * readEditorMarkup(host) // { level: 3 }
 */
export function readEditorMarkup(element: HTMLElement): VeneerEditorOptions {
	const value = element.getAttribute(ATTRIBUTE_NAMES.veneer.editor.level)
	const level = ([1, 2, 3, 4, 5, 6] as const).find((entry) => String(entry) === value)
	return level === undefined ? {} : { level }
}

/**
 * Renders a length of time as hours, minutes, and seconds at a width that holds up to 99 hours.
 * @param milliseconds - Length to render; the digits after the last one are cut.
 * @param digits - Digits of the second after its point, 0 to 3. Default: 0.
 * @returns The text, such as `00:01:05.3`.
 * @example
 * renderTimerDuration(65_340, 1) // '00:01:05.3'
 */
export function renderTimerDuration(milliseconds: number, digits = 0): string {
	const total = Math.max(0, Math.floor(milliseconds))
	const fields = [
		Math.floor(total / 3_600_000),
		Math.floor(total / 60_000) % 60,
		Math.floor(total / 1000) % 60,
	].map((field) => String(field).padStart(2, '0'))
	const rest = String(total % 1000)
		.padStart(3, '0')
		.slice(0, digits)
	return `${fields.join(':')}${rest === '' ? '' : `.${rest}`}`
}

/**
 * Reads the token field leaves a host declares, for the layer between the plugin option and the instance option.
 * @param element - Token field host.
 * @returns Only the declared leaves: a limit that is not a valid number reads as NaN, so the constructor refuses it, `strict` when the host carries `data-vn-strict`, whose presence only turns the rule on, and `min` when `data-vn-min` holds a valid number.
 * @example
 * readTaggerMarkup(document.querySelector(`[${ATTRIBUTE_NAMES.veneer.tagger.host}]`))
 */
export function readTaggerMarkup(element: HTMLElement): VeneerTaggerOptions {
	const names = ATTRIBUTE_NAMES.veneer.tagger
	const min = parseMarkupNumber(element.getAttribute(ATTRIBUTE_NAMES.veneer.autocomplete.min))
	return {
		...(element.hasAttribute(names.limit)
			? { limit: parseMarkupNumber(element.getAttribute(names.limit)) ?? NaN }
			: {}),
		...(element.hasAttribute(names.strict) ? { strict: true } : {}),
		...(min === undefined ? {} : { min }),
	}
}

/**
 * Reads the combobox leaves a host declares, for the layer between the plugin option and the instance option.
 * @param element - Combobox host.
 * @returns Only the declared leaf: `min` when `data-vn-min` holds a valid number.
 * @example
 * readComboboxMarkup(document.querySelector(`[${ATTRIBUTE_NAMES.veneer.combobox.host}]`))
 */
export function readComboboxMarkup(element: HTMLElement): VeneerComboboxOptions {
	const min = parseMarkupNumber(element.getAttribute(ATTRIBUTE_NAMES.veneer.autocomplete.min))
	return min === undefined ? {} : { min }
}

/**
 * Reads the autocomplete leaves a host declares, for the layer between the plugin option and the instance option.
 * @param element - Autocomplete host.
 * @returns Only the declared leaves: `pressable` when the host carries `data-vn-pressable`, whose presence only turns the press on, and `min` when `data-vn-min` holds a valid number.
 * @example
 * readAutocompleteMarkup(document.querySelector(`[${ATTRIBUTE_NAMES.veneer.autocomplete.host}]`))
 */
export function readAutocompleteMarkup(element: HTMLElement): VeneerAutocompleteOptions {
	const names = ATTRIBUTE_NAMES.veneer.autocomplete
	const min = parseMarkupNumber(element.getAttribute(names.min))
	return {
		...(element.hasAttribute(names.pressable) ? { pressable: true } : {}),
		...(min === undefined ? {} : { min }),
	}
}

/**
 * Reads the confirmation leaves a button declares, for the layer between the plugin option and the instance option.
 * @param element - Confirmation button.
 * @returns Only the declared leaves: `guarded` when the button carries `data-vn-confirm-guarded`, and `kept` when it carries `data-vn-confirm-kept`, whose presence only turns its option on.
 * @example
 * readConfirmMarkup(document.querySelector(`[${ATTRIBUTE_NAMES.veneer.confirm.host}]`)) // { guarded: true }
 */
export function readConfirmMarkup(element: HTMLElement): VeneerConfirmOptions {
	const names = ATTRIBUTE_NAMES.veneer.confirm
	return {
		...(element.hasAttribute(names.guarded) ? { guarded: true } : {}),
		...(element.hasAttribute(names.kept) ? { kept: true } : {}),
	}
}

/**
 * Reads the menu leaves a host declares, for the layer between the plugin option and the instance option.
 * @param element - Menu host.
 * @returns Only the declared leaves: `targets` from the ids `data-vn-targets` lists, and `detached` when `data-vn-detached` is present.
 * @example
 * readMenuMarkup(document.querySelector(`[${ATTRIBUTE_NAMES.veneer.menu.host}]`)) // { targets: [card], detached: true }
 */
export function readMenuMarkup(element: HTMLElement): VeneerMenuOptions {
	const names = ATTRIBUTE_NAMES.veneer.menu
	const ids = element.getAttribute(names.targets)
	return {
		...(ids === null
			? {}
			: {
					targets: ids
						.split(/[\t\n\f\r ]+/u)
						.filter((id) => id !== '')
						.map((id) => element.ownerDocument.getElementById(id))
						.filter(isHTMLElement),
				}),
		...(element.hasAttribute(names.detached) ? { detached: true } : {}),
	}
}

/**
 * Reads the arrow-key leaves a host declares, for the layer between the plugin option and the instance option.
 * @param element - Host of the group.
 * @returns Only the declared leaf: `wrap` when `data-vn-rove-wrap` is present.
 * @example
 * readRoveMarkup(document.querySelector(`[${ATTRIBUTE_NAMES.veneer.rove.host}]`)) // { wrap: true }
 */
export function readRoveMarkup(element: HTMLElement): VeneerRoveOptions {
	return element.hasAttribute(ATTRIBUTE_NAMES.veneer.rove.wrap) ? { wrap: true } : {}
}

/**
 * Reads the overflow leaves a host declares, for the layer between the plugin option and the instance option.
 * @param element - Row host.
 * @returns Only the declared leaf: `pinned` when `data-vn-overflow-pinned` is present.
 * @example
 * readOverflowMarkup(document.querySelector(`[${ATTRIBUTE_NAMES.veneer.overflow.host}]`)) // { pinned: true }
 */
export function readOverflowMarkup(element: HTMLElement): VeneerOverflowOptions {
	return element.hasAttribute(ATTRIBUTE_NAMES.veneer.overflow.pinned) ? { pinned: true } : {}
}

/**
 * Reads the palette leaves a host declares, for the layer between the plugin option and the instance option.
 * @param element - Palette host.
 * @returns Only the declared leaves: `shortcut` from a nonblank `data-vn-shortcut`, and `limit` when `data-vn-limit` holds a valid number.
 * @example
 * readPaletteMarkup(document.querySelector(`[${ATTRIBUTE_NAMES.veneer.palette.host}]`)) // { shortcut: 'k' }
 */
export function readPaletteMarkup(element: HTMLElement): VeneerPaletteOptions {
	const names = ATTRIBUTE_NAMES.veneer.palette
	const key = element.getAttribute(names.shortcut)?.trim() ?? ''
	const limit = parseMarkupNumber(element.getAttribute(names.limit))
	return {
		...(key === '' ? {} : { shortcut: key }),
		...(limit === undefined ? {} : { limit }),
	}
}

/**
 * Validates a resizable table's last header row and the authored separators its cells hold.
 * @param element - Marked native table.
 * @returns The header row's cells and the separator of each column that holds one.
 * @throws Thrown when the marker, header row, or separator placement is invalid: VeneerError with
 * code RESIZER_ANATOMY; when a separator has no authored accessible name: code RESIZER_NAME.
 * @remarks
 * A separator is a direct child of a header cell, and it resizes that cell's column against the
 * next rendered cell's column, so the cell has a next sibling, neither cell spans columns, and no
 * cell of an earlier header row spans into the last header row.
 * @example
 * readResizerAnatomy(document.querySelector(`table[${ATTRIBUTE_NAMES.veneer.resizer.host}]`))
 */
export function readResizerAnatomy(element: HTMLTableElement): VeneerResizerAnatomy {
	const head = element.tHead
	const last = head ? head.rows.length - 1 : -1
	const row = head?.rows[last]
	if (!element.hasAttribute(ATTRIBUTE_NAMES.veneer.resizer.host) || !head || row === undefined)
		throw new VeneerError('The table requires its marker and a header row', {
			code: 'RESIZER_ANATOMY',
		})
	for (const [rowIndex, upper] of Array.from(head.rows).slice(0, last).entries())
		for (const cell of upper.cells)
			if (cell.rowSpan === 0 || rowIndex + cell.rowSpan > last)
				throw new VeneerError('An earlier header cell cannot span into the last header row', {
					code: 'RESIZER_ANATOMY',
				})
	const cells = Array.from(row.cells)
	const separators = new Map<number, HTMLElement>()
	for (const [index, cell] of cells.entries())
		for (const child of cell.children) {
			if (!child.hasAttribute(ATTRIBUTE_NAMES.veneer.resizer.separator)) continue
			const next = cells[index + 1]
			if (
				!isHTMLElement(child) ||
				next === undefined ||
				cell.colSpan !== 1 ||
				next.colSpan !== 1 ||
				separators.has(index)
			)
				throw new VeneerError(
					'A separator requires its own unspanned header cell and an unspanned next cell',
					{ code: 'RESIZER_ANATOMY' },
				)
			if (!hasAuthoredName(child))
				throw new VeneerError('The separator requires an authored accessible name', {
					code: 'RESIZER_NAME',
				})
			separators.set(index, child)
		}
	if (separators.size === 0)
		throw new VeneerError('The header row requires at least one separator', {
			code: 'RESIZER_ANATOMY',
		})
	return Object.freeze({ cells: Object.freeze(cells), separators })
}

/**
 * Measures the header row's column percentages and the content minimum of each column.
 * @param element - Resizable native table.
 * @param anatomy - Its validated header row.
 * @param min - The narrowest column in CSS pixels.
 * @returns The percentages, the minimum percentages, the row width in CSS pixels, and 1 when the
 * cells run left to right or -1 when they run right to left.
 * @remarks
 * A column's minimum is the larger of `min` and the width the table's automatic layout gives it at
 * zero table width, which is its content minimum. The measurement writes an important zero width
 * and zero min-width on the table, and restores the authored value and priority of each and the
 * sideways scroll of each ancestor before it returns. A hidden table measures a zero width.
 * @example
 * readResizerGeometry(table, readResizerAnatomy(table), 48).width
 */
export function readResizerGeometry(
	element: HTMLTableElement,
	anatomy: VeneerResizerAnatomy,
	min: number,
): VeneerResizerGeometry {
	const widths = anatomy.cells.map((cell) => cell.getBoundingClientRect().width)
	const width = widths.reduce((total, value) => total + value, 0)
	const value = element.style.getPropertyValue('width')
	const priority = element.style.getPropertyPriority('width')
	const minWidth = element.style.getPropertyValue('min-width')
	const minWidthPriority = element.style.getPropertyPriority('min-width')
	// The narrow layout holds less to scroll, so the browser moves each scroller of a wide table.
	const places = collectAncestors(element.parentElement)
		.filter(({ scrollLeft }) => scrollLeft !== 0)
		.map((scroller) => ({ scroller, left: scroller.scrollLeft }))
	element.style.setProperty('width', '0px', 'important')
	element.style.setProperty('min-width', '0px', 'important')
	const contents = anatomy.cells.map((cell) => cell.getBoundingClientRect().width)
	if (value) element.style.setProperty('width', value, priority)
	else element.style.removeProperty('width')
	if (minWidth) element.style.setProperty('min-width', minWidth, minWidthPriority)
	else element.style.removeProperty('min-width')
	for (const { scroller, left } of places)
		if (scroller.scrollLeft !== left) scroller.scrollTo({ left, behavior: 'instant' })
	const shown = anatomy.cells.filter((_, index) => (widths[index] ?? 0) > 0)
	const first = shown[0]?.getBoundingClientRect().left ?? 0
	const last = shown.at(-1)?.getBoundingClientRect().left ?? 0
	return Object.freeze({
		sizes: Object.freeze(widths.map((entry) => (width > 0 ? (entry * 100) / width : 0))),
		floors: Object.freeze(
			contents.map((entry) => (width > 0 ? (Math.max(entry, min) * 100) / width : 0)),
		),
		width,
		sign: first <= last ? 1 : -1,
	})
}

/**
 * Computes the percentages a column can take while the next rendered column keeps its minimum.
 * @param sizes - Column percentages.
 * @param floors - Column minimum percentages.
 * @param column - Index of the resized column; the next rendered index is its partner.
 * @returns The lowest and highest percentage; a column already under its minimum keeps its size as
 * the lowest, a partner under its minimum gives up nothing, and a column with no rendered partner
 * returns `[current, current]`. An index that names no column has no partner and returns `[0, 0]`.
 * @example
 * computeResizerRange([30, 50, 20], [10, 10, 10], 0) // [10, 70]
 */
export function computeResizerRange(
	sizes: readonly number[],
	floors: readonly number[],
	column: number,
): readonly [number, number] {
	const current = sizes[column] ?? 0
	const partner =
		Number.isInteger(column) && column >= 0
			? sizes.findIndex((entry, index) => index > column && entry > 0)
			: -1
	if (partner === -1) return Object.freeze<readonly [number, number]>([current, current])
	const next = sizes[partner] ?? 0
	return Object.freeze<readonly [number, number]>([
		Math.min(floors[column] ?? 0, current),
		current + next - Math.min(floors[partner] ?? 0, next),
	])
}

/**
 * Computes the percentages after one column takes a size and its next rendered column gives the difference.
 * @param sizes - Column percentages.
 * @param floors - Column minimum percentages.
 * @param column - Index of the resized column.
 * @param size - Requested percentage, clamped to `computeResizerRange`.
 * @returns A frozen copy whose other columns keep their percentages, or an unchanged copy when no
 * rendered column follows, when the index names no column, when `size` is `NaN`, and when the
 * clamped size equals the present one.
 * @example
 * computeResizerSizes([30, 50, 20], [10, 10, 10], 0, 75) // [70, 10, 20]
 */
export function computeResizerSizes(
	sizes: readonly number[],
	floors: readonly number[],
	column: number,
	size: number,
): readonly number[] {
	const partner =
		Number.isInteger(column) && column >= 0
			? sizes.findIndex((entry, index) => index > column && entry > 0)
			: -1
	if (partner === -1 || Number.isNaN(size)) return Object.freeze([...sizes])
	const [low, high] = computeResizerRange(sizes, floors, column)
	const to = Math.max(low, Math.min(high, size))
	if (to === sizes[column]) return Object.freeze([...sizes])
	const pair = (sizes[column] ?? 0) + (sizes[partner] ?? 0)
	return Object.freeze(
		sizes.map((entry, index) => (index === column ? to : index === partner ? pair - to : entry)),
	)
}

/**
 * Folds text per code point for listbox matching and keeps the source index of each folded unit.
 * @param text - Source text.
 * @returns The folded text and its offsets, closed by the source length.
 * @remarks
 * Each code point is lowercased in the `en` locale, decomposed to NFD, and stripped of combining
 * marks, so `Gdańsk` folds to `gdansk`. A letter with no decomposition, such as `ł`, `ø`, or `ß`,
 * folds only to its own lowercase form.
 * @example
 * computeFold('Gdańsk').text // 'gdansk'
 */
export function computeFold(text: string): VeneerListboxFold {
	const folded: Array<{
		readonly text: string
		readonly offset: number
		readonly length: number
	}> = []
	for (const point of text) {
		const previous = folded.at(-1)
		const offset = previous ? previous.offset + previous.length : 0
		const unit = point.toLocaleLowerCase('en').normalize('NFD').replace(/\p{M}/gu, '')
		folded.push(Object.freeze({ text: unit, offset, length: point.length }))
	}
	return Object.freeze({
		text: folded.map((unit) => unit.text).join(''),
		offsets: Object.freeze([
			...folded.flatMap((unit) => Array.from({ length: unit.text.length }, () => unit.offset)),
			text.length,
		]),
	})
}

/**
 * Matches every whitespace-separated query token as a folded substring of the text, in any order.
 * @param text - Source text an option shows, or the folding `computeFold` returned for it.
 * @param query - Typed query, or the folding `computeFold` returned for it.
 * @returns The source ranges of each token's first occurrence, sorted and merged; an empty array for a blank query; undefined when any token is absent.
 * @example
 * computeMatch('Files Resizable and collapsible panes', 'panes resizable') // [{ start: 6, end: 15 }, { start: 32, end: 37 }]
 */
export function computeMatch(
	text: string | VeneerListboxFold,
	query: string | VeneerListboxFold,
): readonly VeneerListboxRange[] | undefined {
	const typed = isString(query) ? computeFold(query) : query
	const tokens = typed.text.split(/\s+/u).filter((token) => token !== '')
	if (tokens.length === 0) return Object.freeze([])
	const fold = isString(text) ? computeFold(text) : text
	const ranges: VeneerListboxRange[] = []
	for (const token of tokens) {
		const start = fold.text.indexOf(token)
		if (start === -1) return undefined
		const first = fold.offsets[start] ?? 0
		const last = fold.offsets[start + token.length - 1] ?? first
		const end =
			fold.offsets.find((offset, index) => index >= start + token.length && offset > last) ??
			fold.offsets.at(-1) ??
			last
		ranges.push({ start: first, end })
	}
	const sorted = ranges.toSorted((left, right) => left.start - right.start)
	// A range that starts past the end of every range before it opens a merged range, which runs to the next opening.
	const openers = sorted.flatMap((range, index) =>
		sorted.slice(0, index).every((earlier) => earlier.end < range.start) ? [index] : [],
	)
	return Object.freeze(
		openers.map((opener, index) => {
			const members = sorted.slice(opener, openers[index + 1])
			return Object.freeze({
				start: Math.min(...members.map((range) => range.start)),
				end: Math.max(...members.map((range) => range.end)),
			})
		}),
	)
}

/**
 * Folds one option's words, so a listbox folds them again only after they change.
 * @param text - Text the option shows outside its asides.
 * @param label - Label the option commits, by which the best match is chosen.
 * @param keywords - The option's `data-vn-keywords`, or an empty string.
 * @returns The frozen words and their folded forms.
 * @example
 * computeListboxEntry('Copy the note', 'Copy the note', 'clipboard').name // 'copy the note'
 */
export function computeListboxEntry(
	text: string,
	label: string,
	keywords: string,
): VeneerListboxEntry {
	return Object.freeze({
		text,
		label,
		keywords,
		fold: computeFold(text),
		name: computeFold(label).text.replace(/\s+/gu, ' ').trim(),
		aliases: computeFold(keywords).text,
	})
}

/**
 * Matches every whitespace-separated query token in an option's text or its keywords.
 * @param words - Folded words of the option.
 * @param query - Typed query, or the folding `computeFold` returned for it.
 * @returns The ranges the text holds, sorted and merged, which leave out a token that the keywords alone hold; undefined when a token is in neither.
 * @example
 * computeListboxMatch(computeListboxEntry('Copy the note', 'Copy the note', 'clipboard'), 'clip copy') // [{ start: 0, end: 4 }]
 */
export function computeListboxMatch(
	words: VeneerListboxEntry,
	query: string | VeneerListboxFold,
): readonly VeneerListboxRange[] | undefined {
	const typed = isString(query) ? computeFold(query) : query
	const matched = computeMatch(words.fold, typed)
	if (matched || words.aliases === '') return matched
	const tokens = typed.text.split(/\s+/u)
	const shown = tokens.filter((token) => words.fold.text.includes(token))
	return tokens.every((token) => shown.includes(token) || words.aliases.includes(token))
		? computeMatch(words.fold, shown.join(' '))
		: undefined
}

/**
 * Ranks how well a query names an option.
 * @param words - Folded words of the option.
 * @param query - Typed query, or the folding `computeFold` returned for it.
 * @returns 0 for the whole label and for a blank query, 1 for the start of the label, 2 for query tokens that each start a word of the label, 3 for any other match in the text, and 4 for a match in the keywords alone or none.
 * @example
 * computeListboxRank(computeListboxEntry('New Port', 'New Port', ''), 'port') // 2
 */
export function computeListboxRank(
	words: VeneerListboxEntry,
	query: string | VeneerListboxFold,
): number {
	const typed = isString(query) ? computeFold(query) : query
	const text = typed.text.replace(/\s+/gu, ' ').trim()
	if (text === '' || words.name === text) return 0
	if (words.name.startsWith(text)) return 1
	const starts = [...words.name.split(' '), ...words.name.split(/[^\p{L}\p{N}]+/u)]
	if (text.split(' ').every((token) => starts.some((start) => start.startsWith(token)))) return 2
	return computeMatch(words.fold, typed) === undefined ? 4 : 3
}

/**
 * Reads one option's value and label from its markers or its text.
 * @param option - Element carrying `role="option"`.
 * @returns The label from `data-vn-label` or the text with whitespace collapsed, and the value from `data-vn-value` or the label.
 * @example
 * readListboxOption(document.createElement('div')) // { value: '', label: '' }
 */
export function readListboxOption(option: HTMLElement): VeneerListboxOption {
	const label =
		option.getAttribute(ATTRIBUTE_NAMES.veneer.listbox.label) ??
		option.textContent.replace(/\s+/gu, ' ').trim()
	return Object.freeze({
		value: option.getAttribute(ATTRIBUTE_NAMES.veneer.listbox.value) ?? label,
		label,
	})
}

/**
 * Checks whether text names an option's label once both collapse whitespace and fold as `computeFold` folds them.
 * @param option - Element carrying `role="option"`.
 * @param text - Typed text.
 * @returns True if the folded text equals the folded label {@link readListboxOption} reads; false otherwise, and for blank text.
 * @example
 * matchesListboxLabel(gdansk, ' GDANSK ') // true for an option labeled Gdańsk
 */
export function matchesListboxLabel(option: HTMLElement, text: string): boolean {
	const folded = computeFold(text.replace(/\s+/gu, ' ').trim()).text
	return (
		folded !== '' &&
		computeFold(readListboxOption(option).label.replace(/\s+/gu, ' ').trim()).text === folded
	)
}

/**
 * Reads and validates the host, input, frame, listbox, and empty row of one listbox field.
 * @param element - Host that wraps the field's box and the frame.
 * @returns The frozen anatomy.
 * @throws Thrown when the host holds no or several text-like inputs, the input lacks `autocomplete="off"`, the host holds no or several listboxes, the listbox sits in an input group, the frame is a popover other than `popover="manual"`, the frame is the host or holds the input, or the empty row is doubled or sits inside the listbox: VeneerError with code LISTBOX_ANATOMY.
 * @example
 * readListboxAnatomy(document.querySelector(`[${ATTRIBUTE_NAMES.veneer.autocomplete.host}]`))
 */
export function readListboxAnatomy(element: HTMLElement): VeneerListboxAnatomy {
	const inputs = Array.from(element.querySelectorAll('input')).filter((input) =>
		['text', 'search', 'email', 'url', 'tel'].includes(input.type),
	)
	const input = inputs[0]
	if (inputs.length !== 1 || !isHTMLInputElement(input))
		throw new VeneerError(
			'The listbox host requires exactly one text, search, email, url, or tel input',
			{ code: 'LISTBOX_ANATOMY' },
		)
	if (input.getAttribute('autocomplete')?.trim().toLowerCase() !== 'off')
		throw new VeneerError('The listbox input requires autocomplete="off"', {
			code: 'LISTBOX_ANATOMY',
		})
	const lists = Array.from(element.querySelectorAll('[role="listbox"]'))
	const listbox = lists[0]
	if (lists.length !== 1 || !isHTMLElement(listbox))
		throw new VeneerError('The listbox host requires exactly one [role="listbox"] element', {
			code: 'LISTBOX_ANATOMY',
		})
	const group = listbox.closest(`.${CLASS_NAMES.bootstrap.components.input.group.base}`)
	if (group !== null && element.contains(group))
		throw new VeneerError('The listbox cannot sit inside an input group', {
			code: 'LISTBOX_ANATOMY',
		})
	const popover = listbox.closest('[popover]')
	const popup = popover !== null && popover !== element && element.contains(popover)
	if (popup && popover.getAttribute('popover')?.toLowerCase() !== 'manual')
		throw new VeneerError('The listbox frame requires popover="manual"', {
			code: 'LISTBOX_ANATOMY',
		})
	const frame = popup ? popover : listbox.parentElement
	if (
		!isHTMLElement(frame) ||
		frame === element ||
		!element.contains(frame) ||
		frame.contains(input)
	)
		throw new VeneerError(
			'The listbox requires a frame inside its host that does not hold the input',
			{ code: 'LISTBOX_ANATOMY' },
		)
	const rows = Array.from(
		frame.querySelectorAll(`[${ATTRIBUTE_NAMES.veneer.listbox.empty}]`),
	).filter((candidate) => !frame.contains(candidate.closest('table')))
	const empty = rows[0]
	if (
		rows.length > 1 ||
		(empty !== undefined && (listbox.contains(empty) || !isHTMLElement(empty)))
	)
		throw new VeneerError('The listbox frame holds at most one empty row, beside the listbox', {
			code: 'LISTBOX_ANATOMY',
		})
	return Object.freeze({
		host: element,
		input,
		frame,
		listbox,
		empty: isHTMLElement(empty) ? empty : undefined,
	})
}

/**
 * Reads and validates the anatomy of an autocomplete host, whose field is an input or, on a host that carries `data-vn-caret`, a text area.
 * @param element - Host that wraps the field and its `popover="manual"` frame.
 * @returns The frozen anatomy.
 * @throws Thrown for an input whose listbox sits in no manual popover: VeneerError with code AUTOCOMPLETE_PRESENTATION.
 * @throws Thrown for invalid shared anatomy, or for a `data-vn-caret` host that names no mark, holds no or several text areas or listboxes, whose text area lacks `autocomplete="off"`, whose listbox sits in an input group of the host or outside a manual popover, or whose empty row is doubled or sits inside the listbox: VeneerError with code LISTBOX_ANATOMY.
 * @example
 * readAutocompleteAnatomy(document.querySelector(`[${ATTRIBUTE_NAMES.veneer.autocomplete.host}]`))
 */
export function readAutocompleteAnatomy(
	element: HTMLElement,
): VeneerListboxAnatomy<HTMLInputElement | HTMLTextAreaElement> {
	const { caret, empty } = ATTRIBUTE_NAMES.veneer.listbox
	if (!element.hasAttribute(caret)) {
		const anatomy = readListboxAnatomy(element)
		if (!anatomy.frame.hasAttribute('popover'))
			throw new VeneerError('The autocomplete listbox requires a popover="manual" frame', {
				code: 'AUTOCOMPLETE_PRESENTATION',
			})
		return anatomy
	}
	const fields = element.querySelectorAll('textarea')
	const lists = element.querySelectorAll('[role="listbox"]')
	const input = fields[0]
	const listbox = lists[0]
	const group = listbox?.closest(`.${CLASS_NAMES.bootstrap.components.input.group.base}`)
	const frame = listbox?.closest('[popover="manual" i]')
	const rows = Array.from(frame?.querySelectorAll(`[${empty}]`) ?? []).filter(
		(candidate) => !frame?.contains(candidate.closest('table')),
	)
	const row = rows[0]
	if (
		element.getAttribute(caret)?.trim() === '' ||
		fields.length !== 1 ||
		!isHTMLTextAreaElement(input) ||
		input.getAttribute('autocomplete')?.trim().toLowerCase() !== 'off' ||
		lists.length !== 1 ||
		!isHTMLElement(listbox) ||
		(isHTMLElement(group) && element.contains(group)) ||
		!isHTMLElement(frame) ||
		frame === element ||
		!element.contains(frame) ||
		frame.contains(input) ||
		rows.length > 1 ||
		(row !== undefined && (listbox.contains(row) || !isHTMLElement(row)))
	)
		throw new VeneerError(
			`A host that carries ${caret} requires a mark in it, one textarea with autocomplete="off", and one [role="listbox"] in a popover="manual" frame outside any input group of the host, with at most one empty row beside the listbox`,
			{ code: 'LISTBOX_ANATOMY' },
		)
	return Object.freeze({
		host: element,
		input,
		frame,
		listbox,
		empty: isHTMLElement(row) ? row : undefined,
	})
}

/**
 * Reports whether an ancestor inside a listbox carries the `hidden` attribute, whoever wrote it.
 * @param element - Option or group inside the listbox.
 * @param listbox - The `[role="listbox"]` element, which is never counted itself.
 * @returns True if an ancestor of the element below the listbox carries `hidden`; false for an element outside the listbox or the listbox itself, and for an element's own `hidden`.
 * @remarks
 * `VeneerListbox` reads it with an option's own `hidden` state to leave the option out of its candidates, and `VeneerPalette` reads it to refuse a Recent copy while its group is hidden.
 * @example
 * hasHiddenAncestor(option, readListboxAnatomy(host).listbox)
 */
export function hasHiddenAncestor(element: Element, listbox: Element): boolean {
	const hidden = element.parentElement?.closest('[hidden]') ?? undefined
	return hidden !== undefined && hidden !== listbox && listbox.contains(hidden)
}

/**
 * Describes a filter result as the default polite status sentence.
 * @param count - Number of visible enabled options that are not pinned.
 * @param query - Typed query.
 * @param disabled - Number of visible disabled options that are not pinned. Default: 0.
 * @param more - Whether a limit keeps further matches out of the list. Default: false.
 * @returns An empty string for a blank query, `No results`, `1 result`, or `N results`, with `, not available` after the count of disabled options that match alone and `, and more` while further matches stand behind a limit.
 * @example
 * describeListboxCount(3, 'gd') // '3 results'
 */
export function describeListboxCount(
	count: number,
	query: string,
	disabled = 0,
	more = false,
): string {
	if (query.trim() === '') return ''
	const shown = count === 0 ? disabled : count
	if (shown === 0) return 'No results'
	return `${shown === 1 ? '1 result' : `${shown} results`}${count === 0 ? ', not available' : ''}${more ? ', and more' : ''}`
}

/** Describes a token operation, remove button, or suggestion count in English.
 * @param notice - Operation with its count, and its label or its query.
 * @returns The accessible label or status sentence.
 * @example
 * describeTaggerNotice({ reason: 'label', label: 'Harbor desk', count: 1 }) // 'Remove Harbor desk'
 */
export function describeTaggerNotice(notice: VeneerTaggerNotice): string {
	switch (notice.reason) {
		case 'label':
			return `Remove ${notice.label}`
		case 'add':
			return `Added ${notice.label}.`
		case 'remove':
			return `Removed ${notice.label}.`
		case 'duplicate':
			return `${notice.label} is already added.`
		case 'limit':
			return `A maximum of ${notice.limit} tags is allowed.`
		case 'unlisted':
			return `${notice.label} is not in the list.`
		case 'reset':
			return 'Tags reset.'
		case 'suggestions':
			return describeListboxCount(notice.count, notice.query)
	}
}

/**
 * Reads the tree leaves a host declares, for the layer between the plugin option and the instance option.
 * @param element - Tree host.
 * @returns Only the declared leaves. The `data-vn-reorder` presence turns reorder on with no option, and the `data-vn-checkable` presence turns the checkboxes on.
 * @example
 * readTreeMarkup(host) // { reorder: {}, checkable: true }
 */
export function readTreeMarkup(element: HTMLElement): VeneerTreeOptions {
	const { reorder, checkable } = ATTRIBUTE_NAMES.veneer.tree
	return {
		...(element.hasAttribute(reorder) ? { reorder: {} } : {}),
		...(element.hasAttribute(checkable) ? { checkable: true } : {}),
	}
}

/**
 * Reads flat tree rows and validates their preorder levels before projection.
 * @param host - Tree host whose direct children carry treeitem roles.
 * @returns Rows with their structural parents in document order.
 * @throws Thrown when rows are nested or levels skip a parent.
 */
export function readTreeEntries(host: HTMLElement): readonly VeneerTreeEntry[] {
	const entries: VeneerTreeEntry[] = []
	const parents: HTMLElement[] = []
	for (const node of host.querySelectorAll('[role="treeitem"]')) {
		if (!isHTMLElement(node) || node.parentElement !== host)
			throw new VeneerError('Tree rows must be direct HTML children', { code: 'TREE_ANATOMY' })
		const level = Number(node.getAttribute('aria-level') ?? '1')
		if (!Number.isSafeInteger(level) || level < 1 || level > parents.length + 1)
			throw new VeneerError('Tree levels must be positive integers without gaps', {
				code: 'TREE_LEVEL',
			})
		entries.push(Object.freeze({ node, level, parent: parents[level - 2] }))
		parents.length = level - 1
		parents.push(node)
	}
	return Object.freeze(entries)
}

/**
 * Computes where the branch rooted at a row ends in a flat preorder.
 * @param rows - Flat preorder of leveled rows.
 * @param index - Index of the branch root.
 * @returns The exclusive end index: the first later row whose level is not greater than the root's, or the row count.
 * @example
 * computeTreeBranchEnd([{ level: 1 }, { level: 2 }, { level: 1 }], 0) // 2
 */
export function computeTreeBranchEnd(
	rows: ReadonlyArray<{ readonly level: number }>,
	index: number,
): number {
	const level = rows[index]?.level ?? 0
	const offset = rows.slice(index + 1).findIndex((row) => row.level <= level)
	return offset === -1 ? rows.length : index + 1 + offset
}

/**
 * Resolves the placement a structural step implies for a branch over a valid flat preorder.
 * @param rows - Valid flat preorder of rows.
 * @param node - Root row of the branch.
 * @param command - `previous` and `next` exchange the branch with its neighboring sibling branch, `indent` appends it to its preceding sibling, and `outdent` places it after its parent's branch.
 * @returns The placement, `absent` for an absent node, or `boundary` when no sibling or parent lies in the step's direction.
 * @example
 * computeTreeStep([{ node: 'a', level: 1 }, { node: 'b', level: 1 }], 'b', 'previous') // { success: true, value: { parent: undefined, before: 'a' } }
 */
export function computeTreeStep<T>(
	rows: ReadonlyArray<VeneerTreeRow<T>>,
	node: T,
	command: VeneerTreeCommand,
): Result<VeneerTreePlacement<T>, VeneerTreeRefusal> {
	const index = rows.findIndex((row) => row.node === node)
	const root = rows[index]
	if (root === undefined) return { success: false, error: 'absent' }
	const origin = rows.findLastIndex((row, at) => at < index && row.level < root.level)
	const parent = rows[origin]
	const above = rows.findLastIndex((row, at) => at < index && row.level <= root.level)
	const previous = rows[above]?.level === root.level ? rows[above]?.node : undefined
	const end = computeTreeBranchEnd(rows, index)
	switch (command) {
		case 'previous':
			return previous === undefined
				? { success: false, error: 'boundary' }
				: { success: true, value: { parent: parent?.node, before: previous } }
		case 'indent':
			return previous === undefined
				? { success: false, error: 'boundary' }
				: { success: true, value: { parent: previous } }
		case 'next': {
			if (rows[end]?.level !== root.level) return { success: false, error: 'boundary' }
			const beyond = rows[computeTreeBranchEnd(rows, end)]
			return {
				success: true,
				value: {
					parent: parent?.node,
					before: beyond?.level === root.level ? beyond.node : undefined,
				},
			}
		}
		case 'outdent': {
			if (parent === undefined) return { success: false, error: 'boundary' }
			const grand = rows.findLastIndex((row, at) => at < origin && row.level < parent.level)
			const after = rows[computeTreeBranchEnd(rows, origin)]
			return {
				success: true,
				value: {
					parent: rows[grand]?.node,
					before: after?.level === parent.level ? after.node : undefined,
				},
			}
		}
	}
}

/**
 * Resolves one structural branch move over a flat preorder: one contiguous block move plus one level shift.
 * @param rows - Flat preorder; a row's branch is the row and every following row with a greater level.
 * @param node - Root row of the branch, collapsed descendants included.
 * @param target - Destination placement, or the step {@link computeTreeStep} resolves to one.
 * @param depth - Highest level any moved row may reach; absent for no cap.
 * @returns The resolved move, or the first refusal the rows, the placement, or the cap imply.
 * @example
 * computeTreeMove([{ node: 'a', level: 1 }, { node: 'b', level: 1 }], 'b', 'indent').success // false: 'a' takes no children
 */
export function computeTreeMove<T>(
	rows: ReadonlyArray<VeneerTreeRow<T>>,
	node: T,
	target: VeneerTreePlacement<T> | VeneerTreeCommand,
	depth?: number,
): Result<VeneerTreeMoveResult<T>, VeneerTreeRefusal> {
	if (new Set(rows.map((row) => row.node)).size !== rows.length)
		return { success: false, error: 'duplicate' }
	if (
		!rows.every(
			(row, at) =>
				Number.isSafeInteger(row.level) &&
				row.level >= 1 &&
				row.level <= (rows[at - 1]?.level ?? 0) + 1,
		)
	)
		return { success: false, error: 'preorder' }
	const index = rows.findIndex((row) => row.node === node)
	const root = rows[index]
	if (root === undefined) return { success: false, error: 'absent' }
	const step: Result<VeneerTreePlacement<T>, VeneerTreeRefusal> = isString(target)
		? computeTreeStep(rows, node, target)
		: { success: true, value: target }
	if (!step.success) return step
	const placement = step.value
	const end = computeTreeBranchEnd(rows, index)
	const members = rows.slice(index, end)
	if (members.some((member) => member.disabled === true))
		return { success: false, error: 'disabled' }
	if (members.some((member) => member.unloaded === true))
		return { success: false, error: 'unloaded' }
	const at =
		placement.parent === undefined ? -1 : rows.findIndex((row) => row.node === placement.parent)
	const parent = rows[at]
	if (placement.parent !== undefined) {
		if (at >= index && at < end) return { success: false, error: 'cycle' }
		if (parent === undefined) return { success: false, error: 'absent' }
		if (parent.unloaded === true) return { success: false, error: 'unloaded' }
		if (parent.container !== true && (rows[at + 1]?.level ?? 0) <= parent.level)
			return { success: false, error: 'leaf' }
	}
	const origin = rows[rows.findLastIndex((row, before) => before < index && row.level < root.level)]
	// An authored branch never lands under a Tree-created row, which teardown removes, and a
	// Tree-created row stays under the branch that loaded it.
	if (root.created === true ? placement.parent !== origin?.node : parent?.created === true)
		return { success: false, error: 'ownership' }
	const level = (parent?.level ?? 0) + 1
	const height = Math.max(...members.map((member) => member.level)) - root.level
	if (depth !== undefined && level + height > depth) return { success: false, error: 'depth' }
	const others = [...rows.slice(0, index), ...rows.slice(end)]
	const holder = others.findIndex((row) => row.node === placement.parent)
	const ahead =
		placement.before === undefined ? -1 : others.findIndex((row) => row.node === placement.before)
	const owner = others.findLastIndex((row, before) => before < ahead && row.level < level)
	if (
		placement.before !== undefined &&
		(ahead === -1 || others[ahead]?.level !== level || owner !== holder)
	)
		return { success: false, error: 'before' }
	const close = holder === -1 ? others.length : computeTreeBranchEnd(others, holder)
	const to = placement.before === undefined ? close : ahead
	const delta = level - root.level
	if (to === index && delta === 0) return { success: false, error: 'unchanged' }
	const moved = [
		...others.slice(0, to),
		...members.map((member) => Object.freeze({ ...member, level: member.level + delta })),
		...others.slice(to),
	]
	// The siblings the branch joins: the rows at its level inside its new parent's branch.
	const first = holder + 1
	const last = holder === -1 ? moved.length : computeTreeBranchEnd(moved, holder)
	const joined = moved
		.slice(first, last)
		.flatMap((row, offset) => (row.level === level ? [offset + first] : []))
	const next = moved[to + members.length]
	const after = rows[end]
	const above = origin?.node
	return {
		success: true,
		value: Object.freeze({
			rows: Object.freeze(moved),
			members: Object.freeze(members.map((member) => member.node)),
			source: Object.freeze({
				parent: above,
				before: after?.level === root.level ? after.node : undefined,
			}),
			target: Object.freeze({
				parent: placement.parent,
				before: next?.level === level ? next.node : undefined,
			}),
			delta,
			from: index,
			to,
			position: joined.indexOf(to) + 1,
			total: joined.length,
		}),
	}
}

/**
 * Finds where a pointer drops a dragged branch among a tree's shown rows, without reading the DOM.
 * @param input - Every row's level, branch flag, and rectangle in preorder, the branch root's index, and the pointer.
 * @returns The drop, or undefined for an out-of-range root, a pointer over the branch's own rows, or no shown row outside the branch.
 * @remarks
 * The pointer selects the first shown row outside the branch whose bottom lies below it, or the
 * last such row. On a branch row, the top quarter drops before the row's branch, the bottom quarter
 * after it, and the middle inside it as its last child; on any other row, the top half drops before
 * and the bottom half after. The horizontal position never changes the level.
 * @example
 * computeTreeSlot({
 *   rows: [
 *     { level: 1, branch: false, box: { top: 0, left: 0, width: 200, height: 40 } },
 *     { level: 1, branch: false, box: { top: 40, left: 0, width: 200, height: 40 } },
 *   ],
 *   source: 0,
 *   point: { x: 10, y: 75 },
 * }) // { index: 1, parent: undefined, before: undefined, cue: 1, edge: 'bottom' }
 */
export function computeTreeSlot(input: VeneerTreeSlotInput): VeneerTreeSlotResult | undefined {
	const { rows, source, point } = input
	if (!Number.isInteger(source) || source < 0 || source >= rows.length) return undefined
	const end = computeTreeBranchEnd(rows, source)
	if (
		rows
			.slice(source, end)
			.some(({ box }) => box !== undefined && point.y >= box.top && point.y < box.top + box.height)
	)
		return undefined
	// Each row outside the branch keeps its input index.
	const others = rows.flatMap((row, at) => (at < source || at >= end ? [{ ...row, at }] : []))
	const shown = others.filter(({ box }) => box !== undefined && box.height > 0)
	const target =
		shown.find(({ box }) => box !== undefined && point.y < box.top + box.height) ?? shown.at(-1)
	if (target?.box === undefined) return undefined
	const position = others.indexOf(target)
	const ratio = (point.y - target.box.top) / target.box.height
	const zone = target.branch
		? ratio < 0.25
			? 'before'
			: ratio > 0.75
				? 'after'
				: 'inside'
		: ratio < 0.5
			? 'before'
			: 'after'
	const parent = others.slice(0, position).findLast(({ level }) => level < target.level)?.at
	if (zone === 'before')
		return Object.freeze({
			index: position,
			parent,
			before: target.at,
			cue: target.at,
			edge: 'top',
		})
	const index = computeTreeBranchEnd(others, position)
	const next = others[index]
	return Object.freeze({
		index,
		parent: zone === 'inside' ? target.at : parent,
		// A drop after the row takes its next sibling; a drop inside appends as the last child.
		before: zone === 'after' && next?.level === target.level ? next.at : undefined,
		// The last shown row before the insertion takes the edge, so an open branch marks its last row.
		cue: shown.filter((row) => others.indexOf(row) < index).at(-1)?.at ?? target.at,
		edge: 'bottom',
	})
}

/**
 * Checks whether a node is a block of the markup law of an editor, or an item of a list.
 * @param node - Node to check.
 * @returns True for a paragraph, heading, list, item, quote, or fence; false otherwise.
 * @example
 * isEditorBlock(document.createElement('li')) // true
 */
export function isEditorBlock(node: Node): node is Element {
	// The brand check throws and catches for a text, which costs more than the rest of the walk.
	return (
		node.nodeType === node.ELEMENT_NODE &&
		isRealmElement(node) &&
		(node.localName === 'li' || VENEER_EDITOR_BLOCKS.includes(node.localName))
	)
}

/**
 * Wraps each run of inline nodes in an element, and leaves each block between them as it stands.
 * @param nodes - Lawful nodes in the order of the document.
 * @param tag - Name of the element that takes a run.
 * @param page - Document that creates the elements.
 * @returns The blocks; a run of white space alone leaves.
 * @example
 * wrapEditorNodes([document.createTextNode('Seal')], 'p', document) // [<p>Seal</p>]
 */
export function wrapEditorNodes(
	nodes: readonly Node[],
	tag: string,
	page: Document,
): readonly Element[] {
	const runs: Node[][] = []
	for (const node of nodes) {
		const last = runs.at(-1)
		const [lead] = last ?? []
		if (last === undefined || lead === undefined || [node, lead].some(isEditorBlock))
			runs.push([node])
		else last.push(node)
	}
	return runs.flatMap((run) => {
		const blocks = run.filter(isEditorBlock)
		if (blocks.length > 0) return blocks
		if (run.every((node) => node.nodeName !== 'BR' && !node.textContent?.trim())) return []
		const element = page.createElement(tag)
		element.append(...run)
		return [element]
	})
}

/**
 * Builds the items that hold the blocks of one list item, whose lines a line break parts.
 * @param nodes - Lawful nodes of the item.
 * @param page - Document that creates the elements.
 * @returns At least one item; text after a list inside the item takes an item of its own.
 * @example
 * buildEditorItems([document.createTextNode('Seal')], document) // [<li>Seal</li>]
 */
export function buildEditorItems(nodes: readonly Node[], page: Document): readonly Element[] {
	const items = [page.createElement('li')]
	for (const block of wrapEditorNodes(nodes, 'p', page)) {
		if (block.matches('ul, ol')) {
			items.at(-1)?.append(block)
			continue
		}
		const fence = page.createElement('code')
		fence.textContent = block.textContent
		const lines = block.matches('blockquote')
			? [...block.children].map(({ childNodes }) => [...childNodes])
			: [block.matches('pre') ? [fence] : [...block.childNodes]]
		for (const line of lines) {
			if (items.at(-1)?.lastElementChild?.matches('ul, ol') === true)
				items.push(page.createElement('li'))
			const item = items.at(-1)
			if (item?.hasChildNodes() === true) item.append(page.createElement('br'))
			item?.append(...line)
		}
	}
	return items
}

/**
 * Builds a list from the blocks and inline runs inside it.
 * @param nodes - Lawful nodes of the list, whose items are `li` elements.
 * @param tag - `ul` or `ol`.
 * @param page - Document that creates the elements.
 * @returns The list, where a list that stood beside an item joins that item; no element for a list without items.
 * @example
 * buildEditorList([document.createElement('li')], 'ul', document) // [<ul><li></li></ul>]
 */
export function buildEditorList(
	nodes: readonly Node[],
	tag: string,
	page: Document,
): readonly Element[] {
	const list = page.createElement(tag)
	for (const block of wrapEditorNodes(nodes, 'p', page)) {
		const item = list.lastElementChild
		if (block.matches('ul, ol') && item !== null) item.append(block)
		else list.append(...(block.localName === 'li' ? [block] : buildEditorItems([block], page)))
	}
	return list.hasChildNodes() ? [list] : []
}

/**
 * Builds the quotes that hold the paragraphs of one quote, with each other block between them.
 * @param nodes - Lawful nodes of the quote.
 * @param page - Document that creates the elements.
 * @returns At least one block; a quote inside the quote gives its paragraphs to it.
 * @example
 * buildEditorQuotes([document.createTextNode('Seal')], document) // [<blockquote><p>Seal</p></blockquote>]
 */
export function buildEditorQuotes(nodes: readonly Node[], page: Document): readonly Element[] {
	const blocks: Element[] = []
	const quotes = new Set<Element>()
	for (const block of wrapEditorNodes(nodes, 'p', page)) {
		if (!block.matches('p, blockquote')) {
			blocks.push(block)
			continue
		}
		const last = blocks.at(-1)
		const quote = last !== undefined && quotes.has(last) ? last : page.createElement('blockquote')
		quote.append(...(block.localName === 'p' ? [block] : block.childNodes))
		if (quote !== last) blocks.push(quote)
		quotes.add(quote)
	}
	if (blocks.length > 0) return blocks
	const quote = page.createElement('blockquote')
	quote.append(page.createElement('p'))
	return [quote]
}

/**
 * Builds a fence that holds the text of an element, its line breaks as characters.
 * @param source - `pre` element, which stays as it stands.
 * @param page - Document that creates the elements.
 * @returns A `pre` with its text, inside one `code` where the source holds one. The `code` keeps the first `language-` class of the source and the `data-meta` beside it.
 * @example
 * buildEditorFence(fence, document) // <pre>Seal\nLoad</pre>
 */
export function buildEditorFence(source: Element, page: Document): Element {
	const copy = page.importNode(source, true)
	for (const part of copy.querySelectorAll(VENEER_EDITOR_REFUSED)) part.remove()
	const breaks = [...copy.querySelectorAll('br')]
	// A lone break in an empty fence holds the caret and adds no line.
	if (breaks.length === 1 && (copy.textContent ?? '') === '') breaks[0]?.remove()
	else for (const line of breaks) line.replaceWith('\n')
	const text = copy.textContent ?? ''
	const fence = page.createElement('pre')
	const own = copy.querySelector(':scope > code')
	const language = [...(own?.classList ?? [])].find((name) => /^language-./u.test(name))
	// A parser drops a line break that follows the opening tag of `pre`, and keeps it in `code`.
	const code = language !== undefined || own?.textContent === text || text.startsWith('\n')
	const seat = code ? fence.appendChild(page.createElement('code')) : fence
	seat.textContent = text
	if (language === undefined) return fence
	seat.setAttribute('class', language)
	const meta = own?.getAttribute('data-meta')?.trim() ?? ''
	if (meta !== '') seat.setAttribute('data-meta', meta)
	return fence
}

/**
 * Reads the number of the first item of an ordered list.
 * @param list - List to read.
 * @returns A number of up to nine digits, as Markdown writes one; undefined for 1, for another text, and for a list without numbers.
 * @example
 * readEditorStart(list) // 3
 */
export function readEditorStart(list: Element): number | undefined {
	const text = list.localName === 'ol' ? (list.getAttribute('start') ?? '') : ''
	const start = /^\d{1,9}$/u.test(text) ? Number(text) : 1
	return start === 1 ? undefined : start
}

/**
 * Checks whether a link of an editor takes an address: one with a scheme of `VENEER_EDITOR_SCHEMES`, or one without a scheme.
 * @remarks
 * A browser reads a scheme in any letter case and past a tab or a line break inside it, so the check drops white space and control characters first.
 * @param address - Address from a page or a field.
 * @returns True if a link takes the address; false for every other scheme and for an address without a character.
 * @example
 * isEditorAddress('mailto:crew@example.org') // true
 * isEditorAddress('java\tscript:stop()') // false
 */
export function isEditorAddress(address: string): boolean {
	const text = address.replaceAll(/[\s\p{Cc}]/gu, '')
	const scheme = /^([a-z][a-z0-9+.-]*):/iu.exec(text)?.[1]?.toLowerCase()
	return text !== '' && (scheme === undefined || VENEER_EDITOR_SCHEMES.includes(scheme))
}

/**
 * Wraps each run of inline nodes in the lawful mark of an element.
 * @param nodes - Lawful nodes of the element.
 * @param source - Element whose name is a key of `VENEER_EDITOR_MARKS`.
 * @param page - Document that creates the elements.
 * @returns The marked runs with each block between them; the nodes themselves for a link without a safe address.
 * @example
 * markEditorNodes([document.createTextNode('Seal')], document.createElement('b'), document) // [<strong>Seal</strong>]
 */
export function markEditorNodes(
	nodes: readonly Node[],
	source: Element,
	page: Document,
): readonly Node[] {
	const tag = VENEER_EDITOR_MARKS[source.localName] ?? source.localName
	const href = source.getAttribute('href') ?? ''
	if (tag === 'a' && !isEditorAddress(href)) return nodes
	const marked = nodes.every((node) => node.nodeName !== 'BR' && !node.textContent?.trim())
		? nodes
		: wrapEditorNodes(nodes, tag, page)
	for (const mark of marked) {
		if (mark.nodeName.toLowerCase() !== tag || !isRealmElement(mark)) continue
		if (tag === 'a') mark.setAttribute('href', href)
		if (tag === 'code') mark.replaceChildren(mark.textContent ?? '')
		for (const inner of mark.querySelectorAll(tag)) inner.replaceWith(...inner.childNodes)
	}
	return marked
}

/**
 * Reads the text of a line of an editor, without the lists inside it.
 * @param line - Paragraph, heading, item, quote, or fence.
 * @returns The text with its white space.
 * @example
 * readEditorWords(item) // 'Check the seal'
 */
export function readEditorWords(line: Element): string {
	const body = line.ownerDocument.createRange()
	body.selectNodeContents(line)
	const list = line.querySelector(':scope > :is(ul, ol)')
	if (list !== null) body.setEndBefore(list)
	return body.toString()
}

/**
 * Finds the box of a task item.
 * @param item - Element to read.
 * @returns The first checkbox in the line of a list item, which can stand in the `p` or the `label` that opens it; undefined for an item without one and for every other element.
 * @example
 * findEditorBox(item)?.hasAttribute('checked') // true
 */
export function findEditorBox(item: Element): HTMLInputElement | undefined {
	if (item.localName !== 'li') return undefined
	const box = item.querySelector(
		':scope > input[type="checkbox"], :scope > :is(p, label):first-child > input[type="checkbox"]',
	)
	return isHTMLInputElement(box) ? box : undefined
}

/**
 * Writes one box in front of the words of a line, or takes its box off, and takes every other field of the line out.
 * @param line - Line that changes in place; the lists inside it stay.
 * @param checked - State of the box; undefined for a line without one.
 * @example
 * writeEditorBox(item, false) // <li>Seal</li> turns into <li><input type="checkbox" disabled> Seal</li>
 */
export function writeEditorBox(line: Element, checked?: boolean): void {
	const page = line.ownerDocument
	const boxes = line.querySelectorAll('input:not(:scope :is(ul, ol) input)')
	for (const box of boxes) {
		const next = box.nextSibling
		// The space behind a box belongs to it, and leaves with it.
		if (next !== null && next.nodeType === next.TEXT_NODE)
			next.replaceWith(next.nodeValue?.trimStart() ?? '')
		box.remove()
	}
	if (checked === undefined && boxes.length === 0) return
	const walker = page.createTreeWalker(line, NodeFilter.SHOW_ALL, (node) =>
		['UL', 'OL'].includes(node.nodeName)
			? NodeFilter.FILTER_REJECT
			: node.nodeType === node.TEXT_NODE
				? NodeFilter.FILTER_ACCEPT
				: NodeFilter.FILTER_SKIP,
	)
	while (walker.nextNode() !== null) {
		const text = walker.currentNode
		text.nodeValue = text.nodeValue?.trimStart() ?? ''
		if (text.nodeValue !== '') break
	}
	if (checked === undefined) return
	const box = page.createElement('input')
	for (const name of ['type', ...(checked ? ['checked'] : []), 'disabled'])
		box.setAttribute(name, name === 'type' ? 'checkbox' : '')
	const list = line.querySelector(':scope > :is(ul, ol)')
	const lines = line.querySelectorAll('br:not(:scope :is(ul, ol) br)')
	// A line without words keeps a line break, which holds its caret.
	if (readEditorWords(line) === '' && lines.length === 0)
		line.insertBefore(page.createElement('br'), list)
	line.prepend(box, ' ')
}

/**
 * Collects the lawful copies of the nodes inside a node, whose blocks and inline runs stand side by side.
 * @param parent - Node whose content is read and stays as it stands.
 * @param page - Inert document that creates the copies.
 * @returns Text, line breaks, marks, and blocks of the markup law in the order of the document.
 * @example
 * collectEditorNodes(region, document.implementation.createHTMLDocument(''))
 */
export function collectEditorNodes(parent: Node, page: Document): readonly Node[] {
	return [...parent.childNodes].flatMap((child): readonly Node[] => {
		if (child.nodeType === child.TEXT_NODE) return [page.createTextNode(child.nodeValue ?? '')]
		if (!isRealmElement(child)) return []
		// A field named `childNodes` or `matches` hides that member of its form, which a range and the prototype read past.
		if (Reflect.apply(Element.prototype.matches, child, ['form']) && isHTMLFormElement(child)) {
			const range = child.ownerDocument.createRange()
			range.selectNodeContents(child)
			return wrapEditorNodes(collectEditorNodes(range.cloneContents(), page), 'p', page)
		}
		const tag = child.localName
		if (tag === 'br') return [page.createElement('br')]
		if (child.matches(VENEER_EDITOR_REFUSED)) return []
		if (tag === 'pre') return [buildEditorFence(child, page)]
		const nodes = collectEditorNodes(child, page)
		if (Object.hasOwn(VENEER_EDITOR_MARKS, tag)) return markEditorNodes(nodes, child, page)
		if (tag === 'ul' || tag === 'ol') {
			const lists = buildEditorList(nodes, tag, page)
			const start = readEditorStart(child)
			if (start !== undefined) lists[0]?.setAttribute('start', String(start))
			return lists
		}
		if (tag === 'li' && ['UL', 'OL'].includes(parent.nodeName)) {
			const items = buildEditorItems(nodes, page)
			const [box, item] = [findEditorBox(child), items[0]]
			// Markdown holds no task without words.
			if (box !== undefined && item !== undefined && readEditorWords(item).trim() !== '')
				writeEditorBox(item, box.hasAttribute('checked'))
			return items
		}
		if (tag === 'blockquote') return buildEditorQuotes(nodes, page)
		if (!VENEER_EDITOR_BLOCKS.includes(tag))
			return child.matches(VENEER_EDITOR_WRAPPERS) ? wrapEditorNodes(nodes, 'p', page) : nodes
		const blocks = wrapEditorNodes(nodes, tag, page)
		return blocks.length > 0 ? blocks : [page.createElement(tag)]
	})
}

/**
 * Renders the markup of an editor under its markup law, and leaves the element as it stands.
 * @param source - Element that holds the document.
 * @returns The markup of the lawful document; an empty string for a document without text.
 * @example
 * renderEditorMarkup(region) // '<p>Check the <strong>seal</strong></p>'
 */
export function renderEditorMarkup(source: Element): string {
	const page = source.ownerDocument.implementation.createHTMLDocument('')
	page.body.append(...wrapEditorNodes(collectEditorNodes(source, page), 'p', page))
	const tail = [...page.querySelectorAll('br')].filter((line) => {
		const block = line.closest('p, h1, h2, h3, h4, h5, h6, li') ?? page.body
		const range = page.createRange()
		range.selectNodeContents(block)
		range.setStartAfter(line)
		const list = block.querySelector(':scope > :is(ul, ol)')
		if (list !== null) range.setEndBefore(list)
		return range.toString().trim() === ''
	})
	for (const line of tail) {
		const block = line.closest('p, h1, h2, h3, h4, h5, h6, li')
		line.remove()
		if (block === null || readEditorWords(block).trim() !== '') continue
		// White space alone is no text, and a second pass would drop it.
		for (const node of [...block.childNodes])
			if (!['UL', 'OL'].includes(node.nodeName)) node.remove()
	}
	for (const mark of page.querySelectorAll('strong, em, a, :not(pre) > code'))
		if (mark.textContent === '' && mark.querySelector('br') === null) mark.remove()
	// A fence keeps its white space, which is no text.
	if (page.body.textContent?.trim() === '') return ''
	return page.body.innerHTML.replaceAll(/<input[^>]*>/gu, (box) => box.replaceAll('=""', ''))
}

/**
 * Turns the styles and the shapes of a pasted page into the elements that the markup law of an editor reads.
 *
 * @remarks
 * A `b` or an `i` of normal style leaves, and every other element that is bold or italic by its own style takes one, except a heading for its weight. An item with the `checkbox` role takes a box. A line break between two blocks and a paragraph without words leave.
 * @param root - Pasted elements, which change in place.
 * @example
 * cleanEditorPaste(page.body) // <span style="font-weight:700">Seal</span> turns into <span style="font-weight:700"><b>Seal</b></span>
 */
export function cleanEditorPaste(root: Element): void {
	const page = root.ownerDocument
	for (const element of root.querySelectorAll<HTMLElement>('[style]')) {
		const { fontStyle, fontWeight } = element.style
		const thin = fontWeight === 'normal' || (fontWeight !== '' && Number(fontWeight) < 600)
		const bold = /^bold/u.test(fontWeight) || Number(fontWeight) >= 600
		if (
			(element.matches('b, strong') && thin) ||
			(element.matches('i, em') && fontStyle === 'normal')
		) {
			element.replaceWith(...element.childNodes)
			continue
		}
		for (const [tag, marks] of [
			['b', bold && !element.matches('b, strong, h1, h2, h3, h4, h5, h6')],
			['i', fontStyle === 'italic' && !element.matches('i, em')],
		] as const) {
			if (!marks) continue
			const mark = page.createElement(tag)
			mark.append(...element.childNodes)
			element.append(mark)
		}
	}
	for (const item of root.querySelectorAll('li[role="checkbox"]')) {
		const box = page.createElement('input')
		box.type = 'checkbox'
		box.toggleAttribute('checked', item.getAttribute('aria-checked') === 'true')
		item.prepend(box, ' ')
	}
	const blocks = [...VENEER_EDITOR_BLOCKS, VENEER_EDITOR_WRAPPERS].join()
	for (const line of root.querySelectorAll('br')) {
		const [before, after] = [line.previousElementSibling, line.nextElementSibling]
		const stands = [line.previousSibling, line.nextSibling].some(
			(node) => node?.nodeType === Node.TEXT_NODE && node.nodeValue?.trim() !== '',
		)
		if (stands || (before === null && after === null)) continue
		if ([before, after].every((element) => element?.matches(blocks) !== false)) line.remove()
	}
	for (const line of root.querySelectorAll('p, h1, h2, h3, h4, h5, h6'))
		if (line.textContent?.trim() === '' && line.querySelector('input') === null) line.remove()
}

/**
 * Collects the elements of an editor that hold a line of text: each paragraph, heading, item, and fence, and a quote without a paragraph.
 * @param region - Element that holds the document.
 * @returns The lines in the order of the document.
 * @example
 * collectEditorLines(region) // [<p>, <li>, <li>]
 */
export function collectEditorLines(region: Element): readonly Element[] {
	return [
		...region.querySelectorAll(
			'p, h1, h2, h3, h4, h5, h6, li, pre, blockquote:not(:has(> :is(p, h1, h2, h3, h4, h5, h6, ul, ol, pre)))',
		),
	]
}

/**
 * Measures the characters of a line of an editor, without the lists inside it.
 * @param line - Line from `collectEditorLines`.
 * @param point - Collapsed range that ends the count; absent for the whole line.
 * @returns The count of characters, where a line break is one, without the space behind the box of a task; 0 for a point before the line.
 * @example
 * measureEditorLine(line) // 14
 */
export function measureEditorLine(line: Element, point?: Range): number {
	const body = line.ownerDocument.createRange()
	body.selectNodeContents(line)
	const list = line.querySelector(':scope > :is(ul, ol)')
	if (list !== null) body.setEndBefore(list)
	if (point !== undefined && body.isPointInRange(point.startContainer, point.startOffset))
		body.setEnd(point.startContainer, point.startOffset)
	else if (point !== undefined && point.comparePoint(line, 0) > 0) return 0
	const content = body.cloneContents()
	const space = /^\s*/u.exec(content.querySelector('input')?.nextSibling?.nodeValue ?? '')?.[0]
	return (
		(content.textContent?.length ?? 0) +
		content.querySelectorAll('br').length -
		(space?.length ?? 0)
	)
}

/**
 * Reads a range of an editor as places that hold while the blocks around its lines change.
 * @remarks
 * A triple click ends its range at the start of the next line, and takes nothing of it, so the seat ends with the line before.
 * @param region - Element that holds the document.
 * @param range - Range whose ends stand in the region.
 * @returns The places of both ends; undefined for a region without a line.
 * @example
 * readEditorSeat(region, selection.getRangeAt(0)) // { start: { line: 1, offset: 0 }, end: { line: 1, offset: 4 } }
 */
export function readEditorSeat(region: Element, range: Range): VeneerEditorSeat | undefined {
	const lines = collectEditorLines(region)
	const { startContainer: node, startOffset: index } = range
	const leads =
		range.collapsed && index === 0 && (node.nodeType === node.TEXT_NODE || node.hasChildNodes())
	const [start, end] = [true, false].map((opens) => {
		const point = range.cloneRange()
		point.collapse(opens)
		const holder = lines.findLastIndex((line) => line.contains(point.startContainer))
		// A point between two lines opens a range at the later one and ends it at the earlier one.
		const nearest = opens
			? lines.findIndex((line) => point.comparePoint(line, 0) >= 0)
			: lines.findLastIndex((line) => point.comparePoint(line, 0) <= 0)
		const seat = holder >= 0 ? holder : nearest >= 0 ? nearest : opens ? lines.length - 1 : 0
		const line = lines[seat]
		if (line === undefined) return undefined
		const offset = measureEditorLine(line, point)
		return Object.freeze({
			line: seat,
			offset,
			...(leads && offset > 0 ? { opens: true as const } : {}),
		})
	})
	if (start === undefined || end === undefined) return undefined
	const previous = lines[end.line - 1]
	return Object.freeze({
		start,
		end:
			end.offset > 0 || end.line === start.line || previous === undefined
				? end
				: Object.freeze({ line: end.line - 1, offset: measureEditorLine(previous) }),
	})
}

/**
 * Builds the range that a seat of an editor names.
 * @param region - Element that holds the document.
 * @param seat - Places from `readEditorSeat`.
 * @returns The range; a place past the document stands at the end of its last line.
 * @example
 * buildEditorRange(region, { start: { line: 0, offset: 0 }, end: { line: 0, offset: 4 } })
 */
export function buildEditorRange(region: Element, seat: VeneerEditorSeat): Range {
	const lines = collectEditorLines(region)
	const range = region.ownerDocument.createRange()
	for (const [index, { line, offset, opens }] of [seat.start, seat.end].entries()) {
		const element = lines[line] ?? lines.at(-1) ?? region
		const list = element.querySelector(':scope > :is(ul, ol)')
		const walker = region.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_ALL, (node) =>
			node.parentNode === element && ['UL', 'OL'].includes(node.nodeName)
				? NodeFilter.FILTER_REJECT
				: node.nodeType === node.TEXT_NODE || node.nodeName === 'BR'
					? NodeFilter.FILTER_ACCEPT
					: NodeFilter.FILTER_SKIP,
		)
		const sizes: Array<readonly [Node, number, number, number]> = []
		while (walker.nextNode() !== null) {
			const node = walker.currentNode
			const from = sizes.at(-1)?.[2] ?? 0
			const text = node.nodeValue ?? ''
			// The space behind the box of a task counts as no character.
			const space =
				node.previousSibling?.nodeName === 'INPUT' ? text.length - text.trimStart().length : 0
			const size = node.nodeName === 'BR' ? 1 : text.length - space
			sizes.push([node, from, from + size, space])
		}
		const [node, from, , space = 0] =
			sizes.find(
				([entry, before, after]) =>
					opens && entry.nodeName !== 'BR' && before === offset && after > offset,
			) ??
			sizes.find(([entry, before, after]) =>
				entry.nodeName === 'BR' ? before === offset : before <= offset && offset <= after,
			) ??
			[]
		if (node === undefined || from === undefined) {
			const point = region.ownerDocument.createRange()
			point.selectNodeContents(element)
			if (list !== null) point.setEndBefore(list)
			if (index === 0) range.setStart(point.endContainer, point.endOffset)
			range.setEnd(point.endContainer, point.endOffset)
		} else if (node.nodeName === 'BR') {
			if (index === 0) range.setStartBefore(node)
			range.setEndBefore(node)
		} else {
			if (index === 0) range.setStart(node, offset - from + space)
			range.setEnd(node, offset - from + space)
		}
	}
	return range
}

/**
 * Finds the inline element that holds the whole text of a range.
 * @param range - Caret or selection in an editor.
 * @param selector - Elements that count.
 * @returns The nearest element around both ends of the text; undefined where none holds it all.
 * @example
 * findEditorMark(range, 'a[href]') // <a href="https://example.test/">
 */
export function findEditorMark(range: Range, selector: string): Element | undefined {
	const root = range.commonAncestorContainer
	const walker = (root.ownerDocument ?? document).createTreeWalker(root, NodeFilter.SHOW_TEXT)
	const texts: Node[] = root.nodeType === root.TEXT_NODE || range.collapsed ? [root] : []
	while (texts[0] !== root && walker.nextNode() !== null) {
		const node = walker.currentNode
		const length = node.nodeValue?.length ?? 0
		// A selection can start after the last character of a node, and takes nothing of it.
		if (length > 0 && range.comparePoint(node, length) >= 0 && range.comparePoint(node, 0) <= 0)
			if (
				(node !== range.startContainer || range.startOffset < length) &&
				(node !== range.endContainer || range.endOffset > 0)
			)
				texts.push(node)
	}
	const [first, last] = [texts.at(0), texts.at(-1)].map((node) => {
		const element = isRealmElement(node) ? node : node?.parentElement
		return element?.closest(selector) ?? undefined
	})
	return first === last ? first : undefined
}

/**
 * Checks whether a mark holds every word of a range, whatever stands between the words.
 * @param range - Selection in an editor.
 * @param selector - Elements that count.
 * @returns True if the range takes at least one word and each one stands in such an element; false otherwise.
 * @example
 * matchesEditorMark(range, 'b, strong') // true
 */
export function matchesEditorMark(range: Range, selector: string): boolean {
	const holder = range.cloneContents()
	const walker = holder.ownerDocument.createTreeWalker(holder, NodeFilter.SHOW_TEXT)
	const held = isRealmElement(range.commonAncestorContainer)
		? range.commonAncestorContainer.closest(selector) !== null
		: range.commonAncestorContainer.parentElement?.closest(selector) != null
	const words: boolean[] = []
	while (walker.nextNode() !== null) {
		const { nodeValue, parentElement } = walker.currentNode
		if (nodeValue?.trim()) words.push(held || parentElement?.closest(selector) != null)
	}
	return words.length > 0 && words.every(Boolean)
}

/**
 * Wraps the text of a range inside one line in a mark, and keeps the markup law of the line.
 * @param range - Selection inside one line; a link takes the whole of each `code` that the selection reaches.
 * @param mark - Detached `code` or `a` element that takes the text.
 * @example
 * wrapEditorRange(range, document.createElement('code'))
 */
export function wrapEditorRange(range: Range, mark: Element): void {
	const tag = mark.localName
	const [first, last] = [range.startContainer, range.endContainer].map((node) =>
		tag === 'code'
			? undefined
			: (isRealmElement(node) ? node : node.parentElement)?.closest('code'),
	)
	// Code holds no other mark, so the mark takes the whole of each code that gives it a character.
	const [head, tail] = [range.cloneRange(), range.cloneRange()]
	if (first) head.setEndAfter(first)
	if (last) tail.setStartBefore(last)
	if (first && (first === last || head.toString() !== '')) range.setStartBefore(first)
	if (last && (first === last || tail.toString() !== '')) range.setEndAfter(last)
	const text = range.extractContents()
	if (tag === 'code') {
		for (const line of text.querySelectorAll('br')) line.replaceWith(' ')
		mark.replaceChildren(text.textContent ?? '')
	} else {
		mark.replaceChildren(text)
		for (const inner of mark.querySelectorAll(tag)) inner.replaceWith(...inner.childNodes)
	}
	range.insertNode(mark)
	// The cut leaves an empty copy of each mark whose whole text it took.
	const line = mark.closest('p, h1, h2, h3, h4, h5, h6, li, blockquote')
	for (const part of line?.querySelectorAll('strong, b, em, i, code, a') ?? [])
		if (part.textContent === '' && part.querySelector('br') === null) part.remove()
}

/**
 * Returns a line to the markup law after the browser wrote a mark in it.
 * @remarks
 * The browser writes a mark inside `code`, which moves around it. It writes a style in place of a mark that leaves a part of its text, and the style turns into a mark or leaves.
 * @param node - Node of a line, whose line changes in place.
 * @example
 * cleanEditorLine(line) // '<code><b>Seal</b></code>' turns into '<b><code>Seal</code></b>'
 */
export function cleanEditorLine(node: Node): void {
	const line = (isRealmElement(node) ? node : node.parentElement)?.closest(
		'p, h1, h2, h3, h4, h5, h6, li, blockquote',
	)
	for (const part of line?.querySelectorAll<HTMLElement>('[style]') ?? []) {
		const names = [
			...(part.style.fontWeight === 'bold' ? ['b'] : []),
			...(part.style.fontStyle === 'italic' ? ['i'] : []),
		]
		part.removeAttribute('style')
		for (const name of names) {
			const mark = part.ownerDocument.createElement(name)
			mark.append(...part.childNodes)
			part.append(mark)
		}
	}
	for (const code of line?.querySelectorAll('code') ?? []) {
		const marks = [...code.children].flatMap((mark) => [mark, ...mark.querySelectorAll('*')])
		const text = code.textContent ?? ''
		const shells = marks
			.filter((mark) => mark.matches('strong, b, em, i') && mark.textContent === text)
			.map((mark) => code.ownerDocument.createElement(mark.localName))
		code.replaceChildren(text)
		for (const shell of shells) {
			code.replaceWith(shell)
			shell.append(code)
		}
	}
	for (const part of line?.querySelectorAll('span, font') ?? [])
		part.replaceWith(...part.childNodes)
}

/**
 * Reads blocks of an editor as lines whose list and depth can change.
 * @param blocks - Paragraphs, headings, and lists that stand side by side in the region.
 * @param selected - Lines of the blocks that the selection touches.
 * @returns One entry for each paragraph, heading, and item, in the order of the document.
 * @example
 * readEditorLines([list], [item]) // [{ tag: 'ul', depth: 1, html: 'Check the seal', selected: true }]
 */
export function readEditorLines(
	blocks: readonly Element[],
	selected: readonly Element[],
): readonly VeneerEditorLine[] {
	return blocks.flatMap((block) =>
		(block.matches('ul, ol') ? [...block.querySelectorAll('li')] : [block]).map((line) => {
			const copy = line.ownerDocument.createElement('div')
			copy.append(...[...line.childNodes].map((node) => node.cloneNode(true)))
			for (const list of copy.querySelectorAll(':scope > :is(ul, ol)')) list.remove()
			const box = findEditorBox(line)
			writeEditorBox(copy)
			const lists = [...block.querySelectorAll('ul, ol'), block].filter(
				(list) => list !== line && list.contains(line),
			)
			const list = line === block || line.previousElementSibling ? null : line.parentElement
			const start = list === null ? undefined : readEditorStart(list)
			return Object.freeze({
				tag: line === block ? block.localName : (line.parentElement?.localName ?? ''),
				depth: lists.length,
				html: copy.innerHTML || '<br>',
				selected: selected.includes(line),
				...(start === undefined ? {} : { start }),
				...(box === undefined ? {} : { checked: box.hasAttribute('checked') }),
			})
		}),
	)
}

/**
 * Computes the lines after a list command, which lists each selected line, or returns each to a paragraph where all stand in such a list.
 * @param lines - Lines of the blocks that the command changes.
 * @param tag - `ul` or `ol`.
 * @returns The same count of lines in the same order; an item under one that left its list takes the depth of that item, a line that leaves an ordered list leaves its number, and a paragraph holds no box.
 * @example
 * computeEditorLines([{ tag: 'p', depth: 0, html: 'Seal', selected: true }], 'ul') // [{ tag: 'ul', depth: 1, … }]
 */
export function computeEditorLines(
	lines: readonly VeneerEditorLine[],
	tag: 'ul' | 'ol',
): readonly VeneerEditorLine[] {
	const leaves = lines.every((line) => !line.selected || line.tag === tag)
	const listed = lines.map((line) => {
		if (!line.selected) return line
		const { checked, start, ...rest } = line
		const depth = leaves ? 0 : Math.max(1, line.depth)
		const keeps = start !== undefined && !leaves && tag === 'ol'
		return Object.freeze({
			...rest,
			tag: leaves ? 'p' : tag,
			depth,
			...(keeps ? { start } : {}),
			...(checked === undefined || leaves ? {} : { checked }),
		})
	})
	if (!leaves) return listed
	return listed.map((line, index) => {
		if (line.depth === 0) return line
		const edge = listed.slice(0, index).findLastIndex(({ depth }) => depth === 0)
		// The first line of the blocks can stand in a list, and that list then keeps its depths.
		if (edge < 0) return line
		const top = Math.min(...listed.slice(edge + 1, index + 1).map(({ depth }) => depth))
		return Object.freeze({ ...line, depth: line.depth - top + 1 })
	})
}

/**
 * Computes the lines after the task command, which gives each selected line a box, or takes every box off where each one holds one.
 * @param lines - Lines of the blocks that the command changes.
 * @returns The same count of lines in the same order; a paragraph turns into an item with an open box, and a box that stands keeps its state.
 * @example
 * computeEditorTasks([{ tag: 'p', depth: 0, html: 'Seal', selected: true }]) // [{ tag: 'ul', depth: 1, checked: false, … }]
 */
export function computeEditorTasks(
	lines: readonly VeneerEditorLine[],
): readonly VeneerEditorLine[] {
	const leaves = lines.every((line) => !line.selected || line.checked !== undefined)
	return lines.map((line) => {
		if (!line.selected) return line
		const { checked = false, ...rest } = line
		if (leaves) return Object.freeze(rest)
		const tag = line.depth === 0 ? 'ul' : line.tag
		return Object.freeze({ ...rest, tag, depth: Math.max(1, line.depth), checked })
	})
}

/**
 * Computes the lines after the check command, which checks each selected box, or opens every one where all are checked.
 * @param lines - Lines of the blocks that the command changes.
 * @returns The same lines in the same order; a line without a box stays as it is.
 * @example
 * computeEditorChecks([{ tag: 'ul', depth: 1, html: 'Seal', selected: true, checked: false }]) // [{ tag: 'ul', checked: true, … }]
 */
export function computeEditorChecks(
	lines: readonly VeneerEditorLine[],
): readonly VeneerEditorLine[] {
	const checked = lines.some((line) => line.selected && line.checked === false)
	return lines.map((line) =>
		line.selected && line.checked !== undefined ? Object.freeze({ ...line, checked }) : line,
	)
}

/**
 * Renders lines of an editor as its paragraphs, headings, and lists.
 * @param lines - Lines in the order of the document.
 * @returns The markup, where items of one kind and depth share one list, a list starts at the number of the line that opens it, and a box stands in front of the words of a task.
 * @example
 * renderEditorLines([{ tag: 'ul', depth: 1, html: 'Seal', selected: false }]) // '<ul><li>Seal</li></ul>'
 */
export function renderEditorLines(lines: readonly VeneerEditorLine[]): string {
	const open: string[] = []
	const parts: string[] = []
	for (const { tag, depth, html, start, checked } of [
		...lines,
		{ tag: '', depth: 0, html: '', start: undefined, checked: undefined },
	]) {
		// The browser serializes an empty attribute with its sign, and the engine compares the two texts.
		const box = `<input type="checkbox"${checked === true ? ' checked=""' : ''} disabled=""> `
		const words = checked === undefined ? html : `${box}${html.replace(/^(?:\s|&nbsp;)+/u, '')}`
		// A line of another kind closes the list at its depth, and opens its own in the same place.
		const shares = depth > 0 && open[depth - 1] === tag
		const closed = open.splice(shares ? depth : Math.max(0, depth - 1))
		const added = Array.from({ length: depth - open.length }, () => tag)
		open.push(...added)
		parts.push(
			...closed.toReversed().map((name) => `</li></${name}>`),
			...(shares ? ['</li><li>'] : []),
			...added.map((name, index) =>
				start !== undefined && index === added.length - 1
					? `<${name} start="${start}"><li>`
					: `<${name}><li>`,
			),
			depth > 0 || tag === '' ? words : `<${tag}>${words}</${tag}>`,
		)
	}
	return parts.join('')
}

/**
 * Fills each line without text with the line break that holds its caret.
 * @param markup - Markup from `renderEditorMarkup`.
 * @returns The markup that an editable region holds; one empty paragraph for an empty string.
 * @example
 * fillEditorMarkup('') // '<p><br></p>'
 */
export function fillEditorMarkup(markup: string): string {
	return (markup || '<p></p>')
		.replaceAll(/<(p|h[1-6]|li|pre)>(?=<\/\1>|<[uo]l[ >])/gu, '<$1><br>')
		.replaceAll(/<pre><code[^>]*>(?=<\/code>)/gu, '$&<br>')
}

/**
 * Shows one pane of a level swap, whose cell keeps the size of its largest pane.
 *
 * @param level - The `level` element whose children are the panes. An absent element changes nothing.
 * @param index - The position of the pane to show; every other pane loses `active`.
 *
 * @example
 * ```ts
 * showPane(button.querySelector('.level'), 1) // the second label shows
 * ```
 */
export function showPane(level: Element | null | undefined, index: number): void {
	for (const [position, pane] of [...(level?.children ?? [])].entries())
		pane.classList.toggle('active', position === index)
}

/**
 * Reads the form leaves a host declares, for the layer between the plugin option and the instance option.
 * @param element - Form host.
 * @returns Only the declared leaf: `reserved` when the form carries `data-vn-reserved`, whose presence only turns it on.
 * @example
 * readFormMarkup(document.querySelector(`[${ATTRIBUTE_NAMES.veneer.form.host}]`)) // { reserved: true }
 */
export function readFormMarkup(element: HTMLElement): VeneerFormOptions {
	return element.hasAttribute(ATTRIBUTE_NAMES.veneer.form.reserved) ? { reserved: true } : {}
}

/**
 * Reads the feedback hosts that a form's markup names, keyed by field.
 * @param element - Native form whose `data-vn-feedback` descendants are read.
 * @returns The first host of each named field.
 * @example
 * readFormFeedback(document.createElement('form')).size // 0
 */
export function readFormFeedback(element: HTMLFormElement): ReadonlyMap<string, HTMLElement> {
	const attribute = ATTRIBUTE_NAMES.veneer.form.feedback
	return new Map(
		[...element.querySelectorAll<HTMLElement>(`[${attribute}]`)]
			.map((host): [string, HTMLElement] => [host.getAttribute(attribute) ?? '', host])
			.filter(([name]) => name !== '')
			.reverse(),
	)
}

/**
 * Reads a native form's markup into a form document, merging any per-field rules, rule messages, and feedback host sentences.
 * @param element - Native form whose controls declare the schema and initial baseline values.
 * @param options - Optional per-field rules merged per leaf over read fields, replacement messages per rule name, and feedback hosts whose text becomes each field's `message`. Default hosts: `readFormFeedback(element)`.
 * @returns A fresh form document seeded with the controls' live values at the time of the read.
 * @throws Thrown when the markup cannot be read: VeneerError with code FORM_MARKUP.
 * @throws Thrown when a feedback host that holds text names no read field: VeneerError with code FORM_MARKUP.
 * @throws Thrown when a `rules` key names no read field or produces an invalid schema: VeneerError with code FORM_OPTIONS.
 * @example
 * const form = document.createElement('form')
 * form.innerHTML = '<input name="title" required>'
 * readFormDocument(form).field('title')?.rule?.required // true
 */
export function readFormDocument(
	element: HTMLFormElement,
	options: Readonly<{
		readonly rules?: Readonly<Record<string, FieldRule>>
		readonly messages?: Readonly<Partial<Record<FieldRuleName, string>>>
		readonly feedback?: ReadonlyMap<string, HTMLElement>
	}> = {},
): FormInterface {
	const { rules, messages, feedback = readFormFeedback(element) } = options
	// The readForm function refuses a folder field that holds several files, so each field reads here.
	const projected = attempt(() => {
		const groups = collectFormControls(element)
		const fields = Array.from(groups, ([name, controls]): FormField => {
			const field = readFormField(name, controls)
			return field.control === 'file' &&
				controls.some((control) => isHTMLInputElement(control) && control.webkitdirectory)
				? { ...field, multiple: true }
				: field
		})
		const problems = auditSchema({ fields })
		if (problems.length > 0)
			throw new FormBindingError(
				'CONTROL',
				`${problems[0]}; fix the form markup before reading it.`,
				{ problems },
			)
		const values = Object.fromEntries(
			fields.flatMap((field) => {
				const controls = groups.get(field.name) ?? []
				const value = controls.some((control) => control.validity.badInput)
					? undefined
					: readFormControls(field, controls)
				return value === undefined ? [] : [[field.name, value]]
			}),
		)
		return { schema: { fields }, values }
	})
	if (!projected.success)
		throw new VeneerError('The form markup could not be read', {
			code: 'FORM_MARKUP',
			context: { cause: projected.error },
		})
	const { schema: read, values } = projected.value
	const declared = new Set(read.fields.map((field) => field.name))
	if (rules !== undefined) {
		const unknown = Object.keys(rules).find((name) => !declared.has(name))
		if (unknown !== undefined)
			throw new VeneerError(`Unknown form rule field "${unknown}"`, {
				code: 'FORM_OPTIONS',
				context: { field: unknown },
			})
	}
	const sentences = new Map<string, string>()
	for (const [name, host] of feedback) {
		const text = readLabelText(host)
		if (text === undefined) continue
		if (!declared.has(name))
			throw new VeneerError(`Unknown form feedback field "${name}"`, {
				code: 'FORM_MARKUP',
				context: { field: name },
			})
		sentences.set(name, text)
	}
	const fields =
		rules === undefined && sentences.size === 0
			? read.fields
			: read.fields.map((field) => {
					const extra = rules?.[field.name]
					const sentence = sentences.get(field.name)
					if (extra === undefined && sentence === undefined) return field
					return {
						...field,
						...(extra === undefined ? {} : { rule: { ...field.rule, ...extra } }),
						...(sentence === undefined ? {} : { message: sentence }),
					}
				})
	const schema: FormSchema = { ...read, fields }
	const created = attempt(() =>
		createForm(schema, { values, ...(messages === undefined ? {} : { messages }) }),
	)
	if (!created.success)
		throw new VeneerError('The form document could not be created from markup', {
			code: rules === undefined ? 'FORM_MARKUP' : 'FORM_OPTIONS',
			context: { cause: created.error },
		})
	return created.value
}

import type {
	BootstrapCloserInterface,
	BootstrapPlacementInterface,
	BootstrapDropdownInterface,
	BootstrapDropdownOptions,
	BootstrapOffsetHandler,
	ComponentContext,
	ComponentKey,
	PopperPlacement,
	BootstrapPlacementOptions,
} from '../types.js'
import { isInstance } from '@orkestrel/contract'
import { parseBootstrapInput, parsePopper } from '../parsers.js'
import { CLASS_NAMES, VeneerError } from '@src/core'
import {
	BOOTSTRAP_COLLAPSE_EVENTS,
	BOOTSTRAP_DROPDOWN_EVENTS,
	BOOTSTRAP_DROPDOWN_HOVER_DELAY,
	BOOTSTRAP_DROPDOWN_INLINE_CLASSES,
	BOOTSTRAP_DROPDOWN_SUBMENU,
	BOOTSTRAP_MODAL_EVENTS,
	BOOTSTRAP_OFFCANVAS_EVENTS,
	BOOTSTRAP_TAB_EVENTS,
	BOOTSTRAP_TOAST_EVENTS,
} from '../constants.js'
import {
	bindEventMap,
	bindTouch,
	collectSubmenus,
	emitBootstrapEvent,
	findParentMenu,
	resolveCollaborator,
	resolveDropdownOptions,
	findSubmenuPlacement,
	matchesDisabledElement,
	matchesVisibleElement,
	returnFocus,
	findSibling,
} from '../helpers.js'
import { VeneerRegistry } from '../VeneerRegistry.js'
import {
	isHTMLElement,
	isRealmElement,
	isRealmMouseEvent,
	isRealmKeyboardEvent,
	isRealmPointerEvent,
} from '../validators.js'
import { BootstrapCloser } from './BootstrapCloser.js'
import { BootstrapPlacement } from './BootstrapPlacement.js'

/** Owns a dropdown's menu, cancellable visibility, placement, and routed interactions. */
export class BootstrapDropdown implements BootstrapDropdownInterface {
	static #key: ComponentKey<BootstrapDropdownInterface> = Object.freeze({
		name: 'dropdown',
		is: (value: unknown): value is BootstrapDropdown => isInstance(value, BootstrapDropdown),
	})
	#element: HTMLElement
	#menu: HTMLElement | undefined
	#context: ComponentContext<BootstrapDropdownInterface>
	#options: ReturnType<typeof resolveDropdownOptions>
	#lifetime = new AbortController()
	#touch: AbortController | undefined
	#position: BootstrapPlacementInterface | undefined
	#navbar: boolean
	#closer: BootstrapCloserInterface
	#unbind: (() => void) | undefined
	#openLifetime: AbortController | undefined
	#hovered: HTMLElement | undefined
	#timer: number | undefined
	#inline: readonly string[] = []

	/** Resolves markup options and registers the dropdown's routed interactions.
	 * @param element - Toggle whose sibling or parent contains the menu.
	 * @param context - Context for lookup and ownership of this kind.
	 * @param options - Explicit options overriding markup.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<BootstrapDropdownInterface>,
		options: BootstrapDropdownOptions = {},
	) {
		this.#element = element
		this.#navbar = element.closest(`.${CLASS_NAMES.bootstrap.components.navbar.base}`) !== null
		const selector = `.${CLASS_NAMES.bootstrap.components.dropdown.menu.base}`
		for (const direction of ['nextElementSibling', 'previousElementSibling'] as const) {
			const sibling = findSibling(
				element[direction],
				direction,
				(candidate) => isHTMLElement(candidate) && candidate.matches(selector),
			)
			if (isHTMLElement(sibling)) {
				this.#menu = sibling
				break
			}
		}
		if (!this.#menu) {
			const menu = element.parentElement?.querySelector(selector)
			if (isHTMLElement(menu)) this.#menu = menu
		}
		this.#context = context
		this.#options = resolveDropdownOptions(
			parseBootstrapInput(element),
			options,
			element.ownerDocument,
		)
		this.#closer = new BootstrapCloser(element, { request: () => this.#answer() })
		context.own(this)
		this.#unbind = bindEventMap(element, BOOTSTRAP_DROPDOWN_EVENTS, options.on)
	}

	/**
	 * Returns the live component of a host.
	 * @param element - Host, or a selector of the global document.
	 * @returns The live component, or null when the host has none.
	 */
	static getInstance(element: string | Element): BootstrapDropdownInterface | null {
		return VeneerRegistry.find(BootstrapDropdown.#key, element) ?? null
	}

	/**
	 * Returns the live component of a host, and creates it when the host has none.
	 * @param element - Host, or a selector of the global document.
	 * @param config - Options of a created component; a live component keeps its own.
	 * @returns The live component.
	 * @throws Thrown when no HTML element matches: VeneerError with code COMPONENT_ELEMENT.
	 */
	static getOrCreateInstance(
		element: string | Element,
		config: BootstrapDropdownOptions = {},
	): BootstrapDropdownInterface {
		return VeneerRegistry.resolve(
			BootstrapDropdown.#key,
			element,
			config,
			(host, context) => new BootstrapDropdown(host, context, config),
		)
	}

	/** Returns the dynamic placement controller, absent before creation, while placement is skipped, and after hide or destruction clears it. The parent owns its lifetime; a later dynamic show creates a replacement. */
	get position(): BootstrapPlacementInterface | undefined {
		return this.#position
	}

	/** Returns the watch on the platform's close requests, present from construction and active while the menu is open. The parent owns its lifetime and retains the destroyed controller after teardown. */
	get closer(): BootstrapCloserInterface {
		return this.#closer
	}

	/** Returns the toggle host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether this lifetime has been released. */
	isDisposed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Returns the menu retained in Bootstrap's next-sibling, previous-sibling, then parent order. */
	get menu(): HTMLElement | undefined {
		return this.#menu
	}
	/** Reads the open state from the menu's class. */
	isShown(): boolean {
		return this.#menu?.classList.contains(CLASS_NAMES.bootstrap.composables.show) ?? false
	}
	/** Reads the physical placement while the dynamic menu is open. */
	get placement(): PopperPlacement | undefined {
		return this.isShown() ? this.#position?.placement : undefined
	}

	/**
	 * Opens the menu after the show veto and focuses its toggle before the visibility writes.
	 * @param reference - Connected element this opening is placed against, on the dynamic path; a submenu ignores it.
	 */
	show(reference?: HTMLElement): void {
		const outer = findParentMenu(this.#element)
		if (
			this.isDisposed() ||
			matchesDisabledElement(this.#element, outer !== undefined) ||
			this.isShown()
		)
			return
		const menu = this.#menu
		if (!menu) throw new VeneerError('Dropdown toggle requires a menu', { code: 'DROPDOWN_MENU' })
		if (
			emitBootstrapEvent(this.#element, BOOTSTRAP_DROPDOWN_EVENTS.show, {
				relatedTarget: this.#element,
			}).defaultPrevented ||
			this.isDisposed()
		)
			return
		const parent = this.#element.parentElement
		const classes = CLASS_NAMES.bootstrap.components
		if (outer !== undefined) {
			this.#clear(outer)
			this.#open(menu, parent)
			return
		}
		if (!reference && (this.#navbar || this.#options.display === 'static')) {
			menu.setAttribute('data-bs-popper', 'static')
			this.#open(menu, parent)
			return
		}
		const rtl = this.#element.ownerDocument.documentElement.dir === 'rtl'
		const end = getComputedStyle(menu).getPropertyValue('--bs-position').trim() === 'end'
		const requested: PopperPlacement = parent?.classList.contains(classes.dropend)
			? rtl
				? 'left-start'
				: 'right-start'
			: parent?.classList.contains(classes.dropstart)
				? rtl
					? 'right-start'
					: 'left-start'
				: parent?.classList.contains(classes.dropup.center)
					? 'top'
					: parent?.classList.contains(classes.dropdown.center)
						? 'bottom'
						: `${parent?.classList.contains(classes.dropup.base) ? 'top' : 'bottom'}-${end !== rtl ? 'end' : 'start'}`
		const { boundary, popperConfig } = this.#options
		const anchor = reference ?? this.#options.reference
		const offset = this.#offset
		const config = parsePopper(
			typeof popperConfig === 'function'
				? popperConfig({
						placement: requested,
						modifiers: [
							{ name: 'preventOverflow', options: { boundary } },
							{ name: 'offset', options: { offset } },
						],
					})
				: popperConfig,
		)
		this.#open(
			menu,
			parent,
			{
				reference: isHTMLElement(anchor)
					? anchor
					: anchor === 'parent' && parent
						? parent
						: this.#element,
				element: menu,
				placement: requested,
				boundary,
				offset,
				...(config ? { config } : {}),
			},
			reference !== undefined,
		)
	}
	/** Closes an enabled open menu after the hide veto. */
	hide(): void {
		if (this.isDisposed() || matchesDisabledElement(this.#element) || !this.isShown()) return
		this.#close()
	}
	/**
	 * Closes an open menu when the event satisfies its dismissal policy.
	 * @param event - Native click or key release to evaluate.
	 */
	dismiss(event: Event): void {
		const menu = this.#menu
		if (this.isDisposed() || !menu) return
		if (!this.isShown()) return
		if (isRealmMouseEvent(event) && event.button === 2) return
		if (event.type === 'keyup' && (!isRealmKeyboardEvent(event) || event.key !== 'Tab')) return
		const path = event.composedPath()
		const locked = `.${CLASS_NAMES.bootstrap.components.dropdown.item.base}[aria-disabled="true"]`
		if (
			event.type === 'click' &&
			path.some(
				(target) => isHTMLElement(target) && menu.contains(target) && target.matches(locked),
			)
		) {
			event.preventDefault()
			return
		}
		const close = this.#options.autoClose
		if (close === false) return
		if (event.type === 'click') {
			if (findParentMenu(this.#element) !== undefined) return
			if (
				path.some(
					(target) =>
						isHTMLElement(target) &&
						menu.contains(target) &&
						target.matches(BOOTSTRAP_DROPDOWN_SUBMENU),
				)
			)
				return
		}
		const inside = path.includes(menu)
		if (path.includes(this.#element) || close === (inside ? 'outside' : 'inside')) return
		if (
			isHTMLElement(event.target) &&
			menu.contains(event.target) &&
			(event.type === 'keyup' || /input|select|option|textarea|form/i.test(event.target.tagName))
		)
			return
		this.#close(event)
	}
	/** Switches the menu's visibility. */
	toggle(): void {
		if (this.isShown()) this.hide()
		else this.show()
	}
	/** Requests correction of the open menu's placement. */
	update(): void {
		if (this.isDisposed()) return
		this.#navbar =
			this.#element.closest(`.${CLASS_NAMES.bootstrap.components.navbar.base}`) !== null
		if (this.isShown()) this.#position?.update()
	}
	/** Releases positioning, touch listeners, hooks, and registration without dispatching hide. */
	dispose(): void {
		if (this.isDisposed()) return
		this.#lifetime.abort()
		this.#closer.dispose()
		this.#touch?.abort()
		this.#position?.dispose()
		this.#position = undefined
		this.#leave()
		this.#unbind?.()
		this.#context.release(this)
	}

	// Popper calls an offset function with its state alone, and Bootstrap adds the toggle.
	get #offset(): readonly [number, number] | BootstrapOffsetHandler {
		const { offset } = this.#options
		if (typeof offset !== 'function') return offset
		return (state) => offset(state, this.#element)
	}

	#open(
		menu: HTMLElement,
		parent: HTMLElement | null,
		placement?: BootstrapPlacementOptions,
		still = false,
	): void {
		if (
			'ontouchstart' in this.#element.ownerDocument.documentElement &&
			!parent?.closest(`.${CLASS_NAMES.bootstrap.components.navbar.nav.base}`)
		) {
			this.#touch?.abort()
			this.#touch = new AbortController()
			bindTouch(this.#element.ownerDocument, this.#touch.signal)
		}
		this.#element.focus({ preventScroll: still })
		if (this.isDisposed()) return
		this.#element.setAttribute('aria-expanded', 'true')
		menu.classList.add(CLASS_NAMES.bootstrap.composables.show)
		this.#element.classList.add(CLASS_NAMES.bootstrap.composables.show)
		this.#closer.acquire()
		const settled = findParentMenu(this.#element) ? this.#settle(menu) : placement
		this.#watch(menu)
		emitBootstrapEvent(this.#element, BOOTSTRAP_DROPDOWN_EVENTS.shown, {
			relatedTarget: this.#element,
		})
		if (settled && !this.isDisposed() && this.isShown() && !this.#position)
			this.#position = new BootstrapPlacement(settled)
	}

	// The side is held for the whole opening, so a resize never moves an open submenu across its item.
	#settle(menu: HTMLElement): BootstrapPlacementOptions | undefined {
		const placement = findSubmenuPlacement(this.#element, menu)
		if (placement !== undefined)
			return {
				offset: this.#offset,
				reference: this.#element,
				element: menu,
				placement,
				fallback: [placement],
			}
		this.#inline = BOOTSTRAP_DROPDOWN_INLINE_CLASSES.filter(
			(name) => !menu.classList.contains(name),
		)
		menu.classList.add(...this.#inline)
		return undefined
	}

	#watch(menu: HTMLElement): void {
		if (this.#openLifetime) return
		this.#openLifetime = new AbortController()
		const listenerOptions = { signal: this.#openLifetime.signal }
		for (const events of [
			BOOTSTRAP_COLLAPSE_EVENTS,
			BOOTSTRAP_MODAL_EVENTS,
			BOOTSTRAP_OFFCANVAS_EVENTS,
			BOOTSTRAP_TOAST_EVENTS,
		])
			this.#element.ownerDocument.addEventListener(
				events.hidden,
				(event) => this.#follow(event.target),
				listenerOptions,
			)
		// A toggle that was out of view as its menu opened, as under a menu at a point, rules nothing here.
		if (matchesVisibleElement(this.#element)) {
			this.#element.ownerDocument.addEventListener(
				BOOTSTRAP_TAB_EVENTS.hidden,
				() => this.#depart(),
				listenerOptions,
			)
			this.#element.ownerDocument.defaultView?.addEventListener(
				'resize',
				() => this.#depart(),
				listenerOptions,
			)
		}
		if (collectSubmenus(menu).length === 0) return
		menu.addEventListener('pointermove', (event) => this.#rest(event, menu), listenerOptions)
		menu.addEventListener('pointerleave', () => this.#rest(undefined, menu), listenerOptions)
	}

	// A press on a backdrop that leaves before its release sends no click, so the panel's end closes the menu.
	#follow(panel: EventTarget | null): void {
		if (isRealmElement(panel) && panel.contains(this.#element) && this.isShown()) this.#close()
	}

	// A tab sends its events and its pane sends none, so the view of the toggle tells whether it left.
	#depart(): void {
		if (this.isShown() && !matchesVisibleElement(this.#element)) this.#close()
	}

	// Chromium sends no pointermove for a layout shift, so a row that slides under a still mouse opens nothing.
	#rest(event: Event | undefined, menu: HTMLElement): void {
		if (event && (!isRealmPointerEvent(event) || event.pointerType === 'touch')) return
		const realm = menu.ownerDocument.defaultView ?? window
		const classes = CLASS_NAMES.bootstrap.components.dropdown
		const target = event?.target
		const item = isRealmElement(target) ? target.closest(`.${classes.item.base}`) : null
		const own =
			isHTMLElement(item) && item.closest(`.${classes.menu.base}`) === menu ? item : undefined
		if (own === this.#hovered) return
		realm.clearTimeout(this.#timer)
		this.#hovered = own
		if (own)
			this.#timer = realm.setTimeout(() => this.#rested(own, menu), BOOTSTRAP_DROPDOWN_HOVER_DELAY)
	}

	#rested(item: HTMLElement, menu: HTMLElement): void {
		if (this.isDisposed() || !this.isShown() || !item.isConnected) return
		if (item.matches(BOOTSTRAP_DROPDOWN_SUBMENU)) {
			if (this.#context.admits(item))
				resolveCollaborator(
					item,
					this.#context,
					(context) => new BootstrapDropdown(item, context),
				).component.show()
			return
		}
		const focused = item.ownerDocument.activeElement
		this.#clear(menu)
		if (isHTMLElement(focused) && menu.contains(focused) && !matchesVisibleElement(focused))
			item.focus()
	}

	// A submenu under its item keeps its place in the parent menu, so only the ones at a side give way.
	#clear(menu: HTMLElement): void {
		for (const toggle of collectSubmenus(menu)) {
			const component = this.#context.component(toggle)
			if (component !== this && component?.isShown() && component.position) component.hide()
		}
	}

	#leave(): void {
		this.#openLifetime?.abort()
		this.#openLifetime = undefined
		this.#hovered = undefined
		this.#element.ownerDocument.defaultView?.clearTimeout(this.#timer)
		// An empty removal still writes the class attribute, which the oracle compares.
		if (this.#inline.length > 0) this.#menu?.classList.remove(...this.#inline)
		this.#inline = []
	}

	// Focus inside the menu goes to the toggle, as Escape sends it, and focus elsewhere stays.
	#answer(): void {
		const menu = this.#menu
		const inside = menu?.contains(this.#element.ownerDocument.activeElement) ?? false
		this.hide()
		if (menu && inside && !this.isDisposed() && !this.isShown()) returnFocus(menu, this.#element)
	}

	#close(event?: Event): void {
		const menu = this.#menu
		if (!menu) return
		const item =
			event?.type === 'click' &&
			event
				.composedPath()
				.some(
					(target) =>
						isHTMLElement(target) &&
						menu.contains(target) &&
						target.matches(`.${CLASS_NAMES.bootstrap.components.dropdown.item.base}`),
				)
		const properties = {
			relatedTarget: this.#element,
			...(event?.type === 'click' ? { clickEvent: event } : {}),
		}
		if (
			emitBootstrapEvent(this.#element, BOOTSTRAP_DROPDOWN_EVENTS.hide, properties)
				.defaultPrevented ||
			this.isDisposed()
		)
			return
		for (const toggle of collectSubmenus(menu)) {
			const component = this.#context.component(toggle)
			if (component && #close in component && component.isShown()) component.#close(event)
		}
		if (this.isDisposed()) return
		this.#touch?.abort()
		this.#touch = undefined
		this.#position?.dispose()
		this.#position = undefined
		this.#leave()
		this.#closer.release()
		menu.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		this.#element.setAttribute('aria-expanded', 'false')
		menu.removeAttribute('data-bs-popper')
		emitBootstrapEvent(this.#element, BOOTSTRAP_DROPDOWN_EVENTS.hidden, properties)
		if (item && this.#options.returnFocus && !this.isDisposed() && !this.isShown()) {
			const options = this.#options.returnFocus
			returnFocus(menu, this.#element, typeof options === 'object' ? options : {})
		}
	}
}

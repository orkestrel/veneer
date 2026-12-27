import type {
	BootstrapCloserInterface,
	BootstrapPlacementInterface,
	BootstrapDropdownInterface,
	BootstrapDropdownOptions,
	ComponentContext,
	FloatingPlacement,
	MenuDetail,
	BootstrapPlacementOptions,
} from '../types.js'
import { parseInput } from '../parsers.js'
import { CLASS_NAMES, VeneerError } from '@src/core'
import {
	BOOTSTRAP_COLLAPSE_EVENTS,
	BOOTSTRAP_DROPDOWN_EVENTS,
	BOOTSTRAP_DROPDOWN_HOVER_DELAY,
	BOOTSTRAP_DROPDOWN_INLINE,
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
	emitEvent,
	findParentMenu,
	resolveCollaborator,
	resolveDropdownOptions,
	resolveSubmenuPlacement,
	isDisabled,
	isVisible,
	returnFocus,
	findSibling,
} from '../helpers.js'
import {
	isBrowserElement,
	isRealmElement,
	isRealmMouseEvent,
	isRealmKeyboardEvent,
	isRealmPointerEvent,
} from '../validators.js'
import { BootstrapCloser } from './BootstrapCloser.js'
import { BootstrapPlacement } from './BootstrapPlacement.js'

/** Owns a dropdown's menu, cancellable visibility, placement, and routed interactions. */
export class BootstrapDropdown implements BootstrapDropdownInterface {
	#element: HTMLElement
	#menu: HTMLElement | undefined
	#context: ComponentContext<BootstrapDropdownInterface>
	#options: BootstrapDropdownOptions
	#controller = new AbortController()
	#touch: AbortController | undefined
	#position: BootstrapPlacementInterface | undefined
	#navbar: boolean
	#closer: BootstrapCloserInterface
	#unbind: () => void
	#opening: AbortController | undefined
	#resting: HTMLElement | undefined
	#timer: number | undefined
	#inline: readonly string[] = []

	/** Resolves markup options and registers the dropdown's routed interactions.
	 * @param element - Toggle whose sibling or parent contains the menu.
	 * @param context - Context for lookup and ownership of this kind.
	 * @param options - Explicit leaves overriding markup.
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
				(candidate) => isBrowserElement(candidate) && candidate.matches(selector),
			)
			if (isBrowserElement(sibling)) {
				this.#menu = sibling
				break
			}
		}
		if (!this.#menu) {
			const menu = element.parentElement?.querySelector(selector)
			if (isBrowserElement(menu)) this.#menu = menu
		}
		this.#context = context
		this.#options = resolveDropdownOptions(parseInput(element), options, element.ownerDocument)
		this.#closer = new BootstrapCloser(element, { request: () => this.#answer() })
		context.own(this)
		this.#unbind = bindEventMap(element, BOOTSTRAP_DROPDOWN_EVENTS, options.on)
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
	get destroyed(): boolean {
		return this.#controller.signal.aborted
	}
	/** Returns the menu retained in Bootstrap's next-sibling, previous-sibling, then parent order. */
	get menu(): HTMLElement | undefined {
		return this.#menu
	}
	/** Reads the open state from the menu's class. */
	get visible(): boolean {
		return this.#menu?.classList.contains(CLASS_NAMES.bootstrap.composables.show) ?? false
	}
	/** Reads the physical placement while the dynamic menu is open. */
	get placement(): FloatingPlacement | undefined {
		return this.visible ? this.#position?.placement : undefined
	}

	/**
	 * Opens the menu after the show veto and focuses its toggle before the visibility writes.
	 * @param reference - Connected element this opening is placed against, on the dynamic path; a submenu ignores it.
	 */
	show(reference?: HTMLElement): void {
		const outer = findParentMenu(this.#element)
		if (this.destroyed || isDisabled(this.#element, outer !== undefined) || this.visible) return
		const menu = this.#menu
		if (!menu) throw new VeneerError('Dropdown toggle requires a menu', { code: 'DROPDOWN_MENU' })
		const detail: MenuDetail = { related: this.#element }
		if (
			emitEvent(this.#element, BOOTSTRAP_DROPDOWN_EVENTS.show, detail).defaultPrevented ||
			this.destroyed
		)
			return
		const parent = this.#element.parentElement
		const classes = CLASS_NAMES.bootstrap.components
		if (outer !== undefined) {
			this.#clear(outer)
			this.#open(menu, parent, detail)
			return
		}
		if (!reference && (this.#navbar || this.#options.position?.display === 'static')) {
			menu.setAttribute('data-bs-popper', 'static')
			this.#open(menu, parent, detail)
			return
		}
		const rtl = this.#element.ownerDocument.documentElement.dir === 'rtl'
		const end = getComputedStyle(menu).getPropertyValue('--bs-position').trim() === 'end'
		const requested: FloatingPlacement = parent?.classList.contains(classes.dropend)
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
		const anchor = reference ?? this.#options.position?.reference
		const { reference: _reference, display: _display, ...position } = this.#options.position ?? {}
		this.#open(
			menu,
			parent,
			detail,
			{
				reference: isBrowserElement(anchor)
					? anchor
					: anchor === 'parent' && parent
						? parent
						: this.#element,
				element: menu,
				placement: requested,
				...position,
			},
			reference !== undefined,
		)
	}
	/** Closes an enabled open menu after the hide veto. */
	hide(): void {
		if (this.destroyed || isDisabled(this.#element) || !this.visible) return
		this.#close()
	}
	/**
	 * Closes an open menu when the event satisfies its dismissal policy.
	 * @param event - Native click or key release to evaluate.
	 */
	dismiss(event: Event): void {
		const menu = this.#menu
		if (this.destroyed || !menu) return
		if (!this.visible) return
		if (isRealmMouseEvent(event) && event.button === 2) return
		if (event.type === 'keyup' && (!isRealmKeyboardEvent(event) || event.key !== 'Tab')) return
		const path = event.composedPath()
		const locked = `.${CLASS_NAMES.bootstrap.components.dropdown.item.base}[aria-disabled="true"]`
		if (
			event.type === 'click' &&
			path.some(
				(target) => isBrowserElement(target) && menu.contains(target) && target.matches(locked),
			)
		) {
			event.preventDefault()
			return
		}
		const dismiss = this.#options.dismiss
		if (!dismiss?.inside && !dismiss?.outside) return
		if (event.type === 'click') {
			if (findParentMenu(this.#element) !== undefined) return
			if (
				path.some(
					(target) =>
						isBrowserElement(target) &&
						menu.contains(target) &&
						target.matches(BOOTSTRAP_DROPDOWN_SUBMENU),
				)
			)
				return
		}
		const inside = path.includes(menu)
		if (path.includes(this.#element) || (inside ? !dismiss?.inside : !dismiss?.outside)) return
		if (
			isBrowserElement(event.target) &&
			menu.contains(event.target) &&
			(event.type === 'keyup' || /input|select|option|textarea|form/i.test(event.target.tagName))
		)
			return
		this.#close(event)
	}
	/** Switches the menu's visibility. */
	toggle(): void {
		if (this.visible) this.hide()
		else this.show()
	}
	/** Requests correction of the open menu's placement. */
	update(): void {
		if (this.destroyed) return
		this.#navbar =
			this.#element.closest(`.${CLASS_NAMES.bootstrap.components.navbar.base}`) !== null
		if (this.visible) this.#position?.update()
	}
	/** Releases positioning, touch listeners, hooks, and registration without dispatching hide. */
	destroy(): void {
		if (this.destroyed) return
		this.#controller.abort()
		this.#closer.destroy()
		this.#touch?.abort()
		this.#position?.destroy()
		this.#position = undefined
		this.#leave()
		this.#unbind()
		this.#context.release(this)
	}

	#open(
		menu: HTMLElement,
		parent: HTMLElement | null,
		detail: MenuDetail,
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
		if (this.destroyed) return
		this.#element.setAttribute('aria-expanded', 'true')
		menu.classList.add(CLASS_NAMES.bootstrap.composables.show)
		this.#element.classList.add(CLASS_NAMES.bootstrap.composables.show)
		this.#closer.acquire()
		const settled = findParentMenu(this.#element) ? this.#settle(menu) : placement
		this.#watch(menu)
		emitEvent(this.#element, BOOTSTRAP_DROPDOWN_EVENTS.open, detail)
		if (settled && !this.destroyed && this.visible && !this.#position)
			this.#position = new BootstrapPlacement(settled)
	}

	// The side is held for the whole opening, so a resize never moves an open submenu across its item.
	#settle(menu: HTMLElement): BootstrapPlacementOptions | undefined {
		const placement = resolveSubmenuPlacement(this.#element, menu)
		if (placement !== undefined)
			return {
				...(this.#options.position?.offset ? { offset: this.#options.position.offset } : {}),
				reference: this.#element,
				element: menu,
				placement,
				fallback: [placement],
			}
		this.#inline = BOOTSTRAP_DROPDOWN_INLINE.filter((name) => !menu.classList.contains(name))
		menu.classList.add(...this.#inline)
		return undefined
	}

	#watch(menu: HTMLElement): void {
		if (this.#opening) return
		this.#opening = new AbortController()
		const settings = { signal: this.#opening.signal }
		for (const events of [
			BOOTSTRAP_COLLAPSE_EVENTS,
			BOOTSTRAP_MODAL_EVENTS,
			BOOTSTRAP_OFFCANVAS_EVENTS,
			BOOTSTRAP_TOAST_EVENTS,
		])
			this.#element.ownerDocument.addEventListener(
				events.close,
				(event) => this.#follow(event.target),
				settings,
			)
		// A toggle that was out of view as its menu opened, as under a menu at a point, rules nothing here.
		if (isVisible(this.#element)) {
			this.#element.ownerDocument.addEventListener(
				BOOTSTRAP_TAB_EVENTS.close,
				() => this.#depart(),
				settings,
			)
			this.#element.ownerDocument.defaultView?.addEventListener(
				'resize',
				() => this.#depart(),
				settings,
			)
		}
		if (collectSubmenus(menu).length === 0) return
		menu.addEventListener('pointermove', (event) => this.#rest(event, menu), settings)
		menu.addEventListener('pointerleave', () => this.#rest(undefined, menu), settings)
	}

	// A press on a backdrop that leaves before its release sends no click, so the panel's end closes the menu.
	#follow(panel: EventTarget | null): void {
		if (isRealmElement(panel) && panel.contains(this.#element) && this.visible) this.#close()
	}

	// A tab sends its events and its pane sends none, so the view of the toggle tells whether it left.
	#depart(): void {
		if (this.visible && !isVisible(this.#element)) this.#close()
	}

	// Chromium sends no pointermove for a layout shift, so a row that slides under a still mouse opens nothing.
	#rest(event: Event | undefined, menu: HTMLElement): void {
		if (event && (!isRealmPointerEvent(event) || event.pointerType === 'touch')) return
		const realm = menu.ownerDocument.defaultView ?? window
		const classes = CLASS_NAMES.bootstrap.components.dropdown
		const target = event?.target
		const item = isRealmElement(target) ? target.closest(`.${classes.item.base}`) : null
		const own =
			isBrowserElement(item) && item.closest(`.${classes.menu.base}`) === menu ? item : undefined
		if (own === this.#resting) return
		realm.clearTimeout(this.#timer)
		this.#resting = own
		if (own)
			this.#timer = realm.setTimeout(() => this.#rested(own, menu), BOOTSTRAP_DROPDOWN_HOVER_DELAY)
	}

	#rested(item: HTMLElement, menu: HTMLElement): void {
		if (this.destroyed || !this.visible || !item.isConnected) return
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
		if (isBrowserElement(focused) && menu.contains(focused) && !isVisible(focused)) item.focus()
	}

	// A submenu under its item keeps its place in the parent menu, so only the ones at a side give way.
	#clear(menu: HTMLElement): void {
		for (const toggle of collectSubmenus(menu)) {
			const component = this.#context.component(toggle)
			if (component !== this && component?.visible && component.position) component.hide()
		}
	}

	#leave(): void {
		this.#opening?.abort()
		this.#opening = undefined
		this.#resting = undefined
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
		if (menu && inside && !this.destroyed && !this.visible) returnFocus(menu, this.#element)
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
						isBrowserElement(target) &&
						menu.contains(target) &&
						target.matches(`.${CLASS_NAMES.bootstrap.components.dropdown.item.base}`),
				)
		const detail: MenuDetail = {
			related: this.#element,
			...(isRealmMouseEvent(event) ? { click: event } : {}),
		}
		const legacy = event?.type === 'click' ? { clickEvent: event } : {}
		if (
			emitEvent(this.#element, BOOTSTRAP_DROPDOWN_EVENTS.hide, detail, legacy).defaultPrevented ||
			this.destroyed
		)
			return
		for (const toggle of collectSubmenus(menu)) {
			const component = this.#context.component(toggle)
			if (component && #close in component && component.visible) component.#close()
		}
		if (this.destroyed) return
		this.#touch?.abort()
		this.#touch = undefined
		this.#position?.destroy()
		this.#position = undefined
		this.#leave()
		this.#closer.release()
		menu.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		this.#element.setAttribute('aria-expanded', 'false')
		menu.removeAttribute('data-bs-popper')
		emitEvent(this.#element, BOOTSTRAP_DROPDOWN_EVENTS.close, detail, legacy)
		if (item && this.#options.returnFocus && !this.destroyed && !this.visible) {
			const options = this.#options.returnFocus
			returnFocus(menu, this.#element, typeof options === 'object' ? options : {})
		}
	}
}

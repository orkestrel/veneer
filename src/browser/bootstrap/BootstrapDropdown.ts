import type {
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
import { BOOTSTRAP_DROPDOWN_EVENTS } from '../constants.js'
import {
	bindEventMap,
	bindTouch,
	emitEvent,
	resolveDropdownOptions,
	isDisabled,
	returnFocus,
	findSibling,
} from '../helpers.js'
import { isBrowserElement, isRealmMouseEvent, isRealmKeyboardEvent } from '../validators.js'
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
	#unbind: () => void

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
		context.own(this)
		this.#unbind = bindEventMap(element, BOOTSTRAP_DROPDOWN_EVENTS, options.on)
	}

	/** Returns the dynamic placement controller, absent before creation, while placement is bypassed, and after hide or destruction clears it. The parent owns its lifetime; a later dynamic show creates a replacement. */
	get position(): BootstrapPlacementInterface | undefined {
		return this.#position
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

	/** Opens the menu after the show veto and focuses its toggle before the visibility writes. */
	show(): void {
		if (this.destroyed || isDisabled(this.#element) || this.visible) return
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
		if (this.#navbar || this.#options.position?.display === 'static') {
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
		const reference = this.#options.position?.reference
		const { reference: _reference, display: _display, ...position } = this.#options.position ?? {}
		this.#open(menu, parent, detail, {
			reference: isBrowserElement(reference)
				? reference
				: reference === 'parent' && parent
					? parent
					: this.#element,
			element: menu,
			placement: requested,
			...position,
		})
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
		const dismiss = this.#options.dismiss
		if (!dismiss?.inside && !dismiss?.outside) return
		const path = event.composedPath()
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
		this.#touch?.abort()
		this.#position?.destroy()
		this.#position = undefined
		this.#unbind()
		this.#context.release(this)
	}

	#open(
		menu: HTMLElement,
		parent: HTMLElement | null,
		detail: MenuDetail,
		placement?: BootstrapPlacementOptions,
	): void {
		if (
			'ontouchstart' in this.#element.ownerDocument.documentElement &&
			!parent?.closest(`.${CLASS_NAMES.bootstrap.components.navbar.nav.base}`)
		) {
			this.#touch?.abort()
			this.#touch = new AbortController()
			bindTouch(this.#element.ownerDocument, this.#touch.signal)
		}
		this.#element.focus()
		if (this.destroyed) return
		this.#element.setAttribute('aria-expanded', 'true')
		menu.classList.add(CLASS_NAMES.bootstrap.composables.show)
		this.#element.classList.add(CLASS_NAMES.bootstrap.composables.show)
		emitEvent(this.#element, BOOTSTRAP_DROPDOWN_EVENTS.open, detail)
		if (placement && !this.destroyed && this.visible && !this.#position)
			this.#position = new BootstrapPlacement(placement)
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
		this.#touch?.abort()
		this.#touch = undefined
		this.#position?.destroy()
		this.#position = undefined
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

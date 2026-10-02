import type {
	DropdownInterface,
	DropdownOptions,
	EngineScopeInterface,
	FloatingPlacement,
	MenuDetail,
	PlacementOptions,
} from './types.js'
import { CLASS_NAMES } from '../core/constants.js'
import { DROPDOWN_ROUTES, WIRE_EVENTS } from './constants.js'
import { bindEventMap, emitEvent, findNext, readInput, resolveDropdownOptions } from './helpers.js'
import { isBrowserElement, isDisabled, isVisible } from './validators.js'
import { Placement } from './Placement.js'

/** Owns a dropdown's menu, cancellable visibility, placement, and routed interactions. */
export class Dropdown implements DropdownInterface {
	#element: HTMLElement
	#owner: EngineScopeInterface
	#options: DropdownOptions
	#controller = new AbortController()
	#touch: AbortController | undefined
	#position: Placement | undefined
	#unbind: () => void

	/** Resolves markup options and registers the dropdown's routed interactions.
	 * @param element - Toggle whose sibling or parent contains the menu.
	 * @param owner - Registry owning this lifetime.
	 * @param options - Explicit leaves overriding markup.
	 */
	constructor(element: HTMLElement, owner: EngineScopeInterface, options: DropdownOptions = {}) {
		this.#element = element
		this.#owner = owner
		this.#options = resolveDropdownOptions(
			readInput(element, 'dropdown'),
			options,
			element.ownerDocument,
		)
		this.#unbind = bindEventMap(element, WIRE_EVENTS.dropdown, options.on)
		DROPDOWN_ROUTES.set(this, (event) => this.#interact(event))
		owner.own('dropdown', this)
	}

	/** Returns the toggle host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether this lifetime has been released. */
	get destroyed(): boolean {
		return this.#controller.signal.aborted
	}
	/** Resolves the menu in Bootstrap's next-sibling, previous-sibling, then parent order. */
	get menu(): HTMLElement {
		const selector = `.${CLASS_NAMES.bootstrap.components.dropdown.menu.base}`
		for (
			let sibling = this.#element.nextElementSibling;
			sibling;
			sibling = sibling.nextElementSibling
		)
			if (isBrowserElement(sibling) && sibling.matches(selector)) return sibling
		for (
			let sibling = this.#element.previousElementSibling;
			sibling;
			sibling = sibling.previousElementSibling
		)
			if (isBrowserElement(sibling) && sibling.matches(selector)) return sibling
		const menu = this.#element.parentElement?.querySelector(selector)
		if (!isBrowserElement(menu))
			throw Object.assign(new Error('Dropdown toggle requires a menu'), { code: 'DROPDOWN_MENU' })
		return menu
	}
	/** Reads the open state from the menu's class. */
	get visible(): boolean {
		return this.menu.classList.contains(CLASS_NAMES.bootstrap.composables.show)
	}
	/** Reads the physical placement while the dynamic menu is open. */
	get placement(): FloatingPlacement | undefined {
		return this.visible ? this.#position?.placement : undefined
	}

	/** Opens the menu after the show veto and focuses its toggle before the visibility writes. */
	show(): void {
		if (this.destroyed || isDisabled(this.#element) || this.visible) return
		const detail: MenuDetail = { related: this.#element }
		if (
			emitEvent(this.#element, WIRE_EVENTS.dropdown.show, detail).defaultPrevented ||
			this.destroyed
		)
			return
		const menu = this.menu
		const parent = this.#element.parentElement
		const classes = CLASS_NAMES.bootstrap.components
		let placement: PlacementOptions | undefined
		if (
			this.#element.closest(`.${classes.navbar.base}`) ||
			this.#options.position?.display === 'static'
		)
			menu.setAttribute('data-bs-popper', 'static')
		else {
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
			placement = {
				reference: isBrowserElement(reference)
					? reference
					: reference === 'parent' && parent
						? parent
						: this.#element,
				element: menu,
				placement: requested,
				...position,
			}
		}
		if (
			'ontouchstart' in this.#element.ownerDocument.documentElement &&
			!parent?.closest(`.${classes.navbar.nav}`)
		) {
			this.#touch = new AbortController()
			for (const child of this.#element.ownerDocument.body.children)
				child.addEventListener('mouseover', () => {}, { signal: this.#touch.signal })
		}
		this.#element.focus()
		this.#element.setAttribute('aria-expanded', 'true')
		menu.classList.add(CLASS_NAMES.bootstrap.composables.show)
		this.#element.classList.add(CLASS_NAMES.bootstrap.composables.show)
		if (placement) this.#position = new Placement(placement)
		emitEvent(this.#element, WIRE_EVENTS.dropdown.open, detail)
	}
	/** Closes an enabled open menu after the hide veto. */
	hide(): void {
		if (this.destroyed || isDisabled(this.#element) || !this.visible) return
		this.#close()
	}
	/** Switches the menu's visibility. */
	toggle(): void {
		if (this.visible) this.hide()
		else this.show()
	}
	/** Requests correction of the open menu's placement. */
	update(): void {
		if (!this.destroyed && this.visible) this.#position?.update()
	}
	/** Releases positioning, touch listeners, hooks, and registration without dispatching hide. */
	destroy(): void {
		if (this.destroyed) return
		this.#controller.abort()
		this.#touch?.abort()
		this.#position?.destroy()
		this.#position = undefined
		this.#unbind()
		DROPDOWN_ROUTES.delete(this)
		this.#owner.release('dropdown', this)
	}

	#close(event?: Event): void {
		const detail: MenuDetail = {
			related: this.#element,
			...(event instanceof MouseEvent ? { click: event } : {}),
		}
		const legacy = event?.type === 'click' ? { clickEvent: event } : {}
		if (
			emitEvent(this.#element, WIRE_EVENTS.dropdown.hide, detail, legacy).defaultPrevented ||
			this.destroyed
		)
			return
		this.#touch?.abort()
		this.#touch = undefined
		this.#position?.destroy()
		this.#position = undefined
		this.menu.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		this.#element.setAttribute('aria-expanded', 'false')
		this.menu.removeAttribute('data-bs-popper')
		emitEvent(this.#element, WIRE_EVENTS.dropdown.close, detail, legacy)
	}
	#interact(event: Event): void {
		if (this.destroyed) return
		if (event instanceof KeyboardEvent && event.type === 'keydown') {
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
				if (this.visible) {
					event.stopPropagation()
					this.hide()
					this.#element.focus()
				}
				return
			}
			event.stopPropagation()
			this.show()
			const entries = Array.from(
				this.menu.querySelectorAll<HTMLElement>(
					`.${CLASS_NAMES.bootstrap.components.dropdown.item.base}`,
				),
			).filter((element) => isVisible(element) && !isDisabled(element))
			const target = isBrowserElement(event.target) ? event.target : this.#element
			findNext(entries, target, key === 'ArrowDown', !entries.includes(target))?.focus()
			return
		}
		if (!this.visible || isDisabled(this.#element)) return
		if (event instanceof MouseEvent && event.button === 2) return
		if (event.type === 'keyup' && (!(event instanceof KeyboardEvent) || event.key !== 'Tab')) return
		const dismiss = this.#options.dismiss
		if (!dismiss?.inside && !dismiss?.outside) return
		const path = event.composedPath()
		const inside = path.includes(this.menu)
		if (path.includes(this.#element) || (inside ? !dismiss?.inside : !dismiss?.outside)) return
		if (
			isBrowserElement(event.target) &&
			this.menu.contains(event.target) &&
			(event.type === 'keyup' || /input|select|option|textarea|form/i.test(event.target.tagName))
		)
			return
		this.#close(event)
	}
}

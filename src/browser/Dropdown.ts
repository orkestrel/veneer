import type {
	DropdownInterface,
	DropdownOptions,
	EngineRegistryInterface,
	FloatingPlacement,
	MenuDetail,
	PlacementOptions,
} from './types.js'
import { Engine } from './Engine.js'
import { CLASS_NAMES } from '../core/constants.js'
import { VeneerError } from '@src/core'
import { WIRE_EVENTS } from './constants.js'
import { bindEventMap, emitEvent, findNext, readInput, resolveDropdownOptions } from './helpers.js'
import { isBrowserElement, isDisabled, isVisible } from './validators.js'
import { Placement } from './Placement.js'

/** Owns a dropdown's menu, cancellable visibility, placement, and routed interactions. */
export class Dropdown implements DropdownInterface {
	#element: HTMLElement
	#menu: HTMLElement | undefined
	#owner: EngineRegistryInterface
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
	constructor(element: HTMLElement, owner: EngineRegistryInterface, options: DropdownOptions = {}) {
		this.#element = element
		const selector = `.${CLASS_NAMES.bootstrap.components.dropdown.menu.base}`
		for (const direction of ['nextElementSibling', 'previousElementSibling'] as const) {
			for (let sibling = element[direction]; sibling; sibling = sibling[direction]) {
				if (!isBrowserElement(sibling) || !sibling.matches(selector)) continue
				this.#menu = sibling
				break
			}
			if (this.#menu) break
		}
		if (!this.#menu) {
			const menu = element.parentElement?.querySelector(selector)
			if (isBrowserElement(menu)) this.#menu = menu
		}
		this.#owner = owner
		this.#options = resolveDropdownOptions(
			readInput(element, 'dropdown'),
			options,
			element.ownerDocument,
		)
		this.#unbind = bindEventMap(element, WIRE_EVENTS.dropdown, options.on)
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
		if (!menu) throw new VeneerError('DROPDOWN_MENU', 'Dropdown toggle requires a menu')
		const detail: MenuDetail = { related: this.#element }
		if (
			emitEvent(this.#element, WIRE_EVENTS.dropdown.show, detail).defaultPrevented ||
			this.destroyed
		)
			return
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
		if (this.destroyed) return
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
		this.#owner.release('dropdown', this)
	}

	#close(event?: Event): void {
		const menu = this.#menu
		if (!menu) return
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
		menu.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		this.#element.setAttribute('aria-expanded', 'false')
		menu.removeAttribute('data-bs-popper')
		emitEvent(this.#element, WIRE_EVENTS.dropdown.close, detail, legacy)
	}
	#interact(event: Event): void {
		if (this.destroyed) return
		const menu = this.#menu
		if (!menu) return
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
				menu.querySelectorAll<HTMLElement>(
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
	static {
		Engine.install('dropdown', {
			create: (element, owner) => new Dropdown(element, owner),
			dispatch(component, interaction) {
				if (!(component instanceof Dropdown)) return
				if (interaction.route.action === 'key' && interaction.event)
					component.#interact(interaction.event)
				else component.toggle()
			},
			clear(event, owner) {
				const selector = '[data-bs-toggle="dropdown"].show'
				const candidates = Array.from(owner.root.querySelectorAll<HTMLElement>(selector))
				if (isBrowserElement(owner.root) && owner.root.matches(selector))
					candidates.unshift(owner.root)
				for (const element of candidates) {
					const component = owner.component(element, 'dropdown')
					if (component instanceof Dropdown) component.#interact(event)
				}
			},
		})
	}
}

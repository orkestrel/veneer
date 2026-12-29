import type {
	BootstrapDropdownInterface,
	ComponentContext,
	VeneerMenuInterface,
	VeneerMenuOptions,
} from './types.js'
import { CLASS_NAMES, VeneerError } from '@src/core'
import {
	arrayOf,
	attempt,
	defaultOption,
	isBoolean,
	pickDefined,
	resolveOptions,
} from '@orkestrel/contract'
import {
	BOOTSTRAP_DROPDOWN_EVENTS,
	BOOTSTRAP_DROPDOWN_TOGGLE,
	VENEER_MENU_DEFAULTS,
} from './constants.js'
import {
	buildVeneerError,
	executeCleanup,
	findParentMenu,
	focusDropdownItem,
	matchesDisabledElement,
	readMenuMarkup,
	resolveCollaborator,
	returnFocus,
} from './helpers.js'
import { isHTMLElement, isRealmKeyboardEvent, isRealmMouseEvent } from './validators.js'
import { BootstrapDropdown } from './bootstrap/BootstrapDropdown.js'

/**
 * Owns an action menu on a Dropdown toggle and opens it as the context menu of its named targets.
 * @example
 * const menu = new VeneerMenu(toggle, context, dropdowns, { targets: [card] })
 * menu.dropdown.show()
 * menu.destroy()
 */
export class VeneerMenu implements VeneerMenuInterface {
	// A Dropdown still shows while its hide event runs, so a handler that opens another menu finds it again.
	static #dismissals = new WeakSet<BootstrapDropdownInterface>()
	#element: HTMLElement
	#context: ComponentContext<VeneerMenuInterface>
	#dropdowns: ComponentContext<BootstrapDropdownInterface>
	#dropdown: BootstrapDropdownInterface
	#owned: boolean
	#lifetime = new AbortController()
	#origin: HTMLElement | undefined
	#escape: KeyboardEvent | undefined
	#pointer: boolean
	#point: HTMLElement | undefined

	/**
	 * Resolves the targets, borrows or constructs the toggle's Dropdown, and listens for each target's context menu.
	 * @param element - Dropdown toggle marked `data-vn-menu`.
	 * @param context - Component registry ownership.
	 * @param dropdowns - Dropdown registry ownership, which supplies the toggle's live Dropdown or registers the one the menu constructs.
	 * @param options - Targets and placement; they override the host's `data-vn-targets` ids and `data-vn-detached`.
	 * @throws Thrown when the toggle has no menu: VeneerError with code DROPDOWN_MENU; partial work is rolled back. Thrown for an option of another name or form: code MENU_OPTIONS.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerMenuInterface>,
		dropdowns: ComponentContext<BootstrapDropdownInterface>,
		options: VeneerMenuOptions = {},
	) {
		const resolved = resolveOptions(
			{ ...readMenuMarkup(element), ...pickDefined(options) },
			{
				targets: defaultOption(arrayOf(isHTMLElement), VENEER_MENU_DEFAULTS.targets),
				detached: defaultOption(isBoolean, VENEER_MENU_DEFAULTS.detached),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerMenu', 'MENU_OPTIONS') },
		)
		this.#element = element
		this.#pointer = resolved.detached
		this.#context = context
		this.#dropdowns = dropdowns
		const dropdown = resolveCollaborator(
			element,
			dropdowns,
			(supplied) => new BootstrapDropdown(element, supplied),
		)
		this.#dropdown = dropdown.component
		this.#owned = dropdown.owned
		try {
			if (!this.#dropdown.menu)
				throw new VeneerError('The menu host requires a dropdown menu', { code: 'DROPDOWN_MENU' })
			context.own(this)
			const realm = element.ownerDocument.defaultView ?? window
			const listenerOptions = { signal: this.#lifetime.signal }
			const capture = { capture: true, signal: this.#lifetime.signal }
			// A show that no invocation started ends any earlier session before the toggle takes focus.
			element.addEventListener(
				BOOTSTRAP_DROPDOWN_EVENTS.show,
				(event) => {
					if (event.target === element) this.#origin = undefined
				},
				listenerOptions,
			)
			element.addEventListener(
				BOOTSTRAP_DROPDOWN_EVENTS.hidden,
				(event) => this.#restore(event),
				listenerOptions,
			)
			element.addEventListener('focus', () => this.#forward(), listenerOptions)
			realm.addEventListener('keydown', (event) => this.#press(event), capture)
			realm.addEventListener('pointerdown', () => this.#clear(), capture)
			for (const target of new Set(resolved.targets))
				target.addEventListener(
					'contextmenu',
					(event) => this.#invoke(event, target),
					listenerOptions,
				)
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the toggle host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Returns the borrowed or owned Dropdown that shows the menu. */
	get dropdown(): BootstrapDropdownInterface {
		return this.#dropdown
	}

	/** Removes every listener, destroys a Dropdown the menu constructed and closes its open menu with no event, and releases the registry entry. A borrowed Dropdown, and one that replaced the constructed one, keep their state. */
	destroy(): void {
		if (this.destroyed) return
		executeCleanup([
			() => this.#lifetime.abort(),
			() => {
				this.#origin = undefined
				this.#escape = undefined
			},
			() => {
				if (this.#owned && !this.#dropdown.isDisposed()) this.#dropdown.dispose()
			},
			() => this.#close(),
			() => this.#lift(),
			() => this.#context.release(this),
		])
	}

	// Bootstrap's dispose leaves an open menu shown, and a scope destroys the constructed Dropdown
	// before this menu, so the close runs whoever destroyed it. A live Dropdown here is a replacement.
	#close(): void {
		const { menu } = this.#dropdown
		if (!this.#owned || !menu || !this.#dropdown.isShown()) return
		if (this.#dropdowns.component(this.#element)) return
		menu.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		menu.removeAttribute('data-bs-popper')
		this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		this.#element.setAttribute('aria-expanded', 'false')
	}

	// An open menu holds the session's origin; a closed menu with an origin is the armed forward.
	#invoke(event: Event, target: HTMLElement): void {
		const dropdown = this.#dropdown
		const menu = dropdown.menu
		if (this.destroyed || dropdown.isDisposed() || !menu || matchesDisabledElement(this.#element))
			return
		if (event.defaultPrevented) return
		const focused = this.#element.ownerDocument.activeElement
		// A target that holds the toggle or the menu reports requests from inside them; those keep the open session's origin.
		const owned =
			isHTMLElement(focused) && (menu.contains(focused) || this.#element.contains(focused))
		const origin = owned
			? ((dropdown.isShown() ? this.#origin : undefined) ?? target)
			: isHTMLElement(focused) && target.contains(focused)
				? focused
				: target
		event.preventDefault()
		// The platform reports a keyboard request with button -1 and a secondary click with button 2.
		const click = isRealmMouseEvent(event) && event.button !== -1 ? event : undefined
		if (this.#pointer) {
			// A secondary click elsewhere moves the open menu; one inside it leaves it where it stands.
			const inside = isHTMLElement(event.target) && menu.contains(event.target)
			if (click && dropdown.isShown() && !inside) this.#hold(dropdown, () => dropdown.hide())
			if (this.destroyed || dropdown.isDisposed()) {
				this.#abandon()
				return
			}
			if (!dropdown.isShown()) dropdown.show(click ? this.#place(click) : origin)
			if (!dropdown.isShown()) this.#lift()
		} else dropdown.show()
		if (this.destroyed || dropdown.isDisposed() || !dropdown.isShown()) return
		this.#origin = origin
		const active = this.#element.ownerDocument.activeElement
		this.#dismiss(event)
		if (this.destroyed || dropdown.isDisposed() || !dropdown.isShown()) {
			this.#abandon()
			return
		}
		if (
			isRealmMouseEvent(event) &&
			event.button === -1 &&
			this.#element.ownerDocument.activeElement === active
		)
			focusDropdownItem(menu, this.#element, true)
	}

	// Offers the request to every other shown root Dropdown, whose own policy rules, while this menu stands.
	#dismiss(event: Event): void {
		for (const toggle of this.#element.ownerDocument.querySelectorAll<HTMLElement>(
			`${BOOTSTRAP_DROPDOWN_TOGGLE}.${CLASS_NAMES.bootstrap.composables.show}`,
		)) {
			if (this.destroyed || this.#dropdown.isDisposed() || !this.#dropdown.isShown()) return
			if (findParentMenu(toggle) !== undefined) continue
			const dropdown = this.#dropdowns.component(toggle)
			const menu = dropdown?.menu
			if (!dropdown || !menu || menu === this.#dropdown.menu || menu.contains(this.#element))
				continue
			this.#hold(dropdown, () => dropdown.dismiss(event))
		}
	}

	// Closes a Dropdown unless its close runs already.
	#hold(dropdown: BootstrapDropdownInterface, close: () => void): void {
		if (VeneerMenu.#dismissals.has(dropdown)) return
		VeneerMenu.#dismissals.add(dropdown)
		try {
			close()
		} finally {
			VeneerMenu.#dismissals.delete(dropdown)
		}
	}

	#abandon(): void {
		this.#origin = undefined
		this.#lift()
	}

	// The Dropdown is placed against an element, so a point needs one: it takes no space and no name.
	#place(event: MouseEvent): HTMLElement {
		this.#lift()
		const root = this.#element.ownerDocument
		const point = root.createElement('span')
		point.setAttribute('aria-hidden', 'true')
		point.style.setProperty('position', 'fixed')
		point.style.setProperty('left', `${event.clientX}px`)
		point.style.setProperty('top', `${event.clientY}px`)
		root.body.prepend(point)
		this.#point = point
		return point
	}

	#lift(): void {
		this.#point?.remove()
		this.#point = undefined
	}

	#forward(): void {
		const origin = this.#origin
		if (this.destroyed || origin === undefined || this.#dropdown.isShown()) return
		this.#origin = undefined
		returnFocus(this.#element, origin)
	}

	#restore(event: Event): void {
		if (event.target === this.#element && !this.#dropdown.isShown()) this.#lift()
		const origin = this.#origin
		const menu = this.#dropdown.menu
		const escape = this.#escape
		const focused = this.#element.ownerDocument.activeElement
		if (
			this.destroyed ||
			event.target !== this.#element ||
			origin === undefined ||
			this.#dropdown.isShown() ||
			!menu ||
			focused === null
		)
			return
		if (menu.contains(focused)) returnFocus(menu, origin, { fallback: [this.#element] })
		// An Escape whose keydown is still dispatching closed the menu from its toggle.
		else if (focused === this.#element && escape !== undefined && escape.eventPhase !== escape.NONE)
			returnFocus(this.#element, origin)
	}

	#press(event: Event): void {
		this.#escape = isRealmKeyboardEvent(event) && event.key === 'Escape' ? event : undefined
		this.#clear()
	}

	#clear(): void {
		if (!this.#dropdown.isShown()) this.#origin = undefined
	}
}

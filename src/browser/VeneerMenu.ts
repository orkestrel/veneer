import type {
	BootstrapDropdownInterface,
	ComponentContext,
	VeneerMenuInterface,
	VeneerMenuOptions,
} from './types.js'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError } from '@src/core'
import { attempt } from '@orkestrel/contract'
import { BOOTSTRAP_DROPDOWN_EVENTS } from './constants.js'
import {
	executeCleanup,
	focusDropdownItem,
	isDisabled,
	resolveCollaborator,
	returnFocus,
} from './helpers.js'
import { isBrowserElement, isRealmKeyboardEvent, isRealmMouseEvent } from './validators.js'
import { BootstrapDropdown } from './bootstrap/BootstrapDropdown.js'

/**
 * Owns an action menu on a Dropdown toggle and opens it as the context menu of its named targets.
 * @example
 * const menu = new VeneerMenu(toggle, context, dropdowns, { context: [card] })
 * menu.dropdown.show()
 * menu.destroy()
 */
export class VeneerMenu implements VeneerMenuInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerMenuInterface>
	#dropdowns: ComponentContext<BootstrapDropdownInterface>
	#dropdown: BootstrapDropdownInterface
	#owned: boolean
	#lifetime = new AbortController()
	#origin: HTMLElement | undefined
	#escape: KeyboardEvent | undefined

	/**
	 * Resolves the targets, borrows or constructs the toggle's Dropdown, and listens for each target's context menu.
	 * @param element - Dropdown toggle marked `data-vn-menu`.
	 * @param context - Component registry ownership.
	 * @param dropdowns - Dropdown registry ownership, which supplies the toggle's live Dropdown or registers the one the menu constructs.
	 * @param options - Targets; they override the host's `data-vn-context` ids.
	 * @throws Thrown when the toggle has no menu: VeneerError with code DROPDOWN_MENU; partial work is rolled back.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerMenuInterface>,
		dropdowns: ComponentContext<BootstrapDropdownInterface>,
		options: VeneerMenuOptions = {},
	) {
		const document = element.ownerDocument
		const ids = element.getAttribute(ATTRIBUTE_NAMES.veneer.menu.context)
		const markup: VeneerMenuOptions =
			ids === null
				? {}
				: {
						context: ids
							.split(/[\t\n\f\r ]+/u)
							.filter((id) => id !== '')
							.map((id) => document.getElementById(id))
							.filter(isBrowserElement),
					}
		const resolved = Object.freeze({ ...markup, ...options })
		this.#element = element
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
			const realm = document.defaultView ?? window
			const settings = { signal: this.#lifetime.signal }
			const capture = { capture: true, signal: this.#lifetime.signal }
			// A show that no invocation started ends any earlier session before the toggle takes focus.
			element.addEventListener(
				BOOTSTRAP_DROPDOWN_EVENTS.show,
				(event) => {
					if (event.target === element) this.#origin = undefined
				},
				settings,
			)
			element.addEventListener(
				BOOTSTRAP_DROPDOWN_EVENTS.close,
				(event) => this.#restore(event),
				settings,
			)
			element.addEventListener('focus', () => this.#forward(), settings)
			realm.addEventListener('keydown', (event) => this.#press(event), capture)
			realm.addEventListener('pointerdown', () => this.#clear(), capture)
			for (const target of new Set(resolved.context ?? []))
				target.addEventListener('contextmenu', (event) => this.#invoke(event, target), settings)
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
				if (this.#owned && !this.#dropdown.destroyed) this.#dropdown.destroy()
			},
			() => this.#close(),
			() => this.#context.release(this),
		])
	}

	// Bootstrap's dispose leaves an open menu shown, and a scope destroys the constructed Dropdown
	// before this menu, so the close runs whoever destroyed it. A live Dropdown here is a replacement.
	#close(): void {
		const { menu, visible } = this.#dropdown
		if (!this.#owned || !menu || !visible || this.#dropdowns.component(this.#element)) return
		menu.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		menu.removeAttribute('data-bs-popper')
		this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		this.#element.setAttribute('aria-expanded', 'false')
	}

	// An open menu holds the session's origin; a closed menu with an origin is the armed forward.
	#invoke(event: Event, target: HTMLElement): void {
		const dropdown = this.#dropdown
		const menu = dropdown.menu
		if (this.destroyed || dropdown.destroyed || !menu || isDisabled(this.#element)) return
		if (event.defaultPrevented) return
		const focused = this.#element.ownerDocument.activeElement
		// A target that holds the toggle or the menu reports requests from inside them; those keep the open session's origin.
		const owned =
			isBrowserElement(focused) && (menu.contains(focused) || this.#element.contains(focused))
		const origin = owned
			? ((dropdown.visible ? this.#origin : undefined) ?? target)
			: isBrowserElement(focused) && target.contains(focused)
				? focused
				: target
		event.preventDefault()
		dropdown.show()
		if (this.destroyed || dropdown.destroyed || !dropdown.visible) return
		this.#origin = origin
		// The platform reports a keyboard request with button -1 and a secondary click with button 2.
		if (isRealmMouseEvent(event) && event.button === -1)
			focusDropdownItem(menu, this.#element, true)
	}

	#forward(): void {
		const origin = this.#origin
		if (this.destroyed || origin === undefined || this.#dropdown.visible) return
		this.#origin = undefined
		returnFocus(this.#element, origin)
	}

	#restore(event: Event): void {
		const origin = this.#origin
		const menu = this.#dropdown.menu
		const escape = this.#escape
		const focused = this.#element.ownerDocument.activeElement
		if (
			this.destroyed ||
			event.target !== this.#element ||
			origin === undefined ||
			this.#dropdown.visible ||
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
		if (!this.#dropdown.visible) this.#origin = undefined
	}
}

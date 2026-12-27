import type {
	BootstrapDropdownInterface,
	ComponentContext,
	VeneerHoldInterface,
	VeneerRoveInterface,
	VeneerRoveOptions,
} from './types.js'
import { attempt, defaultOption, isBoolean, pickDefined, resolveOptions } from '@orkestrel/contract'
import { CLASS_NAMES, VeneerError } from '@src/core'
import {
	BOOTSTRAP_DROPDOWN_SUBMENU,
	BOOTSTRAP_DROPDOWN_TOGGLE,
	VENEER_ROVE_DEFAULTS,
} from './constants.js'
import {
	buildVeneerError,
	findNeighbor,
	matchesDisabledElement,
	matchesVisibleElement,
	readRoveMarkup,
	resolveCollaborator,
} from './helpers.js'
import { isHTMLElement, isRealmElement } from './validators.js'
import { BootstrapDropdown } from './bootstrap/BootstrapDropdown.js'
import { VeneerHold } from './VeneerHold.js'

/**
 * Gives a group of controls one Tab stop and the arrow keys, and moves an open menu along a bar of menus.
 * @example
 * const rove = new VeneerRove(toolbar, context, dropdowns, { wrap: true })
 * rove.current?.focus()
 * rove.destroy()
 */
export class VeneerRove implements VeneerRoveInterface {
	// The candidates for an item, and the fields that use the arrow keys, Home, and End themselves.
	static readonly #candidates = 'button, a[href], input, select, [tabindex]'
	static readonly #fields =
		'select, textarea, [contenteditable]:not([contenteditable="false"]), input:not([type="button"], [type="checkbox"], [type="color"], [type="file"], [type="image"], [type="reset"], [type="submit"])'
	static readonly #menu = `.${CLASS_NAMES.bootstrap.components.dropdown.menu.base}`
	#element: HTMLElement
	#context: ComponentContext<VeneerRoveInterface>
	#dropdowns: ComponentContext<BootstrapDropdownInterface>
	#wrap: boolean
	#lifetime = new AbortController()
	#mutations: MutationObserver | undefined
	#sizes: ResizeObserver | undefined
	#current: HTMLElement | undefined
	readonly #holds = new Map<HTMLElement, VeneerHoldInterface>()

	/**
	 * Registers a group, gives one item its Tab stop, and listens for the keys.
	 * @param element - Host with a `role`, whose items stand anywhere inside it.
	 * @param context - Registry ownership for this component kind.
	 * @param dropdowns - Dropdown registry ownership, which supplies the Dropdown of each item of a menu bar or registers the one an open bar moves to.
	 * @param options - What an arrow key does at an end; it overrides the host's `data-vn-rove-wrap`.
	 * @throws Thrown when the host has no `role`: VeneerError with code ROVE_ANATOMY. Thrown for an option of another name or form: code ROVE_OPTIONS.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerRoveInterface>,
		dropdowns: ComponentContext<BootstrapDropdownInterface>,
		options: VeneerRoveOptions = {},
	) {
		if (!element.getAttribute('role')?.trim())
			throw new VeneerError('The host of the arrow keys requires a role, such as toolbar', {
				code: 'ROVE_ANATOMY',
			})
		const resolved = resolveOptions(
			{ ...readRoveMarkup(element), ...pickDefined(options) },
			{ wrap: defaultOption(isBoolean, VENEER_ROVE_DEFAULTS.wrap) },
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerRove', 'ROVE_OPTIONS') },
		)
		this.#element = element
		this.#context = context
		this.#dropdowns = dropdowns
		this.#wrap = resolved.wrap
		context.own(this)
		try {
			const realm = element.ownerDocument.defaultView ?? window
			const listenerOptions = { signal: this.#lifetime.signal }
			this.#current = this.#pool().find((item) => item.getAttribute('tabindex') === '0')
			this.#settle()
			element.addEventListener('focusin', (event) => this.#follow(event), listenerOptions)
			element.addEventListener('keydown', (event) => this.#press(event), listenerOptions)
			// An item that comes under a mouse at rest is entered without a move, and the keys keep their menu.
			element.addEventListener('pointermove', (event) => this.#enter(event), listenerOptions)
			this.#mutations = new realm.MutationObserver(() => this.#settle())
			this.#mutations.observe(element, {
				attributes: true,
				attributeFilter: ['class', 'disabled', 'hidden'],
				childList: true,
				subtree: true,
			})
			// A breakpoint or a pane hides and shows items with no change inside the host.
			this.#sizes = new realm.ResizeObserver(() => this.#settle())
			this.#sizes.observe(element)
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the host of the group. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Returns a fresh snapshot of the items and the holds that restore them. The parent owns each hold and releases it during teardown. */
	get holds(): ReadonlyMap<HTMLElement, VeneerHoldInterface> {
		return new Map(this.#holds)
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Returns the item that holds the Tab stop. */
	get current(): HTMLElement | undefined {
		return this.#current
	}

	/** Removes every listener, restores the `tabindex` of each item, and releases the registry entry. An open menu stays open. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#mutations?.disconnect()
		this.#sizes?.disconnect()
		this.#current = undefined
		for (const hold of this.#holds.values()) hold.release()
		this.#holds.clear()
		this.#context.release(this)
	}

	// Lists the enabled items in document order, the ones a page hides included.
	#pool(): readonly HTMLElement[] {
		return [...this.#element.querySelectorAll<HTMLElement>(VeneerRove.#candidates)].filter(
			(item) => {
				const menu = item.closest(VeneerRove.#menu)
				return (
					(menu === null || !this.#element.contains(menu)) &&
					!matchesDisabledElement(item) &&
					!item.matches(':disabled, [type="hidden"]')
				)
			},
		)
	}

	#items(): readonly HTMLElement[] {
		return this.#pool().filter(matchesVisibleElement)
	}

	// Finds the item an event stands in, the innermost one first.
	#find(items: readonly HTMLElement[], target: Element): HTMLElement | undefined {
		return items.findLast((item) => item.contains(target))
	}

	// Leaves one item in the Tab order. A field keeps a stop of its own, because no arrow key leaves it.
	#settle(): void {
		if (this.destroyed) return
		const items = this.#pool().filter((item) => !item.matches(VeneerRove.#fields))
		const shown = items.filter(matchesVisibleElement)
		const held = this.#current !== undefined && items.includes(this.#current)
		if (!held || (shown.length > 0 && !shown.some((item) => item === this.#current)))
			this.#current = shown[0] ?? items[0]
		for (const [item, hold] of this.#holds)
			if (!items.includes(item)) {
				hold.release()
				this.#holds.delete(item)
			}
		for (const item of items) {
			if (!this.#holds.has(item)) {
				const hold = new VeneerHold()
				hold.attributes.acquire(item, 'tabindex')
				this.#holds.set(item, hold)
			}
			const stop = item === this.#current ? '0' : '-1'
			if (item.getAttribute('tabindex') !== stop) item.setAttribute('tabindex', stop)
		}
	}

	#follow(event: FocusEvent): void {
		const item = isRealmElement(event.target) ? this.#find(this.#pool(), event.target) : undefined
		if (item === undefined || item === this.#current || item.matches(VeneerRove.#fields)) return
		this.#current = item
		this.#settle()
	}

	#press(event: KeyboardEvent): void {
		const { target } = event
		if (event.defaultPrevented || event.isComposing || !isRealmElement(target)) return
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
		if (target.matches(VeneerRove.#fields)) return
		const vertical = this.#element.getAttribute('aria-orientation') === 'vertical'
		const mirrored = !vertical && getComputedStyle(this.#element).direction === 'rtl'
		const row = mirrored ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight']
		const [back, ahead] = vertical ? ['ArrowUp', 'ArrowDown'] : row
		if (![back, ahead, 'Home', 'End'].includes(event.key)) return
		const items = this.#items()
		const opened = this.#opened(items)
		const menu = target.closest(VeneerRove.#menu)
		const inside = menu !== null && this.#element.contains(menu)
		// A key inside a menu belongs to the Dropdown, but for the two that leave the menu for the next one.
		if (
			inside &&
			(vertical ||
				!opened?.menu?.contains(target) ||
				(event.key === back && menu !== opened.menu) ||
				(event.key === ahead && target.matches(BOOTSTRAP_DROPDOWN_SUBMENU)) ||
				![back, ahead].includes(event.key))
		)
			return
		const current = inside ? opened?.element : this.#find(items, target)
		if (current === undefined) return
		const next = new Map([
			[back, findNeighbor(items, current, false, this.#wrap)],
			[ahead, findNeighbor(items, current, true, this.#wrap)],
			['Home', items[0]],
			['End', items.at(-1)],
		]).get(event.key)
		if (next === undefined) return
		event.preventDefault()
		if (next === current) return
		if (opened === undefined) next.focus()
		else this.#turn(opened, next)
	}

	// A finger sends no hover, so its press opens a menu as the Dropdown opens it.
	#enter(event: PointerEvent): void {
		if (event.pointerType === 'touch' || !isRealmElement(event.target)) return
		// A mouse moves the menu of a bar alone, so another role measures none of its items.
		if (this.#element.getAttribute('role') !== 'menubar') return
		const items = this.#items()
		const item = this.#find(items, event.target)
		const opened = this.#opened(items)
		if (item === undefined || opened === undefined || opened.element === item) return
		if (this.#opens(item)) this.#turn(opened, item)
	}

	// Returns the open Dropdown of a menu bar. Another role leaves its menus where they stand.
	#opened(items: readonly HTMLElement[]): BootstrapDropdownInterface | undefined {
		if (this.#element.getAttribute('role') !== 'menubar') return undefined
		return items
			.map((item) => this.#dropdowns.component(item))
			.find((dropdown) => dropdown?.isShown() === true)
	}

	#opens(item: HTMLElement): boolean {
		return (
			item.matches(BOOTSTRAP_DROPDOWN_TOGGLE) &&
			!matchesDisabledElement(item, true) &&
			this.#dropdowns.admits(item)
		)
	}

	// Closes the open menu and opens the next one. A page that prevents the close keeps the menu and the focus.
	#turn(opened: BootstrapDropdownInterface, next: HTMLElement): void {
		opened.hide()
		if (opened.isShown() || this.destroyed) return
		if (this.#opens(next))
			resolveCollaborator(
				next,
				this.#dropdowns,
				(context) => new BootstrapDropdown(next, context),
			).component.show()
		const focused = next.ownerDocument.activeElement
		if (!this.destroyed && !(isHTMLElement(focused) && focused === next)) next.focus()
	}
}

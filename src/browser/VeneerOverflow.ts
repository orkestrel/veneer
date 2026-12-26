import type { ComponentContext, VeneerOverflowInterface, VeneerOverflowOptions } from './types.js'
import { attempt } from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError } from '@src/core'
import {
	BOOTSTRAP_DROPDOWN_EVENTS,
	BOOTSTRAP_TAB_EVENTS,
	VENEER_OVERFLOW_DEFAULTS,
	VENEER_OVERFLOW_EVENTS,
} from './constants.js'
import { bindEventMap, emitEngineEvent } from './helpers.js'
import { isBrowserElement } from './validators.js'
import { VeneerHold } from './VeneerHold.js'

/**
 * Moves the items of a row that have no room into the menu of its More button, and back as room returns.
 * @example
 * const overflow = new VeneerOverflow(row, context, { on: { change: (event) => console.log(event.detail.count) } })
 * overflow.destroy()
 */
export class VeneerOverflow implements VeneerOverflowInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerOverflowInterface>
	#more: HTMLElement
	#toggle: HTMLElement
	#menu: HTMLElement
	#realm: Window & typeof globalThis
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#hold = new VeneerHold()
	#sizes: ResizeObserver | undefined
	#mutations: MutationObserver | undefined
	// Each folded item with the classes its link gave up, in the order of the row.
	#folded: ReadonlyMap<HTMLElement, readonly string[]> = new Map()
	// The sizes the last fit left, so a change that alters none of them moves nothing.
	#reading = ''
	#pressed = false
	// The item of the row that held the focus when a tab change began.
	#seat: HTMLElement | undefined

	/**
	 * Registers a row, folds what has no room, and watches the sizes of the row and its items.
	 * @param element - Row whose children before the `data-vn-overflow-more` part are its items.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Initial hooks.
	 * @throws Thrown when the row holds no More part with a Dropdown toggle and a `dropdown-menu`: VeneerError with code OVERFLOW_ANATOMY.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerOverflowInterface>,
		options: VeneerOverflowOptions = {},
	) {
		const more = element.querySelector<HTMLElement>(
			`:scope > [${ATTRIBUTE_NAMES.veneer.overflow.more}]`,
		)
		const toggle = more?.querySelector<HTMLElement>('[data-bs-toggle="dropdown"]')
		const menu = more?.querySelector<HTMLElement>(
			`.${CLASS_NAMES.bootstrap.components.dropdown.menu.base}`,
		)
		if (!more || !toggle || !menu)
			throw new VeneerError(
				'A row that folds requires a More part that holds a Dropdown toggle and its menu',
				{ code: 'OVERFLOW_ANATOMY' },
			)
		this.#element = element
		this.#context = context
		this.#more = more
		this.#toggle = toggle
		this.#menu = menu
		this.#realm = element.ownerDocument.defaultView ?? window
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_OVERFLOW_EVENTS, {
				...VENEER_OVERFLOW_DEFAULTS.on,
				...options.on,
			})
			this.#hold.attributes.acquire(more, 'hidden')
			this.#hold.attributes.acquire(toggle, 'aria-current')
			this.#hold.classes.acquire(toggle, CLASS_NAMES.bootstrap.composables.active)
			const settings = { signal: this.#lifetime.signal }
			const capture = { capture: true, signal: this.#lifetime.signal }
			element.addEventListener(
				'pointerdown',
				() => {
					this.#pressed = true
				},
				settings,
			)
			for (const name of ['pointerup', 'pointercancel'])
				this.#realm.addEventListener(name, () => this.#lift(), capture)
			element.addEventListener(BOOTSTRAP_DROPDOWN_EVENTS.close, () => this.#resume(), settings)
			element.addEventListener(
				BOOTSTRAP_TAB_EVENTS.show,
				() => {
					const focused = this.#focused()
					this.#seat = focused && !this.#more.contains(focused) ? focused : undefined
				},
				settings,
			)
			element.addEventListener(BOOTSTRAP_TAB_EVENTS.open, (event) => this.#follow(event), settings)
			this.#sizes = new this.#realm.ResizeObserver(() => this.#check())
			this.#mutations = new this.#realm.MutationObserver(() => this.#check())
			this.#mutations.observe(element, {
				attributes: true,
				attributeFilter: ['class', 'aria-current'],
				childList: true,
				subtree: true,
			})
			this.#check()
			this.#watch()
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the row. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Returns every item to the row, restores the authored markup, and releases registry ownership last. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#sizes?.disconnect()
		this.#mutations?.disconnect()
		this.#unfold()
		this.#unbind?.()
		this.#hold.release()
		this.#context.release(this)
	}

	#focused(): HTMLElement | undefined {
		const focused = this.#element.ownerDocument.activeElement
		return isBrowserElement(focused) && this.#element.contains(focused) ? focused : undefined
	}

	#open(): boolean {
		return this.#toggle.getAttribute('aria-expanded') === 'true'
	}

	// Lists the children of the row that take room, in document order.
	#shown(): readonly HTMLElement[] {
		return [...this.#element.children]
			.filter(isBrowserElement)
			.filter((child) => child.getClientRects().length > 0)
	}

	#items(): readonly HTMLElement[] {
		const children = [...this.#element.children].filter(isBrowserElement)
		return children.slice(0, children.indexOf(this.#more))
	}

	#link(item: HTMLElement): HTMLElement {
		const selector = 'a, button'
		return item.matches(selector) ? item : (item.querySelector<HTMLElement>(selector) ?? item)
	}

	// Watches from the next frame on: a size the fit itself changed would report an undelivered loop.
	#watch(): void {
		this.#realm.requestAnimationFrame(() => {
			if (this.destroyed) return
			for (const target of [this.#element, ...this.#shown()]) this.#sizes?.observe(target)
		})
	}

	#lift(): void {
		if (!this.#pressed) return
		this.#pressed = false
		this.#resume()
	}

	// Waits for the click that follows a press, and for the focus that follows a close.
	#resume(): void {
		this.#realm.requestAnimationFrame(() => this.#check())
	}

	#check(): void {
		if (this.destroyed) return
		this.#prune()
		this.#mark()
		if (this.#pressed || this.#open() || this.#element.clientWidth === 0) return
		if (this.#read() !== this.#reading) this.#fit()
	}

	#read(): string {
		return [
			this.#folded.size,
			this.#element.clientWidth,
			...this.#shown().map((child) => child.getBoundingClientRect().width),
		].join(' ')
	}

	// Gives an item that the page took out of the menu its classes back.
	#prune(): void {
		const taken = [...this.#folded].filter(([item]) => item.parentElement !== this.#menu)
		if (taken.length === 0) return
		for (const [item, names] of taken) this.#dress(item, names)
		this.#folded = new Map([...this.#folded].filter(([item]) => item.parentElement === this.#menu))
	}

	// Starts from the whole row, because More gives its own room back when nothing folds.
	#fit(): void {
		const { size } = this.#folded
		const focused = this.#focused()
		this.#sizes?.disconnect()
		this.#unfold()
		this.#more.hidden = this.#menu.childElementCount === 0
		if (!this.#fits()) {
			this.#more.hidden = false
			for (const item of this.#items().toReversed()) {
				if (this.#fits()) break
				this.#folded = new Map([[item, this.#undress(item)], ...this.#folded])
				this.#menu.prepend(item)
			}
		}
		this.#mark()
		this.#reading = this.#read()
		this.#watch()
		if (focused !== undefined) this.#keep(focused)
		const count = this.#folded.size
		if (count !== size)
			emitEngineEvent(this.#element, VENEER_OVERFLOW_EVENTS.change, { count }, false)
	}

	// Hands on the focus of an item that folded, and of a More button that left.
	#keep(focused: HTMLElement): void {
		const last = this.#items().at(-1)
		if (this.#menu.contains(focused)) this.#toggle.focus({ preventScroll: true })
		else if (this.#more.hidden && this.#more.contains(focused) && last !== undefined)
			this.#link(last).focus({ preventScroll: true })
	}

	// The row has room while its last child ends inside it, on the line of the first one.
	#fits(): boolean {
		const shown = this.#shown().map((child) => child.getBoundingClientRect())
		const [first, last] = [shown[0], shown.at(-1)]
		if (first === undefined || last === undefined) return true
		const row = this.#element
		const style = this.#realm.getComputedStyle(row)
		const start = row.getBoundingClientRect().left + row.clientLeft
		const left = start + Number.parseFloat(style.paddingLeft)
		const right = start + row.clientWidth - Number.parseFloat(style.paddingRight)
		// Half a pixel stands for the fractions that the layout rounds.
		return last.left >= left - 0.5 && last.right <= right + 0.5 && last.top < first.bottom - 0.5
	}

	#unfold(): void {
		for (const [item, names] of this.#folded) {
			this.#dress(item, names)
			this.#more.before(item)
		}
		this.#folded = new Map()
	}

	// A menu item takes the paint of the menu, so the classes that paint a row link or a button give way.
	#undress(item: HTMLElement): readonly string[] {
		const { classList } = this.#link(item)
		const { nav, btn } = CLASS_NAMES.bootstrap.components
		const names = [...classList].filter(
			(name) => name === nav.link || name === btn.base || name.startsWith(`${btn.base}-`),
		)
		const [first, ...rest] = names
		const entry = CLASS_NAMES.bootstrap.components.dropdown.item.base
		if (first === undefined) classList.add(entry)
		else classList.replace(first, entry)
		classList.remove(...rest)
		return names
	}

	#dress(item: HTMLElement, names: readonly string[]): void {
		const { classList } = this.#link(item)
		const [first, ...rest] = names
		const entry = CLASS_NAMES.bootstrap.components.dropdown.item.base
		if (first === undefined) classList.remove(entry)
		else classList.replace(entry, first)
		classList.add(...rest)
	}

	#mark(): void {
		const { active } = CLASS_NAMES.bootstrap.composables
		const current = [...this.#folded.keys()]
			.map((item) => this.#link(item))
			.some(
				(link) =>
					link.classList.contains(active) ||
					!['false', null].includes(link.getAttribute('aria-current')),
			)
		this.#toggle.classList.toggle(active, current)
		if (!current) this.#toggle.removeAttribute('aria-current')
		else if (this.#toggle.getAttribute('aria-current') !== 'true')
			this.#toggle.setAttribute('aria-current', 'true')
	}

	// Bootstrap's keys select a folded tab without showing it and drop the focus, so the menu opens around it.
	#follow(event: Event): void {
		const seat = this.#seat
		this.#seat = undefined
		const tab = event.target
		if (!isBrowserElement(tab) || seat === undefined) return
		const folded = this.#menu.contains(tab)
		if (folded !== this.#open()) this.#toggle.click()
		if (!folded) return
		if (this.#open()) tab.focus({ preventScroll: true })
		else this.#toggle.focus({ preventScroll: true })
	}
}

import type {
	ComponentContext,
	VeneerOverflowInterface,
	VeneerOverflowOptions,
	VeneerOverflowEventMap,
	VeneerHoldInterface,
} from './types.js'
import {
	attempt,
	defaultOption,
	isBoolean,
	optionalOption,
	pickDefined,
	resolveOptions,
} from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError } from '@src/core'
import {
	BOOTSTRAP_DROPDOWN_EVENTS,
	BOOTSTRAP_TAB_EVENTS,
	VENEER_OVERFLOW_DEFAULTS,
	VENEER_OVERFLOW_EVENTS,
} from './constants.js'
import { bindEventMap, emitVeneerEvent, buildVeneerError, readOverflowMarkup } from './helpers.js'
import { isHTMLElement, isComponentHooks } from './validators.js'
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
	#pinned: boolean
	#realm: Window & typeof globalThis
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#hold: VeneerHoldInterface = new VeneerHold()
	#sizes: ResizeObserver | undefined
	#mutations: MutationObserver | undefined
	// Holds each folded item in document order, with its width in the row and its authored classes.
	#folded: ReadonlyMap<HTMLElement, { readonly classes: string; readonly width: number }> =
		new Map()
	// Holds the order of the row's items, and any text or comment node each stood in front of.
	#order: readonly HTMLElement[] = []
	#places: ReadonlyMap<HTMLElement, Node> = new Map()
	// Holds the current items at the last fit so a current item stuck in More causes no loop.
	#currents: ReadonlySet<HTMLElement> = new Set()
	// Holds the count that the last `change` event told, because an item that the page takes out leaves
	// the folded ones before a fit compares them.
	#count = 0
	// Holds the width of the row and the space and sizes of its children that the last fit left, so
	// a change that alters none of them moves nothing.
	#measured: readonly [width: number, sizes: string] = [0, '']
	// Reports nodes that came or went by another hand since the last fit.
	#changed = false
	#pressed = false
	// The item of the row that held the focus when a tab change began.
	#seat: HTMLElement | undefined

	/**
	 * Registers a row, folds what has no room, and watches the sizes of the row and its items.
	 * @param element - Row whose children before the `data-vn-overflow-more` part are its items.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Whether the current item stays in the row while its siblings fold, and initial hooks; `pinned` overrides the host's `data-vn-overflow-pinned`.
	 * @throws Thrown when the row holds no More part with a Dropdown toggle and a `dropdown-menu`: VeneerError with code OVERFLOW_ANATOMY. Thrown for an option of another name or form: code OVERFLOW_OPTIONS.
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
		const resolved = resolveOptions(
			{ ...readOverflowMarkup(element), ...pickDefined(options) },
			{
				pinned: defaultOption(isBoolean, VENEER_OVERFLOW_DEFAULTS.pinned),
				on: optionalOption(isComponentHooks<VeneerOverflowEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerOverflow', 'OVERFLOW_OPTIONS') },
		)
		this.#element = element
		this.#context = context
		this.#more = more
		this.#toggle = toggle
		this.#menu = menu
		this.#pinned = resolved.pinned
		this.#realm = element.ownerDocument.defaultView ?? window
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_OVERFLOW_EVENTS, resolved.on, (fault) =>
				buildVeneerError(fault, 'VeneerOverflow', 'OVERFLOW_OPTIONS'),
			)
			this.#hold.attributes.acquire(more, 'hidden')
			this.#hold.attributes.acquire(toggle, 'aria-current')
			this.#hold.classes.acquire(toggle, CLASS_NAMES.bootstrap.composables.active)
			const listenerOptions = { signal: this.#lifetime.signal }
			const capture = { capture: true, signal: this.#lifetime.signal }
			element.addEventListener(
				'pointerdown',
				() => {
					this.#pressed = true
				},
				listenerOptions,
			)
			for (const name of ['pointerup', 'pointercancel'])
				this.#realm.addEventListener(name, () => this.#lift(), capture)
			element.addEventListener(
				BOOTSTRAP_DROPDOWN_EVENTS.hidden,
				() => this.#resume(),
				listenerOptions,
			)
			element.addEventListener(
				BOOTSTRAP_TAB_EVENTS.show,
				() => {
					const focused = this.#focused()
					this.#seat = focused && !this.#more.contains(focused) ? focused : undefined
				},
				listenerOptions,
			)
			element.addEventListener(
				BOOTSTRAP_TAB_EVENTS.shown,
				(event) => this.#follow(event),
				listenerOptions,
			)
			this.#sizes = new this.#realm.ResizeObserver(() => this.#check())
			this.#mutations = new this.#realm.MutationObserver((records) => this.#check(records))
			this.#mutations.observe(element, {
				attributes: true,
				attributeFilter: ['class', 'aria-current', 'hidden'],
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

	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	get hold(): VeneerHoldInterface {
		return this.#hold
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Returns every item to the row, restores the authored markup, and releases registry ownership last. */
	destroy(): void {
		if (this.destroyed) return
		// The close of the menu runs listeners of the page, and one that calls this method again finds the row destroyed.
		this.#lifetime.abort()
		const focused = this.#focused()
		// The menu closes first, because its button leaves with More.
		if (this.#open()) this.#toggle.click()
		// A scope that ends its Dropdown engine first leaves nothing to answer the press.
		if (this.#open()) {
			for (const part of [this.#toggle, this.#menu])
				part.classList.remove(CLASS_NAMES.bootstrap.composables.show)
			this.#toggle.setAttribute('aria-expanded', 'false')
		}
		const queued = this.#mutations?.takeRecords() ?? []
		this.#sizes?.disconnect()
		this.#mutations?.disconnect()
		const moves = queued.filter(
			({ type, target }) => type === 'childList' && target === this.#element,
		)
		if (moves.length > 0) this.#reorder(moves)
		this.#prune()
		this.#unfold()
		this.#unbind?.()
		this.#hold.release()
		if (focused !== undefined) {
			focused.focus({ preventScroll: true })
			this.#keep(focused)
		}
		this.#context.release(this)
	}

	#focused(): HTMLElement | undefined {
		const focused = this.#element.ownerDocument.activeElement
		return isHTMLElement(focused) && this.#element.contains(focused) ? focused : undefined
	}

	#open(): boolean {
		return this.#toggle.getAttribute('aria-expanded') === 'true'
	}

	// Lists the children of the row that take room, in document order.
	#shown(): readonly HTMLElement[] {
		return [...this.#element.children]
			.filter(isHTMLElement)
			.filter((child) => child.getClientRects().length > 0)
	}

	#items(): readonly HTMLElement[] {
		const children = [...this.#element.children].filter(isHTMLElement)
		return children.slice(0, children.indexOf(this.#more))
	}

	#link(item: HTMLElement): HTMLElement {
		const selector = 'a, button'
		return item.matches(selector) ? item : (item.querySelector<HTMLElement>(selector) ?? item)
	}

	#current(item: HTMLElement): boolean {
		const link = this.#link(item)
		return (
			link.classList.contains(CLASS_NAMES.bootstrap.composables.active) ||
			!['false', '', null].includes(link.getAttribute('aria-current'))
		)
	}

	#snapshot(): void {
		const items = this.#items()
		this.#order = items
		this.#places = new Map(
			items.flatMap((item): ReadonlyArray<readonly [HTMLElement, Node]> => {
				const next = item.nextSibling
				return next !== null &&
					(next.nodeType === next.TEXT_NODE || next.nodeType === next.COMMENT_NODE)
					? [[item, next]]
					: []
			}),
		)
	}

	// Writes each item the application placed in the row into the held order, in front of the row item
	// that follows it.
	#reorder(records: readonly MutationRecord[]): void {
		const row = this.#items()
		if (this.#order.length === 0) {
			this.#order = row
			return
		}
		const present = new Set(row)
		const added = new Set(records.flatMap((record) => [...record.addedNodes]).filter(isHTMLElement))
		const order = this.#order.filter(
			(item) => !added.has(item) && (present.has(item) || item.parentElement === this.#menu),
		)
		for (const [position, item] of [...row.entries()].toReversed()) {
			if (!added.has(item)) continue
			const next = row[position + 1]
			const at = next === undefined ? -1 : order.indexOf(next)
			if (at < 0) order.push(item)
			else order.splice(at, 0, item)
		}
		this.#order = order
	}

	#anchor(item: HTMLElement): Node {
		const index = this.#order.indexOf(item)
		if (index < 0) return this.#more
		const before = this.#order
			.slice(0, index)
			.findLast((entry) => entry.parentNode === this.#element)
		const next = this.#order.slice(index + 1).find((entry) => entry.parentNode === this.#element)
		const place = this.#places.get(item)
		if (
			place !== undefined &&
			place.parentNode === this.#element &&
			(before === undefined ||
				(before.compareDocumentPosition(place) & place.DOCUMENT_POSITION_FOLLOWING) !== 0) &&
			(next === undefined ||
				(place.compareDocumentPosition(next) & place.DOCUMENT_POSITION_FOLLOWING) !== 0)
		)
			return place
		return next ?? this.#more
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

	#check(records: readonly MutationRecord[] = []): void {
		if (this.destroyed) return
		const queued = [...records, ...(this.#mutations?.takeRecords() ?? [])]
		const moves = queued.filter(
			({ type, target }) => type === 'childList' && target === this.#element,
		)
		if (moves.length > 0) {
			this.#reorder(moves)
			this.#changed = true
		}
		this.#prune()
		this.#mark()
		this.#mutations?.takeRecords()
		if (this.#pressed || this.#open() || this.#element.clientWidth === 0) return
		const [width, sizes] = this.#read()
		const [last, before] = this.#measured
		const wider = width > last
		const foldedCurrent =
			this.#pinned && [...this.#folded.keys()].some((item) => this.#current(item))
		const currentItems =
			this.#pinned && this.#folded.size > 0
				? [...this.#items(), ...this.#folded.keys()].filter((item) => this.#current(item))
				: []
		const refit =
			this.#pinned &&
			this.#folded.size > 0 &&
			(currentItems.length !== this.#currents.size ||
				currentItems.some((item) => !this.#currents.has(item)))
		if (this.#changed || refit || width !== last || sizes !== before)
			this.#fit(this.#changed || refit || sizes !== before || (wider && foldedCurrent), wider)
	}

	#read(): readonly [width: number, sizes: string] {
		const row = this.#realm.getComputedStyle(this.#element)
		// A breakpoint can change the space around the items with the width, which asks for a whole fit.
		const sizes = this.#shown().flatMap((child) => {
			const { marginLeft, marginRight } = this.#realm.getComputedStyle(child)
			return [marginLeft, child.getBoundingClientRect().width, marginRight]
		})
		const space = [row.paddingLeft, row.paddingRight, row.columnGap]
		return [this.#element.clientWidth, [this.#folded.size, ...space, ...sizes].join(' ')]
	}

	// Gives an item that the page took out of the menu its classes back.
	#prune(): void {
		const taken = [...this.#folded].filter(([item]) => item.parentElement !== this.#menu)
		if (taken.length === 0) return
		for (const [item, { classes }] of taken) this.#dress(item, classes)
		this.#folded = new Map([...this.#folded].filter(([item]) => item.parentElement === this.#menu))
	}

	// Starts from the whole row where its items changed, and from the folding that stands where the
	// width of the row alone did, so a window that is dragged moves an item only when its place changes.
	#fit(whole: boolean, wider: boolean): void {
		const focused = this.#focused()
		this.#sizes?.disconnect()
		if (whole) {
			this.#unfold()
			this.#more.hidden = this.#menu.childElementCount === 0
		}
		if (this.#folded.size === 0) this.#snapshot()
		if (!this.#fits()) this.#narrow()
		else if (wider) this.#widen()
		this.#mark()
		this.#currents = this.#pinned
			? new Set([...this.#items(), ...this.#folded.keys()].filter((item) => this.#current(item)))
			: new Set()
		this.#measured = this.#read()
		this.#changed = false
		// The moves of the fit itself ask for no other one.
		this.#mutations?.takeRecords()
		this.#watch()
		if (focused !== undefined) this.#keep(focused)
		const count = this.#folded.size
		if (count === this.#count) return
		this.#count = count
		emitVeneerEvent(this.#element, VENEER_OVERFLOW_EVENTS.change, { count }, false)
	}

	#narrow(): void {
		this.#more.hidden = false
		const reversed = this.#items().toReversed()
		const targets = this.#pinned
			? [
					...reversed.filter((item) => !this.#current(item)),
					...reversed.filter((item) => this.#current(item)),
				]
			: reversed
		for (const item of targets) {
			if (this.#fits()) break
			this.#fold(item)
		}
	}

	#widen(): void {
		const { width } = this.#more.getBoundingClientRect()
		const folded = [...this.#folded]
		for (const [index, [item]] of folded.entries()) {
			const rest = folded.slice(index + 1).reduce((sum, [, entry]) => sum + entry.width, 0)
			// More gives its own room back when nothing folds, so items narrower than it return together.
			if (rest < width) {
				this.#unfold()
				this.#more.hidden = this.#menu.childElementCount === 0
				if (!this.#fits()) this.#narrow()
				return
			}
			this.#unfold(1)
			if (this.#fits()) continue
			this.#fold(item)
			return
		}
	}

	#fold(item: HTMLElement): void {
		const { width } = item.getBoundingClientRect()
		const entry = { classes: this.#undress(item), width }
		const index = this.#order.indexOf(item)
		const before =
			index < 0
				? undefined
				: this.#order.slice(index + 1).find((other) => other.parentNode === this.#menu)
		const ordered = this.#order.flatMap(
			(
				other,
			): ReadonlyArray<
				readonly [HTMLElement, { readonly classes: string; readonly width: number }]
			> => {
				if (other === item) return [[item, entry]]
				const held = this.#folded.get(other)
				return held === undefined ? [] : [[other, held]]
			},
		)
		this.#folded = new Map(index < 0 ? [...ordered, [item, entry]] : ordered)
		this.#menu.insertBefore(item, before ?? null)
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

	#unfold(count: number = this.#folded.size): void {
		const folded = [...this.#folded]
		for (const [item, { classes }] of folded.slice(0, count)) {
			this.#dress(item, classes)
			// Each item returns in front of its authored place, keeping text nodes and order intact.
			this.#element.insertBefore(item, this.#anchor(item))
		}
		this.#folded = new Map(folded.slice(count))
	}

	// A menu item takes the paint and the line of the menu, so the classes that paint a row link or a
	// button, or set it inline, give way. An inline flex item stays a flex one: its icon keeps its place.
	#undress(item: HTMLElement): string {
		const { classList } = this.#link(item)
		const classes = classList.value
		const { d } = CLASS_NAMES.bootstrap.utilities
		const [first, ...rest] = this.#painted(classList)
		const entry = CLASS_NAMES.bootstrap.components.dropdown.item.base
		if (first === undefined) classList.add(entry)
		else classList.replace(first, entry)
		classList.remove(...rest)
		if (classes.split(/\s+/u).includes(d.inline.flex)) classList.add(d.flex)
		return classes
	}

	// Writes the authored classes back in their order, less what left the item and with what it gained in the menu.
	#dress(item: HTMLElement, classes: string): void {
		const { classList } = this.#link(item)
		const authored = classes.split(/\s+/u).filter((name) => name !== '')
		const entry = CLASS_NAMES.bootstrap.components.dropdown.item.base
		for (const name of [entry, CLASS_NAMES.bootstrap.utilities.d.flex])
			if (!authored.includes(name)) classList.remove(name)
		classList.add(...this.#painted(authored))
		const kept = authored.filter((name) => classList.contains(name))
		const gained = [...classList].filter((name) => !authored.includes(name))
		classList.value =
			kept.length === authored.length && gained.length === 0
				? classes
				: [...kept, ...gained].join(' ')
	}

	#painted(names: Iterable<string>): readonly string[] {
		const { nav, btn } = CLASS_NAMES.bootstrap.components
		const { inline } = CLASS_NAMES.bootstrap.utilities.d
		return [...names].filter(
			(name) =>
				name === nav.link ||
				name === btn.base ||
				name.startsWith(`${btn.base}-`) ||
				name === inline.base ||
				name === inline.block ||
				name === inline.flex,
		)
	}

	#mark(): void {
		const { active } = CLASS_NAMES.bootstrap.composables
		const current = [...this.#folded.keys()].some((item) => this.#current(item))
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
		if (!isHTMLElement(tab) || seat === undefined) return
		const moved = this.#pinned && this.#menu.contains(tab)
		if (moved) this.#check()
		const folded = this.#menu.contains(tab)
		if (folded !== this.#open()) this.#toggle.click()
		if (!folded) {
			if (moved) tab.focus({ preventScroll: true })
			return
		}
		if (this.#open()) tab.focus({ preventScroll: true })
		else this.#toggle.focus({ preventScroll: true })
	}
}

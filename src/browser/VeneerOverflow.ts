import type {
	BootstrapDropdownInterface,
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
import {
	bindEventMap,
	emitVeneerEvent,
	buildVeneerError,
	placeNode,
	readOverflowMarkup,
} from './helpers.js'
import { isHTMLElement, isComponentHooks } from './validators.js'
import { BootstrapDropdown } from './bootstrap/BootstrapDropdown.js'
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
	// Holds each folded item in seat document order, with its target, authored classes, and row width.
	#folded: ReadonlyMap<
		HTMLElement,
		{
			readonly target: HTMLElement | undefined
			readonly classes: string
			readonly width: number | undefined
		}
	> = new Map()
	// Maps each folded item to its comment seat in the row and its tail comment in the menu.
	#seats: Map<HTMLElement, { readonly seat: Comment; readonly tail: Comment }> = new Map()
	// Maps each comment seat and menu tail back to the folded item it belongs to.
	#bySeat: WeakMap<Node, HTMLElement> = new WeakMap()
	#byTail: WeakMap<Node, HTMLElement> = new WeakMap()
	// Records the node that stood after a removed or unfolded seat so a same-turn insert by tail lands in place.
	#after: WeakMap<Node, Node | null> = new WeakMap()
	// Passes the engine's own DOM moves straight to the platform methods on the row.
	#direct = false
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
	// Notes that the More menu closed since the last fit so items with unknown widths re-measure.
	#closed = false
	#pressed = false
	// The item of the row that held the focus when a tab change began.
	#seat: HTMLElement | undefined
	// Tracks focus inside the menu so removing a focused item guides focus to its replacement or the row.
	#within: HTMLElement | undefined
	#lost: number | undefined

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
			Object.defineProperty(element, 'insertBefore', {
				configurable: true,
				writable: true,
				value: <T extends Node>(node: T, child: Node | null): T => this.#insert(node, child),
			})
			Object.defineProperty(element, 'removeChild', {
				configurable: true,
				writable: true,
				value: <T extends Node>(child: T): T => this.#remove(child),
			})
			const listenerOptions = { signal: this.#lifetime.signal }
			const capture = { capture: true, signal: this.#lifetime.signal }
			menu.addEventListener(
				'focusin',
				(event) => {
					this.#within = isHTMLElement(event.target) ? event.target : undefined
				},
				listenerOptions,
			)
			menu.addEventListener(
				'focusout',
				(event) => {
					const target = event.target
					const next = event.relatedTarget
					if (isHTMLElement(next)) {
						if (!this.#menu.contains(next)) this.#within = undefined
						return
					}
					// Removing a focused item fires focusout with no next target; clear only when it stays in the menu.
					this.#realm.queueMicrotask(() => {
						if (isHTMLElement(target) && this.#within === target && this.#menu.contains(target))
							this.#within = undefined
					})
				},
				listenerOptions,
			)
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
				() => {
					this.#closed = true
					this.#resume()
				},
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
				characterData: true,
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
		this.#close()
		const queued = this.#mutations?.takeRecords() ?? []
		this.#sizes?.disconnect()
		this.#mutations?.disconnect()
		Reflect.deleteProperty(this.#element, 'insertBefore')
		Reflect.deleteProperty(this.#element, 'removeChild')
		this.#reconcile(queued)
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
		const end = children.indexOf(this.#more)
		return end < 0 ? [] : children.slice(0, end)
	}

	#control(item: HTMLElement): HTMLElement | undefined {
		const selector = 'a, button'
		return item.matches(selector) ? item : (item.querySelector<HTMLElement>(selector) ?? undefined)
	}

	#link(item: HTMLElement): HTMLElement {
		return this.#control(item) ?? item
	}

	#current(item: HTMLElement): boolean {
		const link = this.#link(item)
		return (
			link.classList.contains(CLASS_NAMES.bootstrap.composables.active) ||
			!['false', '', null].includes(link.getAttribute('aria-current'))
		)
	}

	#dropdown(): BootstrapDropdownInterface | null {
		return BootstrapDropdown.getInstance(this.#toggle)
	}

	#close(): void {
		if (!this.#open()) return
		const dropdown = this.#dropdown()
		if (dropdown !== null) {
			dropdown.hide()
			return
		}
		// A scope that ends its Dropdown engine first leaves nothing to answer the hide.
		for (const part of [this.#toggle, this.#menu])
			part.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		this.#toggle.setAttribute('aria-expanded', 'false')
	}

	#report(): void {
		const count = this.#folded.size
		if (count === this.#count) return
		this.#count = count
		emitVeneerEvent(this.#element, VENEER_OVERFLOW_EVENTS.change, { count }, false)
	}

	#recover(): void {
		if (
			this.#lost !== undefined &&
			this.#element.ownerDocument.activeElement === this.#element.ownerDocument.body
		) {
			const left = [...this.#folded.keys()]
			const order = [...left.slice(this.#lost), ...left.slice(0, this.#lost).toReversed()]
			for (const item of order) {
				this.#link(item).focus({ preventScroll: true })
				if (this.#element.ownerDocument.activeElement !== this.#element.ownerDocument.body) break
			}
			if (this.#element.ownerDocument.activeElement === this.#element.ownerDocument.body)
				this.#toggle.focus({ preventScroll: true })
		}
		this.#lost = undefined
	}

	#drain(records: readonly MutationRecord[] = []): void {
		const queued = [...records, ...(this.#mutations?.takeRecords() ?? [])]
		if (queued.some(({ type, target }) => type === 'childList' && target === this.#element))
			this.#changed = true
		const touched = new Set<HTMLElement>()
		for (const { type, target, attributeName } of queued) {
			if (
				type !== 'characterData' &&
				type !== 'childList' &&
				!(type === 'attributes' && (attributeName === 'class' || attributeName === 'hidden'))
			)
				continue
			for (const item of this.#folded.keys())
				if (item === target || item.contains(target)) touched.add(item)
		}
		if (touched.size > 0)
			this.#folded = new Map(
				[...this.#folded].map(([item, entry]) => [
					item,
					touched.has(item) ? { ...entry, width: undefined } : entry,
				]),
			)
		this.#reconcile(queued)
		this.#prune()
	}

	#past(node: HTMLElement): boolean {
		const nodes = [...this.#element.childNodes]
		const index = nodes.indexOf(node)
		const more = nodes.indexOf(this.#more)
		if (index < 0 || more < 0 || index > more) return false
		const seats = new Set<Node>([...this.#seats.values()].map(({ seat }) => seat))
		return nodes.slice(0, index).some((child) => seats.has(child))
	}

	#anchor(child: Node | null, visited: ReadonlySet<Node> = new Set()): Node | null {
		if (child === null || visited.has(child)) return null
		const entry = isHTMLElement(child) ? this.#seats.get(child) : undefined
		if (entry !== undefined) return entry.seat
		const owner = this.#byTail.get(child)
		if (owner !== undefined) {
			const live = this.#seats.get(owner)
			if (live !== undefined && live.seat.parentNode === this.#element) return live.seat.nextSibling
			return this.#anchor(this.#after.get(child) ?? null, new Set([...visited, child]))
		}
		if (child.parentNode !== this.#element && this.#after.has(child))
			return this.#anchor(this.#after.get(child) ?? null, new Set([...visited, child]))
		return child
	}

	#insert<T extends Node>(node: T, child: Node | null): T {
		const prototype = this.#realm.Node.prototype
		if (this.#direct) {
			prototype.insertBefore.call(this.#element, node, child)
			return node
		}
		this.#drain()
		const folded = isHTMLElement(node) ? this.#seats.get(node) : undefined
		const target: Node = folded?.seat ?? node
		const anchor = this.#anchor(child)
		const focused = this.#focused()
		this.#direct = true
		try {
			placeNode(this.#element, target, anchor)
		} finally {
			this.#direct = false
		}
		const opened = this.#open()
		if (folded !== undefined) {
			this.#arrange()
			this.#changed = true
			if (opened) {
				this.#mark([...this.#folded.keys()])
				this.#mutations?.takeRecords()
			}
		} else if (opened && isHTMLElement(node) && node !== this.#more && this.#past(node)) {
			this.#fold(node)
			this.#mark([...this.#folded.keys()])
			this.#changed = true
			this.#mutations?.takeRecords()
		}
		if (focused !== undefined && this.#element.ownerDocument.activeElement !== focused)
			focused.focus({ preventScroll: true })
		if (opened) {
			this.#recover()
			this.#report()
		}
		return node
	}

	#remove<T extends Node>(child: T): T {
		const prototype = this.#realm.Node.prototype
		if (this.#direct) {
			prototype.removeChild.call(this.#element, child)
			return child
		}
		this.#drain()
		const owned = isHTMLElement(child) ? child : this.#bySeat.get(child)
		if (owned === undefined || !this.#seats.has(owned)) {
			prototype.removeChild.call(this.#element, child)
			return child
		}
		const order = [...this.#folded.keys()]
		const index = order.indexOf(owned)
		const entry = this.#folded.get(owned)
		if (this.#within !== undefined && owned.contains(this.#within)) {
			this.#lost = index >= 0 ? index : 0
			this.#within = undefined
		} else if (this.#lost !== undefined && index >= 0 && index < this.#lost) {
			this.#lost -= 1
		}
		this.#unseat(owned)
		this.#folded = new Map([...this.#folded].filter(([item]) => item !== owned))
		if (entry !== undefined) this.#dress(entry.target, entry.classes)
		if (owned.parentElement === this.#menu) prototype.removeChild.call(this.#menu, owned)
		this.#changed = true
		if (this.#open()) {
			this.#mark([...this.#folded.keys()])
			if (this.#menu.childElementCount === 0) this.#close()
			this.#mutations?.takeRecords()
			if (this.#open()) {
				this.#recover()
				this.#report()
			} else {
				this.#check()
			}
		}
		return child
	}

	// Reports the row while folded so template engines remove folded items and place replacements in the row.
	#attach(item: HTMLElement): void {
		const prototype = this.#realm.Node.prototype
		Object.defineProperty(item, 'parentNode', {
			configurable: true,
			get: () =>
				!this.#direct && item.parentElement === this.#menu
					? this.#element
					: Reflect.get(prototype, 'parentNode', item),
		})
	}

	// Takes both comments of an item away, and records the node after its seat for an insert in the same turn.
	#unseat(item: HTMLElement): void {
		Reflect.deleteProperty(item, 'parentNode')
		const held = this.#seats.get(item)
		if (held === undefined) return
		this.#seats.delete(item)
		const { seat, tail } = held
		if (seat.parentNode === this.#element)
			for (const comment of [seat, tail]) this.#after.set(comment, seat.nextSibling)
		tail.remove()
		seat.remove()
	}

	#ordered(): readonly HTMLElement[] {
		return [...this.#element.childNodes]
			.map((child) => this.#bySeat.get(child))
			.filter((item): item is HTMLElement => item !== undefined && this.#seats.has(item))
	}

	#arrange(): void {
		const ordered = this.#ordered().filter((item) => this.#folded.has(item))
		this.#folded = new Map(
			ordered.flatMap((item) => {
				const entry = this.#folded.get(item)
				return entry === undefined ? [] : [[item, entry]]
			}),
		)
		for (const [index, item] of [...ordered.entries()].toReversed()) {
			const next = ordered[index + 1] ?? null
			const tail = this.#seats.get(item)?.tail
			if (item.nextElementSibling === next) {
				if (tail !== undefined && item.nextSibling !== tail)
					placeNode(this.#menu, tail, item.nextSibling)
				continue
			}
			placeNode(this.#menu, item, next)
			if (tail !== undefined) placeNode(this.#menu, tail, item.nextSibling)
		}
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
		this.#drain(records)
		const folded = [...this.#folded.keys()]
		this.#mark(folded)
		if (this.#open() && this.#menu.childElementCount === 0) this.#close()
		this.#mutations?.takeRecords()
		if (this.#pressed || this.#open() || this.#element.clientWidth === 0) {
			if (this.#open()) {
				this.#recover()
				this.#report()
			}
			return
		}
		const fallback =
			this.#lost !== undefined &&
			this.#element.ownerDocument.activeElement === this.#element.ownerDocument.body
				? this.#toggle
				: undefined
		this.#lost = undefined
		const closed = this.#closed
		this.#closed = false
		const [width, sizes] = this.#read()
		const [last, before] = this.#measured
		const wider = width > last
		const unknown = folded.some((item) => this.#folded.get(item)?.width === undefined)
		const currentItems =
			this.#pinned && folded.length > 0
				? [...this.#items(), ...folded].filter((item) => this.#current(item))
				: []
		const foldedCurrent = currentItems.some((item) => this.#folded.has(item))
		const refit =
			this.#pinned &&
			folded.length > 0 &&
			(currentItems.length !== this.#currents.size ||
				currentItems.some((item) => !this.#currents.has(item)))
		if (this.#changed || refit || width !== last || sizes !== before || (closed && unknown))
			this.#fit(
				this.#changed || refit || sizes !== before || unknown || (wider && foldedCurrent),
				wider,
				fallback,
			)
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

	// Gives an item that left the menu or lost its seat its classes back and clears its seat and tail.
	#prune(): void {
		const order = [...this.#folded.keys()]
		const gone = [...this.#folded].filter(
			([item]) =>
				item.parentElement !== this.#menu ||
				this.#seats.get(item)?.seat.parentNode !== this.#element,
		)
		if (gone.length === 0) return
		const goneSet = new Set(gone.map(([item]) => item))
		if (this.#within !== undefined) {
			const focused = order.findIndex(
				(item) => goneSet.has(item) && this.#within !== undefined && item.contains(this.#within),
			)
			if (focused >= 0) {
				const before = order.slice(0, focused).filter((item) => goneSet.has(item)).length
				this.#lost = focused - before
				this.#within = undefined
			}
		} else if (this.#lost !== undefined) {
			const before = order.slice(0, this.#lost).filter((item) => goneSet.has(item)).length
			this.#lost -= before
		}
		const prototype = this.#realm.Node.prototype
		for (const [item, { target, classes }] of gone) {
			this.#unseat(item)
			this.#dress(target, classes)
			if (item.parentElement === this.#menu) prototype.removeChild.call(this.#menu, item)
		}
		this.#folded = new Map([...this.#folded].filter(([item]) => this.#seats.has(item)))
		this.#changed = true
	}

	// Restores dropdown-item and records the authored classes when a folded item's class or link changes.
	#reconcile(records: readonly MutationRecord[]): void {
		const classTargets = new Set(
			records
				.filter(({ type, attributeName }) => type === 'attributes' && attributeName === 'class')
				.map(({ target }) => target),
		)
		const childTargets = records
			.filter(({ type }) => type === 'childList')
			.map(({ target }) => target)
		if (classTargets.size === 0 && childTargets.length === 0) return
		const updated = new Map(this.#folded)
		for (const [item, entry] of this.#folded) {
			const target = this.#control(item)
			const touched =
				classTargets.has(item) ||
				(target !== undefined && classTargets.has(target)) ||
				(entry.target !== undefined && classTargets.has(entry.target)) ||
				childTargets.some((node) => node === item || item.contains(node))
			if (!touched) continue
			if (target !== entry.target) {
				this.#dress(entry.target, entry.classes)
				const next = this.#undress(item)
				updated.set(item, { ...next, width: entry.width })
				continue
			}
			if (target === undefined) continue
			const absent = !target.classList.contains(CLASS_NAMES.bootstrap.components.dropdown.item.base)
			const painted = this.#painted(target.classList)
			if (!absent && painted.length === 0) continue
			const classes = absent
				? this.#undress(item).classes
				: this.#strip(target, entry.classes, painted)
			updated.set(item, { target, classes, width: entry.width })
		}
		this.#folded = updated
	}

	#strip(target: HTMLElement, classes: string, painted: readonly string[]): string {
		const { classList } = target
		const { d } = CLASS_NAMES.bootstrap.utilities
		classList.remove(...painted)
		if (painted.includes(d.inline.flex)) classList.add(d.flex)
		const authored = classes.split(/\s+/u).filter((name) => name !== '')
		const added = painted.filter((name) => !authored.includes(name))
		return added.length === 0 ? classes : [...authored, ...added].join(' ')
	}

	// Starts from the whole row where its items changed, and from the folding that stands where the
	// width of the row alone did, so a window that is dragged moves an item only when its place changes.
	#fit(whole: boolean, wider: boolean, fallback?: HTMLElement): void {
		const focused = this.#focused() ?? fallback
		this.#sizes?.disconnect()
		if (whole) {
			this.#unfold()
			this.#more.hidden = this.#menu.childElementCount === 0
		}
		if (!this.#fits()) this.#narrow()
		else if (wider) this.#widen()
		const folded = [...this.#folded.keys()]
		this.#mark(folded)
		this.#currents = this.#pinned
			? new Set([...this.#items(), ...folded].filter((item) => this.#current(item)))
			: new Set()
		this.#measured = this.#read()
		this.#changed = false
		// The moves of the fit itself ask for no other one.
		this.#mutations?.takeRecords()
		this.#watch()
		if (focused !== undefined) this.#keep(focused)
		this.#report()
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
			const rest = folded.slice(index + 1).reduce((sum, [, entry]) => sum + (entry.width ?? 0), 0)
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
		const entry = { ...this.#undress(item), width }
		const document = this.#element.ownerDocument
		const seat = document.createComment('')
		const tail = document.createComment('')
		this.#direct = true
		try {
			item.replaceWith(seat)
			this.#seats.set(item, { seat, tail })
			this.#bySeat.set(seat, item)
			this.#byTail.set(tail, item)
			this.#attach(item)
			const ordered = this.#ordered()
			const index = ordered.indexOf(item)
			const before = index < 0 ? null : (ordered[index + 1] ?? null)
			const fragment = document.createDocumentFragment()
			fragment.append(item, tail)
			this.#menu.insertBefore(fragment, before)
			if (this.#lost !== undefined && index >= 0 && index < this.#lost) this.#lost += 1
			this.#folded = new Map(
				ordered.flatMap(
					(
						other,
					): ReadonlyArray<
						readonly [
							HTMLElement,
							{
								readonly target: HTMLElement | undefined
								readonly classes: string
								readonly width: number | undefined
							},
						]
					> => {
						if (other === item) return [[item, entry]]
						const held = this.#folded.get(other)
						return held === undefined ? [] : [[other, held]]
					},
				),
			)
		} finally {
			this.#direct = false
		}
	}

	// Hands on the focus of an item that folded, and of a More button that left.
	#keep(focused: HTMLElement): void {
		const last = this.#items().at(-1)
		if (this.#menu.contains(focused)) this.#toggle.focus({ preventScroll: true })
		else if (this.#more.hidden && this.#more.contains(focused) && last !== undefined)
			this.#link(last).focus({ preventScroll: true })
		else if (
			!this.#more.hidden &&
			focused === this.#toggle &&
			this.#element.ownerDocument.activeElement !== this.#toggle
		)
			this.#toggle.focus({ preventScroll: true })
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
		this.#direct = true
		try {
			for (const [item, { target, classes }] of folded.slice(0, count)) {
				this.#dress(target, classes)
				// Each item returns in front of its seat, keeping text nodes and order intact.
				const seat = this.#seats.get(item)?.seat
				placeNode(this.#element, item, seat?.parentNode === this.#element ? seat : this.#more)
				this.#unseat(item)
			}
		} finally {
			this.#direct = false
		}
		this.#folded = new Map(folded.slice(count))
	}

	// A menu item takes the paint and the line of the menu, so the classes that paint a row link or a
	// button, or set it inline, give way. An inline flex item stays a flex one: its icon keeps its place.
	#undress(item: HTMLElement): {
		readonly target: HTMLElement | undefined
		readonly classes: string
	} {
		const target = this.#control(item)
		if (target === undefined) return { target: undefined, classes: '' }
		const { classList } = target
		const classes = classList.value
		const { d } = CLASS_NAMES.bootstrap.utilities
		const [first, ...rest] = this.#painted(classList)
		const entry = CLASS_NAMES.bootstrap.components.dropdown.item.base
		if (first === undefined) classList.add(entry)
		else classList.replace(first, entry)
		classList.remove(...rest)
		if (classes.split(/\s+/u).includes(d.inline.flex)) classList.add(d.flex)
		return { target, classes }
	}

	// Writes the authored classes back in their order, less what left the item and with what it gained in the menu.
	#dress(target: HTMLElement | undefined, classes: string): void {
		if (target === undefined) return
		const { classList } = target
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

	#mark(folded: readonly HTMLElement[]): void {
		const { active } = CLASS_NAMES.bootstrap.composables
		const current = folded.some((item) => this.#current(item))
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
		if (folded !== this.#open()) {
			const dropdown = this.#dropdown()
			if (dropdown !== null) {
				if (folded) dropdown.show()
				else dropdown.hide()
			} else {
				this.#toggle.click()
			}
		}
		if (!folded) {
			if (moved) tab.focus({ preventScroll: true })
			return
		}
		if (this.#open()) tab.focus({ preventScroll: true })
		else this.#toggle.focus({ preventScroll: true })
	}
}

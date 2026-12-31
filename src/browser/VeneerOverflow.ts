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
	// Holds each folded item in seat document order, with its width in the row and its authored classes.
	#folded: ReadonlyMap<HTMLElement, { readonly classes: string; readonly width: number }> =
		new Map()
	// Maps each folded item to its comment seat in the row.
	#seats: Map<HTMLElement, Comment> = new Map()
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

	#close(): void {
		if (!this.#open()) return
		BootstrapDropdown.getInstance(this.#toggle)?.hide()
		// A scope that ends its Dropdown engine first leaves nothing to answer the hide.
		if (this.#open()) {
			for (const part of [this.#toggle, this.#menu])
				part.classList.remove(CLASS_NAMES.bootstrap.composables.show)
			this.#toggle.setAttribute('aria-expanded', 'false')
		}
	}

	#past(node: HTMLElement): boolean {
		const nodes = [...this.#element.childNodes]
		const index = nodes.indexOf(node)
		const more = nodes.indexOf(this.#more)
		if (index < 0 || more < 0 || index > more) return false
		const seats = new Set<Node>(this.#seats.values())
		return nodes.slice(0, index).some((child) => seats.has(child))
	}

	#insert<T extends Node>(node: T, child: Node | null): T {
		const prototype = this.#realm.Node.prototype
		if (this.#direct) {
			prototype.insertBefore.call(this.#element, node, child)
			return node
		}
		const folded = isHTMLElement(node) ? this.#seats.get(node) : undefined
		const target: Node = folded ?? node
		const anchor = isHTMLElement(child) ? (this.#seats.get(child) ?? child) : child
		const focused = this.#focused()
		this.#direct = true
		try {
			placeNode(this.#element, target, anchor)
		} finally {
			this.#direct = false
		}
		if (folded !== undefined) {
			this.#arrange()
			this.#changed = true
		} else if (this.#open() && isHTMLElement(node) && node !== this.#more && this.#past(node)) {
			this.#fold(node)
			this.#changed = true
		}
		if (focused !== undefined && this.#element.ownerDocument.activeElement !== focused)
			focused.focus({ preventScroll: true })
		return node
	}

	#remove<T extends Node>(child: T): T {
		const prototype = this.#realm.Node.prototype
		if (this.#direct || !isHTMLElement(child) || !this.#seats.has(child)) {
			prototype.removeChild.call(this.#element, child)
			return child
		}
		this.#reconcile(this.#mutations?.takeRecords() ?? [])
		const order = [...this.#folded.keys()]
		const index = order.indexOf(child)
		const seat = this.#seats.get(child)
		const entry = this.#folded.get(child)
		if (this.#within !== undefined && child.contains(this.#within)) {
			this.#lost = index >= 0 ? index : 0
			this.#within = undefined
		} else if (this.#lost !== undefined && index >= 0 && index < this.#lost) {
			this.#lost -= 1
		}
		this.#unseat(child)
		this.#seats.delete(child)
		this.#folded = new Map([...this.#folded].filter(([item]) => item !== child))
		seat?.remove()
		if (entry !== undefined) this.#dress(child, entry.classes)
		if (child.parentElement === this.#menu) prototype.removeChild.call(this.#menu, child)
		this.#changed = true
		return child
	}

	// Reports the row and seat sibling while folded so template engines place v-if anchors in the row.
	#attach(item: HTMLElement, seat: Comment): void {
		const prototype = this.#realm.Node.prototype
		Object.defineProperty(item, 'parentNode', {
			configurable: true,
			get: () =>
				!this.#direct && item.parentElement === this.#menu
					? this.#element
					: Reflect.get(prototype, 'parentNode', item),
		})
		Object.defineProperty(item, 'nextSibling', {
			configurable: true,
			get: () =>
				!this.#direct && item.parentElement === this.#menu && seat.parentNode === this.#element
					? seat.nextSibling
					: Reflect.get(prototype, 'nextSibling', item),
		})
	}

	#unseat(item: HTMLElement): void {
		Reflect.deleteProperty(item, 'parentNode')
		Reflect.deleteProperty(item, 'nextSibling')
	}

	#ordered(): readonly HTMLElement[] {
		const bySeat = new Map<Node, HTMLElement>([...this.#seats].map(([item, seat]) => [seat, item]))
		return [...this.#element.childNodes]
			.map((child) => bySeat.get(child))
			.filter((item): item is HTMLElement => item !== undefined)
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
			if (item.nextElementSibling === next) continue
			placeNode(this.#menu, item, next)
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
		const queued = [...records, ...(this.#mutations?.takeRecords() ?? [])]
		const folded = [...this.#folded.keys()]
		if (
			queued.some(
				({ type, target, attributeName }) =>
					(type === 'childList' && target === this.#element) ||
					((type === 'characterData' ||
						type === 'childList' ||
						(type === 'attributes' && attributeName === 'class')) &&
						folded.some((item) => item === target || item.contains(target))),
			)
		)
			this.#changed = true
		this.#reconcile(queued)
		this.#prune()
		this.#mark()
		if (this.#open() && this.#menu.childElementCount === 0) this.#close()
		this.#mutations?.takeRecords()
		if (this.#pressed || this.#open() || this.#element.clientWidth === 0) {
			if (this.#open()) {
				if (
					this.#lost !== undefined &&
					this.#element.ownerDocument.activeElement === this.#element.ownerDocument.body
				) {
					const left = [...this.#folded.keys()]
					const next = left[this.#lost] ?? left.at(-1)
					if (next !== undefined) this.#link(next).focus({ preventScroll: true })
					if (this.#element.ownerDocument.activeElement === this.#element.ownerDocument.body)
						this.#toggle.focus({ preventScroll: true })
				}
				this.#lost = undefined
			}
			return
		}
		const fallback =
			this.#lost !== undefined &&
			this.#element.ownerDocument.activeElement === this.#element.ownerDocument.body
				? this.#toggle
				: undefined
		this.#lost = undefined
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
			this.#fit(
				this.#changed || refit || sizes !== before || (wider && foldedCurrent),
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

	// Gives an item that left the menu or lost its seat its classes back and clears its seat.
	#prune(): void {
		const order = [...this.#folded.keys()]
		const gone = [...this.#folded].filter(([item]) => {
			const seat = this.#seats.get(item)
			return (
				item.parentElement !== this.#menu || seat === undefined || seat.parentNode !== this.#element
			)
		})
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
		for (const [item, { classes }] of gone) {
			const seat = this.#seats.get(item)
			this.#unseat(item)
			this.#seats.delete(item)
			this.#dress(item, classes)
			if (item.parentElement === this.#menu) prototype.removeChild.call(this.#menu, item)
			seat?.remove()
		}
		this.#folded = new Map([...this.#folded].filter(([item]) => this.#seats.has(item)))
		this.#changed = true
	}

	// Restores dropdown-item and saves the new authored classes when a folded item's class or link changes.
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
			const link = this.#link(item)
			const touched =
				classTargets.has(item) ||
				classTargets.has(link) ||
				childTargets.some((target) => target === item || item.contains(target))
			if (!touched) continue
			const absent = !link.classList.contains(CLASS_NAMES.bootstrap.components.dropdown.item.base)
			const painted = this.#painted(link.classList)
			if (!absent && painted.length === 0) continue
			const classes = absent ? this.#undress(item) : this.#strip(item, entry.classes, painted)
			updated.set(item, { classes, width: entry.width })
		}
		this.#folded = updated
	}

	#strip(item: HTMLElement, classes: string, painted: readonly string[]): string {
		const { classList } = this.#link(item)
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
		const seat = this.#element.ownerDocument.createComment('')
		this.#direct = true
		try {
			item.replaceWith(seat)
			this.#seats.set(item, seat)
			this.#attach(item, seat)
			const ordered = this.#ordered()
			const index = ordered.indexOf(item)
			const before = index < 0 ? null : (ordered[index + 1] ?? null)
			this.#menu.insertBefore(item, before)
			if (this.#lost !== undefined && index >= 0 && index < this.#lost) this.#lost += 1
			this.#folded = new Map(
				ordered.flatMap(
					(
						other,
					): ReadonlyArray<
						readonly [HTMLElement, { readonly classes: string; readonly width: number }]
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
			for (const [item, { classes }] of folded.slice(0, count)) {
				const seat = this.#seats.get(item)
				this.#unseat(item)
				this.#seats.delete(item)
				this.#dress(item, classes)
				// Each item returns in front of its seat, keeping text nodes and order intact.
				const anchor = seat !== undefined && seat.parentNode === this.#element ? seat : this.#more
				placeNode(this.#element, item, anchor)
				seat?.remove()
			}
		} finally {
			this.#direct = false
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

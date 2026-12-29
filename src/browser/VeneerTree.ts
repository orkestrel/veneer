import type {
	ComponentContext,
	VeneerProjectionEntry,
	VeneerDragInterface,
	VeneerTreeCommand,
	VeneerTreeDescribeHandler,
	VeneerTreeEntry,
	VeneerTreeEventMap,
	VeneerTreeInterface,
	VeneerTreeMove,
	VeneerTreeOptions,
	VeneerTreePlacement,
	VeneerTreeReorderOptions,
	VeneerTreeRequest,
	VeneerTreeMoveResult,
	VeneerTreeRow,
} from './types.js'
import {
	andOf,
	attempt,
	boundsOf,
	defaultOption,
	isBoolean,
	isSafeInteger,
	isString,
	optionalGroupOption,
	optionalOption,
	pickDefined,
	resolveOptions,
} from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, VeneerError } from '@src/core'
import {
	VENEER_FORM_EVENTS,
	VENEER_TREE_DEFAULTS,
	VENEER_TREE_EVENTS,
	VENEER_TREE_PREFIX_DURATION,
} from './constants.js'
import {
	bindEventMap,
	buildVeneerError,
	buildStatusOutput,
	computeFold,
	computeMatch,
	describeTreeMove,
	emitVeneerEvent,
	matchesDisabledElement,
	matchesVisibleElement,
	placeNode,
	projectVeneerProperty,
	readDragMarkup,
	readTreeEntries,
	readTreeMarkup,
	computeTreeMove,
	restoreVeneerProperties,
} from './helpers.js'
import {
	isComponentHandler,
	isComponentHooks,
	isHTMLElement,
	isHTMLInputElement,
	isRealmElement,
} from './validators.js'

/** Owns flat tree disclosure, roving focus, typeahead, filters, lazy children, structural reorder, and checkboxes. */
export class VeneerTree implements VeneerTreeInterface {
	// The invoker commands a reorder-mode tree serves; the sibling pair shares Drag's names.
	static #commands: ReadonlyMap<string, VeneerTreeCommand> = new Map([
		['--previous', 'previous'],
		['--next', 'next'],
		['--indent', 'indent'],
		['--outdent', 'outdent'],
	])
	// The Alt chords as they read left to right.
	static #chords: ReadonlyMap<string, VeneerTreeCommand> = new Map([
		['ArrowUp', 'previous'],
		['ArrowDown', 'next'],
		['ArrowRight', 'indent'],
		['ArrowLeft', 'outdent'],
	])
	#element: HTMLElement
	#context: ComponentContext<VeneerTreeInterface>
	// Finds the live Drag on this host, whose layout and command availability reorder mode reads.
	#drags: ComponentContext<VeneerDragInterface>
	#lifetime = new AbortController()
	// Holds each element's own projections, so a write scans no other row's.
	#projections = new Map<Element, readonly VeneerProjectionEntry[]>()
	#entries: readonly VeneerTreeEntry[] = []
	// Retains the engine's chosen tab stop; DOM markers and platform focus do not record that choice after external writes.
	#active: HTMLElement | undefined
	#requests = new Map<HTMLElement, AbortController>()
	#children: readonly HTMLElement[] = []
	#observer: MutationObserver | undefined
	#unbind: (() => void) | undefined
	#prefix = ''
	#typed = 0
	#match: VeneerTreeOptions['match']
	#query = ''
	// The reader's expansion by branch while a nonblank filter projects the rows; absent otherwise.
	#captured: Map<HTMLElement, boolean> | undefined
	// The row that held the tab stop when the filter began.
	#origin: HTMLElement | undefined
	// Absent for a navigation-only tree.
	#reorder: VeneerTreeReorderOptions | undefined
	#describe: VeneerTreeDescribeHandler
	// Keeps the rows' native checkboxes in step; false leaves every checkbox alone.
	#check: boolean
	// Tallies the checkboxes after a form reset.
	#timer: number | undefined
	// The one polite output a reorder-mode tree places after its host.
	#output: HTMLOutputElement | undefined
	#announcement: number | undefined

	/**
	 * Adopts direct tree rows and binds navigation without selecting a row.
	 * @param element - Named role=tree host containing flat role=treeitem rows.
	 * @param context - Component registry ownership.
	 * @param drags - Drag lookup from the originating registry, read for the host's Drag in reorder mode.
	 * @param options - Event hooks, the filter matcher, structural reorder, and checkboxes.
	 * @throws Thrown for invalid hierarchy; partial projections are restored.
	 * @throws Thrown for an option the tree refuses, such as a reorder depth that is not a positive integer: VeneerError with code TREE_OPTIONS.
	 * @throws Thrown in reorder mode when the host's live Drag, or for a host with none its markup, sets the grid layout: VeneerError with code TREE_LAYOUT.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerTreeInterface>,
		drags: ComponentContext<VeneerDragInterface>,
		options: VeneerTreeOptions = {},
	) {
		if (element.getAttribute('role') !== 'tree')
			throw new VeneerError('The tree host requires its tree role', { code: 'TREE_ANATOMY' })
		readTreeEntries(element)
		const resolved = resolveOptions(
			{ ...readTreeMarkup(element), ...pickDefined(options) },
			{
				match: optionalOption(isComponentHandler<NonNullable<VeneerTreeOptions['match']>>),
				reorder: optionalGroupOption({
					depth: optionalOption(andOf(isSafeInteger, boundsOf(1)), {
						limit: 'a positive integer level',
					}),
					refuse: optionalOption(
						isComponentHandler<NonNullable<VeneerTreeReorderOptions['refuse']>>,
					),
					describe: optionalOption(isComponentHandler<VeneerTreeDescribeHandler>),
				}),
				checkable: defaultOption(isBoolean, VENEER_TREE_DEFAULTS.checkable),
				on: optionalOption(isComponentHooks<VeneerTreeEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerTree', 'TREE_OPTIONS') },
		)
		// A grid's slots wrap across rows and carry no level, so a structural host refuses one; a Drag
		// built later refuses a grid layout on this host itself.
		if (
			resolved.reorder !== undefined &&
			(drags.component(element)?.layout ?? readDragMarkup(element).layout) === 'grid'
		)
			throw new VeneerError('A tree that reorders its branches refuses a grid layout on its host', {
				code: 'TREE_LAYOUT',
			})
		this.#element = element
		this.#context = context
		this.#drags = drags
		this.#match = resolved.match
		this.#reorder = resolved.reorder
		this.#describe = resolved.reorder?.describe ?? describeTreeMove
		this.#check = resolved.checkable
		try {
			context.own(this)
			this.#unbind = bindEventMap(element, VENEER_TREE_EVENTS, resolved.on, (fault) =>
				buildVeneerError(fault, 'VeneerTree', 'TREE_OPTIONS'),
			)
			// The marker states the reorder mode while this Tree lasts, so the host's Drag takes the
			// structural pointer path for exactly a reorder-mode tree.
			this.#set(
				element,
				ATTRIBUTE_NAMES.veneer.tree.reorder,
				this.#reorder === undefined ? null : '',
			)
			// A Drag built first recomputes, so its command availability stands down for this Tree.
			if (this.#reorder !== undefined) this.#drags.component(element)?.refresh()
			this.refresh()
			if (this.#reorder !== undefined) {
				// A move shows itself on the page and a refused one says nothing, so the line only speaks.
				this.#output = buildStatusOutput(element.ownerDocument, this.#describe())
				element.after(this.#output)
			}
			const listenerOptions = { signal: this.#lifetime.signal }
			element.addEventListener('keydown', (event) => this.#keyboard(event), listenerOptions)
			element.addEventListener('click', (event) => this.#click(event), listenerOptions)
			element.addEventListener('command', (event) => this.#invoke(event), listenerOptions)
			element.addEventListener(
				'focusin',
				(event) => {
					const node = this.#target(event)
					if (node && this.#available(node)) this.#mark(node)
					// A pressed checkbox hands the focus to its row, which every key and the spoken state need.
					const row = this.#owner(event)
					if (row) this.activate(row)
				},
				listenerOptions,
			)
			const realm = element.ownerDocument.defaultView ?? window
			if (this.#check) {
				element.addEventListener('change', (event) => this.#toggle(event), listenerOptions)
				element.ownerDocument.addEventListener('reset', () => this.#reset(), listenerOptions)
				// A form binding and a restore of the browser write the checkboxes with no event of their own.
				element.ownerDocument.addEventListener(
					VENEER_FORM_EVENTS.render,
					(event) => {
						if (this.#entries.some(({ node }) => this.#box(node)?.form === event.target))
							this.#tally()
					},
					listenerOptions,
				)
				realm.addEventListener('pageshow', () => this.#tally(), listenerOptions)
			}
			this.#observer = new realm.MutationObserver(() => {
				// A change Tree did not make leaves the last move sentence naming a stale position.
				this.#announce()
				const result = attempt(() => this.refresh())
				if (!result.success && !this.destroyed)
					emitVeneerEvent(
						element,
						VENEER_TREE_EVENTS.error,
						{ node: element, error: result.error },
						false,
					)
			})
			this.#observer.observe(element, { childList: true })
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the flat tree host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Returns the tree's tab stop independently of selected or current state. */
	get current(): HTMLElement | undefined {
		return this.#active
	}

	/** Reconciles the authored hierarchy and the visible tab stop without stealing outside focus. */
	refresh(): void {
		this.#reconcile(true, false)
	}

	// Reconciles the authored rows; `focus` admits moving platform focus with the tab stop, and
	// `open` projects a new filter query onto the branches that hold its matches.
	#reconcile(focus: boolean, open: boolean): void {
		if (this.destroyed) return
		const entries = readTreeEntries(this.#element)
		const removed = this.#entries.filter(
			({ node }) => !entries.some((entry) => entry.node === node),
		)
		for (const { node } of removed) {
			this.#abort(node)
			this.#restore(node)
		}
		const previous = this.#entries
		const prior = previous.find(({ node }) => node === this.#active)
		const focused = this.#element.contains(this.#element.ownerDocument.activeElement)
		this.#entries = entries
		const captured = this.#captured
		const matched =
			captured === undefined ? [] : entries.filter(({ node }) => this.#matches(node, this.#query))
		// Current rows replace the lineage of rows that moved; removed rows keep their last lineage.
		const lineage = this.#lineage([...previous, ...entries])
		// A holder is a branch that holds a match; the filter shows matches and their holders.
		const holders = new Set(matched.flatMap(({ node }) => lineage.get(node) ?? []))
		const shown = new Set([...holders, ...matched.map(({ node }) => node)])
		const groups = new Map<HTMLElement | undefined, readonly VeneerTreeEntry[]>()
		for (const entry of entries)
			groups.set(entry.parent, [...(groups.get(entry.parent) ?? []), entry])
		for (const siblings of groups.values()) {
			// Under a filter, a shown row's position and set size count only the siblings it shows.
			const members =
				captured === undefined ? siblings : siblings.filter(({ node }) => shown.has(node))
			for (const [index, entry] of siblings.entries()) {
				const { node, level } = entry
				const rank = members.indexOf(entry)
				this.#set(node, 'aria-level', String(level))
				this.#set(node, 'aria-setsize', String(rank === -1 ? siblings.length : members.length))
				this.#set(node, 'aria-posinset', String(rank === -1 ? index + 1 : rank + 1))
				if (groups.has(node) || node.hasAttribute(ATTRIBUTE_NAMES.veneer.tree.lazy))
					this.#set(
						node,
						'aria-expanded',
						node.getAttribute('aria-expanded') === 'true' ? 'true' : 'false',
					)
				else this.#set(node, 'aria-expanded', null)
			}
		}
		if (open && captured !== undefined)
			for (const { node } of entries) {
				if (!node.hasAttribute('aria-expanded')) continue
				if (!captured.has(node)) captured.set(node, node.getAttribute('aria-expanded') === 'true')
				this.#set(
					node,
					'aria-expanded',
					holders.has(node) || captured.get(node) === true ? 'true' : 'false',
				)
			}
		for (const { node, parent } of entries) {
			const hidden =
				(parent !== undefined &&
					(parent.hidden || parent.getAttribute('aria-expanded') !== 'true')) ||
				(captured !== undefined && !shown.has(node))
			this.#set(node, 'hidden', hidden ? '' : null)
			if (hidden) this.#abort(node)
		}
		this.#tally()
		const visible = this.#visible()
		const ancestor = (prior === undefined ? [] : (lineage.get(prior.node) ?? [])).find((node) =>
			visible.includes(node),
		)
		const next = visible.includes(this.#active ?? this.#element)
			? this.#active
			: (ancestor ?? visible[0])
		this.#mark(next)
		if (focus && focused && next && this.#element.ownerDocument.activeElement !== next) next.focus()
		if (captured !== undefined && !this.destroyed)
			emitVeneerEvent(
				this.#element,
				VENEER_TREE_EVENTS.filter,
				{
					query: this.#query,
					count: matched.filter(({ node }) => !node.hidden).length,
					partial: entries.some(({ node }) => node.hasAttribute(ATTRIBUTE_NAMES.veneer.tree.lazy)),
				},
				false,
			)
	}

	/**
	 * Focuses a visible row without changing selection or current state.
	 * @param node - Direct tree row.
	 * @returns True if focus was admitted; false otherwise.
	 */
	activate(node: HTMLElement): boolean {
		if (!this.#available(node)) return false
		this.#mark(node)
		node.focus()
		return !this.destroyed && this.#active === node
	}

	/**
	 * Expands a parent or dispatches its abortable child request.
	 * @param node - Direct parent row.
	 * @returns True if expansion or a request started; false otherwise.
	 */
	expand(node: HTMLElement): boolean {
		if (!this.#expandable(node)) return false
		if (node.hasAttribute(ATTRIBUTE_NAMES.veneer.tree.lazy)) return this.#request(node)
		this.#open(node)
		this.refresh()
		return true
	}

	/**
	 * Collapses a branch and aborts its outstanding child requests.
	 * @param node - Direct parent row.
	 * @returns True if disclosure or pending work changed; false otherwise.
	 */
	collapse(node: HTMLElement): boolean {
		if (
			this.destroyed ||
			!this.#entries.some((entry) => entry.node === node) ||
			(node.getAttribute('aria-expanded') !== 'true' && !this.#requests.has(node))
		)
			return false
		this.#abort(node)
		this.#set(node, 'aria-expanded', 'false')
		this.#captured?.set(node, false)
		const index = this.#entries.findIndex((entry) => entry.node === node)
		const branch = this.#entries[index]
		if (branch) {
			for (const entry of this.#entries.slice(index + 1)) {
				if (entry.level <= branch.level) break
				this.#abort(entry.node)
				if (entry.node === this.#active) this.#mark(node)
			}
		}
		this.refresh()
		return true
	}

	/**
	 * Shows the rows that match a query with their ancestors; a blank query clears the filter.
	 *
	 * @remarks
	 * The first nonblank query captures the reader's expansion and the clear restores it. Filtering
	 * starts no lazy request and moves no focus.
	 * @param query - Text each row is matched against.
	 */
	filter(query: string): void {
		if (this.destroyed) return
		if (query.trim() !== '') {
			if (this.#captured === undefined) {
				this.#captured = new Map()
				this.#origin = this.#active
			}
			this.#query = query
			this.#reconcile(false, true)
			return
		}
		const captured = this.#captured
		const origin = this.#origin
		this.#captured = undefined
		this.#origin = undefined
		this.#query = ''
		for (const [node, open] of captured ?? [])
			if (node.hasAttribute('aria-expanded') && this.#entries.some((entry) => entry.node === node))
				this.#set(node, 'aria-expanded', open ? 'true' : 'false')
		this.#reconcile(false, false)
		if (origin !== undefined && this.#visible().includes(origin)) this.#mark(origin)
		if (!this.destroyed)
			emitVeneerEvent(
				this.#element,
				VENEER_TREE_EVENTS.filter,
				{ query, count: 0, partial: false },
				false,
			)
	}

	/**
	 * Expands every ancestor of a row, and under a nonblank filter the captured expansion too.
	 *
	 * @remarks
	 * The row shows after the filter clears. Moves neither focus nor the tab stop.
	 * @param node - Direct tree row.
	 * @returns True if the row is shown after the call; false otherwise.
	 */
	reveal(node: HTMLElement): boolean {
		if (this.destroyed) return false
		const ancestors = this.#lineage(this.#entries).get(node)
		if (ancestors === undefined) return false
		for (const parent of ancestors) this.#open(parent)
		this.#reconcile(false, false)
		return !this.destroyed && this.#visible().includes(node)
	}

	/**
	 * Reports whether a branch move would be accepted, without moving, emitting, or announcing.
	 *
	 * @remarks
	 * Shares the resolver, the depth cap, and the `refuse` predicate with `move`. Refuses outside
	 * reorder mode, under a nonblank filter, and on a disabled host.
	 * @param node - Root row of the branch.
	 * @param placement - Destination parent and following sibling.
	 * @returns True when `move` would reach its `move` event; false otherwise.
	 */
	admits(node: HTMLElement, placement: VeneerTreePlacement): boolean {
		return this.#resolve(node, placement) !== undefined
	}

	/**
	 * Moves a branch with its descendants to a placement and announces the verified result.
	 *
	 * @remarks
	 * Emits the cancelable `move` before any mutation, then `change` after Tree verified the order
	 * and levels. The moved root takes the tab stop; platform focus moves only back to an element
	 * inside the tree that the move displaced.
	 * @param node - Root row of the branch.
	 * @param placement - Destination parent and following sibling.
	 * @returns True only for an accepted and verified structural change; false otherwise.
	 */
	move(node: HTMLElement, placement: VeneerTreePlacement): boolean {
		return this.#commit(node, placement, 'method', undefined)
	}

	/** Releases requests, listeners, the observer, the live output, registry ownership, and still-owned projections. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		for (const node of this.#requests.keys()) this.#abort(node)
		this.#observer?.disconnect()
		window.clearTimeout(this.#announcement)
		this.#announcement = undefined
		window.clearTimeout(this.#timer)
		this.#timer = undefined
		this.#output?.remove()
		this.#output = undefined
		this.#unbind?.()
		for (const child of this.#children) if (child.parentElement === this.#element) child.remove()
		this.#children = []
		restoreVeneerProperties(Array.from(this.#projections.values()).flat())
		this.#projections.clear()
		this.#entries = []
		this.#active = undefined
		this.#captured = undefined
		this.#origin = undefined
		this.#query = ''
		this.#context.release(this)
		// The host's Drag takes its own command availability back once this Tree stops reordering.
		if (this.#reorder !== undefined) attempt(() => this.#drags.component(this.#element)?.refresh())
	}

	#set(node: HTMLElement, name: string, value: string | null): void {
		if (this.destroyed || node.getAttribute(name) === value) return
		const states = this.#projections.get(node) ?? []
		this.#projections.set(node, projectVeneerProperty(states, node, name, value, 'attribute'))
	}

	// Gives back a row's own projections and those on the elements inside it, such as its checkbox.
	#restore(node: HTMLElement): void {
		for (const element of [node, ...node.querySelectorAll('*')]) {
			restoreVeneerProperties(this.#projections.get(element) ?? [])
			this.#projections.delete(element)
		}
	}

	// Maps each row to its ancestors, nearest first; a later preorder run replaces an earlier lineage.
	#lineage(rows: readonly VeneerTreeEntry[]): ReadonlyMap<HTMLElement, readonly HTMLElement[]> {
		const lineage = new Map<HTMLElement, readonly HTMLElement[]>()
		for (const { node, parent } of rows)
			lineage.set(node, parent === undefined ? [] : [parent, ...(lineage.get(parent) ?? [])])
		return lineage
	}

	#matches(node: HTMLElement, query: string): boolean {
		const match = this.#match
		return match === undefined
			? computeMatch(node.getAttribute('aria-label') ?? node.textContent, query) !== undefined
			: match(node, query)
	}

	#visible(): readonly HTMLElement[] {
		const rendered = matchesVisibleElement(this.#element)
		return this.#entries
			.filter(({ node }) => !node.hidden && (!rendered || matchesVisibleElement(node)))
			.map(({ node }) => node)
	}

	#available(node: HTMLElement): boolean {
		return (
			!this.destroyed &&
			this.#element.isConnected &&
			node.parentElement === this.#element &&
			this.#element.getAttribute('aria-disabled') !== 'true' &&
			!node.hidden &&
			this.#entries.some((entry) => entry.node === node) &&
			matchesVisibleElement(node)
		)
	}

	#expandable(node: HTMLElement): boolean {
		return (
			this.#available(node) &&
			node.getAttribute('aria-disabled') !== 'true' &&
			node.hasAttribute('aria-expanded') &&
			node.getAttribute('aria-expanded') !== 'true' &&
			!this.#requests.has(node)
		)
	}

	// Writes a branch open, under a filter in the captured expansion too; the caller projects its rows.
	#open(node: HTMLElement): void {
		this.#set(node, 'aria-expanded', 'true')
		this.#captured?.set(node, true)
	}

	#mark(node: HTMLElement | undefined): void {
		this.#active = node
		for (const entry of this.#entries) {
			this.#set(entry.node, 'tabindex', entry.node === node ? '0' : '-1')
			this.#set(entry.node, ATTRIBUTE_NAMES.veneer.tree.current, entry.node === node ? '' : null)
		}
		// A filter that shows no row leaves the tree without a tab stop.
		this.#set(
			this.#element,
			'tabindex',
			node === undefined && this.#captured === undefined ? '0' : null,
		)
	}

	#target(event: Event): HTMLElement | undefined {
		const target = event.target
		return isHTMLElement(target) &&
			target.parentElement === this.#element &&
			this.#entries.some(({ node }) => node === target)
			? target
			: undefined
	}

	#box(node: HTMLElement): HTMLInputElement | undefined {
		const box = this.#check ? node.querySelector('input[type="checkbox"]') : null
		return isHTMLInputElement(box) ? box : undefined
	}

	// Lists the checkboxes that a check of their parent writes: a disabled row and a disabled checkbox keep their state.
	#boxes(nodes: readonly HTMLElement[]): readonly HTMLInputElement[] {
		return nodes
			.filter((node) => node.getAttribute('aria-disabled') !== 'true')
			.flatMap((node) => this.#box(node) ?? [])
			.filter((box) => !box.matches(':disabled'))
	}

	// Finds the row whose checkbox the event reached.
	#owner(event: Event): HTMLElement | undefined {
		return isHTMLInputElement(event.target)
			? this.#entries.find(({ node }) => this.#box(node) === event.target)?.node
			: undefined
	}

	// Writes each row's spoken state from its checkbox, and each parent's checkbox from the rows under
	// it. The reversed preorder reads every row before its parent.
	#tally(): void {
		if (!this.#check) return
		const states = new Map<HTMLElement | undefined, readonly string[]>()
		for (const { node, parent } of this.#entries.toReversed()) {
			const box = this.#box(node)
			const items = states.get(node) ?? []
			const mixed = new Set(items).size > 1 || items.includes('mixed')
			if (box !== undefined && items.length > 0) {
				box.checked = !mixed && items[0] === 'true'
				box.indeterminate = mixed
			}
			const state = box === undefined ? null : box.indeterminate ? 'mixed' : String(box.checked)
			const found = state === null ? items : [state]
			states.set(parent, [...(states.get(parent) ?? []), ...found])
			this.#set(node, 'aria-checked', state)
			if (box === undefined) continue
			// The row speaks the state and holds the tab stop, so its checkbox leaves both to it.
			this.#set(box, 'tabindex', '-1')
			this.#set(box, 'aria-hidden', 'true')
		}
	}

	// The native change follows only a press that stands, so a prevented one writes no other row.
	#toggle(event: Event): void {
		const node = this.#owner(event)
		if (node === undefined) return
		const lineage = this.#lineage(this.#entries)
		const parents = new Set(this.#entries.map(({ parent }) => parent))
		const leaves = this.#entries.filter((entry) => !parents.has(entry.node))
		if (parents.has(node)) {
			const boxes = this.#boxes(
				leaves
					.filter((leaf) => lineage.get(leaf.node)?.includes(node) === true)
					.map((leaf) => leaf.node),
			)
			const checked = boxes.some((box) => !box.checked)
			const changed = boxes.filter((box) => box.checked !== checked)
			for (const box of boxes) {
				box.checked = checked
				box.indeterminate = false
			}
			// A listener of the event can write the checkboxes again, so the rows read them after it.
			this.#tell(changed)
			this.#tally()
			if (boxes.length === 0 || this.destroyed) return
		} else this.#tally()
		emitVeneerEvent(
			this.#element,
			VENEER_TREE_EVENTS.check,
			Object.freeze({
				node,
				leaves: Object.freeze(
					leaves.filter((leaf) => this.#box(leaf.node)?.checked === true).map((leaf) => leaf.node),
				),
			}),
			false,
		)
	}

	// Tells the form of the checkboxes that the engine wrote for a person, because the write of a script fires no event. A form reads every checkbox of a name at one event, so a long branch costs one read. A `change` event would read as another press.
	#tell(boxes: readonly HTMLInputElement[]): void {
		const realm = this.#element.ownerDocument.defaultView ?? window
		for (const box of new Map(boxes.map((entry) => [entry.name, entry])).values())
			box.dispatchEvent(new realm.InputEvent('input', { bubbles: true }))
	}

	#reset(): void {
		// A native reset writes the checkboxes after its event's dispatch, and leaves the parents mixed.
		// A form binding prevents the event and writes them itself. A tally of unchanged ones writes nothing.
		window.clearTimeout(this.#timer)
		this.#timer = window.setTimeout(() => {
			this.#timer = undefined
			this.#tally()
		})
	}

	#keyboard(event: KeyboardEvent): void {
		const node = this.#target(event)
		if (!node || event.isComposing || event.defaultPrevented) return
		if (
			this.#reorder !== undefined &&
			event.altKey &&
			!event.ctrlKey &&
			!event.metaKey &&
			!event.shiftKey
		) {
			this.#shortcut(event, node)
			return
		}
		if (!this.#available(node)) return
		if (event.altKey || event.ctrlKey || event.metaKey || (event.shiftKey && event.key !== '*'))
			return
		const visible = this.#visible()
		if (
			!['ArrowDown', 'ArrowUp', 'Home', 'End', 'ArrowRight', 'ArrowLeft', '*', 'Enter'].includes(
				event.key,
			)
		) {
			if (event.key.length !== 1) return
			if (event.key === ' ') {
				const box = this.#box(node)
				if (box === undefined) return
				event.preventDefault()
				this.#prefix = ''
				if (!event.repeat) box.click()
				return
			}
			this.#type(event.key, node)
			event.preventDefault()
			return
		}
		const next = this.#navigate(event.key, node, visible)
		this.#prefix = ''
		event.preventDefault()
		if (next) this.activate(next)
	}

	#navigate(
		key: string,
		node: HTMLElement,
		visible: readonly HTMLElement[],
	): HTMLElement | undefined {
		const index = visible.indexOf(node)
		const entry = this.#entries.find((candidate) => candidate.node === node)
		switch (this.#mirror(key)) {
			case 'ArrowDown':
				return visible[index + 1]
			case 'ArrowUp':
				return visible[index - 1]
			case 'Home':
				return visible[0]
			case 'End':
				return visible.at(-1)
			case 'ArrowRight':
				if (node.getAttribute('aria-expanded') === 'true')
					return this.#entries.find(
						(candidate) => candidate.parent === node && visible.includes(candidate.node),
					)?.node
				this.expand(node)
				break
			case 'ArrowLeft':
				if (node.getAttribute('aria-expanded') === 'true' || this.#requests.has(node))
					this.collapse(node)
				else return entry?.parent
				break
			case '*':
				this.#spread(entry?.parent)
				break
			case 'Enter':
				if (node.getAttribute('aria-disabled') !== 'true') node.click()
				break
		}
		return undefined
	}

	// The inline arrows follow the text direction, so the key that points into a branch opens or
	// indents it; the answer names the key as it reads left to right.
	#mirror(key: string): string {
		if (key !== 'ArrowLeft' && key !== 'ArrowRight') return key
		const rtl = getComputedStyle(this.#element).direction === 'rtl'
		return (key === 'ArrowRight') === rtl ? 'ArrowLeft' : 'ArrowRight'
	}

	// Opens every closed branch under a parent in one projection, then asks for the unloaded ones.
	#spread(parent: HTMLElement | undefined): void {
		const branches = this.#entries
			.filter((entry) => entry.parent === parent && this.#expandable(entry.node))
			.map(({ node }) => node)
		const lazy = branches.filter((node) => node.hasAttribute(ATTRIBUTE_NAMES.veneer.tree.lazy))
		const loaded = branches.filter((node) => !lazy.includes(node))
		for (const node of loaded) this.#open(node)
		if (loaded.length > 0) this.refresh()
		for (const node of lazy) this.expand(node)
	}

	#type(key: string, node: HTMLElement): void {
		const time = performance.now()
		const letter = computeFold(key).text
		this.#prefix = time - this.#typed > VENEER_TREE_PREFIX_DURATION ? letter : this.#prefix + letter
		this.#typed = time
		const repeated = [...this.#prefix].every((character) => character === letter)
		const prefix = repeated ? letter : this.#prefix
		const visible = this.#visible()
		const start = visible.indexOf(node) + (repeated ? 1 : 0)
		const ordered = [...visible.slice(start), ...visible.slice(0, start)]
		const match = ordered.find((candidate) =>
			computeFold(
				(candidate.getAttribute('aria-label') ?? candidate.textContent).trim(),
			).text.startsWith(prefix),
		)
		if (match) this.activate(match)
	}

	#click(event: MouseEvent): void {
		const target = event.target
		const node = isRealmElement(target) ? target.closest('[role="treeitem"]') : undefined
		// A tree command inside a row moves that row's branch from its click, which it prevents so
		// the row neither toggles nor follows its link and the platform delivers no second command.
		const command = isRealmElement(target) ? target.closest('button[command][commandfor]') : null
		const step =
			this.#reorder !== undefined &&
			this.#element.id !== '' &&
			isHTMLElement(node) &&
			node.parentElement === this.#element &&
			isHTMLElement(command) &&
			node.contains(command) &&
			command.getAttribute('commandfor') === this.#element.id
				? VeneerTree.#commands.get(command.getAttribute('command') ?? '')
				: undefined
		if (step !== undefined && isHTMLElement(node) && isHTMLElement(command)) {
			event.preventDefault()
			if (!matchesDisabledElement(command, true)) this.#commit(node, step, 'command', command)
			return
		}
		// A drag grip inside a reorder-mode row neither toggles the row nor follows its link.
		const grip = isRealmElement(target) ? target.closest('[draggable="true"]') : null
		if (
			this.#reorder !== undefined &&
			isHTMLElement(node) &&
			node.parentElement === this.#element &&
			grip !== null &&
			grip !== node &&
			node.contains(grip)
		) {
			event.preventDefault()
			return
		}
		// A press on a row's checkbox, or on the label that presses it, neither toggles the branch nor
		// stands where the row refuses it.
		const box = isHTMLElement(node) ? this.#box(node) : undefined
		const label = isRealmElement(target) ? target.closest('label') : null
		if (
			isHTMLElement(node) &&
			node.parentElement === this.#element &&
			box !== undefined &&
			(target === box || label?.control === box)
		) {
			if (!this.#available(node) || node.getAttribute('aria-disabled') === 'true')
				event.preventDefault()
			else this.activate(node)
			return
		}
		if (!isHTMLElement(node) || !this.#available(node)) return
		if (node.getAttribute('aria-disabled') === 'true') {
			event.preventDefault()
			return
		}
		this.activate(node)
		if (node.hasAttribute('aria-expanded')) {
			if (node.getAttribute('aria-expanded') === 'true' || this.#requests.has(node))
				this.collapse(node)
			else this.expand(node)
		}
	}

	// Alt with the vertical arrows exchanges siblings; Alt with the logical forward arrow indents and
	// with the logical back arrow outdents. Every structural chord is claimed, so a refusal never
	// reaches the browser's history keys.
	#shortcut(event: KeyboardEvent, node: HTMLElement): void {
		const command = VeneerTree.#chords.get(this.#mirror(event.key))
		if (command === undefined) return
		event.preventDefault()
		this.#commit(node, command, 'keyboard', undefined)
	}

	// The platform delivers a `button[command][commandfor]` activation to the host it names. A
	// command outside every row moves the active branch; a row's own command moves from its click.
	#invoke(event: Event): void {
		const command = 'command' in event && isString(event.command) ? event.command : ''
		const step = VeneerTree.#commands.get(command)
		if (step === undefined || this.#reorder === undefined) return
		const source = 'source' in event && isHTMLElement(event.source) ? event.source : undefined
		if (source !== undefined && matchesDisabledElement(source, true)) return
		if (source?.closest('[role="treeitem"]')?.parentElement === this.#element) return
		if (this.#active) this.#commit(this.#active, step, 'command', source)
	}

	// Reads the preorder the resolver takes, with each row's disabled, container, lazy, and
	// ownership facts; an invalid hierarchy reads as absent.
	#rows(): readonly VeneerTreeRow[] | undefined {
		const entries = attempt(() => readTreeEntries(this.#element))
		if (!entries.success) return undefined
		return entries.value.map(({ node, level }) => ({
			node,
			level,
			disabled: node.getAttribute('aria-disabled') === 'true',
			container: node.hasAttribute(ATTRIBUTE_NAMES.veneer.tree.container),
			unloaded: node.hasAttribute(ATTRIBUTE_NAMES.veneer.tree.lazy) || this.#requests.has(node),
			created: this.#children.includes(node),
		}))
	}

	#movable(): boolean {
		return (
			!this.destroyed &&
			this.#captured === undefined &&
			this.#element.getAttribute('aria-disabled') !== 'true'
		)
	}

	// The side-effect-free half `admits` and every reorder input share: the resolver, the cap, and `refuse`.
	#resolve(
		node: HTMLElement,
		target: VeneerTreePlacement | VeneerTreeCommand,
	):
		| {
				readonly rows: readonly VeneerTreeRow[]
				readonly resolution: VeneerTreeMoveResult
				readonly detail: VeneerTreeMove
		  }
		| undefined {
		const reorder = this.#reorder
		if (reorder === undefined || !this.#movable()) return undefined
		const rows = this.#rows()
		if (rows === undefined) return undefined
		const result = computeTreeMove(rows, node, target, reorder.depth)
		if (!result.success) return undefined
		const resolution = result.value
		const detail: VeneerTreeMove = Object.freeze({
			node,
			members: resolution.members,
			source: resolution.source,
			target: resolution.target,
			level: resolution.rows[resolution.to]?.level ?? 1,
			position: resolution.position,
			total: resolution.total,
		})
		if (reorder.refuse?.(detail) === true) return undefined
		return { rows, resolution, detail }
	}

	// One structural transaction: propose, recheck the snapshot, move the block, verify, keep the
	// committed levels as document state, then make the one focus decision and announce.
	#commit(
		node: HTMLElement,
		target: VeneerTreePlacement | VeneerTreeCommand,
		input: 'keyboard' | 'command' | 'method',
		source: HTMLElement | undefined,
	): boolean {
		const proposal = this.#resolve(node, target)
		if (proposal === undefined) return false
		const { rows, resolution, detail } = proposal
		const event = emitVeneerEvent(this.#element, VENEER_TREE_EVENTS.move, detail, true)
		if (event.defaultPrevented || !this.#movable()) return false
		// A listener that changed the rows leaves the proposal stale.
		const current = this.#rows()
		if (
			current === undefined ||
			current.length !== rows.length ||
			current.some((row, at) => row.node !== rows[at]?.node || row.level !== rows[at]?.level)
		)
			return false
		const document = this.#element.ownerDocument
		const prior = document.activeElement
		const { members, to } = resolution
		const levels = members.map((member) => member.getAttribute('aria-level'))
		const anchor = members.at(-1)?.nextSibling ?? null
		const moved = resolution.rows.slice(to, to + members.length)
		const applied = attempt(() => {
			this.#place(
				members,
				resolution.rows[to + members.length]?.node ??
					resolution.rows[to - 1]?.node.nextSibling ??
					null,
			)
			for (const row of moved) this.#set(row.node, 'aria-level', String(row.level))
		})
		const after = attempt(() => readTreeEntries(this.#element))
		const verified =
			applied.success &&
			after.success &&
			after.value.length === resolution.rows.length &&
			after.value.every(
				(entry, at) =>
					entry.node === resolution.rows[at]?.node && entry.level === resolution.rows[at]?.level,
			)
		if (!verified) {
			// Recovery restores the captured order and levels only while the rows outside the branch
			// still stand as captured and the branch is still Tree's to move.
			const outside = rows.filter((row) => !members.includes(row.node)).map((row) => row.node)
			const others = Array.from(this.#element.children).filter(
				(child) => !members.some((member) => member === child),
			)
			if (
				members.every((member) => member.parentElement === this.#element) &&
				outside.every((row) => others.includes(row)) &&
				(anchor === null || anchor.parentNode === this.#element)
			)
				attempt(() => {
					this.#place(members, anchor)
					for (const [at, member] of members.entries())
						this.#set(member, 'aria-level', levels[at] ?? null)
				})
			this.#observer?.takeRecords()
			attempt(() => this.refresh())
			return false
		}
		// Committed levels are document state: rebasing the journal past them keeps teardown from
		// pairing the committed order with the levels the move replaced.
		for (const member of members)
			this.#projections.set(
				member,
				(this.#projections.get(member) ?? []).filter(({ name }) => name !== 'aria-level'),
			)
		// The moved branch stays shown under every ancestor it now has.
		for (const ancestor of this.#lineage(after.value).get(node) ?? [])
			this.#set(ancestor, 'aria-expanded', 'true')
		// The reconciliation below adopts the move, so the observer reports no change Tree did not make.
		this.#observer?.takeRecords()
		this.#reconcile(false, false)
		this.#mark(node)
		// One focus decision for every input: the move gives back focus it displaced from inside the
		// tree or from the command's button, and never takes back focus that left the tree.
		if (
			isHTMLElement(prior) &&
			prior.isConnected &&
			document.activeElement !== prior &&
			(prior === source || this.#element.contains(prior))
		)
			prior.focus({ preventScroll: input !== 'keyboard' })
		const parent = resolution.target.parent
		// The sentence is written first, so a move a `change` listener nests names the final rows.
		this.#announce(
			this.#describe({
				label: this.#label(node),
				parent: parent === undefined ? '' : this.#label(parent),
				position: resolution.position,
				total: resolution.total,
				descendants: members.length - 1,
			}),
		)
		emitVeneerEvent(this.#element, VENEER_TREE_EVENTS.change, detail, false)
		return true
	}

	// Inserts the members in order before the reference, chaining from the last member so a
	// reference inside the block still yields the block's order; state-preserving where supported.
	#place(members: readonly HTMLElement[], reference: Node | null): void {
		members.toReversed().reduce<Node | null>((next, member) => {
			placeNode(this.#element, member, next)
			return member
		}, reference)
	}

	#label(node: HTMLElement): string {
		return (node.getAttribute('aria-label') ?? node.textContent).replace(/\s+/gu, ' ').trim()
	}

	// Clears the output, then writes a sentence on a later task so a repeated sentence is announced again.
	#announce(sentence?: string): void {
		const output = this.#output
		if (output === undefined) return
		window.clearTimeout(this.#announcement)
		this.#announcement = undefined
		output.value = ''
		if (sentence !== undefined) this.#speak(output, sentence)
	}

	// The output stands beside the host, which the application can mount or move at any time, for a
	// task before its sentence fills it. A host that left the page has no place to give.
	#speak(output: HTMLOutputElement, sentence: string): void {
		const place = this.#element.parentNode
		if (output.parentNode !== place) this.#element.after(output)
		this.#announcement = window.setTimeout(() => {
			this.#announcement = undefined
			if (this.destroyed) return
			if (this.#element.parentNode !== place) this.#speak(output, sentence)
			else output.value = sentence
		}, 0)
	}

	#request(node: HTMLElement): boolean {
		const controller = new AbortController()
		this.#requests.set(node, controller)
		this.#set(node, 'aria-busy', 'true')
		const response = new AbortController()
		const request: VeneerTreeRequest = Object.freeze({
			node,
			signal: controller.signal,
			respond: (children: readonly HTMLElement[] | Promise<readonly HTMLElement[]>) => {
				if (response.signal.aborted) return
				response.abort()
				void this.#load(node, controller, children)
			},
		})
		const event = emitVeneerEvent(this.#element, VENEER_TREE_EVENTS.request, request, true)
		const supplied = response.signal.aborted
		response.abort()
		if (event.defaultPrevented || !supplied || this.destroyed || !this.#available(node)) {
			this.#abort(node)
			return false
		}
		return true
	}

	async #load(
		node: HTMLElement,
		controller: AbortController,
		reply: readonly HTMLElement[] | Promise<readonly HTMLElement[]>,
	): Promise<void> {
		try {
			const children = await reply
			if (controller.signal.aborted || this.destroyed || !this.#available(node)) return
			if (
				new Set(children).size !== children.length ||
				children.some(
					(child) =>
						!isHTMLElement(child) ||
						child.parentNode !== null ||
						child.ownerDocument !== node.ownerDocument ||
						child.getAttribute('role') !== 'treeitem' ||
						child.querySelector('[role="treeitem"]') !== null,
				)
			)
				throw new VeneerError(
					'Lazy children must be unique detached tree rows from the same document',
					{
						code: 'TREE_CHILDREN',
					},
				)
			const level = this.#entries.find((entry) => entry.node === node)?.level
			if (level === undefined) return
			for (const child of children) this.#set(child, 'aria-level', String(level + 1))
			this.#children = [...this.#children, ...children]
			if (this.#observer?.takeRecords().length) this.#announce()
			// The check on an unloaded branch covers the rows it loads, and a refresh before they take it reads the branch from them.
			const box = this.#box(node)
			const covers = box?.checked === true
			node.after(...children)
			// The reconciliation below adopts these rows, so the observer projects them no second time.
			this.#observer?.takeRecords()
			// A form binding paints the rows in the microtask that the insertion queued, so a disabled row holds its saved state before the form reads its name.
			if (covers) await Promise.resolve()
			if (controller.signal.aborted || this.destroyed) {
				for (const child of children) if (child.parentElement === this.#element) child.remove()
				this.#children = this.#children.filter((child) => !children.includes(child))
				for (const child of children) this.#restore(child)
				if (covers) {
					box.checked = true
					box.indeterminate = false
				}
				this.refresh()
				return
			}
			this.#set(node, ATTRIBUTE_NAMES.veneer.tree.lazy, null)
			this.#set(node, 'aria-expanded', children.length ? 'true' : null)
			// The load answers the reader's own expansion, so it stands in the captured state.
			if (children.length) this.#captured?.set(node, true)
			else this.#captured?.delete(node)
			this.#requests.delete(node)
			this.#set(node, 'aria-busy', null)
			if (covers) {
				const boxes = this.#boxes(children)
				for (const entry of boxes) entry.checked = true
				this.#tell(boxes)
			}
			this.refresh()
			if (!this.destroyed)
				emitVeneerEvent(
					this.#element,
					VENEER_TREE_EVENTS.load,
					{ node, children: Object.freeze([...children]) },
					false,
				)
		} catch (error) {
			if (!controller.signal.aborted && !this.destroyed) {
				this.#requests.delete(node)
				this.#set(node, 'aria-busy', null)
				emitVeneerEvent(this.#element, VENEER_TREE_EVENTS.error, { node, error }, false)
			}
		} finally {
			if (this.#requests.get(node) === controller) this.#abort(node)
		}
	}

	#abort(node: HTMLElement): void {
		const controller = this.#requests.get(node)
		this.#requests.delete(node)
		this.#set(node, 'aria-busy', null)
		controller?.abort()
	}
}

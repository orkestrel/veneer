import type { ComponentContext } from './types.js'
import type {
	VeneerDragEventMap,
	VeneerDragInterface,
	VeneerDragOptions,
	VeneerDragSlotInput,
	VeneerDragSlotResult,
	VeneerDragCommitHandler,
	VeneerDragSelectionHandler,
	VeneerDragRefuseHandler,
	VeneerDragSession,
	VeneerDragOutcome,
	VeneerDragDescribeHandler,
	VeneerDragLayout,
	VeneerTreeInterface,
	VeneerTreePlacement,
} from './types.js'
import {
	attempt,
	isInstance,
	optionalOption,
	resolveOptions,
	pickDefined,
	defaultOption,
	isBoolean,
	literalOf,
} from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError } from '@src/core'
import {
	bindEventMap,
	emitVeneerEvent,
	describeDragMove,
	executeCleanup,
	buildVeneerError,
} from './helpers.js'
import { buildStatusOutput } from './helpers.js'
import { VENEER_DRAG_DEFAULTS, VENEER_DRAG_EVENTS, VENEER_DRAG_SLOP } from './constants.js'
import {
	computeDragScroll,
	computeDragSlot,
	readDragKeys,
	matchesDisabledElement,
	placeNode,
} from './helpers.js'
import { computeDragGridSlot, computeDragStep, readDragMarkup } from './helpers.js'
import {
	computeTreeBranchEnd,
	computeTreeSlot,
	matchesVisibleElement,
	readTreeEntries,
} from './helpers.js'
import {
	isHTMLButtonElement,
	isHTMLElement,
	isRealmDOMException,
	isRealmDragEvent,
	isRealmElement,
	isRealmKeyboardEvent,
	isRealmMouseEvent,
	isRealmNode,
	isRealmPointerEvent,
	isComponentHooks,
	isComponentHandler,
} from './validators.js'

/** Owns a list's native drag session, cancelable moves, and position announcement. */
export class VeneerDrag implements VeneerDragInterface {
	// One reading per document, so a row that crosses hosts keeps the state its buttons were authored with.
	static #authored = new WeakMap<Document, WeakMap<HTMLButtonElement, boolean>>()
	static #commands: readonly string[] = Object.freeze([
		'--previous',
		'--next',
		'--first',
		'--last',
		'--backward',
		'--forward',
	])
	#element: HTMLElement
	#context: ComponentContext<VeneerDragInterface>
	// Finds the live Tree on a host; a structural host's Tree owns its branch moves.
	#trees: ComponentContext<VeneerTreeInterface>
	#commit: VeneerDragCommitHandler | undefined
	#selection: VeneerDragSelectionHandler | undefined
	#refuse: VeneerDragRefuseHandler | undefined
	// The host's own drag classes, held while refused members are over it.
	#paint: readonly string[] | undefined
	#session: VeneerDragSession | undefined
	// The members of the session that had a rectangle before its `start` event.
	#shown: ReadonlySet<Element> = new Set()
	#destination:
		| {
				readonly controller: VeneerDrag
				readonly children: readonly Element[]
				readonly keys: readonly string[] | undefined
				readonly source: readonly Element[]
				readonly target: readonly Element[]
				readonly sourceKeys: readonly string[] | undefined
				readonly targetKeys: readonly string[] | undefined
				readonly to: number
				// The host's Tree settled a structural move: it made the focus decision and announced it.
				readonly structural: boolean
		  }
		| undefined
	// A move holds both of its controllers in `active`, an end asked meanwhile waits in `deferred`,
	// and `final` releases the session and reports its end.
	#phase: 'idle' | 'active' | 'deferred' | 'final' = 'idle'
	#revision = 0
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#output: HTMLOutputElement
	#observer: MutationObserver | undefined
	// Watches the document while a session lasts, because a list can leave the page with its rows.
	#departure: MutationObserver | undefined
	#announced: readonly Element[] | undefined
	#indicator: Element | undefined
	#hover: VeneerDrag | undefined
	#visitor: VeneerDrag | undefined
	// The host whose line shows why it refused this host's members.
	#refuser: VeneerDrag | undefined
	#reason: string | undefined
	#pressed: Element | undefined
	#touch: { readonly press: PointerEvent; readonly lifetime: AbortController } | undefined
	#locked = false
	#describe: VeneerDragDescribeHandler
	#announcement: number | undefined
	#peers: readonly VeneerDrag[] = []
	#availability: boolean
	#layout: VeneerDragLayout
	#connection: MutationObserver | undefined
	#connected: boolean

	/**
	 * Registers a list and places its owned polite position output after it, or after the table of a `thead`, `tbody`, or `tfoot` host.
	 * @param element - List whose direct children are sortable items.
	 * @param context - Registry ownership for this component kind.
	 * @param trees - Tree lookup from the originating registry, read for a host whose Tree reorders its branches.
	 * @param options - Move sentences, selection, refusal, model ownership, button availability, layout, and initial hooks.
	 * @throws Thrown when the resolved layout is `grid` on a host whose live Tree reorders its branches: VeneerError with code TREE_LAYOUT.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerDragInterface>,
		trees: ComponentContext<VeneerTreeInterface>,
		options: VeneerDragOptions = {},
	) {
		const resolved = resolveOptions(
			{ ...readDragMarkup(element), ...pickDefined(options) },
			{
				describe: defaultOption(isComponentHandler<VeneerDragDescribeHandler>, describeDragMove),
				selection: optionalOption(isComponentHandler<VeneerDragSelectionHandler>),
				refuse: optionalOption(isComponentHandler<VeneerDragRefuseHandler>),
				commit: optionalOption(isComponentHandler<VeneerDragCommitHandler>),
				limited: defaultOption(isBoolean, VENEER_DRAG_DEFAULTS.limited),
				layout: defaultOption(literalOf('linear', 'grid'), VENEER_DRAG_DEFAULTS.layout),
				on: optionalOption(isComponentHooks<VeneerDragEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerDrag', 'DRAG_OPTIONS') },
		)
		this.#element = element
		this.#context = context
		this.#trees = trees
		this.#commit = resolved.commit
		this.#selection = resolved.selection
		this.#refuse = resolved.refuse
		this.#describe = resolved.describe
		this.#availability = resolved.limited
		this.#layout = resolved.layout
		this.#connected = element.isConnected
		if (this.#layout === 'grid' && this.#tree())
			throw new VeneerError('A tree that reorders its branches refuses a grid layout on its host', {
				code: 'TREE_LAYOUT',
			})
		this.#output = buildStatusOutput(element.ownerDocument, this.#describe())
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_DRAG_EVENTS, resolved.on, (fault) =>
				buildVeneerError(fault, 'VeneerDrag', 'DRAG_OPTIONS'),
			)
			this.#seat()
			const realm = element.ownerDocument.defaultView ?? window
			this.#observer = new realm.MutationObserver(() => this.#expire())
			this.#observer.observe(element, { childList: true })
			this.#departure = new realm.MutationObserver(() => this.#expire())
			if (this.#availability) {
				this.#connection = new realm.MutationObserver(() => this.#connect())
				this.#connection.observe(element.ownerDocument, { childList: true, subtree: true })
				this.#join()
			}
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the sortable-list host. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Reports the slot geometry the controller resolved at construction. */
	get layout(): VeneerDragLayout {
		return this.#layout
	}

	/**
	 * Routes native input for a direct child or drag target input for the host.
	 * @param event - Pointer, drag, keyboard, or click input from a command button.
	 * @param item - Direct child or host the router matched.
	 */
	receive(event: Event, item: HTMLElement): void {
		if (
			this.destroyed ||
			this.#phase !== 'idle' ||
			this.#locked ||
			(item !== this.#element && item.parentElement !== this.#element)
		)
			return
		this.#locked = true
		try {
			if (
				item === this.#element &&
				(!isRealmDragEvent(event) ||
					!['dragenter', 'dragover', 'dragleave', 'drop'].includes(event.type))
			)
				return
			if (['pointerdown', 'keydown', 'dragstart'].includes(event.type)) {
				this.#hide()
				if (this.#refuser) this.#refuser.#hide()
				this.#refuser = undefined
			}
			if (isRealmPointerEvent(event) && event.type === 'pointerdown') {
				this.#pressed = isRealmElement(event.target) ? event.target : undefined
				if (event.pointerType === 'touch' || event.pointerType === 'pen') this.#arm(event, item)
			} else if (isRealmMouseEvent(event) && event.type === 'click') {
				this.#command(event, item)
			} else if (isRealmKeyboardEvent(event)) {
				this.#keyboard(event, item)
			} else if (isRealmDragEvent(event)) {
				if (event.type === 'dragstart') this.#start(event, item)
				else if (event.type === 'dragend') this.abort(true)
				else this.#target(event)
			}
		} finally {
			this.#locked = false
		}
	}

	/**
	 * Ends an outstanding drag without requesting another member move.
	 * @param native - If `true`, leaves a touch or pen session active, including the over state and insertion edge that another host's touch or pen session holds on this host; if `false`, ends either session and clears that state. Default: `false`.
	 */
	abort(native = false): void {
		if (native && (this.#touch || (this.#visitor && !this.#session))) return
		this.#revision++
		this.#pressed = undefined
		this.#finish(false)
	}

	/** Recomputes each served command button's availability from the current population, selection, and target refusal. */
	refresh(): void {
		if (!this.#availability || this.destroyed) return
		// The host's Tree serves the commands of a structural host, so their authored state returns.
		if (this.#tree()) {
			this.#revert()
			return
		}
		const document = this.#element.ownerDocument
		const record = VeneerDrag.#authored.get(document) ?? new WeakMap<HTMLButtonElement, boolean>()
		VeneerDrag.#authored.set(document, record)
		for (const row of this.#children()) {
			if (!isHTMLElement(row)) continue
			const session = this.#resolve(row)
			for (const button of this.#served(row)) {
				// The selection handler can end the controller; its teardown restored every button already.
				if (this.destroyed) return
				const authored = record.get(button) ?? button.disabled
				record.set(button, authored)
				const proposal =
					authored || !session
						? undefined
						: this.#propose(session, button.getAttribute('command') ?? '', false)
				const held = authored || !session || !proposal || this.#declined(session, proposal.host)
				// The refusal handler can end the controller; its teardown restored every button already.
				if (this.destroyed) return
				// A disabled button cannot keep focus, so the row's grip takes it before the write.
				if (held && !button.disabled && document.activeElement === button)
					(row.querySelector<HTMLElement>('[draggable="true"]') ?? row).focus({
						preventScroll: true,
					})
				// A focus listener can end the controller too, and no write follows its teardown.
				if (this.destroyed) return
				if (button.disabled !== held) button.disabled = held
			}
		}
	}

	/** Releases hooks, the live output, drag state, and transitive owned peers in leaf-first reverse discovery order, then releases its registry ownership last. */
	destroy(): void {
		if (this.destroyed) return
		const peers: VeneerDrag[] = [this]
		const discovered = new Set<VeneerDrag>()
		for (const peer of peers) {
			if (peer.destroyed || discovered.has(peer)) continue
			discovered.add(peer)
			for (const child of peer.#peers) peers.push(child)
		}
		// A plain context owns no peer, so the controller that constructed one ends it; a scope that
		// owns the same peer may already have.
		executeCleanup([
			() => this.#lifetime.abort(),
			() => this.#observer?.disconnect(),
			() => this.#connection?.disconnect(),
			() => window.clearTimeout(this.#announcement),
			() => this.abort(),
			() => this.#revert(),
			() => this.#output.remove(),
			() => this.#unbind?.(),
			...[...discovered]
				.toReversed()
				.filter((peer) => peer !== this)
				.map((peer) => () => {
					if (!peer.destroyed) peer.destroy()
				}),
			() => this.#context.release(this),
		])
	}

	#children(): readonly Element[] {
		return Array.from(this.#element.children)
	}

	// A table admits no output between its sections, so the output of a section follows the table. The
	// answer tells whether the output changed its place, which a host outside every parent has not.
	#seat(): boolean {
		const section = this.#element.matches('thead, tbody, tfoot')
		const place = (section && this.#element.closest('table')) || this.#element
		if (place.parentNode === null || this.#output.previousElementSibling === place) return false
		place.after(this.#output)
		return true
	}

	// The output empties before a later task fills it, so an equal sentence is announced again.
	#say(sentence: string, refused = false): void {
		this.#empty()
		this.#announced = this.#children()
		this.#fill(sentence, refused)
	}

	// The application can move the host before the sentence is due, and an output stands in its
	// place for a task before its words reach a screen reader.
	#fill(sentence: string, refused: boolean): void {
		this.#announcement = window.setTimeout(() => {
			this.#announcement = undefined
			if (this.destroyed || !this.#announced || !this.#matches(this.#announced)) return
			if (this.#seat()) {
				this.#fill(sentence, refused)
				return
			}
			this.#output.value = sentence
			// The page shows a move itself, so only the words of a refusal are drawn.
			if (refused && sentence !== '')
				this.#output.classList.remove(CLASS_NAMES.bootstrap.components.visually.hidden.base)
		}, 0)
	}

	#empty(): void {
		window.clearTimeout(this.#announcement)
		this.#output.value = ''
		this.#hide()
	}

	#hide(): void {
		this.#output.classList.add(CLASS_NAMES.bootstrap.components.visually.hidden.base)
	}

	// A held row that the page took out, alone or with its list, hears no drop, and its `dragend`
	// reaches no document, so the session ends here. A sentence counts the children the engine left
	// behind; a later change to them it did not make leaves the sentence naming a position the list no
	// longer holds.
	#expire(): void {
		if (this.destroyed || this.#phase !== 'idle') return
		const anchor = this.#session?.anchor
		if (anchor && (!anchor.isConnected || anchor.parentElement !== this.#element)) this.abort()
		const announced = this.#announced
		if (this.destroyed || announced === undefined || this.#matches(announced)) return
		this.#announced = undefined
		this.#empty()
	}

	// A nested host serves the buttons of its own rows.
	#served(row: Element): readonly HTMLButtonElement[] {
		return Array.from(row.querySelectorAll('button[command][commandfor]')).filter(
			(button): button is HTMLButtonElement =>
				isHTMLButtonElement(button) &&
				button.closest(`[${ATTRIBUTE_NAMES.veneer.drag.host}]`) === this.#element &&
				VeneerDrag.#commands.includes(button.getAttribute('command') ?? ''),
		)
	}

	// Teardown hands each button of the rows the host holds now back to its authored state, wherever
	// the host that wrote it sits.
	#revert(): void {
		const record = VeneerDrag.#authored.get(this.#element.ownerDocument)
		if (!record) return
		for (const row of this.#children()) {
			for (const button of this.#served(row)) {
				const authored = record.get(button)
				if (authored === undefined) continue
				record.delete(button)
				if (button.disabled !== authored) button.disabled = authored
			}
		}
	}

	#connect(): void {
		const connected = this.#element.isConnected
		if (connected === this.#connected) return
		this.#connected = connected
		if (connected) this.#join()
	}

	// A host that joins its group, at construction or when it mounts, changes the crossings its peers
	// serve, so it and each peer recompute.
	#join(): void {
		this.refresh()
		for (const host of this.#hosts())
			if (host !== this.#element) this.#context.component(host)?.refresh()
	}

	#resolve(anchor: HTMLElement): VeneerDragSession | undefined {
		const children = Object.freeze(this.#children())
		// A structural host grabs the anchor's whole branch, and its Tree owns the order alone.
		const structural = this.#tree() !== undefined
		const resolved = attempt(() =>
			structural ? this.#branch(anchor) : (this.#selection?.(this.#element) ?? []),
		)
		if (!resolved.success) return undefined
		const selected = resolved.value
		if (
			(structural && (this.#commit || !selected.includes(anchor))) ||
			anchor.parentElement !== this.#element ||
			anchor.getAttribute('aria-disabled') === 'true' ||
			new Set(selected).size !== selected.length ||
			selected.some(
				(member) =>
					!isHTMLElement(member) ||
					member.parentElement !== this.#element ||
					member.getAttribute('aria-disabled') === 'true' ||
					matchesDisabledElement(member),
			)
		)
			return undefined
		const members = children.filter(
			(child): child is HTMLElement =>
				isHTMLElement(child) &&
				(selected.includes(anchor) ? selected.includes(child) : child === anchor),
		)
		const keys = this.#commit ? readDragKeys(this.#element) : undefined
		if (this.#commit && !keys) return undefined
		return Object.freeze({
			anchor,
			members: Object.freeze(members),
			from: Object.freeze(members.map((member) => children.indexOf(member))),
			children,
			keys: keys ? Object.freeze([...keys]) : undefined,
			focus: this.#element.ownerDocument.activeElement ?? undefined,
		})
	}

	// The structural policy is a live Tree on this host in reorder mode, which marks its host while it
	// lasts; each use looks it up, so either engine may be constructed first.
	#tree(): VeneerTreeInterface | undefined {
		return this.#element.hasAttribute(ATTRIBUTE_NAMES.veneer.tree.reorder)
			? this.#trees.component(this.#element)
			: undefined
	}

	// The anchor's branch is the anchor and every following row with a greater level; a host whose
	// children are not exactly its valid tree rows has none.
	#branch(anchor: HTMLElement): readonly HTMLElement[] {
		const rows = readTreeEntries(this.#element)
		const index = rows.findIndex((row) => row.node === anchor)
		if (index === -1 || rows.length !== this.#element.children.length) return []
		return rows.slice(index, computeTreeBranchEnd(rows, index)).map((row) => row.node)
	}

	// The structural slot: the drop the pointer names among the shown rows outside the branch, kept
	// only when the Tree would accept it, with the row that takes the cue.
	#place(
		tree: VeneerTreeInterface,
		session: VeneerDragSession,
		point: { readonly x: number; readonly y: number },
	):
		| (VeneerDragSlotResult & {
				readonly placement: VeneerTreePlacement
				readonly cue: Element | undefined
		  })
		| undefined {
		const entries = attempt(() => readTreeEntries(this.#element))
		if (!entries.success) return undefined
		const rows = entries.value
		const slot = computeTreeSlot({
			rows: rows.map(({ node, level }, at) => ({
				level,
				branch:
					(rows[at + 1]?.level ?? 0) > level ||
					node.hasAttribute(ATTRIBUTE_NAMES.veneer.tree.container) ||
					node.hasAttribute(ATTRIBUTE_NAMES.veneer.tree.lazy),
				box: node.hidden || !matchesVisibleElement(node) ? undefined : node.getBoundingClientRect(),
			})),
			source: rows.findIndex((row) => row.node === session.anchor),
			point,
		})
		if (!slot) return undefined
		const placement = Object.freeze({
			parent: slot.parent === undefined ? undefined : rows[slot.parent]?.node,
			before: slot.before === undefined ? undefined : rows[slot.before]?.node,
		})
		return tree.admits(session.anchor, placement)
			? { index: slot.index, edge: slot.edge, placement, cue: rows[slot.cue]?.node }
			: undefined
	}

	#fresh(session: VeneerDragSession): boolean {
		const children = this.#children()
		const keys = session.keys ? readDragKeys(this.#element) : undefined
		return (
			children.length === session.children.length &&
			children.every((child, index) => child === session.children[index]) &&
			(!session.keys ||
				(!!keys &&
					keys.length === session.keys.length &&
					keys.every((key, index) => key === session.keys?.[index])))
		)
	}

	#admit(session: VeneerDragSession): boolean {
		// The selection handler, or the wording of a peer the step constructs, can end the controller.
		if (this.destroyed) return false
		const revision = this.#revision
		const shown = new Set(session.members.filter((member) => this.#shows(member)))
		if (
			emitVeneerEvent(
				this.#element,
				VENEER_DRAG_EVENTS.start,
				{ anchor: session.anchor, members: session.members },
				true,
			).defaultPrevented ||
			this.destroyed ||
			revision !== this.#revision ||
			!this.#fresh(session)
		)
			return false
		this.#session = session
		this.#shown = shown
		this.#reason = undefined
		this.#departure?.observe(this.#element.ownerDocument, { childList: true, subtree: true })
		for (const member of session.members) {
			if (this.#session !== session || this.destroyed) return false
			member.setAttribute(ATTRIBUTE_NAMES.veneer.drag.grabbed, '')
		}
		if (this.#session !== session || this.destroyed) return false
		return true
	}

	// Document order is the group order that the crossing keys and the transfer commands walk.
	#hosts(): readonly HTMLElement[] {
		const group = this.#element.getAttribute(ATTRIBUTE_NAMES.veneer.drag.host)
		if (!group) return []
		return Array.from(
			this.#element.ownerDocument.querySelectorAll(`[${ATTRIBUTE_NAMES.veneer.drag.host}]`),
		).filter(
			(host): host is HTMLElement =>
				isHTMLElement(host) && host.getAttribute(ATTRIBUTE_NAMES.veneer.drag.host) === group,
		)
	}

	#group(): readonly VeneerDrag[] {
		return this.#hosts().flatMap((host) => {
			const controller = this.#peer(host)
			return controller ? [controller] : []
		})
	}

	#peer(host: HTMLElement): VeneerDrag | undefined {
		if (!this.#context.admits(host)) return undefined
		const peer = this.#context.component(host) ?? (this.#commit ? undefined : this.#construct(host))
		return this.#compatible(peer) ? peer : undefined
	}

	#compatible(peer: unknown): peer is VeneerDrag {
		return (
			isInstance(peer, VeneerDrag) &&
			peer.#commit === this.#commit &&
			peer.#context.admits(this.#element)
		)
	}

	// Predicts `#peer` without constructing: a host with no controller joins when this controller
	// would construct one for it.
	#joins(host: HTMLElement): boolean {
		if (!this.#context.admits(host)) return false
		const peer = this.#context.component(host)
		return peer
			? this.#compatible(peer)
			: !this.#commit && !this.destroyed && this.#context.admits(this.#element)
	}

	#construct(host: HTMLElement): VeneerDrag | undefined {
		if (this.destroyed) return undefined
		const peer = new VeneerDrag(host, this.#context, this.#trees, {
			...(this.#selection ? { selection: this.#selection } : {}),
			...(this.#refuse ? { refuse: this.#refuse } : {}),
			...(this.#availability ? { limited: true } : {}),
			describe: this.#describe,
		})
		if (this.destroyed) {
			peer.destroy()
			return undefined
		}
		this.#peers = [...this.#peers.filter((entry) => !entry.destroyed), peer]
		return peer
	}

	// The grabbed attribute identifies a transferred member, so no payload or shared record carries it.
	#owner(): VeneerDrag | undefined {
		if (!this.#touch && this.#session?.anchor.parentElement === this.#element) return this
		const group = this.#element.getAttribute(ATTRIBUTE_NAMES.veneer.drag.host)
		if (!group) return undefined
		for (const member of this.#element.ownerDocument.querySelectorAll(
			`[${ATTRIBUTE_NAMES.veneer.drag.grabbed}]`,
		)) {
			const host = member.parentElement
			if (
				!isHTMLElement(host) ||
				host === this.#element ||
				host.getAttribute(ATTRIBUTE_NAMES.veneer.drag.host) !== group
			)
				continue
			const owner = this.#peer(host)
			if (owner && !owner.#touch && owner.#session?.members.some((entry) => entry === member))
				return owner
		}
		return undefined
	}

	#axis(): VeneerDragSlotInput['axis'] {
		const style = (this.#element.ownerDocument.defaultView ?? window).getComputedStyle(
			this.#element,
		)
		const flex = style.display === 'flex' || style.display === 'inline-flex'
		const row = flex && style.flexDirection.startsWith('row')
		const vertical =
			style.writingMode.startsWith('vertical') || style.writingMode.startsWith('sideways')
		return {
			horizontal: row !== vertical,
			reversed:
				(flex && style.flexDirection.endsWith('reverse')) !==
				(row
					? (style.direction === 'rtl') !== (style.writingMode === 'sideways-lr')
					: vertical && style.writingMode.endsWith('-rl')),
		}
	}

	// Grid geometry reads only the host's direction; vertical writing modes are outside its scope.
	#rtl(): boolean {
		return (
			(this.#element.ownerDocument.defaultView ?? window).getComputedStyle(this.#element)
				.direction === 'rtl'
		)
	}

	// Accessible name computation prefers aria-labelledby over aria-label.
	#label(): string {
		const document = this.#element.ownerDocument
		const labelled = (this.#element.getAttribute('aria-labelledby') ?? '')
			.split(/\s+/u)
			.map((id) => document.getElementById(id)?.textContent ?? '')
			.join(' ')
		return (labelled.trim() ? labelled : (this.#element.getAttribute('aria-label') ?? ''))
			.replace(/\s+/gu, ' ')
			.trim()
	}

	// A handle admits a grab when it is the anchor's only handle or sits inside the anchor, and no
	// other control between the press and the anchor claims the input.
	#admits(target: Element | undefined, anchor: HTMLElement): boolean {
		const handle = target?.closest('[draggable="true"]')
		const control = target?.closest(
			'input, textarea, select, button, a[href], [contenteditable]:not([contenteditable="false"])',
		)
		return (
			anchor.getAttribute('aria-disabled') !== 'true' &&
			!!handle &&
			(handle === anchor ? !anchor.querySelector('[draggable="true"]') : anchor.contains(handle)) &&
			(!control || control === anchor || control === handle)
		)
	}

	// The session listens on the document because pen input has no implicit capture before the slop,
	// and its listeners exist only while it lasts.
	#arm(event: PointerEvent, anchor: HTMLElement): void {
		if (
			this.#touch ||
			this.#session ||
			!event.isPrimary ||
			event.button !== 0 ||
			!this.#admits(isRealmElement(event.target) ? event.target : undefined, anchor)
		)
			return
		const lifetime = new AbortController()
		this.#touch = { press: event, lifetime }
		for (const name of ['pointermove', 'pointerup', 'pointercancel', 'lostpointercapture'])
			this.#element.ownerDocument.addEventListener(
				name,
				(input) => {
					if (isRealmPointerEvent(input)) this.#track(input)
				},
				{ capture: true, signal: lifetime.signal },
			)
	}

	#track(event: PointerEvent): void {
		const touch = this.#touch
		if (!touch || event.pointerId !== touch.press.pointerId) return
		if (event.type === 'pointermove') this.#drag(event, touch.press)
		else if (event.type === 'pointerup') this.#drop(event)
		else if (
			event.type === 'pointercancel' ||
			(event.type === 'lostpointercapture' && event.target === this.#element)
		)
			this.abort()
	}

	#drag(event: PointerEvent, press: PointerEvent): void {
		if (!this.#session && !this.#begin(event, press)) return
		this.#scroll(event)
		const target = this.#under(event)
		this.#enter(target)
		if (!target || !this.#session) return
		if (target !== this) target.#visitor = this
		target.#hold(this, event)
	}

	// Names the host the members are over while the session lasts, so its end clears that host's paint.
	#enter(target: VeneerDrag | undefined): void {
		const hover = this.#hover
		if (hover === target) return
		this.#hover = this.#session ? target : undefined
		if (hover) hover.#leave()
	}

	// Capture waits for the slop so that a tap keeps its click target, and it sits on the host so that
	// a move of the child keeps it. Reports whether the travel admitted a session.
	#begin(event: PointerEvent, press: PointerEvent): boolean {
		if (
			Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) <= VENEER_DRAG_SLOP
		)
			return false
		const pressed = isRealmElement(press.target) ? press.target : undefined
		const child = pressed && this.#children().find((entry) => entry.contains(pressed))
		const capture = child
			? attempt(() => this.#element.setPointerCapture(press.pointerId))
			: undefined
		if (capture && !capture.success && !isRealmDOMException(capture.error)) throw capture.error
		const session = isHTMLElement(child) ? this.#resolve(child) : undefined
		if (
			!capture?.success ||
			!session ||
			this.#touch?.press !== press ||
			!this.#admit(session) ||
			this.#touch?.press !== press
		) {
			if (this.#touch?.press === press) this.#finish(false)
			return false
		}
		return true
	}

	#drop(event: PointerEvent): void {
		const session = this.#session
		this.#complete(this, () => {
			const target = session ? this.#under(event) : undefined
			const slot = target ? target.#slot(this, event) : undefined
			return session && target && slot
				? target.#relocate(session, slot.index, 'pointer', this, slot.placement)
				: false
		})
	}

	// Hit testing ignores capture, so an element covering the host refuses the slot as it refuses a native drop.
	#under(event: PointerEvent): VeneerDrag | undefined {
		const document = this.#element.ownerDocument
		const host = document
			.elementFromPoint(event.clientX, event.clientY)
			?.closest(`[${ATTRIBUTE_NAMES.veneer.drag.host}]`)
		if (!isHTMLElement(host) || this.#session?.members.some((member) => member.contains(host)))
			return undefined
		if (host === this.#element) return this
		// A structural host's branches stay in their tree.
		if (this.#tree()) return undefined
		const group = this.#element.getAttribute(ATTRIBUTE_NAMES.veneer.drag.host)
		if (!group || host.getAttribute(ATTRIBUTE_NAMES.veneer.drag.host) !== group) return undefined
		const peer = this.#peer(host)
		return peer && peer.#tree() ? undefined : peer
	}

	#leave(): void {
		this.#visitor = undefined
		this.#clear()
	}

	#clear(): void {
		this.#clearIndicator()
		this.#element.removeAttribute(ATTRIBUTE_NAMES.veneer.drag.over)
		this.#warn(false)
	}

	// Refused members show no slot, because no drop would fill it.
	#hold(owner: VeneerDrag, event: MouseEvent): void {
		const session = owner.#session
		const refused = this.#ask(owner) !== undefined
		// The refusal handler can end the session or this host, which cleared the paint already.
		if (this.destroyed || !session || owner.#session !== session) return
		if (!this.#element.hasAttribute(ATTRIBUTE_NAMES.veneer.drag.over))
			this.#element.setAttribute(ATTRIBUTE_NAMES.veneer.drag.over, '')
		this.#warn(refused)
		if (refused) this.#clearIndicator()
		else this.#indicate(owner, event)
	}

	// A list always takes its own items back, so a full list still reorders.
	#ask(owner: VeneerDrag): string | undefined {
		const session = owner.#session
		if (owner === this || !session) return undefined
		return this.#refuse?.(
			Object.freeze({
				anchor: session.anchor,
				members: session.members,
				source: owner.#element,
				target: this.#element,
			}),
		)
	}

	// Asks the target peer's refusal rule for availability without constructing a peer or writing
	// words or paint. A list always takes its own items back.
	#declined(session: VeneerDragSession, host: HTMLElement): boolean {
		if (host === this.#element) return false
		const peer = this.#context.component(host)
		const refuse = this.#compatible(peer) ? peer.#refuse : this.#refuse
		return (
			refuse?.(
				Object.freeze({
					anchor: session.anchor,
					members: session.members,
					source: this.#element,
					target: host,
				}),
			) !== undefined
		)
	}

	// The danger class stands alone, because a later class of the sheet would win over it.
	#warn(refused: boolean): void {
		const { classList } = this.#element
		const names = CLASS_NAMES.veneer.modifiers.drag
		if (refused && !this.#paint) {
			this.#paint = Object.values(names).filter((name) => classList.contains(name))
			classList.remove(...this.#paint)
			classList.add(names.danger)
		} else if (!refused && this.#paint) {
			classList.remove(names.danger)
			classList.add(...this.#paint)
			this.#paint = undefined
		}
	}

	// The finger's chain gets each axis before the source's chain, so a gap can scroll the page.
	#scroll(event: PointerEvent): void {
		const document = this.#element.ownerDocument
		const realm = document.defaultView ?? window
		const propagated = realm.getComputedStyle(document.documentElement).overflow === 'visible'
		const hit = document.elementFromPoint(event.clientX, event.clientY)
		for (const horizontal of [false, true]) {
			for (const from of [hit, this.#element]) {
				if (this.#climb(from, horizontal, event, propagated)) break
			}
		}
	}

	// Each container on the chain takes the step in turn, outward, until one changes its scroll
	// position on the axis; the body counts only when its overflow does not propagate to the viewport.
	#climb(
		element: Element | null,
		horizontal: boolean,
		event: PointerEvent,
		propagated: boolean,
	): boolean {
		if (!element) return false
		const document = this.#element.ownerDocument
		const walker = document.createTreeWalker(
			Node.prototype.getRootNode.call(element),
			NodeFilter.SHOW_ELEMENT,
		)
		walker.currentNode = element
		do {
			const target = walker.currentNode
			if (!isRealmElement(target)) continue
			const realm = document.defaultView ?? window
			const viewport = target === (document.scrollingElement ?? document.documentElement)
			const style = realm.getComputedStyle(target)
			const overflow = horizontal ? style.overflowX : style.overflowY
			const extent = horizontal ? target.scrollWidth : target.scrollHeight
			const size = horizontal ? target.clientWidth : target.clientHeight
			if (
				viewport ||
				((target !== document.body || !propagated) &&
					/^(?:auto|scroll|overlay)$/u.test(overflow) &&
					extent > size)
			) {
				const box = target.getBoundingClientRect()
				const origin = {
					x: viewport ? 0 : box.left + target.clientLeft,
					y: viewport ? 0 : box.top + target.clientTop,
				}
				const left = Math.max(0, origin.x)
				const top = Math.max(0, origin.y)
				const right = Math.max(left, Math.min(realm.innerWidth, origin.x + target.clientWidth))
				const bottom = Math.max(top, Math.min(realm.innerHeight, origin.y + target.clientHeight))
				const step = computeDragScroll({
					box: { left, top, width: right - left, height: bottom - top },
					point: { x: event.clientX, y: event.clientY },
				})
				const before = horizontal ? target.scrollLeft : target.scrollTop
				target.scrollBy({
					left: horizontal ? step.x : 0,
					top: horizontal ? 0 : step.y,
					behavior: 'instant',
				})
				if ((horizontal ? target.scrollLeft : target.scrollTop) !== before) return true
			}
		} while (walker.parentNode())
		return false
	}

	#start(event: DragEvent, anchor: HTMLElement): void {
		// One gesture never runs native dragging beside a touch or pen session.
		if (this.#touch) {
			event.preventDefault()
			return
		}
		this.#finish(false)
		const target =
			this.#pressed && anchor.contains(this.#pressed)
				? this.#pressed
				: isRealmElement(event.target)
					? event.target
					: undefined
		this.#pressed = undefined
		if (!this.#admits(target, anchor)) {
			event.preventDefault()
			return
		}
		const session = this.#resolve(anchor)
		if (!session || !this.#admit(session)) {
			event.preventDefault()
			return
		}
		// The page can take the source out of the held row, and its `dragend` then reaches no document.
		event.target?.addEventListener('dragend', () => this.abort(true), {
			once: true,
			signal: this.#lifetime.signal,
		})
		if (event.dataTransfer) {
			event.dataTransfer.effectAllowed = 'move'
			event.dataTransfer.dropEffect = 'move'
			const box = anchor.getBoundingClientRect()
			event.dataTransfer.setDragImage(anchor, event.clientX - box.left, event.clientY - box.top)
		}
	}

	#target(event: DragEvent): void {
		const owner = this.#owner()
		const session = owner && owner.#session
		if (!owner || !session || session.members.some((member) => member.contains(this.#element)))
			return
		// No member crosses into or out of a structural host.
		if (owner !== this && (owner.#tree() || this.#tree())) return
		if (event.type === 'dragleave') {
			if (isRealmNode(event.relatedTarget) && this.#element.contains(event.relatedTarget)) return
			if (owner.#hover === this) owner.#enter(undefined)
			else this.#clear()
		} else if (event.type === 'drop') {
			event.preventDefault()
			this.#complete(owner, () => {
				const slot = this.#slot(owner, event)
				return slot ? this.#relocate(session, slot.index, 'pointer', owner, slot.placement) : false
			})
		} else if (event.type === 'dragenter' || event.type === 'dragover') {
			event.preventDefault()
			// The browser sends no drop to a target whose effect is `none`, so a host that refuses the
			// members keeps the effect and says its reason at the drop.
			if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
			owner.#enter(this)
			this.#hold(owner, event)
		}
	}

	// A host that holds a session of its own takes no other host's members.
	#slot(
		owner: VeneerDrag,
		event: MouseEvent,
	):
		| (VeneerDragSlotResult & {
				readonly placement?: VeneerTreePlacement
				readonly cue?: Element | undefined
		  })
		| undefined {
		const children = this.#children()
		const session = owner.#session
		if (!session || (owner !== this && this.#session) || !owner.#fresh(session)) return undefined
		const tree = this.#tree()
		if (tree)
			return owner === this
				? this.#place(tree, session, { x: event.clientX, y: event.clientY })
				: undefined
		// Every call measures, so a gesture that outlives a resize slots by the new geometry.
		const geometry = {
			boxes: children.map((child) => child.getBoundingClientRect()),
			point: { x: event.clientX, y: event.clientY },
			sources: owner === this ? session.from : [],
		}
		const slot =
			this.#layout === 'grid'
				? computeDragGridSlot({ ...geometry, reversed: this.#rtl() })
				: computeDragSlot({ ...geometry, axis: this.#axis() })
		if (!slot) return undefined
		const others = children.filter((child) => !session.members.some((member) => member === child))
		const projected = [
			...others.slice(0, slot.index),
			...session.members,
			...others.slice(slot.index),
		]
		return owner === this && this.#keeps(children, projected) ? undefined : slot
	}

	#shows(child: Element): boolean {
		const box = child.getBoundingClientRect()
		return box.width !== 0 || box.height !== 0
	}

	// A drop that only passes hidden children changes nothing on the page. A member that showed at the
	// start counts as shown, because a page can hide an item while a drag holds it.
	#keeps(children: readonly Element[], projected: readonly Element[]): boolean {
		const shown = new Set(children.filter((child) => this.#shown.has(child) || this.#shows(child)))
		const order = Array.from(shown)
		return projected
			.filter((child) => shown.has(child))
			.every((child, index) => child === order[index])
	}

	#indicate(owner: VeneerDrag, event: MouseEvent): void {
		const slot = this.#slot(owner, event)
		const others = this.#children().filter(
			(child) => !owner.#session?.members.some((member) => member === child),
		)
		const reversed = this.#layout === 'grid' ? this.#rtl() : this.#axis().reversed
		// The edge names the side of the slot, so a slot that ends a rendered row keeps its line in the
		// row under the pointer.
		const adjacent = !slot
			? undefined
			: 'cue' in slot
				? slot.cue
				: ((slot.edge === 'left' || slot.edge === 'top') !== reversed
						? others.slice(slot.index)
						: others.slice(0, slot.index).toReversed()
					).find((child) => this.#shows(child))
		if (!slot || !adjacent) {
			this.#clearIndicator()
			return
		}
		if (
			this.#indicator === adjacent &&
			adjacent.getAttribute(ATTRIBUTE_NAMES.veneer.drag.insert) === slot.edge
		)
			return
		this.#clearIndicator()
		// A Tree's `refuse` handler can end the session while the slot is read.
		if (!owner.#session) return
		this.#indicator = adjacent
		adjacent.setAttribute(ATTRIBUTE_NAMES.veneer.drag.insert, slot.edge)
	}

	#command(event: MouseEvent, anchor: HTMLElement): void {
		// The host's Tree serves every command of a structural host.
		if (
			anchor.getAttribute('aria-disabled') === 'true' ||
			this.#session ||
			this.#touch ||
			this.#tree()
		)
			return
		const button = isRealmElement(event.target)
			? event.target.closest('button[command][commandfor]')
			: null
		if (!button || !anchor.contains(button) || matchesDisabledElement(button, true)) return
		const command = button.getAttribute('command')
		if (!command || !VeneerDrag.#commands.includes(command)) return
		const session = this.#resolve(anchor)
		if (session) this.#execute(session, command, 'command')
	}

	#keyboard(event: KeyboardEvent, anchor: HTMLElement): void {
		if (event.defaultPrevented || event.isComposing) return
		if (event.key === 'Escape') {
			this.abort()
			return
		}
		// The host's Tree serves every Alt chord of a structural host, so one chord never moves twice.
		if (
			anchor.getAttribute('aria-disabled') === 'true' ||
			!event.altKey ||
			event.ctrlKey ||
			event.metaKey ||
			event.shiftKey ||
			this.#session ||
			this.#touch ||
			this.#tree()
		)
			return
		const target = event.target
		if (
			!isHTMLElement(target) ||
			(target !== anchor && target.getAttribute('draggable') !== 'true')
		)
			return
		if (anchor.getAttribute('draggable') !== 'true' && !anchor.querySelector('[draggable="true"]'))
			return
		// A grid's rows run along the inline axis, so its row keys are the left and right pair,
		// mirrored on an RTL host, and its up and down pair steps between rendered rows.
		const grid = this.#layout === 'grid'
		const { horizontal, reversed } = grid
			? { horizontal: true, reversed: this.#rtl() }
			: this.#axis()
		const previous = horizontal ? 'ArrowLeft' : 'ArrowUp'
		const next = horizontal ? 'ArrowRight' : 'ArrowDown'
		const backward = horizontal ? 'ArrowUp' : 'ArrowLeft'
		const forward = horizontal ? 'ArrowDown' : 'ArrowRight'
		if (![previous, next, backward, forward].includes(event.key)) return
		const session = this.#resolve(anchor)
		if (!session) return
		// The engine owns the chord once a session resolves, so a refused step at either end of the
		// list or the group never falls through to the browser's history navigation.
		event.preventDefault()
		if (grid && (event.key === backward || event.key === forward)) {
			this.#move(
				session,
				computeDragStep({
					boxes: session.children.map((child) => child.getBoundingClientRect()),
					anchor: session.children.indexOf(session.anchor),
					forward: event.key === forward,
					sources: session.from,
				}) ?? -1,
				'keyboard',
			)
			return
		}
		this.#execute(
			session,
			event.key === backward
				? '--backward'
				: event.key === forward
					? '--forward'
					: (event.key === next) !== reversed
						? '--next'
						: '--previous',
			'keyboard',
		)
	}

	#execute(
		session: VeneerDragSession,
		command: string,
		by: VeneerDragEventMap['move']['detail']['by'],
	): void {
		const proposal = this.#propose(session, command, true)
		const target = proposal && (proposal.host === this.#element ? this : this.#peer(proposal.host))
		if (proposal && target) this.#move(session, proposal.to, by, target)
	}

	// One resolver serves execution and availability, so a command reads available exactly when its
	// step would admit a session. A prediction reads the selection handler, constructs no peer, never
	// calls `commit`, and emits nothing; a listener, the commit callback, or a next host whose Tree
	// reorders its branches can still refuse the step.
	#propose(
		session: VeneerDragSession,
		command: string,
		construct: boolean,
	): { readonly to: number; readonly host: HTMLElement } | undefined {
		if (command === '--backward' || command === '--forward') {
			const host = this.#neighbor(session, command === '--forward', construct)
			return host ? { to: Math.min(session.from[0] ?? 0, host.children.length), host } : undefined
		}
		const to =
			command === '--previous' || command === '--next'
				? this.#step(session, command === '--next')
				: command === '--first'
					? 0
					: command === '--last'
						? session.children.length - session.members.length
						: -1
		const others = session.children.filter(
			(child) => !session.members.some((member) => member === child),
		)
		const projected = [...others.slice(0, to), ...session.members, ...others.slice(to)]
		return to < 0 ||
			to > others.length ||
			projected.every((child, index) => child === session.children[index])
			? undefined
			: { to, host: this.#element }
	}

	// Execution walks the peers `#group` constructs; a prediction walks the hosts `#joins` admits.
	#neighbor(
		session: VeneerDragSession,
		forward: boolean,
		construct: boolean,
	): HTMLElement | undefined {
		const hosts = (
			construct
				? this.#group().map((controller) => controller.#element)
				: this.#hosts().filter((host) => this.#joins(host))
		).filter((host) => !session.members.some((member) => member.contains(host)))
		const index = hosts.indexOf(this.#element)
		return index === -1 ? undefined : hosts[index + (forward ? 1 : -1)]
	}

	#step(session: VeneerDragSession, forward: boolean): number {
		if (!this.#fresh(session)) return -1
		const first = session.from[0]
		const last = session.from.at(-1)
		if (first === undefined || last === undefined) return -1
		const sibling = session.children[forward ? last + 1 : first - 1]
		if (!sibling) return -1
		const others = session.children.filter(
			(child) => !session.members.some((member) => child === member),
		)
		return others.indexOf(sibling) + (forward ? 1 : 0)
	}

	#move(
		session: VeneerDragSession,
		to: number,
		by: VeneerDragEventMap['move']['detail']['by'],
		target: VeneerDrag = this,
	): void {
		const children = target.#children()
		const others = children.filter((child) => !session.members.some((member) => child === member))
		const projected = [...others.slice(0, to), ...session.members, ...others.slice(to)]
		if (
			to < 0 ||
			to > others.length ||
			(target === this && projected.every((child, index) => child === children[index])) ||
			!this.#fresh(session)
		)
			return
		if (!this.#admit(session)) return
		this.#complete(this, () => target.#relocate(session, to, by, this))
	}

	// The owner finishes whether the move returns or throws, and a target that is not the owner ends
	// its own state after it, as a `finally` block would; a thrown move then propagates.
	#complete(owner: VeneerDrag, move: () => boolean): void {
		const result = attempt(move)
		owner.#finish(result.success && result.value)
		if (owner !== this) this.#finish(false)
		if (!result.success) throw result.error
	}

	// Both controllers stay guarded until callbacks and DOM reactions unwind. A structural host moves
	// only to a placement its Tree settles, which can change the level and keep the order.
	#relocate(
		session: VeneerDragSession,
		to: number,
		by: VeneerDragEventMap['move']['detail']['by'],
		owner: VeneerDrag,
		placement?: VeneerTreePlacement,
	): boolean {
		if (
			this.destroyed ||
			owner.#session !== session ||
			!owner.#fresh(session) ||
			owner.#phase !== 'idle' ||
			this.#phase !== 'idle' ||
			(placement !== undefined) !== (this.#tree() !== undefined) ||
			(placement !== undefined && owner !== this)
		)
			return false
		const children = Object.freeze(this.#children())
		const others = children.filter((child) => !session.members.some((member) => member === child))
		if (!Number.isInteger(to) || to < 0 || to > others.length) return false
		const targetOrder = [...others.slice(0, to), ...session.members, ...others.slice(to)]
		if (
			owner === this &&
			placement === undefined &&
			children.every((child, index) => child === targetOrder[index])
		)
			return false
		const sourceOrder =
			owner === this
				? targetOrder
				: session.children.filter((child) => !session.members.some((member) => member === child))
		const targetKeys = this.#commit ? readDragKeys(this.#element) : undefined
		const sourceKeys = session.keys
		const anchor = session.anchor.getAttribute(ATTRIBUTE_NAMES.veneer.drag.key)
		const keys = sourceKeys
			? Object.freeze(
					session.from.map((index) => sourceKeys[index]).filter((key) => key !== undefined),
				)
			: undefined
		if (
			this.#commit &&
			(!sourceKeys ||
				!targetKeys ||
				!keys ||
				!anchor ||
				(owner !== this &&
					new Set([...sourceKeys, ...targetKeys]).size !== sourceKeys.length + targetKeys.length))
		)
			return false
		owner.#phase = 'active'
		this.#phase = 'active'
		const otherKeys =
			targetKeys && keys ? targetKeys.filter((key) => !keys.includes(key)) : undefined
		const before = otherKeys?.[to]
		const targetKeyOrder =
			otherKeys && keys ? [...otherKeys.slice(0, to), ...keys, ...otherKeys.slice(to)] : undefined
		const sourceKeyOrder =
			owner === this
				? targetKeyOrder
				: sourceKeys && keys
					? sourceKeys.filter((key) => !keys.includes(key))
					: undefined
		owner.#destination = {
			controller: this,
			children,
			keys: targetKeys ? Object.freeze([...targetKeys]) : undefined,
			source: sourceOrder,
			target: targetOrder,
			sourceKeys: sourceKeyOrder,
			targetKeys: targetKeyOrder,
			to,
			structural: placement !== undefined,
		}
		const result = attempt(() => {
			const reason = this.#ask(owner)
			if (!this.#eligible(owner, session)) return false
			if (reason !== undefined) {
				this.#seat()
				this.#say(reason, true)
				owner.#refuser = this
				owner.#reason = reason
				return false
			}
			if (
				emitVeneerEvent(
					this.#element,
					VENEER_DRAG_EVENTS.move,
					{
						anchor: session.anchor,
						members: session.members,
						source: owner.#element,
						from: session.from,
						to,
						by,
					},
					true,
				).defaultPrevented ||
				!this.#eligible(owner, session) ||
				!owner.#fresh(session) ||
				!this.#matches(children)
			)
				return false
			// Tree's own transaction settles the branch: its cancelable `move`, the block move and level
			// shift, its verification, its `change`, its focus decision, and its one sentence.
			if (placement !== undefined)
				return this.#tree()?.move(session.anchor, placement) === true && this.#matches(targetOrder)
			const reference = others[to] ?? null
			if (this.#commit && sourceKeys && targetKeys && keys && anchor) {
				const currentKeys = readDragKeys(this.#element)
				if (
					!currentKeys ||
					currentKeys.length !== targetKeys.length ||
					currentKeys.some((key, index) => key !== targetKeys[index])
				)
					return false
				if (!sourceKeyOrder || !targetKeyOrder) return false
				const accepted = this.#commit(
					Object.freeze({
						anchor,
						keys,
						source: owner.#element,
						target: this.#element,
						before,
						from: session.from,
						to,
						by,
					}),
				)
				const sourceResult = readDragKeys(owner.#element)
				const targetResult = readDragKeys(this.#element)
				return (
					accepted &&
					this.#eligible(owner, session) &&
					!!sourceResult &&
					!!targetResult &&
					sourceResult.length === sourceKeyOrder.length &&
					targetResult.length === targetKeyOrder.length &&
					sourceResult.every((key, index) => key === sourceKeyOrder[index]) &&
					targetResult.every((key, index) => key === targetKeyOrder[index])
				)
			}
			return (
				this.#transfer(
					owner,
					session,
					reference,
					session.children,
					owner === this ? session.children : children,
				) &&
				owner.#matches(sourceOrder) &&
				this.#matches(targetOrder)
			)
		})
		try {
			owner.#finish(result.success && result.value, true)
			if (this !== owner && this.#ended()) this.#finish(false, true)
		} finally {
			owner.#phase = 'idle'
			this.#phase = 'idle'
		}
		if (!result.success) throw result.error
		return result.value
	}

	// DOM ownership moves the members one at a time and stops at the first intermediate projection a
	// listener or DOM reaction changed.
	#transfer(
		owner: VeneerDrag,
		session: VeneerDragSession,
		reference: Element | null,
		source: readonly Element[],
		target: readonly Element[],
	): boolean {
		const result = session.members.reduce(
			(projection, member) => {
				if (!projection.accepted) return projection
				if (
					!this.#eligible(owner, session) ||
					!owner.#matches(projection.source) ||
					!this.#matches(projection.target) ||
					member.contains(this.#element) ||
					member.parentElement !== owner.#element ||
					(reference !== null && reference.parentElement !== this.#element)
				)
					return { ...projection, accepted: false }
				const left = projection.source.filter((child) => child !== member)
				const others = owner === this ? left : projection.target.filter((child) => child !== member)
				const index = reference === null ? others.length : others.indexOf(reference)
				const placed = [...others.slice(0, index), member, ...others.slice(index)]
				const next = { source: owner === this ? placed : left, target: placed }
				if (!placeNode(this.#element, member, reference, () => this.#eligible(owner, session)))
					return { ...projection, accepted: false }
				return {
					...next,
					accepted:
						this.#eligible(owner, session) &&
						owner.#matches(next.source) &&
						this.#matches(next.target),
				}
			},
			{ source, target, accepted: true },
		)
		return result.accepted
	}

	#ended(): boolean {
		return this.#phase === 'deferred'
	}

	#eligible(owner: VeneerDrag, session: VeneerDragSession): boolean {
		return (
			!this.destroyed &&
			!owner.destroyed &&
			!this.#ended() &&
			!owner.#ended() &&
			owner.#session === session &&
			(!this.#commit || (this.#element.isConnected && owner.#element.isConnected)) &&
			this.#context.admits(owner.#element) &&
			owner.#context.admits(this.#element) &&
			this.#commit === owner.#commit
		)
	}

	#matches(children: readonly Element[]): boolean {
		const current = this.#children()
		return (
			current.length === children.length &&
			current.every((child, index) => child === children[index])
		)
	}

	#ordered(keys: readonly string[]): boolean {
		const current = readDragKeys(this.#element)
		return (
			!!current &&
			current.length === keys.length &&
			current.every((key, index) => key === keys[index])
		)
	}

	// A move gives back only the focus it displaced, which stands on the page, or on the row that took
	// the item's old place where a model writes its order into standing rows. A focus a listener put
	// elsewhere stays there.
	#restore(owner: VeneerDrag, session: VeneerDragSession): void {
		const { anchor, children, focus, keys } = session
		const member = session.members.find((entry) => entry.contains(focus ?? null))
		if (!member || !isHTMLElement(focus)) return
		const { activeElement, body, documentElement } = this.#element.ownerDocument
		const place = owner.#children()[children.indexOf(member)]
		if (
			activeElement &&
			activeElement !== body &&
			activeElement !== documentElement &&
			!place?.contains(activeElement)
		)
			return
		const name = ATTRIBUTE_NAMES.veneer.drag.key
		if (
			focus.isConnected &&
			(!keys || member.getAttribute(name) === keys[children.indexOf(member)])
		) {
			focus.focus({ preventScroll: true })
			return
		}
		const key = keys?.[children.indexOf(anchor)]
		const replacement = this.#children().find((child) => key && child.getAttribute(name) === key)
		if (isHTMLElement(replacement))
			(replacement.querySelector<HTMLElement>('[draggable="true"]') ?? replacement).focus({
				preventScroll: true,
			})
	}

	#clearIndicator(): void {
		const indicator = this.#indicator
		this.#indicator = undefined
		indicator?.removeAttribute(ATTRIBUTE_NAMES.veneer.drag.insert)
	}

	// An end asked inside a move waits for its owner to settle it. A finish takes an idle target for
	// its own length, so an end a listener asks of that target runs after it.
	#finish(moved: boolean, settled = false): void {
		if (this.#phase === 'final') {
			if (this.destroyed) this.#release()
			return
		}
		if (this.#phase !== 'idle' && !settled && !this.destroyed) {
			this.#phase = 'deferred'
			return
		}
		const session = this.#session
		const destination = this.#destination
		const target = destination?.controller ?? this.#hover ?? this
		const prior = this.#phase === 'idle' ? 'idle' : 'active'
		const taken = target !== this && target.#phase === 'idle'
		this.#phase = 'final'
		if (taken) target.#phase = 'active'
		try {
			this.#release()
			const structural = destination?.structural === true
			if (moved && session && !structural && !this.destroyed && !target.destroyed) {
				target.#restore(this, session)
				if (!this.destroyed && !target.destroyed) target.#seat()
			}
			if (target !== this && target.#ended()) target.#finish(false, true)
			const sourceOriginal =
				!session || (session.keys ? this.#ordered(session.keys) : this.#matches(session.children))
			const targetOriginal =
				!destination ||
				target === this ||
				(destination.keys
					? target.#ordered(destination.keys)
					: target.#matches(destination.children))
			const accepted =
				moved &&
				!!session &&
				!!destination &&
				!this.destroyed &&
				!target.destroyed &&
				(!this.#commit || (this.#element.isConnected && target.#element.isConnected)) &&
				this.#context.admits(target.#element) &&
				target.#context.admits(this.#element) &&
				(session.keys
					? !!destination.sourceKeys &&
						!!destination.targetKeys &&
						this.#ordered(destination.sourceKeys) &&
						target.#ordered(destination.targetKeys)
					: this.#matches(destination.source) && target.#matches(destination.target))
			const outcome: VeneerDragOutcome = accepted
				? 'moved'
				: sourceOriginal && targetOriginal
					? 'unchanged'
					: 'interrupted'
			if (accepted && session && destination && !structural) {
				const sentence = target.#describe({
					count: session.members.length,
					position: destination.to + 1,
					total: destination.target.length,
					label: target === this ? '' : target.#label(),
				})
				target.#say(sentence)
				// The source no longer holds the items its earlier sentence reported.
				if (target !== this) {
					this.#empty()
					this.#announced = undefined
				}
				// Availability follows the verified orders before `end` reports them. Only a host with
				// availability writes button state, so a host without it returns the rows it received to
				// their authored state.
				for (const host of new Set([this, target])) {
					if (host.#availability) host.refresh()
					else host.#revert()
				}
			}
			const reason = outcome === 'unchanged' ? this.#reason : undefined
			this.#session = undefined
			this.#shown = new Set()
			this.#destination = undefined
			this.#reason = undefined
			if (session && !this.destroyed)
				emitVeneerEvent(
					this.#element,
					VENEER_DRAG_EVENTS.end,
					{ anchor: session.anchor, members: session.members, outcome, reason },
					false,
				)
		} finally {
			this.#phase = prior
			if (taken) {
				const ended = target.#ended()
				target.#phase = 'idle'
				if (ended) target.#finish(false)
			}
		}
	}

	#release(): void {
		this.#departure?.disconnect()
		const touch = this.#touch
		this.#touch = undefined
		touch?.lifetime.abort()
		if (touch && this.#element.hasPointerCapture(touch.press.pointerId))
			this.#element.releasePointerCapture(touch.press.pointerId)
		const hover = this.#hover
		this.#hover = undefined
		if (hover && hover !== this) hover.#leave()
		this.#leave()
		const target = this.#destination?.controller
		if (target && target !== this && target !== hover) target.#leave()
		const session = this.#session
		for (const member of session?.members ?? [])
			member.removeAttribute(ATTRIBUTE_NAMES.veneer.drag.grabbed)
		if (session?.keys) {
			const keys = session.from.map((index) => session.keys?.[index])
			for (const host of new Set([this.#element, target ? target.#element : undefined])) {
				for (const child of Array.from(host?.children ?? [])) {
					const key = child.getAttribute(ATTRIBUTE_NAMES.veneer.drag.key)
					if (key && keys.includes(key)) child.removeAttribute(ATTRIBUTE_NAMES.veneer.drag.grabbed)
				}
			}
		}
	}
}

import type { ComponentContext } from './types.js'
import type {
	VeneerDragEventMap,
	VeneerDragInterface,
	VeneerDragOptions,
	VeneerDragSlotInput,
	VeneerDragSlotResult,
	VeneerDragCommitHandler,
	VeneerDragSelectionHandler,
	VeneerDragSession,
	VeneerDragOutcome,
	VeneerDragDescribeHandler,
} from './types.js'
import { attempt, isInstance } from '@orkestrel/contract'
import { ATTRIBUTE_NAMES } from '@src/core'
import { bindEventMap, emitEvent, describeDragMove } from './helpers.js'
import { VENEER_DRAG_DEFAULTS, VENEER_DRAG_EVENTS, VENEER_DRAG_SLOP } from './constants.js'
import { computeScroll, findSlot, readDragKeys, isDisabled } from './helpers.js'

/** Owns a list's native drag session, cancelable moves, and position announcement. */
export class VeneerDrag implements VeneerDragInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerDragInterface>
	#commit: VeneerDragCommitHandler | undefined
	#selection: VeneerDragSelectionHandler | undefined
	#session: VeneerDragSession | undefined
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
		  }
		| undefined
	#mutating = false
	#ending = false
	#finishing = false
	#revision = 0
	#lifetime = new AbortController()
	#unbind: () => void
	#output: HTMLOutputElement
	#observer: MutationObserver
	#announced: readonly Element[] | undefined
	#item: HTMLElement | undefined
	#indicator: Element | undefined
	#hover: VeneerDrag | undefined
	#visitor: VeneerDrag | undefined
	#pressed: Element | undefined
	#touch: { readonly press: PointerEvent; readonly session: AbortController } | undefined
	#receiving = false
	#describe: VeneerDragDescribeHandler
	#announcement: number | undefined

	/**
	 * Registers a list and places its owned polite position output after it.
	 * @param element - List whose direct children are sortable items.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Initial lifecycle hooks.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerDragInterface>,
		options: VeneerDragOptions = VENEER_DRAG_DEFAULTS,
	) {
		this.#element = element
		this.#context = context
		this.#commit = options.commit
		this.#selection = options.selection
		this.#describe = options.describe ?? describeDragMove
		const label = this.#describe()
		context.own(this)
		this.#unbind = bindEventMap(element, VENEER_DRAG_EVENTS, options.on)
		this.#output = element.ownerDocument.createElement('output')
		this.#output.setAttribute('aria-live', 'polite')
		this.#output.setAttribute('aria-atomic', 'true')
		this.#output.setAttribute('aria-label', label)
		element.after(this.#output)
		const realm = element.ownerDocument.defaultView ?? window
		this.#observer = new realm.MutationObserver(() => this.#expire())
		this.#observer.observe(element, { childList: true })
	}

	/** Returns the sortable-list host. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/**
	 * Routes native input for a direct child or drag target input for the host.
	 * @param event - Pointer, drag, keyboard, or click input from a command button.
	 * @param item - Direct child or host the router matched.
	 */
	receive(event: Event, item: HTMLElement): void {
		if (
			this.destroyed ||
			this.#mutating ||
			this.#receiving ||
			(item !== this.#element && item.parentElement !== this.#element)
		)
			return
		this.#receiving = true
		try {
			const realm = this.#element.ownerDocument.defaultView ?? window
			if (
				item === this.#element &&
				(!(event instanceof realm.DragEvent) ||
					!['dragenter', 'dragover', 'dragleave', 'drop'].includes(event.type))
			)
				return
			if (event instanceof realm.PointerEvent && event.type === 'pointerdown') {
				this.#pressed = event.target instanceof realm.Element ? event.target : undefined
				if (event.pointerType === 'touch' || event.pointerType === 'pen') this.#arm(event, item)
			} else if (event instanceof realm.MouseEvent && event.type === 'click') {
				this.#command(event, item)
			} else if (event instanceof realm.KeyboardEvent) {
				this.#keyboard(event, item)
			} else if (event instanceof realm.DragEvent) {
				if (event.type === 'dragstart') this.#start(event, item)
				else if (event.type === 'dragend') this.end(true)
				else this.#target(event)
			}
		} finally {
			this.#receiving = false
		}
	}

	/**
	 * Ends an outstanding drag without requesting another member move.
	 * @param native - If `true`, leaves a touch or pen session active; if `false`, ends either session. Default: `false`.
	 */
	end(native = false): void {
		if (native && (this.#touch || (this.#visitor && !this.#item))) return
		this.#revision++
		this.#pressed = undefined
		this.#finish(false)
	}

	/** Releases hooks, the live output, drag state, and registry ownership. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#observer.disconnect()
		window.clearTimeout(this.#announcement)
		this.end()
		this.#output.remove()
		this.#unbind()
		this.#context.release(this)
	}

	#children(): readonly Element[] {
		return Array.from(this.#element.children)
	}

	// A sentence counts the children the engine left behind; a later change to them it did not make
	// leaves the sentence naming a position the list no longer holds.
	#expire(): void {
		const announced = this.#announced
		if (this.destroyed || this.#mutating || announced === undefined || this.#matches(announced))
			return
		this.#announced = undefined
		window.clearTimeout(this.#announcement)
		this.#output.value = ''
	}

	#resolve(anchor: HTMLElement): VeneerDragSession | undefined {
		const children = Object.freeze(this.#children())
		const realm = this.#element.ownerDocument.defaultView ?? window
		const resolved = attempt(() => this.#selection?.(this.#element) ?? [])
		if (!resolved.success) return undefined
		const selected = resolved.value
		if (
			anchor.parentElement !== this.#element ||
			anchor.getAttribute('aria-disabled') === 'true' ||
			new Set(selected).size !== selected.length ||
			selected.some(
				(member) =>
					!(member instanceof realm.HTMLElement) ||
					member.parentElement !== this.#element ||
					member.getAttribute('aria-disabled') === 'true' ||
					isDisabled(member),
			)
		)
			return undefined
		const members: HTMLElement[] = []
		for (const child of children) {
			if (
				child instanceof realm.HTMLElement &&
				(selected.includes(anchor) ? selected.includes(child) : child === anchor)
			)
				members.push(child)
		}
		const keys = this.#commit ? readDragKeys(this.#element) : undefined
		if (this.#commit && !keys) return undefined
		return Object.freeze({
			anchor,
			members: Object.freeze(members),
			from: Object.freeze(members.map((member) => children.indexOf(member))),
			children,
			keys: keys ? Object.freeze([...keys]) : undefined,
			focus: this.#element.ownerDocument.activeElement,
		})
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
		const revision = this.#revision
		if (
			emitEvent(this.#element, VENEER_DRAG_EVENTS.start, {
				anchor: session.anchor,
				members: session.members,
			}).defaultPrevented ||
			this.destroyed ||
			revision !== this.#revision ||
			!this.#fresh(session)
		)
			return false
		this.#session = session
		this.#item = session.anchor
		for (const member of session.members) {
			if (this.#session !== session || this.destroyed) return false
			member.setAttribute(ATTRIBUTE_NAMES.veneer.drag.dragging, '')
		}
		if (this.#session !== session || this.destroyed) return false
		return true
	}

	// Document order is the group order that the crossing keys and the transfer commands walk.
	#group(): readonly VeneerDrag[] {
		const group = this.#element.getAttribute(ATTRIBUTE_NAMES.veneer.drag.host)
		const realm = this.#element.ownerDocument.defaultView ?? window
		const controllers: VeneerDrag[] = []
		if (!group) return controllers
		for (const host of this.#element.ownerDocument.querySelectorAll(
			`[${ATTRIBUTE_NAMES.veneer.drag.host}]`,
		)) {
			const controller =
				host instanceof realm.HTMLElement &&
				host.getAttribute(ATTRIBUTE_NAMES.veneer.drag.host) === group
					? this.#peer(host)
					: undefined
			if (controller) controllers.push(controller)
		}
		return controllers
	}

	#peer(host: HTMLElement): VeneerDrag | undefined {
		if (!this.#context.admits(host)) return undefined
		const peer =
			this.#context.component(host) ??
			(this.#commit
				? undefined
				: new VeneerDrag(host, this.#context, {
						...(this.#selection ? { selection: this.#selection } : {}),
						describe: this.#describe,
					}))
		return isInstance(peer, VeneerDrag) &&
			peer.#commit === this.#commit &&
			peer.#context.admits(this.#element)
			? peer
			: undefined
	}

	// The grabbed attribute identifies a transferred item, so no payload or shared record carries it.
	#owner(): VeneerDrag | undefined {
		if (!this.#touch && this.#item?.parentElement === this.#element) return this
		const group = this.#element.getAttribute(ATTRIBUTE_NAMES.veneer.drag.host)
		const realm = this.#element.ownerDocument.defaultView ?? window
		if (!group) return undefined
		for (const item of this.#element.ownerDocument.querySelectorAll(
			`[${ATTRIBUTE_NAMES.veneer.drag.dragging}]`,
		)) {
			const host = item.parentElement
			if (
				!(host instanceof realm.HTMLElement) ||
				host === this.#element ||
				host.getAttribute(ATTRIBUTE_NAMES.veneer.drag.host) !== group
			)
				continue
			const owner = this.#peer(host)
			if (owner && !owner.#touch && owner.#session?.members.some((member) => member === item))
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

	// A handle admits a grab when it is the item's only handle or sits inside the item, and no other
	// control between the press and the item claims the input.
	#admits(target: Element | undefined, item: HTMLElement): boolean {
		const handle = target?.closest('[draggable="true"]')
		const control = target?.closest(
			'input, textarea, select, button, a[href], [contenteditable]:not([contenteditable="false"])',
		)
		return (
			item.getAttribute('aria-disabled') !== 'true' &&
			!!handle &&
			(handle === item ? !item.querySelector('[draggable="true"]') : item.contains(handle)) &&
			(!control || control === item || control === handle)
		)
	}

	// The session listens on the document because pen input has no implicit capture before the slop,
	// and its listeners exist only while it lasts.
	#arm(event: PointerEvent, item: HTMLElement): void {
		const realm = this.#element.ownerDocument.defaultView ?? window
		if (
			this.#touch ||
			this.#item ||
			!event.isPrimary ||
			event.button !== 0 ||
			!this.#admits(event.target instanceof realm.Element ? event.target : undefined, item)
		)
			return
		const session = new AbortController()
		this.#touch = { press: event, session }
		for (const name of ['pointermove', 'pointerup', 'pointercancel', 'lostpointercapture'])
			this.#element.ownerDocument.addEventListener(
				name,
				(input) => {
					if (input instanceof realm.PointerEvent) this.#track(input)
				},
				{ capture: true, signal: session.signal },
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
			this.end()
	}

	#drag(event: PointerEvent, press: PointerEvent): void {
		const item = this.#item ?? this.#begin(event, press)
		if (!item) return
		this.#scroll(event)
		const target = this.#under(event, item)
		if (this.#hover !== target) {
			if (this.#hover) this.#hover.#leave()
			this.#hover = target
		}
		if (target) {
			if (target !== this) target.#visitor = this
			if (!target.#element.hasAttribute(ATTRIBUTE_NAMES.veneer.drag.over))
				target.#element.setAttribute(ATTRIBUTE_NAMES.veneer.drag.over, '')
			target.#indicate(event, item)
		}
	}

	// Capture waits for the slop so that a tap keeps its click target, and it sits on the host so that
	// a move of the item keeps it.
	#begin(event: PointerEvent, press: PointerEvent): HTMLElement | undefined {
		if (
			Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) <= VENEER_DRAG_SLOP
		)
			return undefined
		const realm = this.#element.ownerDocument.defaultView ?? window
		let item = press.target instanceof realm.Element ? press.target : null
		while (item && item.parentElement !== this.#element) item = item.parentElement
		const capture = item
			? attempt(() => this.#element.setPointerCapture(press.pointerId))
			: undefined
		if (capture && !capture.success && !(capture.error instanceof realm.DOMException))
			throw capture.error
		const session = item instanceof realm.HTMLElement ? this.#resolve(item) : undefined
		if (
			!capture?.success ||
			!session ||
			this.#touch?.press !== press ||
			!this.#admit(session) ||
			this.#touch?.press !== press
		) {
			if (this.#touch?.press === press) this.#finish(false)
			return undefined
		}
		return this.#item
	}

	#drop(event: PointerEvent): void {
		const item = this.#item
		let moved = false
		try {
			const target = item ? this.#under(event, item) : undefined
			const slot = item && target ? target.#slot(event, item) : undefined
			if (item && target && slot) moved = target.#relocate(item, slot.index, 'pointer', this)
		} finally {
			this.#finish(moved)
		}
	}

	// Hit testing ignores capture, so an element covering the host refuses the slot as it refuses a native drop.
	#under(event: PointerEvent, item: HTMLElement): VeneerDrag | undefined {
		const document = this.#element.ownerDocument
		const realm = document.defaultView ?? window
		const host = document
			.elementFromPoint(event.clientX, event.clientY)
			?.closest(`[${ATTRIBUTE_NAMES.veneer.drag.host}]`)
		if (
			!(host instanceof realm.HTMLElement) ||
			(this.#session?.members ?? [item]).some((member) => member.contains(host))
		)
			return undefined
		if (host === this.#element) return this
		const group = this.#element.getAttribute(ATTRIBUTE_NAMES.veneer.drag.host)
		if (!group || host.getAttribute(ATTRIBUTE_NAMES.veneer.drag.host) !== group) return undefined
		return this.#peer(host)
	}

	#leave(): void {
		this.#visitor = undefined
		this.#clearIndicator()
		this.#element.removeAttribute(ATTRIBUTE_NAMES.veneer.drag.over)
	}

	// The finger's chain gets each axis before the source's chain, so a gap can scroll the page.
	#scroll(event: PointerEvent): void {
		const document = this.#element.ownerDocument
		const realm = document.defaultView ?? window
		const root = document.scrollingElement ?? document.documentElement
		const propagated = realm.getComputedStyle(document.documentElement).overflow === 'visible'
		const hit = document.elementFromPoint(event.clientX, event.clientY)
		for (const horizontal of [false, true]) {
			let scrolled = false
			for (const from of [hit, this.#element]) {
				if (scrolled) break
				let target: Element | null = from
				while (target) {
					const viewport = target === root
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
						const bottom = Math.max(
							top,
							Math.min(realm.innerHeight, origin.y + target.clientHeight),
						)
						const step = computeScroll({
							box: { left, top, width: right - left, height: bottom - top },
							point: { x: event.clientX, y: event.clientY },
						})
						const before = horizontal ? target.scrollLeft : target.scrollTop
						target.scrollBy({
							left: horizontal ? step.x : 0,
							top: horizontal ? 0 : step.y,
							behavior: 'instant',
						})
						if ((horizontal ? target.scrollLeft : target.scrollTop) !== before) {
							scrolled = true
							break
						}
					}
					target = target.parentElement
				}
			}
		}
	}

	#start(event: DragEvent, item: HTMLElement): void {
		// One gesture never runs native dragging beside a touch or pen session.
		if (this.#touch) {
			event.preventDefault()
			return
		}
		this.#finish(false)
		const realm = this.#element.ownerDocument.defaultView ?? window
		const target =
			this.#pressed && item.contains(this.#pressed)
				? this.#pressed
				: event.target instanceof realm.Element
					? event.target
					: undefined
		this.#pressed = undefined
		if (!this.#admits(target, item)) {
			event.preventDefault()
			return
		}
		const session = this.#resolve(item)
		if (!session || !this.#admit(session)) {
			event.preventDefault()
			return
		}
		if (event.dataTransfer) {
			event.dataTransfer.effectAllowed = 'move'
			event.dataTransfer.dropEffect = 'move'
			const box = item.getBoundingClientRect()
			event.dataTransfer.setDragImage(item, event.clientX - box.left, event.clientY - box.top)
		}
	}

	#target(event: DragEvent): void {
		const owner = this.#owner()
		const item = owner && owner.#item
		if (!owner || !item || owner.#session?.members.some((member) => member.contains(this.#element)))
			return
		const realm = this.#element.ownerDocument.defaultView ?? window
		if (event.type === 'dragleave') {
			if (
				!(event.relatedTarget instanceof realm.Node) ||
				!this.#element.contains(event.relatedTarget)
			) {
				this.#clearIndicator()
				this.#element.removeAttribute(ATTRIBUTE_NAMES.veneer.drag.over)
			}
		} else if (event.type === 'drop') {
			event.preventDefault()
			let moved = false
			try {
				const slot = this.#slot(event, item)
				if (slot) moved = this.#relocate(item, slot.index, 'pointer', owner)
			} finally {
				owner.#finish(moved)
				if (owner !== this) this.#finish(false)
			}
		} else if (event.type === 'dragenter' || event.type === 'dragover') {
			event.preventDefault()
			if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
			if (!this.#element.hasAttribute(ATTRIBUTE_NAMES.veneer.drag.over))
				this.#element.setAttribute(ATTRIBUTE_NAMES.veneer.drag.over, '')
			this.#indicate(event, item)
		}
	}

	#slot(event: MouseEvent, item: HTMLElement): VeneerDragSlotResult | undefined {
		const children = this.#children()
		const owner = this.#session ? this : (this.#visitor ?? this.#owner())
		const session = owner && owner.#session
		if (!owner || !session || !owner.#fresh(session)) return undefined
		const slot = findSlot({
			boxes: children.map((child) => child.getBoundingClientRect()),
			point: { x: event.clientX, y: event.clientY },
			axis: this.#axis(),
			sources: owner === this ? session.from : [],
		})
		if (!slot || item !== session.anchor) return undefined
		const remaining = children.filter(
			(child) => !session.members.some((member) => member === child),
		)
		const projected = [
			...remaining.slice(0, slot.index),
			...session.members,
			...remaining.slice(slot.index),
		]
		return owner === this && projected.every((child, index) => child === children[index])
			? undefined
			: slot
	}

	#indicate(event: MouseEvent, item: HTMLElement): void {
		const slot = this.#slot(event, item)
		const owner = this.#session ? this : (this.#visitor ?? this.#owner())
		const members = owner?.element && owner.#session ? owner.#session.members : [item]
		const remaining = this.#children().filter(
			(child) => !members.some((member) => member === child),
		)
		const adjacent = slot ? (remaining[slot.index] ?? remaining.at(-1)) : undefined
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
		this.#indicator = adjacent
		adjacent.setAttribute(ATTRIBUTE_NAMES.veneer.drag.insert, slot.edge)
	}

	#command(event: MouseEvent, item: HTMLElement): void {
		if (item.getAttribute('aria-disabled') === 'true' || this.#item || this.#touch) return
		const realm = this.#element.ownerDocument.defaultView ?? window
		const button =
			event.target instanceof realm.Element
				? event.target.closest('button[command][commandfor]')
				: null
		if (!button || !item.contains(button)) return
		const command = button.getAttribute('command')
		if (
			!command ||
			!['--previous', '--next', '--first', '--last', '--backward', '--forward'].includes(command)
		)
			return
		const session = this.#resolve(item)
		if (!session) return
		if (command === '--previous') this.#move(session, this.#step(session, false), 'command')
		else if (command === '--next') this.#move(session, this.#step(session, true), 'command')
		else if (command === '--first') this.#move(session, 0, 'command')
		else if (command === '--last')
			this.#move(session, session.children.length - session.members.length, 'command')
		else if (command === '--backward' || command === '--forward')
			this.#cross(session, command === '--forward', 'command')
	}

	#keyboard(event: KeyboardEvent, item: HTMLElement): void {
		if (event.key === 'Escape') {
			this.end()
			return
		}
		if (
			item.getAttribute('aria-disabled') === 'true' ||
			!event.altKey ||
			event.ctrlKey ||
			event.metaKey ||
			event.shiftKey ||
			event.isComposing ||
			this.#item ||
			this.#touch
		)
			return
		const target = event.target
		const realm = this.#element.ownerDocument.defaultView ?? window
		if (
			!(target instanceof realm.HTMLElement) ||
			(target !== item && target.getAttribute('draggable') !== 'true')
		)
			return
		if (item.getAttribute('draggable') !== 'true' && !item.querySelector('[draggable="true"]'))
			return
		const { horizontal, reversed } = this.#axis()
		const previous = horizontal ? 'ArrowLeft' : 'ArrowUp'
		const next = horizontal ? 'ArrowRight' : 'ArrowDown'
		const backward = horizontal ? 'ArrowUp' : 'ArrowLeft'
		const forward = horizontal ? 'ArrowDown' : 'ArrowRight'
		if (![previous, next, backward, forward].includes(event.key)) return
		const session = this.#resolve(item)
		if (!session) return
		if (event.key === backward || event.key === forward) {
			if (this.#cross(session, event.key === forward, 'keyboard')) event.preventDefault()
			return
		}
		if (event.key !== previous && event.key !== next) return
		event.preventDefault()
		this.#move(session, this.#step(session, (event.key === next) !== reversed), 'keyboard')
	}

	#step(session: VeneerDragSession, forward: boolean): number {
		if (!this.#fresh(session)) return -1
		const first = session.from[0]
		const last = session.from.at(-1)
		if (first === undefined || last === undefined) return -1
		const sibling = session.children[forward ? last + 1 : first - 1]
		if (!sibling) return -1
		const remaining = session.children.filter(
			(child) => !session.members.some((member) => child === member),
		)
		return remaining.indexOf(sibling) + (forward ? 1 : 0)
	}

	#cross(
		session: VeneerDragSession,
		forward: boolean,
		by: VeneerDragEventMap['move']['detail']['by'],
	): boolean {
		const group = this.#group().filter(
			(controller) => !session.members.some((member) => member.contains(controller.#element)),
		)
		const index = group.indexOf(this)
		const target = index === -1 ? undefined : group[index + (forward ? 1 : -1)]
		if (!target) return false
		this.#move(session, Math.min(session.from[0] ?? 0, target.#children().length), by, target)
		return true
	}

	#move(
		session: VeneerDragSession,
		to: number,
		by: VeneerDragEventMap['move']['detail']['by'],
		target: VeneerDrag = this,
	): void {
		const children = target.#children()
		const remaining = children.filter(
			(child) => !session.members.some((member) => child === member),
		)
		const projected = [...remaining.slice(0, to), ...session.members, ...remaining.slice(to)]
		if (
			to < 0 ||
			to > remaining.length ||
			(target === this && projected.every((child, index) => child === children[index])) ||
			!this.#fresh(session)
		)
			return
		if (!this.#admit(session)) return
		let moved = false
		try {
			moved = target.#relocate(session.anchor, to, by, this)
		} finally {
			this.#finish(moved)
		}
	}

	// Both controllers stay guarded until callbacks and DOM reactions unwind.
	#relocate(
		item: HTMLElement,
		to: number,
		by: VeneerDragEventMap['move']['detail']['by'],
		owner: VeneerDrag,
	): boolean {
		const session = owner.#session
		if (
			!session ||
			item !== session.anchor ||
			!owner.#fresh(session) ||
			owner.#mutating ||
			this.#mutating
		)
			return false
		const children = Object.freeze(this.#children())
		const remaining = children.filter(
			(child) => !session.members.some((member) => member === child),
		)
		if (!Number.isInteger(to) || to < 0 || to > remaining.length) return false
		const targetOrder = [...remaining.slice(0, to), ...session.members, ...remaining.slice(to)]
		if (owner === this && children.every((child, index) => child === targetOrder[index]))
			return false
		const sourceOrder =
			owner === this
				? targetOrder
				: session.children.filter((child) => !session.members.some((member) => member === child))
		const targetKeys = this.#commit ? readDragKeys(this.#element) : undefined
		const sourceKeys = session.keys
		const anchor = item.getAttribute(ATTRIBUTE_NAMES.veneer.drag.key)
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
		owner.#mutating = true
		this.#mutating = true
		const targetKeyOrder =
			targetKeys && keys ? targetKeys.filter((key) => !keys.includes(key)) : undefined
		const before = targetKeyOrder?.[to]
		if (targetKeyOrder && keys) targetKeyOrder.splice(to, 0, ...keys)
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
		}
		let moved = false
		try {
			if (
				emitEvent(this.#element, VENEER_DRAG_EVENTS.move, {
					anchor: item,
					members: session.members,
					source: owner.#element,
					from: session.from,
					to,
					by,
				}).defaultPrevented ||
				!this.#eligible(owner, session) ||
				!owner.#fresh(session) ||
				!this.#matches(children)
			)
				return false
			const reference = remaining[to] ?? null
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
				if (
					!accepted ||
					!this.#eligible(owner, session) ||
					!sourceResult ||
					!targetResult ||
					sourceResult.length !== sourceKeyOrder.length ||
					targetResult.length !== targetKeyOrder.length ||
					sourceResult.some((key, index) => key !== sourceKeyOrder[index]) ||
					targetResult.some((key, index) => key !== targetKeyOrder[index])
				)
					return false
			} else {
				let sourceProjection = [...session.children]
				let targetProjection = owner === this ? sourceProjection : [...children]
				for (const member of session.members) {
					if (
						!this.#eligible(owner, session) ||
						!owner.#matches(sourceProjection) ||
						!this.#matches(targetProjection) ||
						member.contains(this.#element) ||
						member.parentElement !== owner.#element ||
						(reference !== null && reference.parentElement !== this.#element)
					)
						return false
					const nextSource = sourceProjection.filter((child) => child !== member)
					const nextTarget =
						owner === this ? nextSource : targetProjection.filter((child) => child !== member)
					const index = reference === null ? nextTarget.length : nextTarget.indexOf(reference)
					nextTarget.splice(index, 0, member)
					if (owner === this) sourceProjection = nextTarget
					else sourceProjection = nextSource
					targetProjection = nextTarget
					if (typeof this.#element.moveBefore === 'function') {
						const result = attempt(() => this.#element.moveBefore(member, reference))
						if (!result.success) {
							const realm = this.#element.ownerDocument.defaultView ?? window
							if (!(result.error instanceof realm.DOMException)) throw result.error
							if (!this.#eligible(owner, session)) return false
							this.#element.insertBefore(member, reference)
						}
					} else this.#element.insertBefore(member, reference)
					if (
						!this.#eligible(owner, session) ||
						!owner.#matches(sourceProjection) ||
						!this.#matches(targetProjection)
					)
						return false
				}
				if (!owner.#matches(sourceOrder) || !this.#matches(targetOrder)) return false
			}
			moved = true
			return true
		} finally {
			try {
				owner.#finish(moved, true)
				if (this !== owner && this.#ending) this.#finish(false, true)
			} finally {
				owner.#mutating = false
				this.#mutating = false
			}
		}
	}

	#eligible(owner: VeneerDrag, session: VeneerDragSession): boolean {
		return (
			!this.destroyed &&
			!owner.destroyed &&
			!this.#ending &&
			!owner.#ending &&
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

	#restore(session: VeneerDragSession): void {
		const realm = this.#element.ownerDocument.defaultView ?? window
		const focus = session.focus
		if (
			!(focus instanceof realm.HTMLElement) ||
			!session.members.some((member) => member.contains(focus)) ||
			focus.matches(':focus')
		)
			return
		if (focus.isConnected) focus.focus({ preventScroll: true })
		else {
			const key = session.keys?.[session.children.indexOf(session.anchor)]
			const replacement = Array.from(this.#element.children).find(
				(child) => key && child.getAttribute(ATTRIBUTE_NAMES.veneer.drag.key) === key,
			)
			if (replacement instanceof realm.HTMLElement)
				(replacement.querySelector<HTMLElement>('[draggable="true"]') ?? replacement).focus({
					preventScroll: true,
				})
		}
	}

	#clearIndicator(): void {
		const indicator = this.#indicator
		this.#indicator = undefined
		indicator?.removeAttribute(ATTRIBUTE_NAMES.veneer.drag.insert)
	}

	#finish(moved: boolean, settling = false): void {
		if (this.#finishing) {
			if (this.destroyed) this.#release()
			return
		}
		if (this.#mutating && !settling && !this.destroyed) {
			this.#ending = true
			return
		}
		const item = this.#item
		const session = this.#session
		const destination = this.#destination
		const target = destination?.controller ?? this.#hover ?? this
		const mutating = this.#mutating
		const receiving = target.#mutating
		this.#mutating = true
		target.#mutating = true
		this.#finishing = true
		try {
			this.#release()
			if (moved && session && !this.destroyed && !target.destroyed) {
				target.#restore(session)
				if (
					!this.destroyed &&
					!target.destroyed &&
					target.#output.previousElementSibling !== target.#element
				)
					target.#element.after(target.#output)
			}
			if (target !== this && target.#ending) target.#finish(false, true)
			let outcome: VeneerDragOutcome = 'unchanged'
			if (session) {
				const sourceOriginal = session.keys
					? this.#ordered(session.keys)
					: this.#matches(session.children)
				const targetOriginal =
					!destination ||
					target === this ||
					(destination.keys
						? target.#ordered(destination.keys)
						: target.#matches(destination.children))
				const accepted =
					moved &&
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
				outcome = accepted
					? 'moved'
					: sourceOriginal && targetOriginal
						? 'unchanged'
						: 'interrupted'
				if (accepted && destination) {
					const sentence = target.#describe({
						count: session.members.length,
						position: destination.to + 1,
						total: destination.target.length,
						label: target === this ? '' : target.#label(),
					})
					window.clearTimeout(target.#announcement)
					target.#output.value = ''
					target.#announced = target.#children()
					target.#announcement = window.setTimeout(() => {
						target.#announcement = undefined
						if (!target.destroyed && target.#announced && target.#matches(target.#announced))
							target.#output.value = sentence
					}, 0)
					// The source no longer holds the items its earlier sentence reported.
					if (target !== this) {
						window.clearTimeout(this.#announcement)
						this.#output.value = ''
						this.#announced = undefined
					}
				}
			}
			this.#item = undefined
			this.#session = undefined
			this.#destination = undefined
			if (item && session && !this.destroyed)
				emitEvent(this.#element, VENEER_DRAG_EVENTS.end, {
					anchor: item,
					members: session.members,
					outcome,
				})
		} finally {
			this.#ending = false
			this.#finishing = false
			this.#mutating = mutating
			target.#mutating = receiving
		}
	}

	#release(): void {
		const touch = this.#touch
		this.#touch = undefined
		touch?.session.abort()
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
			member.removeAttribute(ATTRIBUTE_NAMES.veneer.drag.dragging)
		if (session?.keys) {
			const keys = session.from.map((index) => session.keys?.[index])
			for (const host of new Set([this.#element, target ? target.#element : undefined])) {
				for (const child of Array.from(host?.children ?? [])) {
					const key = child.getAttribute(ATTRIBUTE_NAMES.veneer.drag.key)
					if (key && keys.includes(key)) child.removeAttribute(ATTRIBUTE_NAMES.veneer.drag.dragging)
				}
			}
		}
	}
}

import type { ComponentContext } from './types.js'
import type {
	DragEventMap,
	DragInterface,
	DragOptions,
	DragSlotInput,
	DragSlotResult,
	DragCommitHandler,
} from './types.js'
import { attempt } from '@orkestrel/contract'
import { bindEventMap, emitEvent } from './helpers.js'
import { DRAG_DEFAULTS, DRAG_EVENTS, DRAG_SLOP } from './constants.js'
import { computeScroll, findSlot, readDragKeys } from './helpers.js'

/** Owns a list's native drag session, cancelable moves, and position announcement. */
export class Drag implements DragInterface {
	#element: HTMLElement
	#context: ComponentContext<Drag>
	#commit: DragCommitHandler | undefined
	#lifetime = new AbortController()
	#unbind: () => void
	#output: HTMLOutputElement
	#item: HTMLElement | undefined
	#indicator: Element | undefined
	#hover: Drag | undefined
	#visitor: Drag | undefined
	#pressed: Element | undefined
	#touch: { readonly press: PointerEvent; readonly session: AbortController } | undefined
	#receiving = false

	/**
	 * Registers a list and places its owned polite position output after it.
	 * @param element - List whose direct children are sortable items.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Initial lifecycle hooks.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<Drag>,
		options: DragOptions = DRAG_DEFAULTS,
	) {
		this.#element = element
		this.#context = context
		this.#commit = options.commit
		context.own(this)
		this.#unbind = bindEventMap(element, DRAG_EVENTS, options.on)
		this.#output = element.ownerDocument.createElement('output')
		this.#output.setAttribute('aria-live', 'polite')
		this.#output.setAttribute('aria-atomic', 'true')
		this.#output.setAttribute('aria-label', 'Sort status')
		element.after(this.#output)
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
	 * Ends an outstanding drag without moving its item.
	 * @param native - If `true`, leaves a touch or pen session active; if `false`, ends either session. Default: `false`.
	 */
	end(native = false): void {
		if (native && (this.#touch || (this.#visitor && !this.#item))) return
		this.#pressed = undefined
		this.#finish(false)
	}

	/** Releases hooks, the live output, drag state, and registry ownership. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.end()
		this.#output.remove()
		this.#unbind()
		this.#context.release(this)
	}

	#children(): readonly Element[] {
		return Array.from(this.#element.children)
	}

	// Document order is the group order that the crossing keys and the transfer commands walk.
	#group(): readonly Drag[] {
		const group = this.#element.getAttribute('data-vn-drag')
		const realm = this.#element.ownerDocument.defaultView ?? window
		const controllers: Drag[] = []
		if (!group) return controllers
		for (const host of this.#element.ownerDocument.querySelectorAll('[data-vn-drag]')) {
			const controller =
				host instanceof realm.HTMLElement && host.getAttribute('data-vn-drag') === group
					? this.#peer(host)
					: undefined
			if (controller) controllers.push(controller)
		}
		return controllers
	}

	#peer(host: HTMLElement): Drag | undefined {
		if (!this.#context.admits(host)) return undefined
		const peer =
			this.#context.component(host) ?? (this.#commit ? undefined : new Drag(host, this.#context))
		return peer && peer.#commit === this.#commit && peer.#context.admits(this.#element)
			? peer
			: undefined
	}

	// The grabbed attribute identifies a transferred item, so no payload or shared record carries it.
	#owner(): Drag | undefined {
		if (!this.#touch && this.#item?.parentElement === this.#element) return this
		const group = this.#element.getAttribute('data-vn-drag')
		const realm = this.#element.ownerDocument.defaultView ?? window
		if (!group) return undefined
		for (const item of this.#element.ownerDocument.querySelectorAll('[data-vn-dragging]')) {
			const host = item.parentElement
			if (
				!(host instanceof realm.HTMLElement) ||
				host === this.#element ||
				host.getAttribute('data-vn-drag') !== group
			)
				continue
			const owner = this.#peer(host)
			if (owner && !owner.#touch && owner.#item === item) return owner
		}
		return undefined
	}

	#axis(): DragSlotInput['axis'] {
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
			if (!target.#element.hasAttribute('data-vn-over'))
				target.#element.setAttribute('data-vn-over', '')
			target.#indicate(event, item)
		}
	}

	// Capture waits for the slop so that a tap keeps its click target, and it sits on the host so that
	// a move of the item keeps it.
	#begin(event: PointerEvent, press: PointerEvent): HTMLElement | undefined {
		if (Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) <= DRAG_SLOP)
			return undefined
		const realm = this.#element.ownerDocument.defaultView ?? window
		let item = press.target instanceof realm.Element ? press.target : null
		while (item && item.parentElement !== this.#element) item = item.parentElement
		const capture = item
			? attempt(() => this.#element.setPointerCapture(press.pointerId))
			: undefined
		if (capture && !capture.success && !(capture.error instanceof realm.DOMException))
			throw capture.error
		if (
			!capture?.success ||
			!(item instanceof realm.HTMLElement) ||
			emitEvent(this.#element, DRAG_EVENTS.start, { item }).defaultPrevented ||
			this.destroyed ||
			item.parentElement !== this.#element ||
			this.#touch?.press !== press
		) {
			if (this.#touch?.press === press) this.#finish(false)
			return undefined
		}
		this.#item = item
		item.setAttribute('data-vn-dragging', '')
		return item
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
	#under(event: PointerEvent, item: HTMLElement): Drag | undefined {
		const document = this.#element.ownerDocument
		const realm = document.defaultView ?? window
		const host = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-vn-drag]')
		if (!(host instanceof realm.HTMLElement) || item.contains(host)) return undefined
		if (host === this.#element) return this
		const group = this.#element.getAttribute('data-vn-drag')
		if (!group || host.getAttribute('data-vn-drag') !== group) return undefined
		return this.#peer(host)
	}

	#leave(): void {
		this.#visitor = undefined
		this.#clearIndicator()
		this.#element.removeAttribute('data-vn-over')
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
		if (
			emitEvent(this.#element, DRAG_EVENTS.start, { item }).defaultPrevented ||
			this.destroyed ||
			item.parentElement !== this.#element
		) {
			event.preventDefault()
			return
		}
		this.#item = item
		if (event.dataTransfer) {
			event.dataTransfer.effectAllowed = 'move'
			event.dataTransfer.dropEffect = 'move'
			const box = item.getBoundingClientRect()
			event.dataTransfer.setDragImage(item, event.clientX - box.left, event.clientY - box.top)
		}
		item.setAttribute('data-vn-dragging', '')
	}

	#target(event: DragEvent): void {
		const owner = this.#owner()
		const item = owner && owner.#item
		if (!owner || !item || item.contains(this.#element)) return
		const realm = this.#element.ownerDocument.defaultView ?? window
		if (event.type === 'dragleave') {
			if (
				!(event.relatedTarget instanceof realm.Node) ||
				!this.#element.contains(event.relatedTarget)
			) {
				this.#clearIndicator()
				this.#element.removeAttribute('data-vn-over')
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
			if (!this.#element.hasAttribute('data-vn-over'))
				this.#element.setAttribute('data-vn-over', '')
			this.#indicate(event, item)
		}
	}

	#slot(event: MouseEvent, item: HTMLElement): DragSlotResult | undefined {
		const children = this.#children()
		const source = children.indexOf(item)
		return findSlot({
			boxes: children.map((child) => child.getBoundingClientRect()),
			point: { x: event.clientX, y: event.clientY },
			axis: this.#axis(),
			source: source === -1 ? undefined : source,
		})
	}

	#indicate(event: MouseEvent, item: HTMLElement): void {
		const slot = this.#slot(event, item)
		const remaining = this.#children().filter((child) => child !== item)
		const adjacent = slot ? (remaining[slot.index] ?? remaining.at(-1)) : undefined
		if (!slot || !adjacent) {
			this.#clearIndicator()
			return
		}
		if (this.#indicator === adjacent && adjacent.getAttribute('data-vn-insert') === slot.edge)
			return
		this.#clearIndicator()
		this.#indicator = adjacent
		adjacent.setAttribute('data-vn-insert', slot.edge)
	}

	#command(event: MouseEvent, item: HTMLElement): void {
		if (item.getAttribute('aria-disabled') === 'true' || this.#item || this.#touch) return
		const realm = this.#element.ownerDocument.defaultView ?? window
		const button =
			event.target instanceof realm.Element
				? event.target.closest('button[command][commandfor]')
				: null
		if (!button || !item.contains(button)) return
		const children = this.#children()
		const from = children.indexOf(item)
		const command = button.getAttribute('command')
		if (command === '--previous') this.#move(item, from - 1, 'command')
		else if (command === '--next') this.#move(item, from + 1, 'command')
		else if (command === '--first') this.#move(item, 0, 'command')
		else if (command === '--last') this.#move(item, children.length - 1, 'command')
		else if (command === '--backward' || command === '--forward')
			this.#cross(item, command === '--forward', 'command')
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
		if (event.key === backward || event.key === forward) {
			if (this.#cross(item, event.key === forward, 'keyboard')) event.preventDefault()
			return
		}
		if (event.key !== previous && event.key !== next) return
		event.preventDefault()
		const children = this.#children()
		const to = children.indexOf(item) + ((event.key === next) !== reversed ? 1 : -1)
		this.#move(item, to, 'keyboard')
	}

	#cross(item: HTMLElement, forward: boolean, by: DragEventMap['move']['detail']['by']): boolean {
		const group = this.#group().filter((controller) => !item.contains(controller.#element))
		const index = group.indexOf(this)
		const target = index === -1 ? undefined : group[index + (forward ? 1 : -1)]
		if (!target) return false
		this.#move(
			item,
			Math.min(this.#children().indexOf(item), target.#children().length),
			by,
			target,
		)
		return true
	}

	#move(
		item: HTMLElement,
		to: number,
		by: DragEventMap['move']['detail']['by'],
		target: Drag = this,
	): void {
		const from = this.#children().indexOf(item)
		const last = target.#children().filter((child) => child !== item).length
		if (from < 0 || (target === this && from === to) || to < 0 || to > last) return
		if (
			emitEvent(this.#element, DRAG_EVENTS.start, { item }).defaultPrevented ||
			this.destroyed ||
			item.parentElement !== this.#element
		)
			return
		this.#item = item
		let moved = false
		try {
			moved = target.#relocate(item, to, by, this)
		} finally {
			this.#finish(moved)
		}
	}

	// The target emits move and announces, while the owner's session holds the item and emits its end.
	#relocate(
		item: HTMLElement,
		to: number,
		by: DragEventMap['move']['detail']['by'],
		owner: Drag,
	): boolean {
		const source = owner.#element
		const from = owner.#children().indexOf(item)
		if (from < 0 || (owner === this && from === to)) return false
		const children = this.#children()
		const snapshot = this.#snapshot(owner)
		const sourceKeys = this.#commit ? readDragKeys(source) : undefined
		const targetKeys = this.#commit ? readDragKeys(this.#element) : undefined
		const key = sourceKeys?.[from]
		if (
			this.#commit &&
			(!sourceKeys ||
				!targetKeys ||
				key === undefined ||
				(owner !== this &&
					new Set([...sourceKeys, ...targetKeys]).size !== sourceKeys.length + targetKeys.length))
		)
			return false
		if (
			emitEvent(this.#element, DRAG_EVENTS.move, { item, source, from, to, by }).defaultPrevented ||
			this.destroyed ||
			owner.destroyed ||
			(this.#commit && (!source.isConnected || !this.#element.isConnected)) ||
			!this.#context.admits(source) ||
			!owner.#context.admits(this.#element) ||
			this.#commit !== owner.#commit ||
			owner.#item !== item
		)
			return false
		// An observer that renders synchronously owns the changed order.
		const current = this.#snapshot(owner)
		if (
			current.length !== snapshot.length ||
			current.some((child, index) => child !== snapshot[index])
		)
			return false
		const remaining = children.filter((child) => child !== item)
		const reference = remaining[to] ?? null
		if (this.#commit && sourceKeys && targetKeys && key !== undefined) {
			const sourceCurrent = readDragKeys(source)
			const targetCurrent = readDragKeys(this.#element)
			if (
				!sourceCurrent ||
				!targetCurrent ||
				sourceCurrent.some((value, index) => value !== sourceKeys[index]) ||
				targetCurrent.some((value, index) => value !== targetKeys[index])
			)
				return false
			const targetOrder = targetKeys.filter((value) => value !== key)
			const before = targetOrder[to]
			targetOrder.splice(to, 0, key)
			const sourceOrder = owner === this ? targetOrder : sourceKeys.filter((value) => value !== key)
			const focus = source.ownerDocument.activeElement
			const focused = focus !== null && item.contains(focus)
			const accepted = this.#commit(
				Object.freeze({ key, source, target: this.#element, before, from, to, by }),
			)
			const sourceResult = readDragKeys(source)
			const targetResult = readDragKeys(this.#element)
			if (
				!accepted ||
				this.destroyed ||
				owner.destroyed ||
				!source.isConnected ||
				!this.#element.isConnected ||
				!this.#context.admits(source) ||
				!owner.#context.admits(this.#element) ||
				owner.#item !== item ||
				!sourceResult ||
				!targetResult ||
				sourceResult.length !== sourceOrder.length ||
				targetResult.length !== targetOrder.length ||
				sourceResult.some((value, index) => value !== sourceOrder[index]) ||
				targetResult.some((value, index) => value !== targetOrder[index])
			)
				return false
			const realm = source.ownerDocument.defaultView ?? window
			if (focused && focus instanceof realm.HTMLElement && !focus.matches(':focus')) {
				const replacement = this.#element.children[to]
				if (focus.isConnected) focus.focus({ preventScroll: true })
				else if (replacement instanceof realm.HTMLElement)
					replacement.focus({ preventScroll: true })
			}
		} else if (typeof this.#element.moveBefore === 'function') {
			const result = attempt(() => this.#element.moveBefore(item, reference))
			if (!result.success) {
				const realm = this.#element.ownerDocument.defaultView ?? window
				if (!(result.error instanceof realm.DOMException)) throw result.error
				this.#insert(item, reference)
			}
		} else this.#insert(item, reference)
		if (this.#output.previousElementSibling !== this.#element) this.#element.after(this.#output)
		const position = `position ${to + 1} of ${remaining.length + 1}`
		const label = owner === this ? '' : this.#label()
		this.#output.value = label ? `Moved to ${label}, ${position}` : `Moved to ${position}`
		return true
	}

	// The target host separates the two lists, so an item a listener moves across them changes the reading.
	#snapshot(owner: Drag): readonly Element[] {
		return owner === this
			? this.#children()
			: [...owner.#children(), this.#element, ...this.#children()]
	}

	#insert(item: HTMLElement, reference: Element | null): void {
		const focus = this.#element.ownerDocument.activeElement
		this.#element.insertBefore(item, reference)
		const realm = this.#element.ownerDocument.defaultView ?? window
		if (focus instanceof realm.HTMLElement && item.contains(focus))
			focus.focus({ preventScroll: true })
	}

	#clearIndicator(): void {
		this.#indicator?.removeAttribute('data-vn-insert')
		this.#indicator = undefined
	}

	#finish(moved: boolean): void {
		const hover = this.#hover
		this.#hover = undefined
		if (hover && hover !== this) hover.#leave()
		const item = this.#item
		const touch = this.#touch
		this.#item = undefined
		this.#touch = undefined
		touch?.session.abort()
		if (touch && this.#element.hasPointerCapture(touch.press.pointerId))
			this.#element.releasePointerCapture(touch.press.pointerId)
		this.#leave()
		item?.removeAttribute('data-vn-dragging')
		if (item && !this.destroyed) emitEvent(this.#element, DRAG_EVENTS.end, { item, moved })
	}
}

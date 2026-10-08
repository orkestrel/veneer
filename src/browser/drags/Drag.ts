import type { ComponentContext } from '../types.js'
import type {
	DragEventMap,
	DragInterface,
	DragOptions,
	DragSlotInput,
	DragSlotResult,
} from './types.js'
import { attempt } from '@orkestrel/contract'
import { bindEventMap, emitEvent } from '../helpers.js'
import { DRAG_DEFAULTS, DRAG_EVENTS } from './constants.js'
import { findSlot } from './helpers.js'

/** Owns a list's native drag session, cancelable moves, and position announcement. */
export class Drag implements DragInterface {
	#element: HTMLElement
	#context: ComponentContext<Drag>
	#lifetime = new AbortController()
	#unbind: () => void
	#output: HTMLOutputElement
	#item: HTMLElement | undefined
	#indicator: Element | undefined
	#pressed: Element | undefined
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
			} else if (event instanceof realm.MouseEvent && event.type === 'click') {
				this.#command(event, item)
			} else if (event instanceof realm.KeyboardEvent) {
				this.#keyboard(event, item)
			} else if (event instanceof realm.DragEvent) {
				if (event.type === 'dragstart') this.#start(event, item)
				else if (event.type === 'dragend') this.end()
				else if (this.#item?.parentElement === this.#element) {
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
							const slot = this.#slot(event)
							if (slot && this.#item) moved = this.#relocate(this.#item, slot.index, 'pointer')
						} finally {
							this.#finish(moved)
						}
					} else if (event.type === 'dragenter' || event.type === 'dragover') {
						event.preventDefault()
						if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
						if (!this.#element.hasAttribute('data-vn-over'))
							this.#element.setAttribute('data-vn-over', '')
						this.#indicate(event)
					}
				}
			}
		} finally {
			this.#receiving = false
		}
	}

	/** Ends an outstanding drag without moving its item. */
	end(): void {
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

	#start(event: DragEvent, item: HTMLElement): void {
		this.#finish(false)
		const realm = this.#element.ownerDocument.defaultView ?? window
		const target =
			this.#pressed && item.contains(this.#pressed)
				? this.#pressed
				: event.target instanceof realm.Element
					? event.target
					: undefined
		this.#pressed = undefined
		const handle = target?.closest('[draggable="true"]')
		const control = target?.closest(
			'input, textarea, select, button, a[href], [contenteditable]:not([contenteditable="false"])',
		)
		if (
			item.getAttribute('aria-disabled') === 'true' ||
			!handle ||
			(handle !== item && !item.contains(handle)) ||
			(handle === item && item.querySelector('[draggable="true"]')) ||
			(control && control !== item && control !== handle)
		) {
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

	#slot(event: DragEvent): DragSlotResult | undefined {
		const children = this.#children()
		return findSlot({
			boxes: children.map((child) => child.getBoundingClientRect()),
			point: { x: event.clientX, y: event.clientY },
			axis: this.#axis(),
			source: this.#item ? children.indexOf(this.#item) : -1,
		})
	}

	#indicate(event: DragEvent): void {
		const slot = this.#slot(event)
		const remaining = this.#children().filter((child) => child !== this.#item)
		const item = slot ? (remaining[slot.index] ?? remaining.at(-1)) : undefined
		if (!slot || !item) {
			this.#clearIndicator()
			return
		}
		if (this.#indicator === item && item.getAttribute('data-vn-insert') === slot.edge) return
		this.#clearIndicator()
		this.#indicator = item
		item.setAttribute('data-vn-insert', slot.edge)
	}

	#command(event: MouseEvent, item: HTMLElement): void {
		if (item.getAttribute('aria-disabled') === 'true' || this.#item) return
		const realm = this.#element.ownerDocument.defaultView ?? window
		const button =
			event.target instanceof realm.Element
				? event.target.closest('button[command][commandfor]')
				: null
		if (!button || !item.contains(button)) return
		const children = this.#children()
		const from = children.indexOf(item)
		let to: number
		switch (button.getAttribute('command')) {
			case '--previous':
				to = from - 1
				break
			case '--next':
				to = from + 1
				break
			case '--first':
				to = 0
				break
			case '--last':
				to = children.length - 1
				break
			default:
				return
		}
		this.#move(item, to, 'command')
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
			this.#item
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
		if (event.key !== previous && event.key !== next) return
		event.preventDefault()
		const children = this.#children()
		const to = children.indexOf(item) + ((event.key === next) !== reversed ? 1 : -1)
		this.#move(item, to, 'keyboard')
	}

	#move(item: HTMLElement, to: number, by: DragEventMap['move']['detail']['by']): void {
		const children = this.#children()
		const from = children.indexOf(item)
		if (from < 0 || from === to || to < 0 || to >= children.length) return
		if (
			emitEvent(this.#element, DRAG_EVENTS.start, { item }).defaultPrevented ||
			this.destroyed ||
			item.parentElement !== this.#element
		)
			return
		this.#item = item
		let moved = false
		try {
			moved = this.#relocate(item, to, by)
		} finally {
			this.#finish(moved)
		}
	}

	#relocate(item: HTMLElement, to: number, by: DragEventMap['move']['detail']['by']): boolean {
		const children = this.#children()
		const from = children.indexOf(item)
		if (from < 0 || from === to) return false
		if (
			emitEvent(this.#element, DRAG_EVENTS.move, { item, from, to, by }).defaultPrevented ||
			this.destroyed ||
			this.#item !== item
		)
			return false
		// An observer that renders synchronously owns the changed order.
		const current = this.#children()
		if (
			current.length !== children.length ||
			current.some((child, index) => child !== children[index])
		)
			return false
		const remaining = children.filter((child) => child !== item)
		const reference = remaining[to] ?? null
		if (typeof this.#element.moveBefore === 'function') {
			const result = attempt(() => this.#element.moveBefore(item, reference))
			if (!result.success) {
				const realm = this.#element.ownerDocument.defaultView ?? window
				if (!(result.error instanceof realm.DOMException)) throw result.error
				this.#insert(item, reference)
			}
		} else this.#insert(item, reference)
		if (this.#output.previousElementSibling !== this.#element) this.#element.after(this.#output)
		this.#output.value = `Moved to position ${to + 1} of ${children.length}`
		return true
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
		const item = this.#item
		this.#item = undefined
		this.#clearIndicator()
		this.#element.removeAttribute('data-vn-over')
		item?.removeAttribute('data-vn-dragging')
		if (item && !this.destroyed) emitEvent(this.#element, DRAG_EVENTS.end, { item, moved })
	}
}

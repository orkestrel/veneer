import type {
	ComponentContext,
	EngineProjection,
	VeneerSplitterAnatomy,
	VeneerSplitterChange,
	VeneerSplitterGesture,
	VeneerSplitterInterface,
	VeneerSplitterOptions,
} from './types.js'
import { attempt, isFiniteNumber } from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, VeneerError } from '@src/core'
import { VENEER_SPLITTER_DEFAULTS, VENEER_SPLITTER_EVENTS } from './constants.js'
import {
	bindEventMap,
	emitEngineEvent,
	isVisible,
	projectEngineProperty,
	readSplitterAnatomy,
	readSplitterGeometry,
	restoreEngineProperties,
} from './helpers.js'
import { isRealmPointerEvent } from './validators.js'

/** Owns physical paired-pane resize, accessible collapse, and captured-gesture rollback. */
export class VeneerSplitter implements VeneerSplitterInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerSplitterInterface>
	#anatomy: VeneerSplitterAnatomy
	#options: typeof VENEER_SPLITTER_DEFAULTS & VeneerSplitterOptions
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#projections: readonly EngineProjection[] = []
	// Owns the committed percentage projected onto the DOM; external projection writes do not change the committed size.
	#size: number
	#expanded: number
	// Retains the captured gesture's origin and rollback state, which the DOM and platform do not expose.
	#gesture: VeneerSplitterGesture | undefined
	#resizeObserver: ResizeObserver | undefined
	#mutationObserver: MutationObserver | undefined
	#busy = false

	/**
	 * Validates direct anatomy and projects the separator's accessible contract.
	 * @param element - Marked paired-pane host, which may initially be hidden.
	 * @param context - Component registry ownership.
	 * @param options - Expanded percentage bounds, axis, collapse, and hooks, which override the host's markup leaves.
	 * @throws Thrown for invalid anatomy or options; partial projections are restored.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerSplitterInterface>,
		options: VeneerSplitterOptions = {},
	) {
		this.#element = element
		this.#context = context
		this.#anatomy = readSplitterAnatomy(element)
		this.#options = Object.freeze({ ...VENEER_SPLITTER_DEFAULTS, ...this.#markup(), ...options })
		const resolved = this.#options
		if (
			!isFiniteNumber(resolved.min) ||
			!isFiniteNumber(resolved.max) ||
			resolved.min <= 0 ||
			resolved.min >= resolved.max ||
			resolved.max >= 100 ||
			!isFiniteNumber(resolved.size) ||
			resolved.size < resolved.min ||
			resolved.size > resolved.max ||
			!isFiniteNumber(resolved.step) ||
			resolved.step <= 0 ||
			resolved.step > 100 ||
			typeof resolved.vertical !== 'boolean' ||
			typeof resolved.collapsible !== 'boolean'
		)
			throw new VeneerError(
				'SPLITTER_OPTIONS',
				'The splitter requires finite expanded bounds, an in-range size, and a positive step',
			)
		this.#size = resolved.size
		this.#expanded = resolved.size
		try {
			context.own(this)
			this.#unbind = bindEventMap(element, VENEER_SPLITTER_EVENTS, resolved.on)
			this.#project()
			const separator = this.#anatomy.separator
			const realm = element.ownerDocument.defaultView ?? window
			const settings = { signal: this.#lifetime.signal }
			separator.addEventListener('pointerdown', (event) => this.#start(event), settings)
			separator.addEventListener('pointermove', (event) => this.#move(event), settings)
			separator.addEventListener(
				'pointerup',
				(event) => {
					if (event.pointerId === this.#gesture?.pointer) this.#finish(false)
				},
				settings,
			)
			for (const name of ['pointercancel', 'lostpointercapture'])
				separator.addEventListener(
					name,
					(event) => {
						if (isRealmPointerEvent(event) && event.pointerId === this.#gesture?.pointer)
							this.#finish(true)
					},
					settings,
				)
			separator.addEventListener('keydown', (event) => this.#keyboard(event), settings)
			element.ownerDocument.addEventListener(
				'keydown',
				(event) => {
					if (event.key === 'Escape' && this.resizing) {
						event.preventDefault()
						this.#finish(true)
					}
				},
				settings,
			)
			realm.addEventListener('blur', () => this.#finish(true), settings)
			realm.addEventListener('resize', () => this.#checkGeometry(), settings)
			realm.addEventListener('scroll', () => this.#checkGeometry(), { ...settings, capture: true })
			element.ownerDocument.addEventListener(
				'visibilitychange',
				() => {
					if (element.ownerDocument.hidden) this.#finish(true)
				},
				settings,
			)
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the paired-pane host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Returns the primary pane's distributable-space percentage. */
	get size(): number {
		return this.#size
	}
	/** Reports whether the primary pane is collapsed. */
	get collapsed(): boolean {
		return this.#size === 0
	}
	/** Reports an active captured pointer gesture. */
	get resizing(): boolean {
		return this.#gesture !== undefined
	}

	/**
	 * Proposes an expanded finite percentage clamped to the configured bounds.
	 * @param size - Requested primary percentage.
	 * @returns Whether a change committed.
	 * @throws Thrown for a nonfinite percentage.
	 */
	resize(size: number): boolean {
		if (!isFiniteNumber(size))
			throw new VeneerError('SPLITTER_SIZE', 'The requested pane percentage must be finite')
		if (this.resizing) return false
		return this.#change(Math.max(this.#options.min, Math.min(this.#options.max, size)), 'api')
	}

	/**
	 * Proposes primary collapse and preserves its expanded ratio.
	 * @returns Whether a change committed.
	 */
	collapse(): boolean {
		if (!this.#options.collapsible || this.resizing) return false
		return this.#change(0, 'api')
	}

	/**
	 * Restores the last committed expanded ratio.
	 * @returns Whether a change committed.
	 */
	expand(): boolean {
		if (!this.collapsed || this.resizing) return false
		return this.#change(this.#expanded, 'api')
	}

	/** Releases capture, observers, listeners, registry, and still-owned projections without completion events. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		const gesture = this.#gesture
		this.#gesture = undefined
		this.#resizeObserver?.disconnect()
		this.#mutationObserver?.disconnect()
		this.#resizeObserver = undefined
		this.#mutationObserver = undefined
		if (gesture) attempt(() => this.#anatomy.separator.releasePointerCapture(gesture.pointer))
		this.#unbind?.()
		restoreEngineProperties(this.#projections)
		this.#projections = []
		this.#context.release(this)
	}

	// Reads a number only in the HTML valid floating-point grammar; any other text is NaN, which validation refuses.
	#number(name: string): number {
		const text = this.#element.getAttribute(name) ?? ''
		return /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][-+]?\d+)?$/u.test(text) ? Number(text) : NaN
	}

	// Reads each leaf the host declares; a size, bound, or step that is not a valid number reaches validation and throws.
	#markup(): VeneerSplitterOptions {
		const element = this.#element
		const names = ATTRIBUTE_NAMES.veneer.splitter
		return {
			...(element.hasAttribute(names.size) ? { size: this.#number(names.size) } : {}),
			...(element.hasAttribute(names.min) ? { min: this.#number(names.min) } : {}),
			...(element.hasAttribute(names.max) ? { max: this.#number(names.max) } : {}),
			...(element.hasAttribute(names.step) ? { step: this.#number(names.step) } : {}),
			...(element.hasAttribute(names.vertical) ? { vertical: true } : {}),
			...(element.hasAttribute(names.collapsible) ? { collapsible: true } : {}),
		}
	}

	#available(): boolean {
		return (
			!this.destroyed &&
			this.#element.isConnected &&
			this.#anatomy.separator.isConnected &&
			isVisible(this.#element) &&
			isVisible(this.#anatomy.separator) &&
			this.#element.getAttribute('aria-disabled') !== 'true' &&
			this.#anatomy.separator.getAttribute('aria-disabled') !== 'true'
		)
	}

	#change(to: number, by: VeneerSplitterChange['by']): boolean {
		if (this.#busy || !this.#available() || to === this.#size) return false
		this.#busy = true
		try {
			const gesture = this.#gesture
			const change: VeneerSplitterChange = Object.freeze({ from: this.#size, to, by })
			if (
				emitEngineEvent(this.#element, VENEER_SPLITTER_EVENTS.resize, change, true)
					.defaultPrevented ||
				!this.#available() ||
				(by === 'pointer' && this.#gesture !== gesture)
			)
				return false
			if (to === 0 && this.#anatomy.primary.contains(this.#element.ownerDocument.activeElement))
				this.#anatomy.separator.focus({ preventScroll: true })
			if (this.destroyed) return false
			this.#size = to
			if (to > 0) this.#expanded = to
			this.#project()
			if (!this.destroyed)
				emitEngineEvent(this.#element, VENEER_SPLITTER_EVENTS.change, change, false)
			return !this.destroyed
		} finally {
			this.#busy = false
		}
	}

	#project(): void {
		const separator = this.#anatomy.separator
		this.#write(this.#element, '--vn-splitter-size', String(this.#size), 'style')
		this.#write(
			this.#element,
			ATTRIBUTE_NAMES.veneer.splitter.vertical,
			this.#options.vertical ? '' : null,
		)
		this.#write(separator, 'role', 'separator')
		this.#write(separator, 'tabindex', '0')
		this.#write(separator, 'aria-controls', this.#anatomy.primary.id)
		this.#write(separator, 'aria-orientation', this.#options.vertical ? 'horizontal' : 'vertical')
		this.#write(
			separator,
			'aria-valuemin',
			String(this.#options.collapsible ? 0 : this.#options.min),
		)
		this.#write(separator, 'aria-valuemax', String(this.#options.max))
		this.#write(separator, 'aria-valuenow', String(this.#size))
		this.#write(separator, 'aria-valuetext', this.collapsed ? 'Collapsed' : `${this.#size}%`)
		this.#write(this.#anatomy.primary, 'hidden', this.collapsed ? '' : null)
		this.#write(this.#anatomy.primary, 'inert', this.collapsed ? '' : null)
		this.#write(this.#anatomy.secondary, 'hidden', null)
		this.#write(this.#anatomy.secondary, 'inert', null)
	}

	#write(
		element: HTMLElement,
		name: string,
		value: string | null,
		category: EngineProjection['category'] = 'attribute',
	): void {
		if (!this.destroyed)
			this.#projections = projectEngineProperty(this.#projections, element, name, value, category)
	}

	#keyboard(event: KeyboardEvent): void {
		if (
			this.#busy ||
			this.resizing ||
			!this.#available() ||
			event.altKey ||
			event.ctrlKey ||
			event.metaKey ||
			event.shiftKey ||
			event.isComposing
		)
			return
		const size = this.#resolveKeyboardSize(event.key)
		if (size === undefined) return
		event.preventDefault()
		this.#change(size, 'keyboard')
	}

	#resolveKeyboardSize(key: string): number | undefined {
		if (key === 'Home') return this.#options.min
		if (key === 'End') return this.#options.max
		if (key === 'Enter' && this.#options.collapsible) return this.collapsed ? this.#expanded : 0
		const positive = this.#options.vertical ? 'ArrowDown' : 'ArrowRight'
		const negative = this.#options.vertical ? 'ArrowUp' : 'ArrowLeft'
		if (key !== positive && key !== negative) return undefined
		const geometry = readSplitterGeometry(this.#element, this.#anatomy, this.#options.vertical)
		return Math.max(
			this.#options.min,
			Math.min(
				this.#options.max,
				this.#size + (key === positive ? 1 : -1) * geometry.sign * this.#options.step,
			),
		)
	}

	#start(event: PointerEvent): void {
		if (this.#busy || this.resizing || !this.#available() || !event.isPrimary || event.button !== 0)
			return
		const geometry = readSplitterGeometry(this.#element, this.#anatomy, this.#options.vertical)
		if (geometry.available <= 0) return
		this.#busy = true
		try {
			if (
				emitEngineEvent(this.#element, VENEER_SPLITTER_EVENTS.start, { size: this.#size }, true)
					.defaultPrevented ||
				!this.#available()
			)
				return
			const separator = this.#anatomy.separator
			const captured = attempt(() => separator.setPointerCapture(event.pointerId))
			if (!captured.success || !separator.hasPointerCapture(event.pointerId)) return
			if (this.destroyed) {
				attempt(() => separator.releasePointerCapture(event.pointerId))
				return
			}
			event.preventDefault()
			this.#gesture = Object.freeze({
				pointer: event.pointerId,
				coordinate: this.#options.vertical ? event.clientY : event.clientX,
				size: this.#size,
				expanded: this.#expanded,
				geometry,
			})
			this.#write(this.#element, ATTRIBUTE_NAMES.veneer.splitter.resizing, '')
			const realm = this.#element.ownerDocument.defaultView ?? window
			this.#resizeObserver = new realm.ResizeObserver(() => this.#checkGeometry())
			this.#resizeObserver.observe(this.#element)
			this.#mutationObserver = new realm.MutationObserver(() => this.#checkGeometry())
			this.#mutationObserver.observe(this.#element.ownerDocument, {
				childList: true,
				subtree: true,
				attributes: true,
			})
		} finally {
			this.#busy = false
		}
	}

	#move(event: PointerEvent): void {
		const gesture = this.#gesture
		if (!gesture || event.pointerId !== gesture.pointer || this.#busy) return
		this.#checkGeometry()
		if (this.#gesture !== gesture) return
		const coordinate = this.#options.vertical ? event.clientY : event.clientX
		const size =
			gesture.size +
			((coordinate - gesture.coordinate) * gesture.geometry.sign * 100) / gesture.geometry.available
		event.preventDefault()
		this.#change(Math.max(this.#options.min, Math.min(this.#options.max, size)), 'pointer')
	}

	#checkGeometry(): void {
		const gesture = this.#gesture
		if (!gesture) return
		const geometry = readSplitterGeometry(this.#element, this.#anatomy, this.#options.vertical)
		// Expanding a hidden primary adds its flex gap without changing the container geometry.
		if (
			!this.#available() ||
			this.#element.ownerDocument.hidden ||
			Object.keys(gesture.geometry).some(
				(key) =>
					!(key === 'available' && gesture.size === 0) &&
					Math.abs(
						Number(Reflect.get(gesture.geometry, key)) - Number(Reflect.get(geometry, key)),
					) > 0.5,
			)
		)
			this.#finish(true)
	}

	#finish(canceled: boolean): void {
		const gesture = this.#gesture
		if (!gesture || this.destroyed) return
		this.#gesture = undefined
		this.#resizeObserver?.disconnect()
		this.#mutationObserver?.disconnect()
		this.#resizeObserver = undefined
		this.#mutationObserver = undefined
		this.#write(this.#element, ATTRIBUTE_NAMES.veneer.splitter.resizing, null)
		attempt(() => this.#anatomy.separator.releasePointerCapture(gesture.pointer))
		const previous = this.#busy
		this.#busy = true
		try {
			if (canceled && this.#size !== gesture.size) {
				const change: VeneerSplitterChange = Object.freeze({
					from: this.#size,
					to: gesture.size,
					by: 'restore',
				})
				if (
					gesture.size === 0 &&
					this.#anatomy.primary.contains(this.#element.ownerDocument.activeElement)
				)
					this.#anatomy.separator.focus({ preventScroll: true })
				if (this.destroyed) return
				this.#size = gesture.size
				this.#expanded = gesture.expanded
				this.#project()
				emitEngineEvent(this.#element, VENEER_SPLITTER_EVENTS.change, change, false)
			}
			if (!this.destroyed)
				emitEngineEvent(
					this.#element,
					VENEER_SPLITTER_EVENTS.end,
					{ from: gesture.size, to: this.#size, canceled },
					false,
				)
		} finally {
			this.#busy = previous
		}
	}
}

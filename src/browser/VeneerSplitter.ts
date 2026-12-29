import type {
	ComponentContext,
	VeneerProjectionEntry,
	VeneerSplitterAnatomy,
	VeneerSplitterChange,
	VeneerSplitterGesture,
	VeneerSplitterInterface,
	VeneerSplitterOptions,
	VeneerSplitterEventMap,
	VeneerSplitterDescribeHandler,
} from './types.js'
import {
	attempt,
	isFiniteNumber,
	optionalOption,
	resolveOptions,
	pickDefined,
	defaultOption,
	isBoolean,
	whereOf,
} from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, VeneerError } from '@src/core'
import { VENEER_SPLITTER_DEFAULTS, VENEER_SPLITTER_EVENTS } from './constants.js'
import {
	bindEventMap,
	emitVeneerEvent,
	matchesVisibleElement,
	projectVeneerProperty,
	readSplitterAnatomy,
	readSplitterGeometry,
	readSplitterMarkup,
	restoreVeneerProperties,
	buildVeneerError,
	describeSplitterSize,
} from './helpers.js'
import {
	isHTMLElement,
	isRealmPointerEvent,
	isComponentHooks,
	isComponentHandler,
} from './validators.js'

/** Owns physical paired-pane resize, accessible collapse, and captured-gesture rollback. */
export class VeneerSplitter implements VeneerSplitterInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerSplitterInterface>
	#anatomy: VeneerSplitterAnatomy
	#options: Required<Omit<VeneerSplitterOptions, 'on'>>
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#observer: ResizeObserver | undefined
	#projections: readonly VeneerProjectionEntry[] = []
	#awake = false
	#authoredStyle = false
	// Owns the committed percentage projected onto the DOM; external projection writes do not change the committed size.
	#size: number
	#expansion: number
	// Retains the captured gesture's origin and rollback state, which the DOM and platform do not expose.
	#gesture: VeneerSplitterGesture | undefined
	#busy = false

	/**
	 * Validates direct anatomy and projects the separator's accessible contract.
	 * @param element - Marked paired-pane host, which may initially be hidden.
	 * @param context - Component registry ownership.
	 * @param options - Expanded percentage bounds, axis, collapse, and hooks. Each leaf resolves default, then the host's markup, then this record, the last winning; a plugin lays the host's markup over its own record before it constructs.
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
		const resolved = resolveOptions(
			{ ...readSplitterMarkup(element), ...pickDefined(options) },
			{
				size: defaultOption(isFiniteNumber, VENEER_SPLITTER_DEFAULTS.size),
				min: defaultOption(isFiniteNumber, VENEER_SPLITTER_DEFAULTS.min),
				max: defaultOption(isFiniteNumber, VENEER_SPLITTER_DEFAULTS.max),
				step: defaultOption(
					whereOf(isFiniteNumber, (value) => value > 0 && value <= 100),
					VENEER_SPLITTER_DEFAULTS.step,
					{ limit: 'a percentage over 0' },
				),
				vertical: defaultOption(isBoolean, VENEER_SPLITTER_DEFAULTS.vertical),
				collapsible: defaultOption(isBoolean, VENEER_SPLITTER_DEFAULTS.collapsible),
				describe: defaultOption(
					isComponentHandler<VeneerSplitterDescribeHandler>,
					describeSplitterSize,
				),
				on: optionalOption(isComponentHooks<VeneerSplitterEventMap>),
			},
			{
				check: ({ size, min, max }) => {
					if (min <= 0 || min >= max || max >= 100 || size < min || size > max)
						throw new VeneerError(
							'The splitter requires bounds between 0 and 100 percent, and a size inside them',
							{ code: 'SPLITTER_OPTIONS', context: { size, min, max } },
						)
				},
				refuse: (fault) => buildVeneerError(fault, 'VeneerSplitter', 'SPLITTER_OPTIONS'),
			},
		)
		this.#options = resolved
		this.#size = resolved.size
		this.#expansion = resolved.size
		try {
			context.own(this)
			this.#unbind = bindEventMap(element, VENEER_SPLITTER_EVENTS, resolved.on, (fault) =>
				buildVeneerError(fault, 'VeneerSplitter', 'SPLITTER_OPTIONS'),
			)
			const separator = this.#anatomy.separator
			const realm = element.ownerDocument.defaultView ?? window
			this.#observer = new realm.ResizeObserver(() => this.#reconcile())
			this.#observer.observe(separator)
			this.#reconcile()
			const listenerOptions = { signal: this.#lifetime.signal }
			separator.addEventListener('pointerdown', (event) => this.#start(event), listenerOptions)
			separator.addEventListener('pointermove', (event) => this.#move(event), listenerOptions)
			separator.addEventListener('keydown', (event) => this.#keyboard(event), listenerOptions)
			// The document hears the gesture's end in the capture phase, so a separator removed mid-drag still ends it.
			for (const [name, aborted] of new Map([
				['pointerup', false],
				['pointercancel', true],
				['lostpointercapture', true],
			]))
				element.ownerDocument.addEventListener(
					name,
					(event) => {
						if (isRealmPointerEvent(event) && event.pointerId === this.#gesture?.pointer)
							this.#finish(aborted)
					},
					{ ...listenerOptions, capture: true },
				)
			element.ownerDocument.addEventListener(
				'keydown',
				(event) => {
					if (
						event.defaultPrevented ||
						event.isComposing ||
						event.key !== 'Escape' ||
						!this.captured
					)
						return
					event.preventDefault()
					this.#finish(true)
				},
				listenerOptions,
			)
			realm.addEventListener('blur', () => this.#finish(true), listenerOptions)
			realm.addEventListener(
				'resize',
				() => {
					this.#reconcile()
					this.#checkGeometry()
				},
				listenerOptions,
			)
			realm.addEventListener('scroll', () => this.#checkGeometry(), {
				...listenerOptions,
				capture: true,
			})
			element.ownerDocument.addEventListener(
				'visibilitychange',
				() => {
					if (element.ownerDocument.hidden) this.#finish(true)
				},
				listenerOptions,
			)
			// A closed details element hides its body without bubbling toggle or firing a resize on Chromium.
			element.ownerDocument.addEventListener(
				'toggle',
				(event) => {
					if (isHTMLElement(event.target) && event.target.contains(this.#anatomy.separator))
						this.#reconcile()
				},
				{ ...listenerOptions, capture: true },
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
	get captured(): boolean {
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
			throw new VeneerError('The requested pane percentage must be finite', {
				code: 'SPLITTER_SIZE',
			})
		this.#reconcile()
		if (this.captured) return false
		return this.#change(Math.max(this.#options.min, Math.min(this.#options.max, size)), 'api')
	}

	/**
	 * Proposes primary collapse and preserves its expanded ratio.
	 * @returns Whether a change committed.
	 */
	collapse(): boolean {
		this.#reconcile()
		if (!this.#options.collapsible || this.captured) return false
		return this.#change(0, 'api')
	}

	/**
	 * Restores the last committed expanded ratio.
	 * @returns Whether a change committed.
	 */
	expand(): boolean {
		this.#reconcile()
		if (!this.collapsed || this.captured) return false
		return this.#change(this.#expansion, 'api')
	}

	/** Releases capture, observers, listeners, registry, and still-owned projections without completion events. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#observer?.disconnect()
		this.#observer = undefined
		const gesture = this.#gesture
		this.#gesture = undefined
		if (gesture) {
			for (const observer of gesture.observers) observer.disconnect()
			attempt(() => this.#anatomy.separator.releasePointerCapture(gesture.pointer))
		}
		this.#unbind?.()
		this.#release()
		this.#context.release(this)
	}

	#boxed(): boolean {
		return (
			!this.destroyed &&
			this.#element.isConnected &&
			this.#anatomy.separator.isConnected &&
			matchesVisibleElement(this.#element) &&
			matchesVisibleElement(this.#anatomy.separator)
		)
	}

	#available(): boolean {
		return (
			this.#boxed() &&
			this.#element.getAttribute('aria-disabled') !== 'true' &&
			this.#anatomy.separator.getAttribute('aria-disabled') !== 'true'
		)
	}

	#reconcile(): void {
		if (this.destroyed) return
		if (!this.#boxed()) {
			if (this.#gesture !== undefined) this.#checkGeometry()
			if (this.#awake || this.#projections.length > 0) this.#release()
			return
		}
		if (!this.#awake) {
			this.#authoredStyle = this.#element.hasAttribute('style')
			this.#awake = true
			this.#project()
		}
	}

	#release(): void {
		this.#awake = false
		if (this.#projections.length === 0) return
		restoreVeneerProperties(this.#projections)
		this.#projections = []
		// Removing the last inline property leaves an empty style attribute in Chromium on an element that had none.
		if (!this.#authoredStyle && this.#element.getAttribute('style') === '')
			this.#element.removeAttribute('style')
	}

	#change(to: number, by: VeneerSplitterChange['by']): boolean {
		if (this.#busy || !this.#available() || to === this.#size) return false
		this.#busy = true
		try {
			const gesture = this.#gesture
			const change: VeneerSplitterChange = Object.freeze({ from: this.#size, to, by })
			if (
				emitVeneerEvent(this.#element, VENEER_SPLITTER_EVENTS.resize, change, true)
					.defaultPrevented ||
				!this.#available() ||
				(by === 'pointer' && this.#gesture !== gesture)
			) {
				this.#reconcile()
				return false
			}
			if (to === 0 && this.#anatomy.primary.contains(this.#element.ownerDocument.activeElement))
				this.#anatomy.separator.focus({ preventScroll: true })
			if (this.destroyed) return false
			this.#size = to
			if (to > 0) this.#expansion = to
			this.#project()
			if (!this.destroyed)
				emitVeneerEvent(this.#element, VENEER_SPLITTER_EVENTS.change, change, false)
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
			String(this.#options.collapsible ? 0 : Math.round(this.#options.min)),
		)
		this.#write(separator, 'aria-valuemax', String(Math.round(this.#options.max)))
		this.#write(separator, 'aria-valuenow', String(Math.round(this.#size)))
		this.#write(separator, 'aria-valuetext', this.#options.describe(this.#size))
		this.#write(this.#anatomy.primary, 'hidden', this.collapsed ? '' : null)
		this.#write(this.#anatomy.primary, 'inert', this.collapsed ? '' : null)
		this.#write(this.#anatomy.secondary, 'hidden', null)
		this.#write(this.#anatomy.secondary, 'inert', null)
	}

	#write(
		element: HTMLElement,
		name: string,
		value: string | null,
		category: VeneerProjectionEntry['category'] = 'attribute',
	): void {
		if (!this.destroyed)
			this.#projections = projectVeneerProperty(this.#projections, element, name, value, category)
	}

	#keyboard(event: KeyboardEvent): void {
		this.#reconcile()
		if (
			this.#busy ||
			this.captured ||
			!this.#available() ||
			event.defaultPrevented ||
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
		if (key === 'Enter' && this.#options.collapsible) return this.collapsed ? this.#expansion : 0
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
		this.#reconcile()
		if (this.#busy || this.captured || !this.#available() || !event.isPrimary || event.button !== 0)
			return
		const geometry = readSplitterGeometry(this.#element, this.#anatomy, this.#options.vertical)
		if (geometry.span <= 0) return
		this.#busy = true
		try {
			if (
				emitVeneerEvent(this.#element, VENEER_SPLITTER_EVENTS.start, { size: this.#size }, true)
					.defaultPrevented ||
				!this.#available()
			) {
				this.#reconcile()
				return
			}
			const separator = this.#anatomy.separator
			const captured = attempt(() => separator.setPointerCapture(event.pointerId))
			if (!captured.success || !separator.hasPointerCapture(event.pointerId)) return
			if (this.destroyed) {
				attempt(() => separator.releasePointerCapture(event.pointerId))
				return
			}
			event.preventDefault()
			const realm = this.#element.ownerDocument.defaultView ?? window
			const size = new realm.ResizeObserver(() => this.#checkGeometry())
			const state = new realm.MutationObserver(() => this.#checkGeometry())
			this.#gesture = Object.freeze({
				pointer: event.pointerId,
				coordinate: this.#options.vertical ? event.clientY : event.clientX,
				size: this.#size,
				expansion: this.#expansion,
				geometry,
				observers: Object.freeze([size, state]),
			})
			size.observe(this.#element)
			for (const target of [this.#element, separator])
				state.observe(target, { attributes: true, attributeFilter: ['aria-disabled'] })
			this.#write(this.#element, ATTRIBUTE_NAMES.veneer.splitter.captured, '')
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
			((coordinate - gesture.coordinate) * gesture.geometry.sign * 100) / gesture.geometry.span
		event.preventDefault()
		if (this.collapsed && size <= 0) return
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
					!(key === 'span' && gesture.size === 0) &&
					Math.abs(
						Number(Reflect.get(gesture.geometry, key)) - Number(Reflect.get(geometry, key)),
					) > 0.5,
			)
		)
			this.#finish(true)
	}

	#finish(aborted: boolean): void {
		const gesture = this.#gesture
		if (!gesture || this.destroyed) return
		this.#gesture = undefined
		for (const observer of gesture.observers) observer.disconnect()
		const boxed = this.#boxed()
		if (boxed) this.#write(this.#element, ATTRIBUTE_NAMES.veneer.splitter.captured, null)
		attempt(() => this.#anatomy.separator.releasePointerCapture(gesture.pointer))
		const previous = this.#busy
		this.#busy = true
		try {
			if (aborted && this.#size !== gesture.size) {
				const change: VeneerSplitterChange = Object.freeze({
					from: this.#size,
					to: gesture.size,
					by: 'restore',
				})
				if (
					boxed &&
					gesture.size === 0 &&
					this.#anatomy.primary.contains(this.#element.ownerDocument.activeElement)
				)
					this.#anatomy.separator.focus({ preventScroll: true })
				if (this.destroyed) return
				this.#size = gesture.size
				this.#expansion = gesture.expansion
				if (boxed) this.#project()
				else this.#release()
				emitVeneerEvent(this.#element, VENEER_SPLITTER_EVENTS.change, change, false)
			} else if (!boxed) {
				this.#release()
			}
			if (!this.destroyed)
				emitVeneerEvent(
					this.#element,
					VENEER_SPLITTER_EVENTS.end,
					{ from: gesture.size, to: this.#size, aborted },
					false,
				)
		} finally {
			this.#busy = previous
		}
	}
}

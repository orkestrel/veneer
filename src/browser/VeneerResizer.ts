import type {
	ComponentContext,
	VeneerProjectionEntry,
	VeneerResizerAnatomy,
	VeneerResizerChange,
	VeneerResizerGeometry,
	VeneerResizerGesture,
	VeneerResizerInterface,
	VeneerResizerOptions,
	VeneerResizerEventMap,
} from './types.js'
import {
	attempt,
	isFiniteNumber,
	optionalOption,
	resolveOptions,
	defaultOption,
	isNonNegativeNumber,
	whereOf,
} from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, VeneerError } from '@src/core'
import { VENEER_RESIZER_DEFAULTS, VENEER_RESIZER_EVENTS } from './constants.js'
import {
	bindEventMap,
	computeResizerRange,
	computeResizerSizes,
	emitVeneerEvent,
	matchesVisibleElement,
	projectVeneerProperty,
	readResizerAnatomy,
	readResizerGeometry,
	restoreVeneerProperties,
	buildVeneerError,
} from './helpers.js'
import { isRealmPointerEvent, isComponentHooks } from './validators.js'

/** Owns a table's resizable columns: paired width trades, accessible separators, and captured-gesture rollback. */
export class VeneerResizer implements VeneerResizerInterface {
	#element: HTMLTableElement
	#context: ComponentContext<VeneerResizerInterface>
	#anatomy: VeneerResizerAnatomy
	#options: typeof VENEER_RESIZER_DEFAULTS
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#projections: readonly VeneerProjectionEntry[] = []
	#widths: readonly VeneerProjectionEntry[] = []
	// Retains committed percentage trades; neither rendered widths nor platform layout records those choices.
	#sizes: readonly number[] | undefined
	#geometry: VeneerResizerGeometry | undefined
	// Retains the captured gesture's origin and rollback state, which the DOM and platform do not expose.
	#gesture: VeneerResizerGesture | undefined
	#busy = false

	/**
	 * Validates the header anatomy and projects each separator's accessible contract.
	 * @param element - Marked native table, which may initially be hidden.
	 * @param context - Component registry ownership.
	 * @param options - Column minimum, keyboard step, and hooks.
	 * @throws Thrown for invalid anatomy or options; partial projections are restored.
	 */
	constructor(
		element: HTMLTableElement,
		context: ComponentContext<VeneerResizerInterface>,
		options: VeneerResizerOptions = {},
	) {
		this.#element = element
		this.#context = context
		this.#anatomy = readResizerAnatomy(element)
		const resolved = resolveOptions(
			options,
			{
				min: defaultOption(isNonNegativeNumber, VENEER_RESIZER_DEFAULTS.min, {
					limit: 'a width of 0 or more in CSS pixels',
				}),
				step: defaultOption(
					whereOf(isFiniteNumber, (value) => value > 0 && value <= 100),
					VENEER_RESIZER_DEFAULTS.step,
					{ limit: 'a percentage over 0' },
				),
				on: optionalOption(isComponentHooks<VeneerResizerEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerResizer', 'RESIZER_OPTIONS') },
		)
		this.#options = resolved
		try {
			context.own(this)
			this.#unbind = bindEventMap(element, VENEER_RESIZER_EVENTS, resolved.on, (fault) =>
				buildVeneerError(fault, 'VeneerResizer', 'RESIZER_OPTIONS'),
			)
			// A focusable separator is a range control, which a browser reads into its cell's name from
			// content, so a cell with no authored name keeps the name its text gives it.
			for (const separator of this.#anatomy.separators.values()) {
				const cell = separator.parentElement
				if (
					cell !== null &&
					!cell.hasAttribute('aria-label') &&
					!cell.hasAttribute('aria-labelledby')
				)
					this.#write(cell, 'aria-label', cell.textContent.replace(/\s+/gu, ' ').trim())
			}
			this.#measure()
			this.#project()
			const realm = element.ownerDocument.defaultView ?? window
			const listenerOptions = { signal: this.#lifetime.signal }
			for (const [column, separator] of this.#anatomy.separators) {
				separator.addEventListener(
					'pointerdown',
					(event) => this.#start(event, column),
					listenerOptions,
				)
				separator.addEventListener('pointermove', (event) => this.#move(event), listenerOptions)
				separator.addEventListener(
					'keydown',
					(event) => this.#keyboard(event, column),
					listenerOptions,
				)
				separator.addEventListener(
					'dblclick',
					() => {
						if (!this.captured && this.#available(separator)) this.#change(undefined, 'pointer')
					},
					listenerOptions,
				)
				separator.addEventListener(
					'focus',
					() => {
						if (!this.#busy && !this.captured && this.#measure() !== undefined) this.#project()
					},
					listenerOptions,
				)
			}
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
			realm.addEventListener('blur', () => this.#finish(true), listenerOptions)
			realm.addEventListener('resize', () => this.#finish(true), listenerOptions)
			element.ownerDocument.addEventListener(
				'visibilitychange',
				() => {
					if (element.ownerDocument.hidden) this.#finish(true)
				},
				listenerOptions,
			)
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the resizable table. */
	get element(): HTMLTableElement {
		return this.#element
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Returns each header cell's percentage of the header row, absent while the table keeps its authored layout. */
	get sizes(): readonly number[] | undefined {
		return this.#sizes
	}
	/** Reports an active captured pointer gesture. */
	get captured(): boolean {
		return this.#gesture !== undefined
	}

	/**
	 * Proposes a column percentage and gives the difference to the next column, within both columns' minimums.
	 * @param column - Index of a header cell that holds a separator.
	 * @param size - Requested percentage of the header row.
	 * @returns Whether a change committed.
	 * @throws Thrown for a column that holds no separator or a nonfinite percentage.
	 */
	resize(column: number, size: number): boolean {
		const separator = this.#anatomy.separators.get(column)
		if (separator === undefined)
			throw new VeneerError('The column holds no separator', {
				code: 'RESIZER_COLUMN',
				context: { column },
			})
		if (!isFiniteNumber(size))
			throw new VeneerError('The requested column percentage must be finite', {
				code: 'RESIZER_SIZE',
			})
		if (this.captured || !this.#available(separator)) return false
		const geometry = this.#measure()
		return geometry !== undefined && this.#propose(geometry, column, size, 'api')
	}

	/**
	 * Proposes the authored layout and drops every width the resizer holds.
	 * @returns Whether a change committed.
	 */
	clear(): boolean {
		if (this.captured) return false
		return this.#change(undefined, 'api')
	}

	/** Releases capture, listeners, registry, and still-owned projections without completion events. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		const gesture = this.#gesture
		this.#gesture = undefined
		if (gesture)
			attempt(() =>
				this.#anatomy.separators.get(gesture.column)?.releasePointerCapture(gesture.pointer),
			)
		this.#unbind?.()
		restoreVeneerProperties(this.#widths)
		restoreVeneerProperties(this.#projections)
		this.#widths = []
		this.#projections = []
		this.#context.release(this)
	}

	#available(separator?: HTMLElement): boolean {
		return (
			!this.destroyed &&
			this.#element.isConnected &&
			matchesVisibleElement(this.#element) &&
			this.#element.getAttribute('aria-disabled') !== 'true' &&
			(separator === undefined ||
				(separator.isConnected &&
					matchesVisibleElement(separator) &&
					separator.getAttribute('aria-disabled') !== 'true'))
		)
	}

	// Reads the rendered columns. Held widths stand while the rendering matches them within subpixel
	// rounding; a page of wider content that moved a column replaces them with what renders.
	#measure(): VeneerResizerGeometry | undefined {
		if (!this.#available()) return undefined
		const geometry = readResizerGeometry(this.#element, this.#anatomy, this.#options.min)
		if (geometry.width <= 0) return undefined
		const held = this.#sizes
		this.#geometry =
			held !== undefined &&
			held.length === geometry.sizes.length &&
			geometry.sizes.every((size, index) => Math.abs(size - (held[index] ?? 0)) < 0.25)
				? Object.freeze({ ...geometry, sizes: held })
				: geometry
		return this.#geometry
	}

	#propose(
		geometry: VeneerResizerGeometry,
		column: number,
		size: number,
		by: VeneerResizerChange['by'],
	): boolean {
		const to = computeResizerSizes(geometry.sizes, geometry.floors, column, size)
		// A pointer step proposes from the press, so the last measured widths decide what changes. The
		// tolerance takes in the rounding of a sum of shares.
		const measured = this.#geometry?.sizes
		const changed =
			!to.every((entry, index) => Math.abs(entry - (measured?.[index] ?? 0)) <= 1e-6) &&
			this.#change(to, by)
		// A measure can differ from the values that the last change announced.
		if (!changed && !this.captured) this.#project()
		return changed
	}

	#same(first: readonly number[] | undefined, second: readonly number[] | undefined): boolean {
		if (first === undefined || second === undefined) return first === second
		return first.length === second.length && first.every((value, index) => value === second[index])
	}

	#change(to: readonly number[] | undefined, by: VeneerResizerChange['by']): boolean {
		if (this.#busy || !this.#available() || this.#same(to, this.#sizes)) return false
		this.#busy = true
		try {
			const gesture = this.#gesture
			const change: VeneerResizerChange = Object.freeze({ from: this.#sizes, to, by })
			if (
				emitVeneerEvent(this.#element, VENEER_RESIZER_EVENTS.resize, change, true)
					.defaultPrevented ||
				!this.#available() ||
				(by === 'pointer' && this.#gesture !== gesture)
			)
				return false
			this.#commit(to)
			if (!this.destroyed)
				emitVeneerEvent(this.#element, VENEER_RESIZER_EVENTS.change, change, false)
			return !this.destroyed
		} finally {
			this.#busy = false
		}
	}

	#commit(to: readonly number[] | undefined): void {
		this.#sizes = to
		if (to === undefined) {
			restoreVeneerProperties(this.#widths)
			this.#widths = []
			this.#measure()
		} else {
			for (const [index, cell] of this.#anatomy.cells.entries())
				this.#widths = projectVeneerProperty(
					this.#widths,
					cell,
					'width',
					`${to[index] ?? 0}%`,
					'style',
					'important',
				)
			if (this.#geometry !== undefined)
				this.#geometry = Object.freeze({ ...this.#geometry, sizes: to })
		}
		this.#project()
	}

	#project(): void {
		const geometry = this.#geometry
		for (const [column, separator] of this.#anatomy.separators) {
			this.#write(separator, 'role', 'separator')
			this.#write(separator, 'tabindex', '0')
			this.#write(separator, 'aria-orientation', 'vertical')
			if (geometry === undefined) continue
			const size = geometry.sizes[column] ?? 0
			const [low, high] = computeResizerRange(geometry.sizes, geometry.floors, column)
			this.#write(separator, 'aria-valuemin', String(Math.round(low)))
			this.#write(separator, 'aria-valuemax', String(Math.round(high)))
			this.#write(separator, 'aria-valuenow', String(Math.round(size)))
			this.#write(separator, 'aria-valuetext', `${Math.round(size)}%`)
		}
	}

	#write(element: HTMLElement, name: string, value: string | null): void {
		if (!this.destroyed)
			this.#projections = projectVeneerProperty(
				this.#projections,
				element,
				name,
				value,
				'attribute',
			)
	}

	#keyboard(event: KeyboardEvent, column: number): void {
		const separator = this.#anatomy.separators.get(column)
		if (
			this.#busy ||
			this.captured ||
			separator === undefined ||
			!this.#available(separator) ||
			event.altKey ||
			event.ctrlKey ||
			event.metaKey ||
			event.shiftKey ||
			event.isComposing ||
			event.defaultPrevented
		)
			return
		if (event.key === 'Enter') {
			event.preventDefault()
			this.#change(undefined, 'keyboard')
			return
		}
		if (!['Home', 'End', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return
		event.preventDefault()
		const geometry = this.#measure()
		if (geometry === undefined) return
		const [low, high] = computeResizerRange(geometry.sizes, geometry.floors, column)
		const size = geometry.sizes[column] ?? 0
		const positive = geometry.sign > 0 ? 'ArrowRight' : 'ArrowLeft'
		const target =
			event.key === 'Home'
				? low
				: event.key === 'End'
					? high
					: size + (event.key === positive ? 1 : -1) * this.#options.step
		this.#propose(geometry, column, target, 'keyboard')
	}

	#start(event: PointerEvent, column: number): void {
		const separator = this.#anatomy.separators.get(column)
		if (
			this.#busy ||
			this.captured ||
			separator === undefined ||
			!this.#available(separator) ||
			!event.isPrimary ||
			event.button !== 0
		)
			return
		const geometry = this.#measure()
		if (geometry === undefined) return
		this.#busy = true
		try {
			if (
				emitVeneerEvent(this.#element, VENEER_RESIZER_EVENTS.start, { column }, true)
					.defaultPrevented ||
				!this.#available(separator)
			)
				return
			const captured = attempt(() => separator.setPointerCapture(event.pointerId))
			if (!captured.success || !separator.hasPointerCapture(event.pointerId)) return
			if (this.destroyed) {
				attempt(() => separator.releasePointerCapture(event.pointerId))
				return
			}
			event.preventDefault()
			this.#gesture = Object.freeze({
				pointer: event.pointerId,
				coordinate: event.clientX,
				column,
				sizes: this.#sizes,
				geometry,
			})
			this.#write(this.#element, ATTRIBUTE_NAMES.veneer.resizer.captured, '')
			this.#write(separator, ATTRIBUTE_NAMES.veneer.resizer.captured, '')
		} finally {
			this.#busy = false
		}
	}

	#move(event: PointerEvent): void {
		const gesture = this.#gesture
		if (!gesture || event.pointerId !== gesture.pointer || this.#busy) return
		const separator = this.#anatomy.separators.get(gesture.column)
		if (separator === undefined || !this.#available(separator)) return
		event.preventDefault()
		const { geometry, column } = gesture
		const size =
			(geometry.sizes[column] ?? 0) +
			((event.clientX - gesture.coordinate) * geometry.sign * 100) / geometry.width
		this.#propose(geometry, column, size, 'pointer')
	}

	#finish(aborted: boolean): void {
		const gesture = this.#gesture
		if (!gesture || this.destroyed) return
		this.#gesture = undefined
		const separator = this.#anatomy.separators.get(gesture.column)
		this.#write(this.#element, ATTRIBUTE_NAMES.veneer.resizer.captured, null)
		if (separator !== undefined) {
			this.#write(separator, ATTRIBUTE_NAMES.veneer.resizer.captured, null)
			attempt(() => separator.releasePointerCapture(gesture.pointer))
		}
		const previous = this.#busy
		this.#busy = true
		try {
			if (aborted && !this.#same(this.#sizes, gesture.sizes)) {
				const change: VeneerResizerChange = Object.freeze({
					from: this.#sizes,
					to: gesture.sizes,
					by: 'restore',
				})
				this.#commit(gesture.sizes)
				if (!this.destroyed)
					emitVeneerEvent(this.#element, VENEER_RESIZER_EVENTS.change, change, false)
			}
			if (!this.destroyed)
				emitVeneerEvent(
					this.#element,
					VENEER_RESIZER_EVENTS.end,
					{ column: gesture.column, aborted },
					false,
				)
		} finally {
			this.#busy = previous
		}
	}
}

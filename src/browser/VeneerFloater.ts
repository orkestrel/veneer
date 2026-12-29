import type {
	ComponentContext,
	VeneerFloaterAnatomy,
	VeneerFloaterChange,
	VeneerFloaterEventMap,
	VeneerFloaterGesture,
	VeneerFloaterInterface,
	VeneerFloaterOptions,
	VeneerFloaterPlace,
	VeneerFloaterPoint,
	VeneerFloaterSpot,
	VeneerProjectionEntry,
} from './types.js'
import {
	arrayOf,
	attempt,
	defaultOption,
	isBoolean,
	isFiniteNumber,
	isString,
	optionalOption,
	resolveOptions,
	whereOf,
} from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError } from '@src/core'
import {
	VENEER_FLOATER_DEFAULTS,
	VENEER_FLOATER_EVENTS,
	VENEER_FLOATER_LEAD,
	VENEER_FLOATER_SLOP,
} from './constants.js'
import {
	bindEventMap,
	buildVeneerError,
	computeFloaterNearest,
	computeFloaterPress,
	computeFloaterRelease,
	computeFloaterStep,
	emitVeneerEvent,
	isFloaterPlace,
	isFloaterPoint,
	matchesDisabledElement,
	matchesFloaterSpot,
	matchesVisibleElement,
	projectVeneerProperty,
	readFloaterAnatomy,
	readFloaterGeometry,
	readFloaterMarkup,
	resolveFloaterOptions,
	resolveFloaterPoint,
	restoreVeneerProperties,
} from './helpers.js'
import {
	isComponentHooks,
	isHTMLElement,
	isRealmElement,
	isRealmPointerEvent,
} from './validators.js'

/** Owns a movable floater host: its grip gesture, press cycle, arrow steps, toolbar turn, and restoration. */
export class VeneerFloater implements VeneerFloaterInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerFloaterInterface>
	#anatomy: VeneerFloaterAnatomy
	#options: Required<Pick<VeneerFloaterOptions, 'places' | 'free' | 'step'>>
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#projections: readonly VeneerProjectionEntry[] = []
	#turn: readonly VeneerProjectionEntry[] = []
	#authored: VeneerFloaterSpot
	#spot: VeneerFloaterSpot
	#gesture: VeneerFloaterGesture | undefined
	#travelled: number | undefined
	#busy = false

	/**
	 * Validates the host anatomy and options, then projects the resting attributes and optional toolbar turn.
	 * @param element - Marked positioned host holding one named button grip.
	 * @param context - Component registry ownership.
	 * @param options - Initial rest, reachable places, free switch, keyboard step, and hooks. Each leaf resolves default, then the host's markup, then this record, the last winning; a plugin lays the host's markup over its own record before it constructs.
	 * @throws Thrown for invalid anatomy, unnamed grip, or invalid options; partial projections are restored.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerFloaterInterface>,
		options: VeneerFloaterOptions = {},
	) {
		this.#element = element
		this.#context = context
		this.#anatomy = readFloaterAnatomy(element)
		const resolved = resolveOptions(
			resolveFloaterOptions(readFloaterMarkup(element), options),
			{
				place: optionalOption(isFloaterPlace),
				point: optionalOption(isFloaterPoint),
				places: defaultOption(
					whereOf(arrayOf(isFloaterPlace), (list) => list.length > 0),
					VENEER_FLOATER_DEFAULTS.places,
					{ limit: 'one or more grid places' },
				),
				free: defaultOption(isBoolean, VENEER_FLOATER_DEFAULTS.free),
				step: defaultOption(
					whereOf(isFiniteNumber, (value) => value > 0 && value <= 100),
					VENEER_FLOATER_DEFAULTS.step,
					{ limit: 'a percentage over 0' },
				),
				on: optionalOption(isComponentHooks<VeneerFloaterEventMap>),
			},
			{
				check: ({ place, point, places, free }) => {
					if (place !== undefined && point !== undefined)
						throw new VeneerError('The floater takes either a place or a point, never both', {
							code: 'FLOATER_OPTIONS',
							context: { place, point },
						})
					if (point !== undefined && !free)
						throw new VeneerError('A free point requires the free option', {
							code: 'FLOATER_OPTIONS',
							context: { point },
						})
					const initial = place ?? VENEER_FLOATER_DEFAULTS.place
					if (point === undefined && !places.includes(initial))
						throw new VeneerError('The initial place must appear in places', {
							code: 'FLOATER_OPTIONS',
							context: { place: initial, places },
						})
				},
				refuse: (fault) => buildVeneerError(fault, 'VeneerFloater', 'FLOATER_OPTIONS'),
			},
		)
		this.#options = Object.freeze({
			places: Object.freeze([...resolved.places]),
			free: resolved.free,
			step: resolved.step,
		})
		this.#authored =
			resolved.point !== undefined
				? resolveFloaterPoint(resolved.point)
				: (resolved.place ?? VENEER_FLOATER_DEFAULTS.place)
		this.#spot = this.#authored
		try {
			context.own(this)
			this.#unbind = bindEventMap(element, VENEER_FLOATER_EVENTS, resolved.on, (fault) =>
				buildVeneerError(fault, 'VeneerFloater', 'FLOATER_OPTIONS'),
			)
			this.#project()
			const grip = this.#anatomy.grip
			const realm = element.ownerDocument.defaultView ?? window
			const listenerOptions = { signal: this.#lifetime.signal }
			grip.addEventListener('pointerdown', (event) => this.#start(event), listenerOptions)
			grip.addEventListener('pointermove', (event) => this.#move(event), listenerOptions)
			grip.addEventListener('click', (event) => this.#press(event), listenerOptions)
			grip.addEventListener('keydown', (event) => this.#keyboard(event), listenerOptions)
			// The document hears the gesture's end in the capture phase, so a grip removed mid-drag still ends it.
			for (const [name, aborted] of new Map([
				['pointerup', false],
				['pointercancel', true],
				['lostpointercapture', true],
			]))
				element.ownerDocument.addEventListener(
					name,
					(event) => {
						if (isRealmPointerEvent(event) && event.pointerId === this.#gesture?.pointer)
							this.#finish(aborted, event.timeStamp)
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
			// The browser tests the press point after the host left it, so a picture or a draggable item
			// there would start its own drag and cancel the pointer.
			element.ownerDocument.addEventListener(
				'dragstart',
				(event) => {
					if (!this.captured) return
					event.preventDefault()
					event.stopImmediatePropagation()
				},
				{ ...listenerOptions, capture: true },
			)
			element.ownerDocument.addEventListener(
				'focusin',
				(event) => {
					if (
						this.captured &&
						isRealmElement(event.target) &&
						!this.#element.contains(event.target)
					)
						this.#finish(true)
				},
				listenerOptions,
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

	/** Returns the floater host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Returns the named place at rest, absent when resting at a free point. */
	get place(): VeneerFloaterPlace | undefined {
		return isString(this.#spot) ? this.#spot : undefined
	}
	/** Returns the fractions at rest; a named place reports its own pair. */
	get point(): VeneerFloaterPoint {
		return resolveFloaterPoint(this.#spot)
	}
	/** Reports an active captured pointer gesture. */
	get captured(): boolean {
		return this.#gesture !== undefined
	}

	/**
	 * Proposes a rest and writes its attributes when accepted.
	 * @param to - Requested named place or free point of two fractions from 0 to 1.
	 * @returns Whether a change committed.
	 * @throws Thrown for a value that is neither a valid place nor a point of two fractions from 0 to 1: VeneerError with code FLOATER_PLACE.
	 */
	move(to: VeneerFloaterSpot): boolean {
		if (!isFloaterPlace(to) && !isFloaterPoint(to))
			throw new VeneerError('The requested rest must be a grid place or a point from 0 to 1', {
				code: 'FLOATER_PLACE',
				context: { to },
			})
		if (this.destroyed || this.captured || this.#busy) return false
		if (isString(to)) {
			if (!this.#options.places.includes(to)) return false
			return this.#commit(to, 'api')
		}
		if (!this.#options.free) return false
		return this.#commit(resolveFloaterPoint(to), 'api')
	}

	/** Releases capture, observers, listeners, registry, and still-owned projections without completion events. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		const gesture = this.#gesture
		this.#gesture = undefined
		this.#travelled = undefined
		if (gesture) {
			for (const observer of gesture.observers) observer.disconnect()
			attempt(() => this.#anatomy.grip.releasePointerCapture(gesture.pointer))
		}
		this.#unbind?.()
		restoreVeneerProperties(this.#turn)
		this.#turn = []
		restoreVeneerProperties(this.#projections)
		this.#projections = []
		this.#context.release(this)
	}

	#gripAvailable(): boolean {
		const grip = this.#anatomy.grip
		return (
			!this.destroyed &&
			this.#element.isConnected &&
			this.#element.contains(grip) &&
			matchesVisibleElement(this.#element) &&
			matchesVisibleElement(grip) &&
			this.#element.getAttribute('aria-disabled') !== 'true' &&
			!matchesDisabledElement(grip, true) &&
			!grip.matches(':disabled')
		)
	}

	#commit(to: VeneerFloaterSpot, by: VeneerFloaterChange['by']): boolean {
		if (this.#busy || this.destroyed || matchesFloaterSpot(to, this.#spot)) return false
		this.#busy = true
		try {
			const change: VeneerFloaterChange = Object.freeze({ from: this.#spot, to, by })
			if (
				emitVeneerEvent(this.#element, VENEER_FLOATER_EVENTS.move, change, true).defaultPrevented ||
				this.destroyed
			)
				return false
			this.#spot = to
			this.#project()
			if (!this.destroyed)
				emitVeneerEvent(this.#element, VENEER_FLOATER_EVENTS.change, change, false)
			return !this.destroyed
		} finally {
			this.#busy = false
		}
	}

	#project(): void {
		if (isString(this.#spot)) {
			this.#write(this.#element, ATTRIBUTE_NAMES.veneer.floater.place, this.#spot)
			this.#write(this.#element, ATTRIBUTE_NAMES.veneer.floater.inline, null)
			this.#write(this.#element, ATTRIBUTE_NAMES.veneer.floater.block, null)
		} else {
			this.#write(this.#element, ATTRIBUTE_NAMES.veneer.floater.place, null)
			this.#write(this.#element, ATTRIBUTE_NAMES.veneer.floater.inline, String(this.#spot.inline))
			this.#write(this.#element, ATTRIBUTE_NAMES.veneer.floater.block, String(this.#spot.block))
		}
		this.#projectTurn()
	}

	#projectTurn(): void {
		const toolbar = this.#anatomy.toolbar
		if (toolbar === undefined || this.destroyed) return
		const side = this.#spot === 'start' || this.#spot === 'end'
		if (side && this.#turn.length === 0) {
			const group = CLASS_NAMES.bootstrap.components.btn.group
			this.#turn = projectVeneerProperty(
				this.#turn,
				toolbar,
				'aria-orientation',
				'vertical',
				'attribute',
			)
			for (const child of toolbar.children) {
				if (!isHTMLElement(child) || !child.classList.contains(group.base)) continue
				this.#turn = projectVeneerProperty(this.#turn, child, group.base, null, 'class')
				this.#turn = projectVeneerProperty(this.#turn, child, group.vertical, '', 'class')
			}
		} else if (!side && this.#turn.length > 0) {
			restoreVeneerProperties(this.#turn)
			this.#turn = []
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

	#press(event: MouseEvent): void {
		const travelled =
			this.#travelled !== undefined &&
			((isRealmPointerEvent(event) && event.pointerId === this.#travelled) || event.detail > 0)
		this.#travelled = undefined
		if (travelled || this.#busy || this.captured || !this.#gripAvailable()) return
		const next = computeFloaterPress(this.#spot, this.#options.places)
		if (next !== undefined) this.#commit(next, event.detail === 0 ? 'keyboard' : 'pointer')
	}

	#keyboard(event: KeyboardEvent): void {
		if (
			this.#busy ||
			this.captured ||
			!this.#gripAvailable() ||
			event.defaultPrevented ||
			event.altKey ||
			event.ctrlKey ||
			event.metaKey ||
			event.shiftKey ||
			event.isComposing
		)
			return
		if (
			event.key !== 'Home' &&
			event.key !== 'ArrowLeft' &&
			event.key !== 'ArrowRight' &&
			event.key !== 'ArrowUp' &&
			event.key !== 'ArrowDown'
		)
			return
		event.preventDefault()
		if (event.key === 'Home') {
			this.#commit(this.#authored, 'keyboard')
			return
		}
		const realm = this.#element.ownerDocument.defaultView ?? window
		const rtl = realm.getComputedStyle(this.#element).direction === 'rtl'
		const next = computeFloaterStep(this.#spot, event.key, {
			places: this.#options.places,
			free: this.#options.free,
			step: this.#options.step,
			rtl,
		})
		if (next !== undefined) this.#commit(next, 'keyboard')
	}

	#start(event: PointerEvent): void {
		if (event.isPrimary && event.button === 0) this.#travelled = undefined
		if (
			this.#busy ||
			this.captured ||
			!this.#gripAvailable() ||
			event.defaultPrevented ||
			!event.isPrimary ||
			event.button !== 0
		)
			return
		this.#busy = true
		try {
			if (
				emitVeneerEvent(this.#element, VENEER_FLOATER_EVENTS.start, { from: this.#spot }, true)
					.defaultPrevented ||
				!this.#gripAvailable()
			)
				return
			const grip = this.#anatomy.grip
			const captured = attempt(() => grip.setPointerCapture(event.pointerId))
			if (!captured.success || !grip.hasPointerCapture(event.pointerId)) return
			if (this.destroyed) {
				attempt(() => grip.releasePointerCapture(event.pointerId))
				return
			}
			this.#write(this.#element, ATTRIBUTE_NAMES.veneer.floater.captured, '')
			const geometry = readFloaterGeometry(this.#element)
			const start = resolveFloaterPoint(this.#spot)
			this.#write(this.#element, ATTRIBUTE_NAMES.veneer.floater.inline, String(start.inline))
			this.#write(this.#element, ATTRIBUTE_NAMES.veneer.floater.block, String(start.block))
			const realm = this.#element.ownerDocument.defaultView ?? window
			const size = new realm.ResizeObserver(() => this.#checkPresence())
			const state = new realm.MutationObserver(() => this.#checkPresence())
			this.#gesture = Object.freeze({
				pointer: event.pointerId,
				x: event.clientX,
				y: event.clientY,
				origin: this.#spot,
				start,
				current: start,
				moved: false,
				geometry,
				traces: Object.freeze([]),
				observers: Object.freeze([size, state]),
			})
			size.observe(this.#element)
			state.observe(this.#element, {
				childList: true,
				subtree: true,
				attributes: true,
				attributeFilter: ['hidden', 'style', 'class'],
			})
		} finally {
			this.#busy = false
		}
	}

	#move(event: PointerEvent): void {
		const gesture = this.#gesture
		if (!gesture || event.pointerId !== gesture.pointer || this.#busy) return
		if (!this.#element.isConnected || !this.#element.contains(this.#anatomy.grip)) {
			this.#finish(true)
			return
		}
		const dx = event.clientX - gesture.x
		const dy = event.clientY - gesture.y
		const slop = VENEER_FLOATER_SLOP[event.pointerType === 'touch' ? 'coarse' : 'fine']
		if (!gesture.moved && Math.hypot(dx, dy) <= slop) return
		const traces = Object.freeze([
			...gesture.traces.filter(({ time }) => event.timeStamp - time <= VENEER_FLOATER_LEAD.time),
			Object.freeze({ time: event.timeStamp, x: event.clientX, y: event.clientY }),
		])
		const rawInline =
			gesture.geometry.inline > 0
				? gesture.start.inline + (dx * gesture.geometry.sign) / gesture.geometry.inline
				: gesture.start.inline
		const rawBlock =
			gesture.geometry.block > 0
				? gesture.start.block + dy / gesture.geometry.block
				: gesture.start.block
		const clampedInline = Math.max(0, Math.min(1, Math.round(rawInline * 1_000_000) / 1_000_000))
		const clampedBlock = Math.max(0, Math.min(1, Math.round(rawBlock * 1_000_000) / 1_000_000))
		const current = Object.freeze({
			inline: clampedInline === 0 ? 0 : clampedInline,
			block: clampedBlock === 0 ? 0 : clampedBlock,
		})
		this.#gesture = Object.freeze({ ...gesture, moved: true, current, traces })
		this.#write(this.#element, ATTRIBUTE_NAMES.veneer.floater.inline, String(current.inline))
		this.#write(this.#element, ATTRIBUTE_NAMES.veneer.floater.block, String(current.block))
	}

	#checkPresence(): void {
		if (
			this.#gesture &&
			(!this.#element.isConnected ||
				!this.#element.contains(this.#anatomy.grip) ||
				!matchesVisibleElement(this.#element) ||
				this.#element.ownerDocument.hidden)
		)
			this.#finish(true)
	}

	#finish(aborted: boolean, time = 0): void {
		const gesture = this.#gesture
		if (!gesture || this.destroyed) return
		this.#gesture = undefined
		for (const observer of gesture.observers) observer.disconnect()
		this.#write(this.#element, ATTRIBUTE_NAMES.veneer.floater.captured, null)
		attempt(() => this.#anatomy.grip.releasePointerCapture(gesture.pointer))
		if (gesture.moved) this.#travelled = gesture.pointer
		const lost =
			aborted || !this.#element.isConnected || !this.#element.contains(this.#anatomy.grip)
		const previous = this.#busy
		this.#busy = true
		try {
			const resolved =
				lost || !gesture.moved
					? gesture.origin
					: this.#options.free
						? gesture.current
						: computeFloaterNearest(computeFloaterRelease(gesture, time), this.#options.places)
			const differs = !lost && gesture.moved && !matchesFloaterSpot(resolved, gesture.origin)
			const change = differs
				? Object.freeze({ from: gesture.origin, to: resolved, by: 'pointer' as const })
				: undefined
			const vetoed =
				change !== undefined &&
				emitVeneerEvent(this.#element, VENEER_FLOATER_EVENTS.move, change, true).defaultPrevented
			if (this.destroyed) return
			if (change !== undefined && !vetoed) this.#spot = resolved
			this.#project()
			if (change !== undefined && !vetoed && !this.destroyed)
				emitVeneerEvent(this.#element, VENEER_FLOATER_EVENTS.change, change, false)
			if (!this.destroyed)
				emitVeneerEvent(
					this.#element,
					VENEER_FLOATER_EVENTS.end,
					{ from: gesture.origin, to: this.#spot, aborted: lost || vetoed },
					false,
				)
		} finally {
			this.#busy = previous
		}
	}
}

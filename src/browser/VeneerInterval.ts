import type {
	ComponentContext,
	VeneerIntervalAnatomy,
	VeneerIntervalInterface,
	VeneerIntervalOptions,
	VeneerProjectionEntry,
} from './types.js'
import {
	attempt,
	defaultOption,
	isFiniteNumber,
	pickDefined,
	resolveOptions,
	whereOf,
} from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, VeneerError } from '@src/core'
import { VENEER_INTERVAL_DEFAULTS } from './constants.js'
import {
	buildVeneerError,
	computeIntervalValues,
	projectVeneerProperty,
	readIntervalAnatomy,
	readIntervalMarkup,
	restoreVeneerProperties,
} from './helpers.js'
import { isRealmPointerEvent } from './validators.js'

/**
 * Holds two native range inputs on one track so the low value never passes the high value.
 * @example
 * const interval = createVeneerInterval(host, { gap: 5 })
 * interval.low
 */
export class VeneerInterval implements VeneerIntervalInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerIntervalInterface>
	#anatomy: VeneerIntervalAnatomy
	#gap: number
	#lifetime = new AbortController()
	#projections: readonly VeneerProjectionEntry[] = []
	#rereads = new Set<number>()
	// Tracks live values for `input` filtering and committed values for `change` filtering separately,
	// because a native drag fires `input` before `change` with the same value.
	#low: number
	#high: number
	#committedLow: number
	#committedHigh: number
	// Each input from the first `input` of its gesture to its `change`, because a gesture can return to
	// its first value, can end without a `change`, and can overlap the gesture of the other thumb.
	#unsettled = new Set<HTMLInputElement>()
	// Each pointer that is down on an input, because a key or another pointer that arrives before its
	// release interrupts the gesture and does not end it.
	#pointers = new Set<number>()

	/**
	 * Validates the two direct range inputs, resolves `gap`, settles the initial pair, and binds capture listeners.
	 * @param element - Marked `data-vn-interval` host holding two direct horizontal range inputs.
	 * @param context - Component registry ownership.
	 * @param options - Least gap in value units. Resolves default `0`, then the host's `data-vn-gap`, then this record, the last winning; a plugin lays the host's markup over its own record before constructing.
	 * @throws Thrown for invalid anatomy (`INTERVAL_ANATOMY`) or invalid options (`INTERVAL_OPTIONS`); partial projections are restored.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerIntervalInterface>,
		options: VeneerIntervalOptions = {},
	) {
		this.#element = element
		this.#context = context
		this.#anatomy = readIntervalAnatomy(element)
		const resolved = resolveOptions(
			{ ...readIntervalMarkup(element), ...pickDefined(options) },
			{
				gap: defaultOption(
					whereOf(isFiniteNumber, (value) => value >= 0),
					VENEER_INTERVAL_DEFAULTS.gap,
					{ limit: 'a nonnegative finite number' },
				),
			},
			{
				check: ({ gap }) => {
					const span = this.#anatomy.max - this.#anatomy.min
					const step = this.#anatomy.step
					const steps = step === 'any' ? 0 : Math.round(gap / step)
					if (
						gap > span ||
						(step !== 'any' &&
							gap > 0 &&
							(steps < 1 || Math.abs(gap - steps * step) > 1e-9 * step * Math.max(1, steps)))
					)
						throw new VeneerError(
							'The interval gap must be at most the span and a multiple of the step',
							{
								code: 'INTERVAL_OPTIONS',
								context: { gap, span, step },
							},
						)
				},
				refuse: (fault) => buildVeneerError(fault, 'VeneerInterval', 'INTERVAL_OPTIONS'),
			},
		)
		this.#gap = resolved.gap
		this.#low = this.#anatomy.min
		this.#high = this.#anatomy.max
		this.#committedLow = this.#anatomy.min
		this.#committedHigh = this.#anatomy.max
		try {
			this.#settle()
			this.#commit()
			context.own(this)
			const realm = element.ownerDocument.defaultView ?? window
			const capture = { capture: true, signal: this.#lifetime.signal }
			element.addEventListener('input', (event) => this.#receive(event, false), capture)
			element.addEventListener('change', (event) => this.#receive(event, true), capture)
			element.addEventListener('pointerdown', (event) => this.#press(event), capture)
			// A press that precedes construction shows itself by its first move with a button down or by its release.
			element.addEventListener(
				'pointermove',
				(event) => {
					if (event.buttons !== 0) this.#adopt(event)
				},
				capture,
			)
			for (const name of ['pointerup', 'pointercancel'])
				realm.addEventListener(
					name,
					(event) => {
						if (!isRealmPointerEvent(event)) return
						this.#adopt(event)
						this.#pointers.delete(event.pointerId)
					},
					capture,
				)
			element.addEventListener(
				'keydown',
				(event) => {
					if (!event.repeat && this.#owns(event.target)) this.#start()
				},
				capture,
			)
			element.ownerDocument.addEventListener('reset', (event) => this.#reset(event), capture)
			realm.addEventListener(
				'pageshow',
				(event) => {
					if (this.destroyed) return
					// A page that returns from the back-forward cache heard no release while it was away.
					if (event.persisted) this.#pointers.clear()
					this.#settle()
					this.#commit()
					this.#start()
				},
				{ signal: this.#lifetime.signal },
			)
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the marked interval host. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Returns the held low value as a number. */
	get low(): number {
		return this.#low
	}

	/** Returns the held high value as a number. */
	get high(): number {
		return this.#high
	}

	/**
	 * Reads both range inputs after the application wrote one, settles them so high holds and low yields, keeps the values before an open gesture for its closing `change`, and repaints the host percents without dispatching an event.
	 */
	refresh(): void {
		if (this.destroyed) return
		this.#settle()
		this.#commit()
	}

	/** Stops holding values, cancels pending reset rereads, restores authored attributes, and releases registry ownership. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		const realm = this.#element.ownerDocument.defaultView ?? window
		for (const timer of this.#rereads) realm.clearTimeout(timer)
		this.#rereads.clear()
		restoreVeneerProperties(this.#projections)
		this.#projections = []
		this.#context.release(this)
	}

	#settle(): void {
		const [low, high] = computeIntervalValues(
			this.#anatomy.low.valueAsNumber,
			this.#anatomy.high.valueAsNumber,
			this.#anatomy,
			this.#gap,
			'high',
		)
		this.#writeInputs(low, high)
		this.#low = low
		this.#high = high
		this.#project()
	}

	// Commits the value of every input whose gesture is closed.
	#commit(): void {
		if (!this.#unsettled.has(this.#anatomy.low)) this.#committedLow = this.#low
		if (!this.#unsettled.has(this.#anatomy.high)) this.#committedHigh = this.#high
	}

	#close(): void {
		this.#unsettled.clear()
		this.#commit()
	}

	#owns(target: EventTarget | null): boolean {
		return target === this.#anatomy.low || target === this.#anatomy.high
	}

	#press(event: PointerEvent): void {
		if (!this.#owns(event.target)) return
		// A pointer that is down again lost its release, so it holds no gesture.
		this.#pointers.delete(event.pointerId)
		this.#start()
		this.#pointers.add(event.pointerId)
	}

	#start(): void {
		if (this.#pointers.size === 0) this.#close()
	}

	// Opens the gesture of a press that no listener heard. Its first value is unknown, and `NaN` equals
	// no value, so its closing change passes.
	#adopt(event: PointerEvent): void {
		if (this.#pointers.has(event.pointerId)) return
		const [target] = event.composedPath()
		const { low, high } = this.#anatomy
		const input = [low, high].find((entry) => entry === target)
		if (!input) return
		if (input === low) this.#committedLow = Number.NaN
		else this.#committedHigh = Number.NaN
		this.#unsettled.add(input)
		this.#pointers.add(event.pointerId)
	}

	#receive(event: Event, commit: boolean): void {
		if (this.destroyed) return
		const target = event.target
		if (!this.#owns(target)) return
		const isLow = target === this.#anatomy.low
		const prior = commit
			? isLow
				? this.#committedLow
				: this.#committedHigh
			: isLow
				? this.#low
				: this.#high
		const [low, high] = computeIntervalValues(
			this.#anatomy.low.valueAsNumber,
			this.#anatomy.high.valueAsNumber,
			this.#anatomy,
			this.#gap,
			isLow ? 'high' : 'low',
		)
		const held = isLow ? low : high
		this.#writeInputs(low, high)
		this.#low = low
		this.#high = high
		const input = isLow ? this.#anatomy.low : this.#anatomy.high
		if (commit) {
			this.#unsettled.delete(input)
			this.#commit()
		} else this.#unsettled.add(input)
		this.#project()
		if (held === prior) event.stopImmediatePropagation()
	}

	#reset(event: Event): void {
		if (this.destroyed) return
		const target = event.target
		if (
			target === null ||
			(target !== this.#anatomy.low.form && target !== this.#anatomy.high.form)
		)
			return
		const realm = this.#element.ownerDocument.defaultView ?? window
		// Re-read in a macrotask so both native form reset (post-dispatch) and a bound reset (in-event) settle first.
		const timer = realm.setTimeout(() => {
			this.#rereads.delete(timer)
			if (this.destroyed) return
			this.#settle()
			this.#close()
		}, 0)
		this.#rereads.add(timer)
	}

	#writeInputs(low: number, high: number): void {
		if (this.#anatomy.low.valueAsNumber !== low) this.#anatomy.low.value = String(low)
		if (this.#anatomy.high.valueAsNumber !== high) this.#anatomy.high.value = String(high)
	}

	#project(): void {
		if (this.destroyed) return
		const span = this.#anatomy.max - this.#anatomy.min
		const names = ATTRIBUTE_NAMES.veneer.interval
		const start = String(Number((((this.#low - this.#anatomy.min) / span) * 100).toFixed(6)))
		const end = String(Number((((this.#high - this.#anatomy.min) / span) * 100).toFixed(6)))
		this.#projections = projectVeneerProperty(
			this.#projections,
			this.#element,
			names.start,
			start,
			'attribute',
		)
		this.#projections = projectVeneerProperty(
			this.#projections,
			this.#element,
			names.end,
			end,
			'attribute',
		)
	}
}

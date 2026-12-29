import type {
	ComponentContext,
	VeneerTimerInterface,
	VeneerTimerLap,
	VeneerTimerOptions,
	VeneerTimerPhase,
	VeneerTimerEventMap,
	VeneerHoldInterface,
} from './types.js'
import { ATTRIBUTE_NAMES } from '@src/core'
import {
	attempt,
	defaultOption,
	isFiniteNumber,
	optionalOption,
	resolveOptions,
	pickDefined,
	arrayOf,
	isDate,
	whereOf,
} from '@orkestrel/contract'
import { VENEER_TIMER_DEFAULTS, VENEER_TIMER_EVENTS, VENEER_TIMER_UNITS } from './constants.js'
import {
	bindEventMap,
	emitVeneerEvent,
	readLanguage,
	readTimerMarkup,
	renderTimerDuration,
	writeText,
	buildVeneerError,
} from './helpers.js'
import { VeneerHold } from './VeneerHold.js'
import { isComponentHooks, isHTMLElement } from './validators.js'

/** Owns a host's stopwatch, timer, or deadline: its phase, its parts, and what follows at zero. */
export class VeneerTimer implements VeneerTimerInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerTimerInterface>
	#options: typeof VENEER_TIMER_DEFAULTS & VeneerTimerOptions
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#hold: VeneerHoldInterface = new VeneerHold()
	#phase: VeneerTimerPhase = 'idle'
	// The length the timer counts down from; a stopwatch has none.
	#length: number | undefined
	// The clock at zero elapsed while the timer runs, and the elapsed time while it does not.
	#origin = 0
	#elapsed = 0
	#laps: readonly VeneerTimerLap[] = []
	// The time left at the last tick, so a mark reports when the timer crosses it.
	#left = Infinity
	#timeout: number | undefined

	/**
	 * Registers a host, writes its parts, and runs a deadline.
	 * @param element - Host whose descendants carry the `data-vn-timer-text`, `data-vn-timer-value`, `data-vn-timer-word`, and `data-vn-timer-progress` parts.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Length, deadline, marks, what follows, and initial hooks. Each leaf resolves the host's markup, then this record, the last winning.
	 * @throws Thrown for a length or a mark that is not a positive number, a deadline that is no date, or an id that names no element: VeneerError with code TIMER_OPTIONS.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerTimerInterface>,
		options: VeneerTimerOptions = {},
	) {
		const length = whereOf(isFiniteNumber, (value) => value > 0)
		const resolved = resolveOptions(
			{ ...readTimerMarkup(element), ...pickDefined(options) },
			{
				duration: optionalOption(length, { limit: 'a positive number of milliseconds' }),
				deadline: optionalOption(
					whereOf(isDate, (value) => isFiniteNumber(value.getTime())),
					{ limit: 'an instant, which the attribute holds as an ISO date-time' },
				),
				marks: defaultOption(arrayOf(length), VENEER_TIMER_DEFAULTS.marks, {
					limit: 'positive numbers of milliseconds',
				}),
				next: optionalOption(isHTMLElement),
				on: optionalOption(isComponentHooks<VeneerTimerEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerTimer', 'TIMER_OPTIONS') },
		)
		const { duration, deadline, next } = resolved
		const instant = deadline?.getTime()
		this.#element = element
		this.#context = context
		this.#options = resolved
		this.#length = duration ?? (instant === undefined ? undefined : instant - Date.now())
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_TIMER_EVENTS, resolved.on, (fault) =>
				buildVeneerError(fault, 'VeneerTimer', 'TIMER_OPTIONS'),
			)
			element.ownerDocument.addEventListener('visibilitychange', () => this.#tick(), {
				signal: this.#lifetime.signal,
			})
			if (next !== undefined) this.#hold.attributes.acquire(next, 'hidden')
			if (instant === undefined) this.#write()
			else {
				this.#origin = instant - (this.#length ?? 0)
				this.#phase = 'active'
				this.#left = this.time
				this.#tick()
			}
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the timer host. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	get hold(): VeneerHoldInterface {
		return this.#hold
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Returns the phase the last transition reached; teardown pauses a running timer. */
	get phase(): VeneerTimerPhase {
		return this.#phase
	}

	/** Returns the milliseconds the timer shows: the time it ran when it counts up, and the time left when it counts down. */
	get time(): number {
		const elapsed = this.#phase === 'active' ? Date.now() - this.#origin : this.#elapsed
		return Math.max(0, this.#length === undefined ? elapsed : this.#length - elapsed)
	}

	/** Returns the laps since the start, oldest first. */
	get laps(): readonly VeneerTimerLap[] {
		return this.#laps
	}

	/** Runs the timer from the top, whatever a pause, an end, or a lap left. A running timer keeps its time. */
	start(): void {
		if (this.destroyed || this.#phase === 'active' || this.#options.deadline !== undefined) return
		this.#rest()
		this.#enterActive('start')
	}

	/** Holds the time of a running timer, and writes it. */
	pause(): void {
		if (this.destroyed || this.#phase !== 'active' || this.#options.deadline !== undefined) return
		if (this.#length !== undefined && this.time <= 0) {
			this.#end()
			return
		}
		this.#leaveActive('paused')
		this.#write()
		emitVeneerEvent(this.#element, VENEER_TIMER_EVENTS.pause, null, false)
	}

	/** Runs a paused timer on from its time. */
	resume(): void {
		if (this.destroyed || this.#phase !== 'paused') return
		this.#enterActive('resume')
	}

	/** Records a lap of a running stopwatch. A timer that counts down records none. */
	lap(): void {
		if (this.destroyed || this.#phase !== 'active' || this.#length !== undefined) return
		const total = Math.floor(this.time / 100) * 100
		const lap = Object.freeze({ time: total - (this.#laps.at(-1)?.total ?? 0), total })
		this.#laps = Object.freeze([...this.#laps, lap])
		emitVeneerEvent(this.#element, VENEER_TIMER_EVENTS.lap, lap, false)
	}

	/** Returns the timer to idle at the top, drops its laps, and hides what follows. */
	clear(): void {
		if (this.destroyed || this.#phase === 'idle' || this.#options.deadline !== undefined) return
		this.#rest()
		this.#write()
		emitVeneerEvent(this.#element, VENEER_TIMER_EVENTS.clear, null, false)
	}

	/** Removes the timeout and listeners, restores what follows, and releases registry ownership last. */
	destroy(): void {
		if (this.destroyed) return
		if (this.#phase === 'active') this.#leaveActive('paused')
		this.#lifetime.abort()
		this.#unbind?.()
		this.#hold.release()
		this.#context.release(this)
	}

	#enterActive(event: 'start' | 'resume'): void {
		this.#origin = Date.now() - this.#elapsed
		this.#phase = 'active'
		this.#left = this.time
		this.#write()
		emitVeneerEvent(this.#element, VENEER_TIMER_EVENTS[event], null, false)
		this.#tick()
	}

	#rest(): void {
		this.#release()
		this.#phase = 'idle'
		this.#elapsed = 0
		this.#laps = []
	}

	#leaveActive(phase: 'paused' | 'ended'): void {
		this.#release()
		this.#elapsed = Date.now() - this.#origin
		this.#phase = phase
	}

	#end(): void {
		this.#leaveActive('ended')
		this.#write()
		emitVeneerEvent(this.#element, VENEER_TIMER_EVENTS.end, null, false)
	}

	// Reads the clock, writes the parts of a visible page, arms the next change, and reports what was crossed.
	#tick(): void {
		if (this.destroyed || this.#phase !== 'active') return
		this.#release()
		const time = this.time
		const counts = this.#length !== undefined
		if (counts && time <= 0) {
			this.#end()
			return
		}
		const marks = this.#options.marks
		const mark = counts
			? Math.min(...marks.filter((value) => value >= time && value < this.#left))
			: Infinity
		this.#left = time
		const hidden = this.#element.ownerDocument.visibilityState === 'hidden'
		if (!hidden) this.#write()
		if (!hidden || counts) {
			// A hidden page wakes for its marks and its end alone.
			const next = counts
				? time -
					Math.max(
						hidden ? 0 : (Math.ceil(time / 1000) - 1) * 1000,
						...marks.filter((value) => value < time),
					)
				: 1000 - (time % 1000)
			// Browser timers accept only signed 32-bit delays; a longer wait ticks once on the way.
			this.#timeout = (this.#element.ownerDocument.defaultView ?? window).setTimeout(
				() => {
					this.#timeout = undefined
					this.#tick()
				},
				Math.min(2147483647, Math.max(1, next)),
			)
		}
		if (mark !== Infinity) emitVeneerEvent(this.#element, VENEER_TIMER_EVENTS.mark, { mark }, false)
	}

	// Writes the time into every part, and shows what follows at the end alone.
	#write(): void {
		const element = this.#element
		const names = ATTRIBUTE_NAMES.veneer.timer
		const time = this.time
		const counts = this.#length !== undefined
		// A part of a second is still left, so a timer that counts down rounds up and reaches zero at its end.
		const shown = counts ? Math.ceil(time / 1000) * 1000 : time
		const language = readLanguage(element)
		const digits = counts || this.#phase === 'active' ? 0 : 1
		for (const part of element.querySelectorAll(`[${names.text}]`))
			writeText(part, renderTimerDuration(shown, digits))
		// The largest unit the host shows takes the whole count, so no hour is lost where minutes come first.
		const largest = VENEER_TIMER_UNITS.find(
			({ unit }) => element.querySelector(`[${names.value}="${unit}"]`) !== null,
		)
		for (const { unit, span, size } of VENEER_TIMER_UNITS) {
			const whole = Math.floor(shown / span)
			const count = unit === largest?.unit ? whole : whole % size
			for (const part of element.querySelectorAll(`[${names.value}="${unit}"]`))
				writeText(part, String(count).padStart(2, '0'))
			for (const part of element.querySelectorAll(`[${names.word}="${unit}"]`))
				writeText(
					part,
					new Intl.NumberFormat(language, { style: 'unit', unit, unitDisplay: 'long' })
						.formatToParts(count)
						.find(({ type }) => type === 'unit')?.value ?? unit,
				)
		}
		const { duration, next } = this.#options
		if (duration !== undefined)
			for (const bar of element.querySelectorAll<HTMLProgressElement>(
				`progress[${names.progress}]`,
			)) {
				bar.max = duration
				bar.value = time
			}
		if (next !== undefined) next.hidden = this.#phase !== 'ended'
	}

	#release(): void {
		if (this.#timeout === undefined) return
		;(this.#element.ownerDocument.defaultView ?? window).clearTimeout(this.#timeout)
		this.#timeout = undefined
	}
}

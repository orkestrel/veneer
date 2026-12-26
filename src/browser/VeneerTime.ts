import type { ComponentContext } from './types.js'
import type { VeneerTimeInterface, VeneerTimeOptions } from './types.js'
import { ATTRIBUTE_NAMES, VeneerError } from '@src/core'
import { attempt } from '@orkestrel/contract'
import { bindEventMap, computeTimeReading, emitEngineEvent, readTimeMarkup } from './helpers.js'
import { VENEER_TIME_DEFAULTS, VENEER_TIME_EVENTS } from './constants.js'

/** Owns a host's relative text or time of day, boundary timeout, and visibility lifetime. */
export class VeneerTime implements VeneerTimeInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerTimeInterface>
	#options: VeneerTimeOptions
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	// Retains this engine's timer handle; the platform exposes no pending relative-text update query.
	#timeout: number | undefined
	#revision = 0
	// Retains the last refused attribute value, so one refusal reports once until the value changes.
	#invalid: string | undefined

	/**
	 * Registers a host, binds its hooks, and writes its initial text.
	 * @param element - Time host carrying an ISO datetime attribute, which a clock writes itself. The engine runs on any element and reports an unparseable value through `error`.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Clock leaves and initial notification hooks. Each clock leaf resolves the host's markup, then this record, the last winning.
	 * @throws Thrown for a clock other than minute or second, a dial id that names no element, or a zone the browser does not know: VeneerError with code TIME_OPTIONS.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerTimeInterface>,
		options: VeneerTimeOptions = {},
	) {
		const resolved = Object.freeze({
			...VENEER_TIME_DEFAULTS,
			...readTimeMarkup(element),
			...options,
		})
		const { zone } = resolved
		if (zone !== undefined && !attempt(() => computeTimeReading(0, zone)).success)
			throw new VeneerError('The zone must be an IANA time zone the browser knows', {
				code: 'TIME_OPTIONS',
				context: { zone },
			})
		this.#element = element
		this.#context = context
		this.#options = resolved
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_TIME_EVENTS, resolved.on)
			element.ownerDocument.addEventListener(
				'visibilitychange',
				() => {
					if (element.ownerDocument.visibilityState === 'hidden') this.#release()
					else this.write()
				},
				{ signal: this.#lifetime.signal },
			)
			this.write()
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the time host. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Reports whether a timeout is armed. */
	get active(): boolean {
		return this.#timeout !== undefined
	}

	/** Re-reads the instant, writes the text, and re-arms its timeout. */
	write(): void {
		if (this.destroyed) return
		this.#release()
		const revision = ++this.#revision
		if (this.#options.clock !== undefined) {
			this.#tell(revision, this.#options.clock === 'second')
			return
		}
		const attribute = this.#element.getAttribute('datetime') ?? ''
		const instant = new Date(attribute)
		if (Number.isNaN(instant.getTime())) {
			if (this.#invalid !== attribute) {
				this.#invalid = attribute
				emitEngineEvent(
					this.#element,
					VENEER_TIME_EVENTS.error,
					{
						error: new RangeError('The datetime attribute must contain a parseable ISO date-time'),
					},
					false,
				)
			}
			return
		}
		this.#invalid = undefined
		const clock = new Date()
		const difference = instant.getTime() - clock.getTime()
		const earlier = difference < 0 ? instant : clock
		const later = difference < 0 ? clock : instant
		const months =
			(later.getFullYear() - earlier.getFullYear()) * 12 +
			later.getMonth() -
			earlier.getMonth() -
			Number(later.getDate() < earlier.getDate())
		const days =
			(Date.UTC(instant.getFullYear(), instant.getMonth(), instant.getDate()) -
				Date.UTC(clock.getFullYear(), clock.getMonth(), clock.getDate())) /
			86400000
		const { unit, value, span } = this.#measure(difference, months, days)
		const text = new Intl.RelativeTimeFormat(this.#language(), {
			// "Last week" and "next month" name calendar units, which an elapsed length does not reach.
			numeric: unit === 'day' || unit === 'second' ? 'auto' : 'always',
			style: 'long',
		}).format(value, unit)
		if (revision === 1 || this.#element.textContent !== text) {
			this.#element.textContent = text
			emitEngineEvent(this.#element, VENEER_TIME_EVENTS.change, { value, unit }, false)
		}
		if (
			this.destroyed ||
			revision !== this.#revision ||
			this.#element.ownerDocument.visibilityState === 'hidden'
		)
			return
		this.#arm(this.#boundary(instant, clock, difference, unit, value, span))
	}

	/** Removes the timeout and listeners and releases registry ownership last. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#release()
		this.#unbind?.()
		this.#context.release(this)
	}

	#language(): string {
		return (
			this.#element.closest('[lang]')?.getAttribute('lang') ||
			this.#element.ownerDocument.defaultView?.navigator.language ||
			navigator.language
		)
	}

	// Writes the time of day to the host and its dial, and arms the next second or minute.
	#tell(revision: number, seconds: boolean): void {
		const { zone, dial } = this.#options
		const instant = Date.now()
		const text = new Intl.DateTimeFormat(this.#language(), {
			timeZone: zone,
			hour: '2-digit',
			minute: '2-digit',
			...(seconds ? { second: '2-digit' } : {}),
		}).format(instant)
		if (revision === 1 || this.#element.textContent !== text) {
			const { hour, minute, second, offset } = computeTimeReading(instant, zone)
			this.#element.textContent = text
			this.#element.setAttribute(
				'datetime',
				[hour, minute, ...(seconds ? [second] : [])]
					.map((field) => String(field).padStart(2, '0'))
					.join(':'),
			)
			dial?.setAttribute('aria-label', text)
			for (const [hand, turn] of [
				['hour', (hour % 12) * 30 + minute / 2],
				['minute', minute * 6],
				['second', second * 6],
			] as const)
				for (const part of dial?.querySelectorAll(
					`[${ATTRIBUTE_NAMES.veneer.time.hand}="${hand}"]`,
				) ?? [])
					part.setAttribute('transform', `rotate(${turn} 50 50)`)
			emitEngineEvent(
				this.#element,
				VENEER_TIME_EVENTS.tick,
				{ instant, offset: offset - computeTimeReading(instant).offset },
				false,
			)
		}
		const span = seconds ? 1000 : 60_000
		if (revision === this.#revision) this.#arm((Math.floor(instant / span) + 1) * span)
	}

	// Picks the largest unit the difference spans, with the signed value and the unit's length in milliseconds.
	#measure(
		difference: number,
		months: number,
		days: number,
	): { readonly unit: Intl.RelativeTimeFormatUnit; readonly value: number; readonly span: number } {
		const direction = difference < 0 ? -1 : 1
		if (months >= 12)
			return { unit: 'year', value: direction * Math.floor(months / 12), span: 60000 }
		if (months >= 1) return { unit: 'month', value: direction * months, span: 60000 }
		for (const [unit, span] of [
			['week', 604800000],
			// A word such as "tomorrow" names a local day, and a day of 25 hours holds 24 of them.
			...(days === 0 ? [] : ([['day', 86400000]] as const)),
			['hour', 3600000],
			['minute', 60000],
		] as const)
			if (Math.abs(difference) >= span)
				return { unit, value: unit === 'day' ? days : Math.trunc(difference / span), span }
		return { unit: 'second', value: 0, span: 60000 }
	}

	// Returns the instant the written text next changes.
	#boundary(
		instant: Date,
		clock: Date,
		difference: number,
		unit: Intl.RelativeTimeFormatUnit,
		value: number,
		span: number,
	): number {
		const midnight = new Date(clock)
		midnight.setHours(24, 0, 0, 0)
		const deadline =
			unit === 'day'
				? Math.min(
						midnight.getTime(),
						instant.getTime() + (difference < 0 ? 604800000 : 1 - 86400000),
					)
				: unit === 'month' || unit === 'year'
					? Infinity
					: unit === 'second'
						? instant.getTime() + 60000
						: difference < 0
							? Math.min(
									instant.getTime() + (Math.abs(value) + 1) * span,
									// A day of 25 hours counts its last hour, and the next day takes the word.
									unit === 'hour' && value <= -24 ? midnight.getTime() : Infinity,
								)
							: instant.getTime() - value * span + 1
		// Calendar units change at local day boundaries, including short months and leap days.
		while (midnight.getTime() < deadline) {
			const before = instant < midnight ? instant : midnight
			const after = instant < midnight ? midnight : instant
			const count =
				(after.getFullYear() - before.getFullYear()) * 12 +
				after.getMonth() -
				before.getMonth() -
				Number(after.getDate() < before.getDate())
			const next = unit === 'year' ? Math.floor(count / 12) : count
			if (unit === 'month' || unit === 'year' ? next !== Math.abs(value) : count >= 1)
				return midnight.getTime()
			// A day that starts at 01:00, where the clock skips midnight, still hands over at its own start.
			midnight.setHours(24, 0, 0, 0)
		}
		return deadline
	}

	#release(): void {
		if (this.#timeout === undefined) return
		;(this.#element.ownerDocument.defaultView ?? window).clearTimeout(this.#timeout)
		this.#timeout = undefined
	}

	#arm(deadline: number): void {
		if (this.destroyed || this.#element.ownerDocument.visibilityState === 'hidden') return
		// Browser timers accept only signed 32-bit delays; retain the calendar deadline across chunks.
		this.#timeout = (this.#element.ownerDocument.defaultView ?? window).setTimeout(
			() => {
				this.#timeout = undefined
				if (Date.now() < deadline) this.#arm(deadline)
				else this.write()
			},
			Math.min(2147483647, Math.max(1, deadline - Date.now())),
		)
	}
}

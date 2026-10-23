import type { ComponentContext } from './types.js'
import type { VeneerTimeInterface, VeneerTimeOptions } from './types.js'
import { attempt } from '@orkestrel/contract'
import { bindEventMap, emitEngineEvent } from './helpers.js'
import { VENEER_TIME_DEFAULTS, VENEER_TIME_EVENTS } from './constants.js'

/** Owns a host's relative text, boundary timeout, and visibility lifetime. */
export class VeneerTime implements VeneerTimeInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerTimeInterface>
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	// Retains this engine's timer handle; the platform exposes no pending relative-text update query.
	#timeout: number | undefined
	#revision = 0
	// Retains the last refused attribute value, so one refusal reports once until the value changes.
	#invalid: string | undefined

	/**
	 * Registers a host, binds its hooks, and writes its initial relative text.
	 * @param element - Time host carrying an ISO datetime attribute. The engine runs on any element and reports an unparseable value through `error`.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Initial notification hooks.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerTimeInterface>,
		options: VeneerTimeOptions = {},
	) {
		const resolved = Object.freeze({ ...VENEER_TIME_DEFAULTS, ...options })
		this.#element = element
		this.#context = context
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

	/** Re-reads the instant, writes relative text, and re-arms its timeout. */
	write(): void {
		if (this.destroyed) return
		this.#release()
		const revision = ++this.#revision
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
		const { unit, value, span } = this.#measure(difference, months)
		const language =
			this.#element.closest('[lang]')?.getAttribute('lang') ||
			this.#element.ownerDocument.defaultView?.navigator.language ||
			navigator.language
		const text = new Intl.RelativeTimeFormat(language, { numeric: 'auto', style: 'long' }).format(
			value,
			unit,
		)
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

	// Picks the largest unit the difference spans, with the signed value and the unit's length in milliseconds.
	#measure(
		difference: number,
		months: number,
	): { readonly unit: Intl.RelativeTimeFormatUnit; readonly value: number; readonly span: number } {
		const direction = difference < 0 ? -1 : 1
		if (months >= 12)
			return { unit: 'year', value: direction * Math.floor(months / 12), span: 60000 }
		if (months >= 1) return { unit: 'month', value: direction * months, span: 60000 }
		for (const [unit, span] of [
			['week', 604800000],
			['day', 86400000],
			['hour', 3600000],
			['minute', 60000],
		] as const)
			if (Math.abs(difference) >= span) return { unit, value: Math.trunc(difference / span), span }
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
				? midnight.getTime()
				: unit === 'month' || unit === 'year'
					? Infinity
					: unit === 'second'
						? instant.getTime() + 60000
						: difference < 0
							? instant.getTime() + (Math.abs(value) + 1) * span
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
			midnight.setDate(midnight.getDate() + 1)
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

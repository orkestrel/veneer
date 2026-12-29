import type { ComponentContext, VeneerClockEventMap } from './types.js'
import type { VeneerClockInterface, VeneerClockOptions } from './types.js'
import {
	attempt,
	defaultOption,
	isString,
	literalOf,
	optionalOption,
	pickDefined,
	resolveOptions,
} from '@orkestrel/contract'
import { ATTRIBUTE_NAMES } from '@src/core'
import {
	bindEventMap,
	buildVeneerError,
	computeClockTime,
	emitVeneerEvent,
	readClockMarkup,
	readLanguage,
	writeText,
} from './helpers.js'
import { VENEER_CLOCK_DEFAULTS, VENEER_CLOCK_EVENTS } from './constants.js'
import { isComponentHooks, isRealmElement } from './validators.js'

/** Owns a host's time of day, its dial, boundary timeout, and visibility lifetime. */
export class VeneerClock implements VeneerClockInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerClockInterface>
	#options: typeof VENEER_CLOCK_DEFAULTS & VeneerClockOptions
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	// Retains this engine's timer handle; the platform exposes no pending clock-text update query.
	#timeout: number | undefined
	#revision = 0

	/**
	 * Registers a host, binds its hooks, and writes its initial text.
	 * @param element - Clock host, whose `datetime` attribute the engine writes.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Unit, zone, dial, and initial notification hooks. Each leaf resolves default, then the host's markup, then this record, the last winning.
	 * @throws Thrown for a unit other than minute or second, a dial id that names no element, or a zone the browser does not know: VeneerError with code CLOCK_OPTIONS.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerClockInterface>,
		options: VeneerClockOptions = {},
	) {
		this.#options = resolveOptions(
			{ ...readClockMarkup(element), ...pickDefined(options) },
			{
				unit: defaultOption(literalOf('minute', 'second'), VENEER_CLOCK_DEFAULTS.unit, {
					limit: 'minute or second',
				}),
				zone: optionalOption(
					(value): value is string =>
						isString(value) && attempt(() => computeClockTime(0, value)).success,
					{ limit: 'an IANA time zone the browser knows' },
				),
				dial: optionalOption(isRealmElement, { limit: 'an element' }),
				on: optionalOption(isComponentHooks<VeneerClockEventMap>, { limit: 'a record of hooks' }),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerClock', 'CLOCK_OPTIONS') },
		)
		this.#element = element
		this.#context = context
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_CLOCK_EVENTS, this.#options.on, (fault) =>
				buildVeneerError(fault, 'VeneerClock', 'CLOCK_OPTIONS'),
			)
			element.ownerDocument.addEventListener(
				'visibilitychange',
				() => {
					if (element.ownerDocument.visibilityState === 'hidden') this.#release()
					else this.refresh()
				},
				{ signal: this.#lifetime.signal },
			)
			this.refresh()
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the clock host. */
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

	/** Re-reads the time, writes the text and the dial, and re-arms the timeout. */
	refresh(): void {
		if (this.destroyed) return
		this.#release()
		const revision = ++this.#revision
		const { unit, zone, dial } = this.#options
		const seconds = unit === 'second'
		const instant = Date.now()
		const text = new Intl.DateTimeFormat(readLanguage(this.#element), {
			timeZone: zone,
			hour: '2-digit',
			minute: '2-digit',
			...(seconds ? { second: '2-digit' } : {}),
		}).format(instant)
		if (revision === 1 || this.#element.textContent !== text) {
			const { hour, minute, second, offset } = computeClockTime(instant, zone)
			writeText(this.#element, text)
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
					`[${ATTRIBUTE_NAMES.veneer.clock.hand}="${hand}"]`,
				) ?? [])
					part.setAttribute('transform', `rotate(${turn} 50 50)`)
			emitVeneerEvent(
				this.#element,
				VENEER_CLOCK_EVENTS.tick,
				{ instant, offset: offset - computeClockTime(instant).offset },
				false,
			)
		}
		const span = seconds ? 1000 : 60_000
		if (revision === this.#revision) this.#arm((Math.floor(instant / span) + 1) * span)
	}

	/** Removes the timeout and listeners and releases registry ownership last. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#release()
		this.#unbind?.()
		this.#context.release(this)
	}

	#release(): void {
		if (this.#timeout === undefined) return
		;(this.#element.ownerDocument.defaultView ?? window).clearTimeout(this.#timeout)
		this.#timeout = undefined
	}

	// A timeout that fires early finds the same text, writes nothing, and arms the rest.
	#arm(deadline: number): void {
		if (this.destroyed || this.#element.ownerDocument.visibilityState === 'hidden') return
		this.#timeout = (this.#element.ownerDocument.defaultView ?? window).setTimeout(
			() => {
				this.#timeout = undefined
				this.refresh()
			},
			Math.max(1, deadline - Date.now()),
		)
	}
}

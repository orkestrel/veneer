import type {
	ComponentContext,
	VeneerCalendarInterface,
	VeneerCalendarOptions,
	VeneerCalendarRange,
	VeneerCalendarEventMap,
} from './types.js'
import { CLASS_NAMES, VeneerError } from '@src/core'
import {
	attempt,
	isFunction,
	isNumber,
	isRecord,
	isString,
	optionalOption,
	resolveOptions,
	pickDefined,
	defaultOption,
	isBoolean,
	isMap,
	whereOf,
} from '@orkestrel/contract'
import { VENEER_CALENDAR_DEFAULTS, VENEER_CALENDAR_EVENTS } from './constants.js'
import {
	bindEventMap,
	describeCalendarCount,
	emitVeneerEvent,
	matchesDisabledElement,
	readCalendarMarks,
	readCalendarMarkup,
	readLanguage,
	scheduleFormReset,
	shiftCalendarDay,
	shiftCalendarMonth,
	writeText,
	buildVeneerError,
} from './helpers.js'
import {
	isCalendarDay,
	isRealmElement,
	isComponentHooks,
	isComponentHandler,
} from './validators.js'

/** Owns a host's month: the grid of its days, the keys that move over them, and the chosen day or range. */
export class VeneerCalendar implements VeneerCalendarInterface {
	// The months each invoker command moves the view by; the present day takes none.
	static #commands: ReadonlyMap<string, number> = new Map([
		['--previous', -1],
		['--today', 0],
		['--next', 1],
	])
	// Every date is a Gregorian day without a time, so no reader's zone moves it.
	static #format = Object.freeze({ calendar: 'gregory', timeZone: 'UTC' })
	#element: HTMLElement
	#context: ComponentContext<VeneerCalendarInterface>
	#options: typeof VENEER_CALENDAR_DEFAULTS & VeneerCalendarOptions
	// The marks of the record alone; without them, each draw counts those of the markup again.
	#marks: ReadonlyMap<string, number> | undefined
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#table: HTMLTableElement
	#days: ReadonlyMap<string, HTMLButtonElement> = new Map()
	#today = ''
	// The day the calendar opened on, restored on a reset of its enclosing form.
	#origin: string
	// The day that holds the Tab stop, whose month is the one in view.
	#active: string
	#value: VeneerCalendarRange | undefined
	// Whether the next press closes the range that the last one started.
	#open = false
	#clears = 0
	#told: { readonly value: VeneerCalendarRange | undefined; readonly partial: boolean } = {
		value: undefined,
		partial: false,
	}

	/**
	 * Registers a host and draws its month.
	 * @param element - Host that takes the table after its own content.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Month, limits, range, refusals, marks, words, and initial hooks. Each leaf resolves the host's markup, then this record, the last winning.
	 * @throws Thrown for a malformed day or month, an earliest day after the latest one, or a marks id that names no element: VeneerError with code CALENDAR_OPTIONS.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerCalendarInterface>,
		options: VeneerCalendarOptions = {},
	) {
		const resolved = resolveOptions(
			{ ...readCalendarMarkup(element), ...pickDefined(options) },
			{
				month: optionalOption(
					whereOf(isString, (value) => isCalendarDay(`${value}-01`)),
					{ limit: 'a month as YYYY-MM' },
				),
				min: optionalOption(isCalendarDay, { limit: 'a day as YYYY-MM-DD' }),
				max: optionalOption(isCalendarDay, { limit: 'a day as YYYY-MM-DD' }),
				ranged: defaultOption(isBoolean, VENEER_CALENDAR_DEFAULTS.ranged),
				refuse: optionalOption(isComponentHandler<NonNullable<VeneerCalendarOptions['refuse']>>),
				marks: optionalOption(isMap<string, number>),
				describe: optionalOption(
					isComponentHandler<NonNullable<VeneerCalendarOptions['describe']>>,
				),
				on: optionalOption(isComponentHooks<VeneerCalendarEventMap>),
			},
			{
				check: ({ min, max }) => {
					if (min !== undefined && max !== undefined && min > max)
						throw new VeneerError(
							'The earliest day of the calendar must not follow the latest one',
							{
								code: 'CALENDAR_OPTIONS',
								context: { min, max },
							},
						)
				},
				refuse: (fault) => buildVeneerError(fault, 'VeneerCalendar', 'CALENDAR_OPTIONS'),
			},
		)
		this.#element = element
		this.#context = context
		this.#options = resolved
		const { month } = resolved
		this.#marks = options.marks
		this.#today = this.#present()
		this.#origin =
			month === undefined || this.#today.startsWith(month) ? this.#today : `${month}-01`
		this.#active = this.#origin
		this.#table = element.ownerDocument.createElement('table')
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_CALENDAR_EVENTS, resolved.on, (fault) =>
				buildVeneerError(fault, 'VeneerCalendar', 'CALENDAR_OPTIONS'),
			)
			const listenerOptions = { signal: this.#lifetime.signal }
			element.addEventListener('command', (event) => this.#invoke(event), listenerOptions)
			element.ownerDocument.addEventListener('reset', (event) => this.#reset(event), {
				...listenerOptions,
				capture: true,
			})
			this.#table.addEventListener('click', (event) => this.#press(event), listenerOptions)
			this.#table.addEventListener('keydown', (event) => this.#key(event), listenerOptions)
			this.#table.className = CLASS_NAMES.veneer.components.calendar.base
			this.#table.setAttribute('role', 'grid')
			if (resolved.ranged) this.#table.setAttribute('aria-multiselectable', 'true')
			this.#table.createCaption().setAttribute('aria-live', 'polite')
			this.#table.append(
				element.ownerDocument.createElement('thead'),
				element.ownerDocument.createElement('tbody'),
			)
			this.#draw()
			element.append(this.#table)
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the calendar host. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Returns the chosen days, absent when none is chosen. */
	get value(): VeneerCalendarRange | undefined {
		return this.#value
	}

	/** Reports whether a ranged calendar holds its first day and waits for its last; false for a calendar of one day, no choice, and a closed range. */
	get partial(): boolean {
		return this.#open
	}

	/** Returns the month in view as `YYYY-MM`. */
	get month(): string {
		return this.#active.slice(0, 7)
	}

	/**
	 * Chooses a day as a press on it does, through the cancelable select event, and shows its month.
	 * @param day - Day to choose, as `YYYY-MM-DD`.
	 * @returns True if the day was chosen; false when the day or a day of the range is refused, or the select event is prevented.
	 */
	select(day: string): boolean {
		if (this.destroyed || !isCalendarDay(day)) return false
		const former = this.#value
		const start = this.#open ? former?.start : undefined
		const value = Object.freeze(
			start !== undefined && day < start
				? { start: day, end: start }
				: { start: start ?? day, end: day },
		)
		const refused = this.#firstRefused(value)
		if (refused !== undefined) {
			emitVeneerEvent(this.#element, VENEER_CALENDAR_EVENTS.refuse, { value, day: refused }, false)
			return false
		}
		const clears = this.#clears
		const proposal = emitVeneerEvent(this.#element, VENEER_CALENDAR_EVENTS.select, { value }, true)
		// A handler that chose, cleared, or destroyed settled the choice itself.
		if (
			proposal.defaultPrevented ||
			this.destroyed ||
			this.#value !== former ||
			this.#clears !== clears
		)
			return this.#value !== former && this.#holds(value)
		this.#value = value
		this.#open = this.#options.ranged && start === undefined
		this.#show(day)
		// A view handler can clear, choose, or destroy too, and that choice stands and is told one time.
		this.#tell()
		return this.#holds(value)
	}

	/** Drops the choice. */
	clear(): void {
		if (this.destroyed) return
		this.#clears += 1
		if (this.#value === undefined) return
		this.#value = undefined
		this.#open = false
		this.#paint()
		this.#tell()
	}

	/** Reads the marks, the language, and the present day again, asks `refuse` again, and draws the month again. */
	refresh(): void {
		if (this.destroyed) return
		this.#today = this.#present()
		this.#draw()
	}

	/** Removes the table and listeners, and releases registry ownership last. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#unbind?.()
		this.#table.remove()
		this.#context.release(this)
	}

	// Reads the present day in the reader's zone.
	#present(): string {
		const now = new Date()
		return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
			.toISOString()
			.slice(0, 10)
	}

	#firstRefused({ start, end }: VeneerCalendarRange): string | undefined {
		for (let day = start; ; day = shiftCalendarDay(day, 1)) {
			if (this.#refuses(day)) return day
			if (day === end) return undefined
		}
	}

	#refuses(day: string): boolean {
		const { min = day, max = day, refuse } = this.#options
		return day < min || day > max || refuse?.(day) === true
	}

	// Counts the days from the start of the week of the closest language to a day.
	#place(day: string): number {
		const locale = new Intl.Locale(readLanguage(this.#element))
		// A browser without week data starts the week on Monday, as ISO 8601 does.
		const info: unknown =
			'getWeekInfo' in locale && isFunction(locale.getWeekInfo) ? locale.getWeekInfo() : undefined
		const first = isRecord(info) && isNumber(info.firstDay) ? info.firstDay : 1
		return (new Date(`${day}T00:00:00Z`).getUTCDay() - first + 7) % 7
	}

	// Moves the Tab stop to a day, and brings its month into view.
	#show(day: string): void {
		const { month } = this
		this.#active = day
		if (this.month === month) {
			this.#paint()
			return
		}
		this.#draw()
		emitVeneerEvent(this.#element, VENEER_CALENDAR_EVENTS.view, { month: this.month }, false)
	}

	// Draws six weeks whatever the month needs, so the grid keeps its height.
	#draw(): void {
		const document = this.#element.ownerDocument
		const held = this.#table.contains(document.activeElement)
		const language = readLanguage(this.#element)
		const format = VeneerCalendar.#format
		const { caption, tHead: head } = this.#table
		const [body] = this.#table.tBodies
		if (!caption || !head || !body) return
		const first = new Date(`${this.month}-01T00:00:00Z`)
		const place = this.#place(`${this.month}-01`)
		const dates = Array.from({ length: 42 }, (_, index) => {
			const date = new Date(first)
			date.setUTCDate(index + 1 - place)
			return date
		})
		const title = new Intl.DateTimeFormat(language, { ...format, year: 'numeric', month: 'long' })
		const text = title.format(first)
		writeText(caption, text)
		const row = document.createElement('tr')
		for (const date of dates.slice(0, 7)) {
			const cell = document.createElement('th')
			cell.scope = 'col'
			cell.textContent = date.toLocaleDateString(language, { ...format, weekday: 'short' })
			cell.setAttribute(
				'aria-label',
				date.toLocaleDateString(language, { ...format, weekday: 'long' }),
			)
			row.append(cell)
		}
		head.replaceChildren(row)
		const marks = this.#marks ?? readCalendarMarks(this.#element)
		const name = new Intl.DateTimeFormat(language, { ...format, dateStyle: 'full' })
		const numeral = new Intl.NumberFormat(language)
		const days = new Map<string, HTMLButtonElement>()
		const lines = Array.from({ length: 6 }, () => document.createElement('tr'))
		for (const [index, date] of dates.entries()) {
			const cell = lines[Math.floor(index / 7)]?.insertCell()
			const day = date.toISOString().slice(0, 10)
			// A year of more than four digits, or one before the year 0, has no day to choose.
			if (!isCalendarDay(day)) continue
			const button = this.#build(day, marks?.get(day) ?? 0, name.format(date))
			button.querySelector('time')?.append(numeral.format(date.getUTCDate()))
			cell?.append(button)
			days.set(day, button)
		}
		this.#days = days
		body.replaceChildren(...lines)
		this.#paint()
		// Every button is a replacement, so the focus returns to the day that holds the Tab stop.
		if (held) this.#days.get(this.#active)?.focus({ preventScroll: true })
	}

	#build(day: string, count: number, name: string): HTMLButtonElement {
		const document = this.#element.ownerDocument
		const classes = CLASS_NAMES.veneer.components.calendar.day
		const button = document.createElement('button')
		const time = document.createElement('time')
		time.dateTime = day
		button.type = 'button'
		button.classList.add(classes.base)
		button.classList.toggle(classes.outside, !day.startsWith(this.month))
		button.classList.toggle(classes.marked, count > 0)
		const words = count > 0 ? (this.#options.describe ?? describeCalendarCount)(count) : ''
		button.setAttribute('aria-label', words ? `${name}, ${words}` : name)
		if (day === this.#today) button.setAttribute('aria-current', 'date')
		if (this.#refuses(day)) button.setAttribute('aria-disabled', 'true')
		button.append(time)
		return button
	}

	// Writes the choice and the Tab stop onto the days that stand.
	#paint(): void {
		const between = CLASS_NAMES.veneer.components.calendar.day.between
		for (const [day, button] of this.#days) {
			const value = this.#value
			const chosen = value !== undefined && day >= value.start && day <= value.end
			const end = day === value?.start || day === value?.end
			button.classList.toggle(CLASS_NAMES.bootstrap.composables.active, chosen && end)
			button.classList.toggle(between, chosen && !end)
			button.parentElement?.setAttribute('aria-selected', String(chosen))
			button.tabIndex = day === this.#active ? 0 : -1
		}
	}

	#holds(value: VeneerCalendarRange): boolean {
		return !this.destroyed && this.#value?.start === value.start && this.#value.end === value.end
	}

	// Reports the choice where the value or partial state differs from the last one reported.
	#tell(): void {
		const value = this.#value
		const partial = this.#open
		const told = this.#told
		if (
			this.destroyed ||
			(value?.start === told.value?.start &&
				value?.end === told.value?.end &&
				partial === told.partial)
		)
			return
		this.#told = { value, partial }
		emitVeneerEvent(this.#element, VENEER_CALENDAR_EVENTS.change, { value, partial }, false)
	}

	#find(event: Event): string | undefined {
		const button = isRealmElement(event.target) ? event.target.closest('button') : null
		return [...this.#days].find(([, day]) => day === button)?.[0]
	}

	// A refused day still takes the Tab stop, as it takes the focus.
	#press(event: Event): void {
		const day = this.#find(event)
		const value = this.#value
		if (day === undefined || this.select(day) || this.destroyed) return
		// A handler that chose another day keeps its month in view.
		if (this.#value === value) this.#show(day)
	}

	#key(event: KeyboardEvent): void {
		const day = this.#find(event)
		if (
			day === undefined ||
			event.defaultPrevented ||
			event.isComposing ||
			event.ctrlKey ||
			event.altKey ||
			event.metaKey
		)
			return
		const place = this.#place(day)
		const { direction } = (this.#element.ownerDocument.defaultView ?? window).getComputedStyle(
			this.#element,
		)
		const forward = direction === 'rtl' ? -1 : 1
		const months = event.shiftKey ? 12 : 1
		const target = new Map([
			['ArrowLeft', shiftCalendarDay(day, -forward)],
			['ArrowRight', shiftCalendarDay(day, forward)],
			['ArrowUp', shiftCalendarDay(day, -7)],
			['ArrowDown', shiftCalendarDay(day, 7)],
			['Home', shiftCalendarDay(day, -place)],
			['End', shiftCalendarDay(day, 6 - place)],
			['PageUp', shiftCalendarMonth(day, -months)],
			['PageDown', shiftCalendarMonth(day, months)],
		]).get(event.key)
		if (target === undefined) return
		event.preventDefault()
		this.#show(target)
		this.#days.get(this.#active)?.focus()
	}

	#invoke(event: Event): void {
		if (
			'source' in event &&
			isRealmElement(event.source) &&
			matchesDisabledElement(event.source, true)
		)
			return
		const command = 'command' in event && isString(event.command) ? event.command : ''
		const months = VeneerCalendar.#commands.get(command)
		if (months === undefined) return
		this.#show(months === 0 ? this.#today : shiftCalendarMonth(this.#active, months))
	}

	#reset(event: Event): void {
		const form = this.#element.closest('form')
		if (form === null || event.target !== form) return
		scheduleFormReset(form, event, this.#lifetime.signal, () => this.#restore())
	}

	#restore(): void {
		this.#clears += 1
		this.#value = undefined
		this.#open = false
		this.#show(this.#origin)
		this.#tell()
	}
}

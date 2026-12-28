import type {
	VeneerComponentInterface,
	VeneerCalendarInterface,
	VeneerCalendarOptions,
} from '@src/browser'
import { createVeneerCalendar, isCalendarDay, showPane } from '@src/browser'
import { writeState } from '../helpers.js'

/** Says the day, the range, and the loads a person picks in a month, and the free and the taken times of a day; nothing starts on load. */
export class Calendar implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every month and every strip of days inside the host.
	 * @param element - The element that holds the specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		for (const day of element.querySelectorAll<HTMLElement>('[data-calendar-day]')) this.#day(day)
		for (const range of element.querySelectorAll<HTMLElement>('[data-calendar-range]'))
			this.#range(range)
		for (const marks of element.querySelectorAll<HTMLElement>('[data-calendar-marks]'))
			this.#marks(marks)
		for (const slots of element.querySelectorAll<HTMLElement>('[data-calendar-slots]'))
			this.#bind(slots)
	}

	/** Returns the element that holds the specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every calendar and listener, and leaves each line as it stands. */
	destroy(): void {
		this.#lifetime.abort()
	}

	#build(
		specimen: HTMLElement,
		options: VeneerCalendarOptions,
	): VeneerCalendarInterface | undefined {
		const host = specimen.querySelector<HTMLElement>('[data-vn-calendar]')
		if (!host) return undefined
		const calendar = createVeneerCalendar(host, options)
		this.#lifetime.signal.addEventListener('abort', () => calendar.destroy(), { once: true })
		return calendar
	}

	#day(specimen: HTMLElement): void {
		const line = specimen.querySelector<HTMLElement>('[data-vn-tone]')
		if (!line) return
		this.#build(specimen, {
			on: {
				change: ({ detail }) => {
					if (detail.value) writeState(line, `Pickup on ${detail.value.start}.`, 'success')
				},
			},
		})
	}

	// A press that changes nothing reports no event, so the line reads each press after the engine.
	#range(specimen: HTMLElement): void {
		const line = specimen.querySelector<HTMLElement>('[data-vn-tone]')
		const clear = specimen.querySelector<HTMLElement>('[data-calendar-clear]')
		const calendar = this.#build(specimen, {})
		if (!line || !clear || !calendar) return
		const listenerOptions = { signal: this.#lifetime.signal }
		calendar.element.addEventListener(
			'click',
			({ target }) => {
				const button = target instanceof Element ? target.closest('button') : null
				const day = button?.querySelector('time')?.dateTime
				const { value } = calendar
				// The attribute holds the first day of a range that waits for its last one.
				const first = specimen.dataset.calendarRange ?? ''
				if (!isCalendarDay(day)) return
				if (value && (value.start === day || value.end === day)) {
					const count = (Date.parse(value.end) - Date.parse(value.start)) / 86_400_000 + 1
					specimen.dataset.calendarRange = first === '' ? day : ''
					clear.ariaDisabled = 'false'
					if (first === '') writeState(line, `From ${day}. Choose the last day.`, 'secondary')
					else if (count === 1) writeState(line, `${day}, 1 day.`, 'success')
					else writeState(line, `${value.start} to ${value.end}, ${count} days.`, 'success')
				} else if (button?.ariaDisabled === 'true')
					writeState(line, `${day} is not free.`, 'warning')
				else
					writeState(
						line,
						`A day ${day < first ? 'after' : 'before'} ${day} is not free.`,
						'warning',
					)
			},
			listenerOptions,
		)
		clear.addEventListener(
			'click',
			() => {
				specimen.dataset.calendarRange = ''
				calendar.clear()
				clear.ariaDisabled = 'true'
				writeState(line, 'Choose the first day.', 'secondary')
			},
			listenerOptions,
		)
	}

	#marks(specimen: HTMLElement): void {
		const line = specimen.querySelector<HTMLElement>('[data-vn-tone]')
		const level = specimen.querySelector('.level')
		if (!line || !level) return
		this.#build(specimen, {
			describe: (count) => this.#count(count),
			on: {
				change: ({ detail }) => {
					const day = detail.value?.start
					if (day === undefined) return
					// The first pane holds no load, and stands for every day without one.
					const index = [...level.children].findIndex((pane) =>
						pane.querySelector(`time[datetime^="${day}"]`),
					)
					const count = level.children[index]?.querySelectorAll('time').length ?? 0
					showPane(level, Math.max(index, 0))
					writeState(line, `${this.#count(count)} on ${day}.`, 'secondary')
				},
			},
		})
	}

	#count(count: number): string {
		return `${count === 0 ? 'No' : count} ${count === 1 ? 'load' : 'loads'}`
	}

	// A day is a radio that lists its taken times, and every other radio is a time.
	#bind(slots: HTMLElement): void {
		const line = slots.querySelector<HTMLElement>('[data-vn-tone]')
		if (!line) return
		const radios = [...slots.querySelectorAll<HTMLInputElement>('[type="radio"]')]
		const days = radios.filter((radio) => radio.dataset.calendarTaken !== undefined)
		const times = radios.filter((radio) => !days.includes(radio))
		slots.addEventListener(
			'change',
			() => {
				const day = days.find((radio) => radio.checked)
				if (day) this.#show(line, day, times)
			},
			{ signal: this.#lifetime.signal },
		)
	}

	#show(line: HTMLElement, day: HTMLInputElement, times: readonly HTMLInputElement[]): void {
		const taken = day.dataset.calendarTaken?.split(' ') ?? []
		const chosen = times.find((time) => time.checked)
		for (const time of times) this.#mark(time, taken.includes(time.value))
		const count = times.filter((time) => !time.disabled).length
		const free = `${count} ${count === 1 ? 'is' : 'are'} free.`
		if (count === 0) writeState(line, `${day.value} is full. Choose another day.`, 'warning')
		else if (!chosen) writeState(line, `Choose a time on ${day.value}. ${free}`, 'secondary')
		else if (chosen.disabled)
			writeState(line, `${chosen.value} is taken on ${day.value}. ${free}`, 'warning')
		else writeState(line, `Pickup on ${day.value} at ${chosen.value}.`, 'success')
	}

	// A taken time keeps no choice, because a form does not send a disabled radio.
	#mark(time: HTMLInputElement, taken: boolean): void {
		const label = time.nextElementSibling
		const state = label?.querySelector('[data-calendar-state]')
		time.disabled = taken
		if (taken) time.checked = false
		label
			?.querySelector('use')
			?.setAttribute('href', taken ? '#calendar-glyph-x-lg' : '#calendar-glyph-circle')
		if (state) state.textContent = taken ? 'Taken' : 'Free'
	}
}

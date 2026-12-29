import type {
	VeneerComponentInterface,
	VeneerCalendarInterface,
	VeneerCalendarOptions,
} from '@src/browser'
import { createVeneerCalendar, showPane, writeStatus } from '@src/browser'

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
					if (detail.value) writeStatus(line, `Pickup on ${detail.value.start}.`, 'success')
				},
			},
		})
	}

	#range(specimen: HTMLElement): void {
		const line = specimen.querySelector<HTMLElement>('[data-vn-tone]')
		const clear = specimen.querySelector<HTMLElement>('[data-calendar-clear]')
		if (!line || !clear) return
		const calendar = this.#build(specimen, {
			on: {
				change: ({ detail: { value, partial } }) => {
					if (!value) return
					const { start, end } = value
					const count = (Date.parse(end) - Date.parse(start)) / 86_400_000 + 1
					clear.ariaDisabled = 'false'
					if (partial) writeStatus(line, `From ${start}. Choose the last day.`, 'secondary')
					else if (count === 1) writeStatus(line, `${start}, 1 day.`, 'success')
					else writeStatus(line, `${start} to ${end}, ${count} days.`, 'success')
				},
				refuse: ({ detail }) => writeStatus(line, `${detail.day} is not free.`, 'warning'),
			},
		})
		clear.addEventListener(
			'click',
			() => {
				calendar?.clear()
				clear.ariaDisabled = 'true'
				writeStatus(line, 'Choose the first day.', 'secondary')
			},
			{ signal: this.#lifetime.signal },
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
					writeStatus(line, `${this.#count(count)} on ${day}.`, 'secondary')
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
		if (count === 0) writeStatus(line, `${day.value} is full. Choose another day.`, 'warning')
		else if (!chosen) writeStatus(line, `Choose a time on ${day.value}. ${free}`, 'secondary')
		else if (chosen.disabled)
			writeStatus(line, `${chosen.value} is taken on ${day.value}. ${free}`, 'warning')
		else writeStatus(line, `Pickup on ${day.value} at ${chosen.value}.`, 'success')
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

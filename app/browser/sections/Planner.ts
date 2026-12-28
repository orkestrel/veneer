import type { VeneerComponentInterface } from '@src/browser'
import { writeStatus } from '@src/browser'
import { readClock } from '../helpers.js'

/** Scrolls an agenda to a day, shows one column of a schedule on a phone, and moves its line to the present time; nothing starts on load. */
export class Planner implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #clock: () => string
	readonly #lifetime = new AbortController()

	/** Binds every agenda and every schedule inside the host.
	 * @param element - The element that holds the specimens.
	 * @param clock - Reads the time of day as `HH:MM`, one time for each press of a Now button.
	 */
	constructor(element: HTMLElement, clock: () => string = readClock) {
		this.#element = element
		this.#clock = clock
		this.#days()
		this.#schedules()
	}

	/** Returns the element that holds the specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener, and leaves each specimen as it stands. */
	destroy(): void {
		this.#lifetime.abort()
	}

	// The browser scrolls the page to a followed fragment too, so the region alone moves here.
	#days(): void {
		for (const link of this.#element.querySelectorAll<HTMLAnchorElement>('a[data-planner-day]'))
			link.addEventListener(
				'click',
				(event) => {
					const day = this.#element.querySelector(link.hash)
					const region = day?.closest('[data-planner-agenda]')
					if (!day || !region) return
					event.preventDefault()
					region.scrollTo({
						top:
							region.scrollTop +
							day.getBoundingClientRect().top -
							region.getBoundingClientRect().top -
							region.clientTop,
						behavior: 'instant',
					})
					day.querySelector<HTMLElement>('[tabindex="-1"]')?.focus({ preventScroll: true })
				},
				{ signal: this.#lifetime.signal },
			)
	}

	#schedules(): void {
		for (const schedule of this.#element.querySelectorAll<HTMLElement>('[data-planner-schedule]')) {
			const status = schedule.querySelector<HTMLElement>('[data-vn-tone]')
			if (!status) continue
			schedule.addEventListener(
				'change',
				({ target }) => {
					if (target instanceof HTMLInputElement) this.#show(schedule, status, target)
				},
				{ signal: this.#lifetime.signal },
			)
			schedule
				.querySelector('[data-planner-now]')
				?.addEventListener('click', () => this.#mark(schedule, status), {
					signal: this.#lifetime.signal,
				})
		}
	}

	// Shows the column a radio names under the breakpoint, where the table holds one beside the hours.
	#show(schedule: HTMLElement, status: HTMLElement, radio: HTMLInputElement): void {
		const cells = [...schedule.querySelectorAll<HTMLElement>('[data-planner-column]')]
		const shown = cells.filter((cell) => cell.dataset.plannerColumn === radio.value)
		for (const cell of cells) cell.classList.toggle('d-none', !shown.includes(cell))
		const count = shown.filter((cell) => cell.matches('td') && cell.childElementCount > 0).length
		writeStatus(
			status,
			`${radio.dataset.plannerName} has ${count} ${count === 1 ? 'booking' : 'bookings'}.`,
			'secondary',
		)
	}

	// Moves the line into the row of the half hour that holds the time, and hides it outside every row.
	#mark(schedule: HTMLElement, status: HTMLElement): void {
		const line = schedule.querySelector('[data-planner-line]')
		if (!line) return
		const time = this.#clock()
		const half = `${time.slice(0, 2)}:${time.slice(3) < '30' ? '00' : '30'}`
		const head = [...schedule.querySelectorAll('tbody th')].find(
			(cell) => cell.querySelector('time')?.dateTime === half,
		)
		line.classList.toggle('d-none', head === undefined)
		head?.append(line)
		writeStatus(
			status,
			head === undefined
				? `${time} is outside ${schedule.dataset.plannerSchedule}, so no line shows.`
				: `The line stands at ${half}.`,
			head === undefined ? 'warning' : 'secondary',
		)
	}
}

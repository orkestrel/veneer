import type { VeneerComponentInterface, VeneerTimerInterface, VeneerTimerLap } from '@src/browser'
import {
	VENEER_TIMER_UNITS,
	createVeneerClock,
	createVeneerConfirm,
	createVeneerTimer,
	renderTimerDuration,
	showPane,
} from '@src/browser'
import { buildElement, writeState } from '../helpers.js'

/** Says how far each city stands from the reader, and drives the stopwatch, the timer, and the weekly deadline. */
export class Clock implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every city, stopwatch, timer, and deadline inside the host.
	 * @param element - The element that holds the specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		for (const host of element.querySelectorAll<HTMLElement>('[data-vn-clock]'))
			this.#hold(
				createVeneerClock(host, { on: { tick: ({ detail }) => this.#place(host, detail.offset) } }),
			)
		for (const host of element.querySelectorAll<HTMLElement>('[data-clock-timer]')) this.#run(host)
	}

	/** Returns the element that holds the specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have stopped. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Stops every clock and timer, and releases every control. */
	destroy(): void {
		this.#lifetime.abort()
	}

	#hold(component: VeneerComponentInterface): void {
		this.#lifetime.signal.addEventListener('abort', () => component.destroy(), { once: true })
	}

	// Writes how far a city's clock stands from the reader's.
	#place(host: HTMLElement, offset: number): void {
		const cell = host.closest('td')?.nextElementSibling
		if (!cell) return
		const length = [
			this.#count(Math.floor(Math.abs(offset) / 60), 'hour'),
			this.#count(Math.abs(offset) % 60, 'minute'),
		].filter((words) => !words.startsWith('0 '))
		cell.textContent =
			length.length === 0
				? 'Same time as you'
				: `${length.join(' ')} ${offset > 0 ? 'ahead of' : 'behind'} you`
	}

	#count(count: number, unit: string): string {
		return new Intl.NumberFormat('en', { style: 'unit', unit, unitDisplay: 'long' }).format(count)
	}

	#run(host: HTMLElement): void {
		const line = host.querySelector<HTMLElement>('[data-tone]')
		if (!line) return
		const toggle = host.querySelector<HTMLElement>('[data-clock-toggle]')
		const lap = host.querySelector<HTMLElement>('[data-clock-lap]')
		const reset = host.querySelector<HTMLButtonElement>('[data-clock-reset]')
		const timer = createVeneerTimer(host, {
			...this.#meet(host),
			on: {
				start: () => this.#show(host, line, timer),
				pause: () => this.#show(host, line, timer),
				resume: () => this.#show(host, line, timer),
				clear: () => this.#show(host, line, timer),
				end: () => this.#show(host, line, timer),
				lap: ({ detail }) => {
					const list = host.querySelector('ol') ?? this.#list(host)
					list.append(this.#build(detail))
					const count = list.childElementCount
					writeState(line, `Lap ${count}: ${renderTimerDuration(detail.time, 1)}.`, 'secondary')
				},
				mark: ({ detail }) => {
					const unit = VENEER_TIMER_UNITS.find(({ span }) => detail.mark % span === 0)
					if (unit)
						writeState(line, `${this.#count(detail.mark / unit.span, unit.unit)} left.`, 'warning')
				},
			},
		})
		this.#hold(timer)
		const listenerOptions = { signal: this.#lifetime.signal }
		toggle?.addEventListener(
			'click',
			() => {
				if (timer.phase === 'active') timer.pause()
				else if (timer.phase === 'paused') timer.resume()
				else timer.start()
			},
			listenerOptions,
		)
		lap?.addEventListener('click', () => timer.lap(), listenerOptions)
		reset?.addEventListener('click', () => timer.clear(), listenerOptions)
		if (!reset || !lap) return
		this.#hold(
			// The label stays, so the armed button keeps its width and the controls keep their places.
			createVeneerConfirm(reset, {
				kept: true,
				when: () => timer.laps.length > 0,
				on: {
					arm: () => {
						reset.classList.replace('btn-body', 'btn-danger')
						const count = timer.laps.length
						writeState(
							line,
							`Press Reset again to drop ${count} ${count === 1 ? 'lap' : 'laps'}.`,
							'warning',
						)
					},
					disarm: () => {
						reset.classList.replace('btn-danger', 'btn-body')
						this.#say(line, timer, true)
					},
				},
			}),
		)
	}

	// Shows the phase of a timer in its controls, its laps, and its line.
	#show(host: HTMLElement, line: HTMLElement, timer: VeneerTimerInterface): void {
		const { phase, laps } = timer
		const lap = host.querySelector<HTMLElement>('[data-clock-lap]')
		const reset = host.querySelector<HTMLElement>('[data-clock-reset]')
		showPane(host.querySelector('[data-clock-toggle] .level'), phase === 'active' ? 1 : 0)
		if (lap) lap.ariaDisabled = String(phase !== 'active')
		if (reset) reset.ariaDisabled = String(phase === 'idle')
		if (laps.length === 0) host.querySelector('ol')?.remove()
		this.#say(line, timer, lap !== null)
	}

	// Adds the list of laps after everything the stopwatch holds, so no control moves.
	#list(host: HTMLElement): HTMLOListElement {
		const list = buildElement(document, 'ol', 'list-group list-group-numbered small')
		list.ariaLabel = 'Laps'
		host.append(list)
		return list
	}

	// Writes the phase of a timer in words. A stopwatch stops where a timer pauses.
	#say(line: HTMLElement, { phase, time }: VeneerTimerInterface, stopwatch: boolean): void {
		if (phase === 'idle') writeState(line, 'Ready to start.', 'secondary')
		if (phase === 'active') writeState(line, 'Running.', 'secondary')
		if (phase === 'ended') writeState(line, 'Time is up.', 'success')
		if (phase === 'paused')
			writeState(
				line,
				stopwatch
					? `Stopped at ${renderTimerDuration(time, 1)}.`
					: `Paused with ${renderTimerDuration(Math.ceil(time / 1000) * 1000)} left.`,
				'secondary',
			)
	}

	#build({ time, total }: VeneerTimerLap): HTMLLIElement {
		const item = buildElement(document, 'li', 'list-group-item d-flex flex-wrap gap-2')
		const parts = [
			['Lap', time, 'me-auto'],
			['Total', total, ''],
		] as const
		for (const [word, length, classes] of parts) {
			const part = buildElement(document, 'span', classes, `${word} `)
			part.append(buildElement(document, 'span', 'font-monospace', renderTimerDuration(length, 1)))
			item.append(part, ' ')
		}
		return item
	}

	// Finds the next Friday at 17:00 of the reader, for the host whose text states the day.
	#meet(host: HTMLElement): { readonly deadline?: Date; readonly duration?: number } {
		const time = host.querySelector<HTMLTimeElement>('[data-clock-deadline]')
		if (!time) return {}
		const now = new Date()
		const deadline = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 17)
		deadline.setDate(deadline.getDate() + ((12 - deadline.getDay()) % 7))
		if (deadline <= now) deadline.setDate(deadline.getDate() + 7)
		const day = [deadline.getFullYear(), deadline.getMonth() + 1, deadline.getDate()]
			.map((part) => String(part).padStart(2, '0'))
			.join('-')
		time.dateTime = `${day}T17:00`
		time.textContent = `${day} 17:00`
		return { deadline, duration: 604_800_000 }
	}
}

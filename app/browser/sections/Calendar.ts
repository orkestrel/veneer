import type { ComponentInterface } from '@src/browser'
import { writeState } from '../helpers.js'

/** Shows the free and the taken times of the chosen day, and says the day and the time a person picks; nothing starts on load. */
export class Calendar implements ComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every strip of days inside the host.
	 * @param element - The element that holds the specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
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

	/** Releases every listener, and leaves each specimen as it stands. */
	destroy(): void {
		this.#lifetime.abort()
	}

	// A day is a radio that lists its taken times, and every other radio is a time.
	#bind(slots: HTMLElement): void {
		const line = slots.querySelector<HTMLElement>('[data-tone]')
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

import type { VeneerComponentInterface } from '@src/browser'
import type { SpecimenTone } from '../types.js'
import { showPane, writeStatus } from '@src/browser'
import { delayAnswer } from '../helpers.js'

/** Runs the working line and the page loader from their own controls; nothing starts on load. */
export class Spinners implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	// The work in progress, by the button that runs it.
	readonly #timers = new Map<HTMLElement, number>()

	/** Binds every working line and every page loader inside the host.
	 * @param element - The element that holds the spinner specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#work()
		this.#page()
	}

	/** Returns the element that holds the spinner specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners and timers. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Stops the work in progress and releases every listener. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		for (const timer of this.#timers.values()) window.clearInterval(timer)
		this.#timers.clear()
	}

	#work(): void {
		for (const run of this.#element.querySelectorAll<HTMLElement>('[data-spinners-run]')) {
			const card = run.closest('.card')
			const line = card?.querySelector<HTMLElement>('[data-vn-tone]')
			const count = card?.querySelector<HTMLElement>('[data-spinners-count]')
			const fault = card?.querySelector('input')
			if (!line || !count || !fault) continue
			run.addEventListener(
				'click',
				() => {
					if (this.#timers.has(run)) {
						const left = 12 - Number(count.dataset.spinnersCount)
						this.#finish(
							run,
							line,
							'secondary',
							'Stopped',
							`Stopped. ${left} ${left === 1 ? 'check' : 'checks'} not run.`,
						)
						return
					}
					const started = performance.now()
					const faulty = fault.checked
					showPane(run.firstElementChild, 1)
					this.#advance(run, line, 0, faulty)
					this.#timers.set(
						run,
						window.setInterval(
							() => this.#advance(run, line, performance.now() - started, faulty),
							100,
						),
					)
				},
				{ signal: this.#lifetime.signal },
			)
		}
	}

	#page(): void {
		for (const reload of this.#element.querySelectorAll<HTMLElement>('[data-spinners-reload]')) {
			const card = reload.closest('.card')
			const line = card?.querySelector<HTMLElement>('[data-vn-tone]')
			const page = card?.querySelector<HTMLElement>('[data-spinners-page]')
			const [content, layer] = page?.children ?? []
			if (!line || !page || !content || !layer) continue
			reload.addEventListener(
				'click',
				() => {
					if (page.ariaBusy === 'true') return
					page.ariaBusy = 'true'
					reload.setAttribute('aria-disabled', 'true')
					content.toggleAttribute('inert', true)
					layer.classList.remove('d-none')
					layer.classList.add('show')
					writeStatus(line, 'Loading', 'primary', true)
					delayAnswer(this.#lifetime.signal, () => {
						page.ariaBusy = 'false'
						reload.setAttribute('aria-disabled', 'false')
						content.toggleAttribute('inert', false)
						writeStatus(line, 'Loaded', 'success')
						void this.#leave(layer)
					})
				},
				{ signal: this.#lifetime.signal },
			)
		}
	}

	// Takes the layer out after its fade. Reduced motion runs no fade, so the layer leaves at once.
	async #leave(layer: Element): Promise<void> {
		layer.classList.remove('show')
		await Promise.allSettled(layer.getAnimations().map(({ finished }) => finished))
		layer.classList.toggle('d-none', !layer.classList.contains('show'))
	}

	// Draws the working line for the time spent. Each step runs three checks of 200 ms.
	#advance(run: HTMLElement, line: HTMLElement, spent: number, faulty: boolean): void {
		const card = run.closest('.card')
		const steps = card?.querySelectorAll<HTMLElement>('[data-spinners-phase]') ?? []
		const fault = [...steps].findIndex((step) => step.dataset.spinnersFault !== undefined)
		const limit = faulty ? fault * 3 + 1 : steps.length * 3
		const done = Math.min(limit, Math.floor(spent / 200))
		const count = card?.querySelector<HTMLElement>('[data-spinners-count]')
		const time = card?.querySelector('time')
		if (!count || !time) return
		count.dataset.spinnersCount = String(done)
		count.textContent = `${String(done).padStart(2, '\u00a0')} of ${steps.length * 3}`
		const seconds = Math.floor(spent / 1000)
		time.dateTime = `PT${seconds}S`
		time.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
		for (const [index, step] of [...steps].entries()) {
			if (done >= index * 3 + 3) this.#step(step, 'success', 'Done')
			else if (done >= index * 3) this.#step(step, 'primary', 'Working')
			else this.#step(step, 'light', 'Waiting')
		}
		const current = steps[Math.floor(done / 3)]
		if (done < limit) writeStatus(line, current?.dataset.spinnersPhase ?? '', 'primary', true)
		else if (faulty)
			this.#finish(run, line, 'danger', 'Failed', current?.dataset.spinnersFault ?? '')
		else this.#finish(run, line, 'success', 'Done', `Done. ${limit} checks passed.`)
	}

	// Ends the work: the step in progress takes the ending, and each step after it reads Skipped.
	#finish(
		run: HTMLElement,
		line: HTMLElement,
		tone: SpecimenTone,
		word: string,
		text: string,
	): void {
		window.clearInterval(this.#timers.get(run))
		this.#timers.delete(run)
		for (const step of run
			.closest('.card')
			?.querySelectorAll<HTMLElement>('[data-spinners-phase]') ?? []) {
			const held = step.querySelector<HTMLElement>('.badge')?.dataset.vnTone
			if (held === 'primary') this.#step(step, tone, word)
			else if (held === 'light') this.#step(step, 'secondary', 'Skipped')
		}
		writeStatus(line, text, tone)
		showPane(run.firstElementChild, 0)
	}

	#step(step: HTMLElement, tone: SpecimenTone, word: string): void {
		const glyph = step.firstElementChild
		const badge = step.querySelector<HTMLElement>('.badge')
		if (!glyph || !badge || badge.textContent === word) return
		const held = badge.dataset.vnTone
		if (held !== undefined) glyph.classList.remove(`status-dot-${held}`)
		glyph.classList.add(`status-dot-${tone}`)
		badge.dataset.vnTone = tone
		badge.textContent = word
	}
}

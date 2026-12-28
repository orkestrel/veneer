import type { VeneerComponentInterface } from '@src/browser'
import { createVeneerConfirm, createVeneerForm, showPane, writeStatus } from '@src/browser'
import { delayAnswer, readClock } from '../helpers.js'

/** Runs the button to receipt and the questions in place from their own controls; nothing starts on load. */
export class ButtonStates implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every receipt form and every question inside the host.
	 * @param element - The element that holds the button state specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#sync()
		this.#rate()
		this.#note()
		this.#loads()
	}

	/** Returns the element that holds the button state specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners and the save in progress. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Drops the save in progress and releases every listener. */
	destroy(): void {
		this.#lifetime.abort()
	}

	#listen(target: HTMLElement, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	#sync(): void {
		for (const button of this.#element.querySelectorAll<HTMLElement>('[data-button-states-sync]')) {
			this.#listen(button, 'click', () => {
				if (button.getAttribute('aria-disabled') === 'true') return
				this.#hold(button, true)
				delayAnswer(this.#lifetime.signal, () => this.#hold(button, false))
			})
		}
	}

	#rate(): void {
		for (const form of this.#element.querySelectorAll<HTMLFormElement>(
			'form[data-button-states-rate]',
		)) {
			const input = form.querySelector('input')
			const save = form.querySelector<HTMLElement>('[type="submit"]')
			const undo = form.querySelector<HTMLElement>('[data-button-states-undo]')
			const line = form.querySelector<HTMLElement>('[data-vn-tone]')
			if (!input || !save || !undo || !line) continue
			const adapter = createVeneerForm(form, {
				guarded: false,
				on: {
					submit: ({ detail: { submission } }) => {
						const typed = input.value.trim()
						const rate = Number(typed)
						const refusal = this.#refuse(typed)
						save.setAttribute('aria-disabled', 'true')
						input.readOnly = true
						undo.classList.add('invisible')
						writeStatus(line, '')
						delayAnswer(this.#lifetime.signal, () => {
							save.setAttribute('aria-disabled', 'false')
							input.readOnly = false
							if (refusal !== undefined) {
								adapter.document.invalidate('rate', refusal, submission)
								adapter.document.abort(submission)
								writeStatus(line, `Not saved. ${refusal}`, 'danger')
								return
							}
							const text = rate.toFixed(2)
							// The field's default value is the saved value, so Undo restores the value it replaced.
							undo.dataset.buttonStatesUndo = input.defaultValue
							input.defaultValue = text
							adapter.document.accept(submission)
							adapter.document.fill('rate', text)
							writeStatus(line, `Saved ${text} at ${readClock()}.`, 'success')
							undo.classList.remove('invisible')
						})
					},
				},
			})
			this.#lifetime.signal.addEventListener('abort', () => adapter.destroy(), { once: true })
			this.#listen(undo, 'click', () => {
				const text = undo.dataset.buttonStatesUndo ?? ''
				input.defaultValue = text
				adapter.document.fill('rate', text)
				save.focus()
				undo.classList.add('invisible')
				writeStatus(line, `Undone. The rate is ${text}.`, 'secondary')
			})
		}
	}

	// Binds the driver note, whose Close asks only while the field holds a change that was not saved.
	#note(): void {
		for (const form of this.#element.querySelectorAll<HTMLFormElement>(
			'form[data-button-states-note]',
		)) {
			const line = form.querySelector<HTMLElement>('[data-vn-tone]')
			const level = form.querySelector<HTMLElement>('[data-button-states-question]')
			if (!line || !level) continue
			const adapter = createVeneerForm(form, {
				guarded: false,
				on: {
					submit: ({ detail: { submission } }) => {
						adapter.document.accept(submission)
						showPane(level, 0)
						writeStatus(line, `Saved at ${readClock()}.`, 'success')
					},
				},
			})
			this.#lifetime.signal.addEventListener('abort', () => adapter.destroy(), { once: true })
			this.#ask(
				level,
				() => adapter.document.dirty,
				(answered) => {
					adapter.document.clear()
					writeStatus(
						line,
						answered ? 'Closed. The note keeps its saved text.' : 'Closed. Nothing had changed.',
						'secondary',
					)
				},
			)
		}
	}

	// Binds the carrier loads: a release asks, a booking asks nothing, and Reset books every load.
	#loads(): void {
		for (const card of this.#element.querySelectorAll<HTMLElement>('[data-button-states-loads]')) {
			const line = card.querySelector<HTMLElement>('[data-button-states-line]')
			const output = line?.querySelector('output')
			const reset = card.querySelector<HTMLButtonElement>('[data-vn-confirm]')
			if (!line || !output || !reset) continue
			const loads = [...card.querySelectorAll<HTMLElement>('[data-button-states-load]')]
			for (const load of loads) {
				const level = load.querySelector<HTMLElement>('[data-button-states-question]')
				if (!level) continue
				this.#ask(
					level,
					() => load.dataset.buttonStatesLoad !== 'released',
					(answered) => {
						this.#book(load, !answered)
						const code = load.querySelector('.font-monospace')?.textContent ?? ''
						line.dataset.vnTone = answered ? 'warning' : 'success'
						output.textContent = answered ? `${code} is released.` : `${code} is booked.`
					},
				)
			}
			// The Confirm engine lets the second press alone through to this listener.
			this.#listen(reset, 'click', () => {
				for (const load of loads) this.#book(load, true)
				line.dataset.vnTone = 'secondary'
				output.textContent = 'Every load is booked.'
			})
			const confirm = createVeneerConfirm(reset, {
				when: () => loads.some((load) => load.dataset.buttonStatesLoad === 'released'),
				describe: () => 'Press Reset again to book every load.',
			})
			this.#lifetime.signal.addEventListener('abort', () => confirm.destroy(), { once: true })
		}
	}

	// Writes one load's state: its badge and the word of its action.
	#book(load: HTMLElement, booked: boolean): void {
		const badge = load.querySelector<HTMLElement>('[data-button-states-badge]')
		load.dataset.buttonStatesLoad = booked ? 'booked' : 'released'
		if (badge) writeStatus(badge, booked ? 'Booked' : 'Released', booked ? 'success' : 'warning')
		showPane(load.querySelector('[data-button-states-ask] .level'), booked ? 0 : 1)
	}

	// Swaps an action for its question and two answers inside one level. The focus moves to Cancel, so
	// a second Enter changes nothing, and every way out returns it to the action.
	#ask(level: HTMLElement, asks: () => boolean, settle: (answered: boolean) => void): void {
		const action = level.querySelector<HTMLElement>('[data-button-states-ask]')
		const question = level.querySelector<HTMLElement>('[role="alertdialog"]')
		const [answer, cancel] = question?.querySelectorAll('button') ?? []
		if (!action || !question || !answer || !cancel) return
		this.#listen(action, 'click', () => {
			if (!asks()) {
				settle(false)
				return
			}
			showPane(level, 1)
			cancel.focus()
		})
		this.#listen(cancel, 'click', () => this.#rest(level, action))
		this.#listen(answer, 'click', () => {
			this.#rest(level, action)
			settle(true)
		})
		this.#listen(question, 'keydown', (event) => {
			if (!(event instanceof KeyboardEvent) || event.key !== 'Escape') return
			event.preventDefault()
			event.stopPropagation()
			this.#rest(level, action)
		})
	}

	// Shows the action in place of its question and returns the focus to it.
	#rest(level: HTMLElement, action: HTMLElement): void {
		showPane(level, 0)
		action.focus()
	}

	// Returns the reason a typed rate is refused, or nothing for a rate the contract takes.
	#refuse(typed: string): string | undefined {
		if (typed !== '' && !/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/u.test(typed))
			return 'Enter it as 148.50.'
		if (Number(typed) === 0) return 'Enter a rate.'
		return Number(typed) > 200 ? 'The limit is 200.00.' : undefined
	}

	// Paints a button as disabled and leaves it focusable, so the person who pressed it keeps their
	// place; the listener refuses a press while the button is held.
	#hold(button: HTMLElement, held: boolean): void {
		button.setAttribute('aria-busy', String(held))
		button.setAttribute('aria-disabled', String(held))
	}
}

import type { VeneerComponentInterface } from '@src/browser'
import type { SpecimenTone } from '../types.js'
import { delayAnswer, findExample, writeState } from '../helpers.js'

/** Runs the choice controls and the form blocks from their own controls; nothing starts on load. */
export class Choices implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every choice specimen and every form inside the host.
	 * @param element - The element that holds the choice and form specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#all()
		this.#tiles()
		this.#marks()
		this.#save()
		this.#start()
		this.#forms()
		this.#settings()
	}

	/** Returns the element that holds the choice and form specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners and the changes that still save. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Drops each change that still saves, gives its switch back, and releases every listener. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		for (const row of this.#find('saving')) this.#hold(row, false)
	}

	#find(name: string): readonly HTMLElement[] {
		return [...this.#element.querySelectorAll<HTMLElement>(`[data-choices-${name}]`)]
	}

	#listen(target: HTMLElement, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	// Each figure holds one state line, which speaks for every control of the figure.
	#say(within: Element, text: string, tone: SpecimenTone): void {
		const line = findExample(within).querySelector<HTMLElement>('[data-tone]')
		if (line) writeState(line, text, tone)
	}

	#name(control: HTMLInputElement | HTMLSelectElement): string {
		return control.labels?.[0]?.textContent.trim() ?? ''
	}

	#all(): void {
		for (const group of this.#find('all')) {
			const [all, ...boxes] = group.querySelectorAll('input')
			if (!all) continue
			this.#listen(group, 'change', (event) => {
				if (event.target === all) for (const box of boxes) box.checked = all.checked
				const count = boxes.filter((box) => box.checked).length
				all.checked = count === boxes.length
				all.indeterminate = count > 0 && count < boxes.length
				this.#say(group, `${count} of ${boxes.length} invoices selected.`, 'secondary')
			})
		}
	}

	// A `btn-body` label wears the paint of a hover while its box is checked, so the tint, the border,
	// and the tick tell the choice apart from the pointer.
	#tiles(): void {
		for (const group of this.#find('tiles'))
			this.#listen(group, 'change', () => {
				for (const input of group.querySelectorAll('input')) {
					const { checked } = input
					const word = input.closest('[data-choices-printed]')?.querySelector('[data-choices-word]')
					if (word) word.textContent = checked ? 'On' : 'Off'
					if (!input.classList.contains('btn-check')) continue
					const tile = input.labels?.[0]
					tile?.classList.toggle('border-primary', checked)
					tile?.classList.toggle('bg-primary-subtle', checked)
					tile?.querySelector('[data-choices-check]')?.classList.toggle('invisible', !checked)
				}
			})
	}

	#marks(): void {
		for (const group of this.#find('marks'))
			this.#listen(group, 'change', ({ target }) => {
				if (!(target instanceof HTMLInputElement)) return
				const { checked, dataset, labels } = target
				const glyph = labels?.[0]?.querySelector('use')
				const outline = glyph?.getAttribute('href')?.replace(/-fill$/u, '') ?? ''
				glyph?.setAttribute('href', checked ? `${outline}-fill` : outline)
				this.#say(group, (checked ? dataset.choicesOn : dataset.choicesOff) ?? '', 'secondary')
			})
	}

	// Holds a switch while its change saves, or gives it back. The switch keeps the focus, and refuses a press.
	#hold(row: HTMLElement, busy: boolean): void {
		const input = row.querySelector('input')
		input?.setAttribute('aria-disabled', String(busy))
		row.setAttribute('aria-busy', String(busy))
		row.querySelector('[data-choices-spinner]')?.classList.toggle('invisible', !busy)
	}

	#save(): void {
		for (const row of this.#find('saving')) {
			this.#listen(row, 'click', (event) => {
				if (row.ariaBusy !== 'true') return
				event.preventDefault()
				// A press on the label moves the focus away before its click.
				row.querySelector('input')?.focus({ preventScroll: true })
			})
			this.#listen(row, 'change', ({ target }) => {
				if (!(target instanceof HTMLInputElement)) return
				const name = this.#name(target)
				this.#hold(row, true)
				this.#say(row, `Saving ${name}.`, 'primary')
				delayAnswer(this.#lifetime.signal, () => {
					const refused = row.dataset.choicesSaving === 'refused'
					this.#hold(row, false)
					if (refused) target.checked = !target.checked
					const state = target.checked ? 'on' : 'off'
					this.#say(
						row,
						refused
							? `${name} is not saved. It stays ${state}. The gate did not answer.`
							: `${name} is ${state}.`,
						refused ? 'danger' : 'success',
					)
				})
			})
		}
	}

	#start(): void {
		for (const form of this.#find('start')) {
			this.#listen(form, 'change', ({ target }) => {
				if (target instanceof HTMLInputElement)
					this.#say(form, `${target.value} is chosen.`, 'secondary')
			})
			// The event precedes the reset, so the line reads the choice the markup authored.
			this.#listen(form, 'reset', () => {
				const first = [...form.querySelectorAll('input')].find((input) => input.defaultChecked)
				if (first) this.#say(form, `Back to ${first.value}.`, 'secondary')
			})
		}
	}

	// Marks a field refused or accepted, and shows or hides the line its message holds.
	#judge(field: HTMLInputElement | HTMLTextAreaElement): boolean {
		const refused = !field.validity.valid
		const message = field.dataset.choicesFeedback ?? ''
		field.classList.toggle('is-invalid', refused)
		field.setAttribute('aria-invalid', String(refused))
		if (refused) field.setAttribute('aria-describedby', message)
		else field.removeAttribute('aria-describedby')
		field.ownerDocument.getElementById(message)?.classList.toggle('invisible', !refused)
		return refused
	}

	#forms(): void {
		for (const form of this.#find('form')) {
			const fields = [
				...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-choices-feedback]'),
			]
			const rest = form.querySelector('[role="status"]')?.textContent ?? ''
			this.#listen(form, 'submit', (event) => {
				event.preventDefault()
				const refused = fields.filter((field) => this.#judge(field))
				if (refused.length > 0) {
					refused[0]?.focus()
					this.#say(form, 'Not sent. Fill in the marked fields.', 'danger')
				} else this.#say(form, form.dataset.choicesForm ?? '', 'success')
			})
			// A refused field answers each edit, and the last repair returns the line to rest.
			this.#listen(form, 'input', ({ target }) => {
				const field = fields.find((entry) => entry === target)
				if (field?.getAttribute('aria-invalid') === 'true') this.#judge(field)
				if (!fields.some((entry) => entry.getAttribute('aria-invalid') === 'true'))
					this.#say(form, rest, 'secondary')
			})
		}
	}

	#settings(): void {
		for (const form of this.#find('settings'))
			this.#listen(form, 'change', ({ target }) => {
				if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return
				const value =
					target instanceof HTMLSelectElement ? target.value : target.checked ? 'On' : 'Off'
				this.#say(form, `Saved. ${this.#name(target)}: ${value}.`, 'success')
			})
	}
}

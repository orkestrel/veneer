import type { VeneerComponentInterface } from '@src/browser'
import { createVeneerConfirm, createVeneerForm, showPane } from '@src/browser'
import { createForm } from '@orkestrel/form'
import { CONTACT_MESSAGES, CONTACT_SCHEMA, DISPATCH_SCHEMA } from '../constants.js'
import {
	delayAnswer,
	fillReset,
	findExample,
	holdButton,
	readClock,
	writeState,
} from '../helpers.js'

/** Runs the guarded preferences, the field with feedback, the save state in words, and the settled clash from their own controls. */
export class FormState implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	// The field that a person edited last in each form.
	readonly #edited = new Map<HTMLElement, HTMLElement>()
	#renders = 0

	/** Binds every form and every field with a clash inside the host.
	 * @param element - The element that holds the form state specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#guard()
		this.#feedback()
		this.#address()
		this.#clash()
	}

	/** Returns the element that holds the form state specimens. */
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

	#guard(): void {
		const { signal } = this.#lifetime
		for (const host of this.#element.querySelectorAll<HTMLFormElement>('form[data-vn-form]')) {
			const line = host.querySelector<HTMLElement>('[data-tone]')
			const save = host.querySelector<HTMLButtonElement>('button[type="submit"]')
			const reset = host.querySelector<HTMLButtonElement>('button[type="reset"]')
			if (!line || !save || !reset) continue
			// Save and Reset have nothing to do while the form is clean, and a press that leaves them so
			// hands the focus to the field that the person edited last.
			const actions = [save, reset]
			host.addEventListener(
				'focusin',
				({ target }) => {
					if (target instanceof HTMLElement && target.matches('input, select, textarea'))
						this.#edited.set(host, target)
				},
				{ signal },
			)
			for (const action of actions) holdButton(action, true)
			const model = createForm(DISPATCH_SCHEMA)
			const warning =
				'Press Reset again to return the dispatch preferences to their last saved values.'
			const confirm = createVeneerConfirm(reset, {
				kept: true,
				on: {
					arm: () => {
						fillReset(reset, true)
						writeState(line, warning, 'warning')
					},
					disarm: () => {
						fillReset(reset, false)
						if (line.children[1]?.textContent === warning)
							writeState(line, 'Unsaved changes', 'warning')
					},
				},
			})
			const form = createVeneerForm(host, {
				document: model,
				on: {
					dirty: () => {
						writeState(line, 'Unsaved changes', 'warning')
						for (const action of actions) holdButton(action, false)
					},
					clean: () => {
						writeState(line, 'All changes saved', 'success')
						const heir = this.#edited.get(host) ?? host.querySelector('input')
						for (const action of actions) holdButton(action, true, heir)
					},
				},
			})
			form.binding.emitter.on('submit', (submission) => model.accept(submission))
			signal.addEventListener(
				'abort',
				() => {
					confirm.destroy()
					form.destroy()
					model.destroy()
				},
				{ once: true },
			)
		}
	}

	#feedback(): void {
		for (const host of this.#element.querySelectorAll<HTMLFormElement>(
			'form[data-form-validation]',
		)) {
			const output = host.querySelector('output')
			const lines = host.querySelectorAll<HTMLElement>('[data-form-feedback]')
			const model = createForm(CONTACT_SCHEMA, { messages: CONTACT_MESSAGES })
			// The feedback line is reserved, so the count under the field keeps its place.
			const form = createVeneerForm(host, {
				document: model,
				binding: {
					feedback: new Map([...lines].map((line) => [line.dataset.formFeedback ?? '', line])),
				},
				reserved: true,
				on: {
					render: () => {
						this.#renders += 1
						if (output)
							output.value = `Rendered ${this.#renders} ${this.#renders === 1 ? 'time' : 'times'}`
					},
				},
			})
			this.#lifetime.signal.addEventListener(
				'abort',
				() => {
					form.destroy()
					model.destroy()
				},
				{ once: true },
			)
		}
	}

	#address(): void {
		for (const form of this.#element.querySelectorAll<HTMLElement>('[data-form-state-address]')) {
			const input = form.querySelector('input')
			const save = form.querySelector<HTMLElement>('[type="submit"]')
			const fill = form.querySelector<HTMLElement>('[data-form-state-fill]')
			const line = form.querySelector<HTMLElement>('[data-tone]')
			if (!input || !save || !fill || !line) continue
			this.#listen(input, 'input', () => writeState(line, 'Unsaved changes', 'warning'))
			this.#listen(fill, 'click', () => {
				if (save.getAttribute('aria-disabled') === 'true') return
				input.value = fill.dataset.formStateFill ?? ''
				writeState(line, 'Unsaved changes', 'warning')
			})
			this.#listen(form, 'submit', (event) => {
				event.preventDefault()
				if (save.getAttribute('aria-disabled') === 'true') return
				save.setAttribute('aria-disabled', 'true')
				input.readOnly = true
				writeState(line, 'Saving', 'primary')
				delayAnswer(this.#lifetime.signal, () => {
					save.setAttribute('aria-disabled', 'false')
					input.readOnly = false
					if (input.value.trim() === '') writeState(line, 'Not saved. Enter an address.', 'danger')
					else writeState(line, `Saved at ${readClock()}`, 'success')
				})
			})
		}
	}

	#clash(): void {
		for (const field of this.#element.querySelectorAll<HTMLElement>('[data-form-state-clash]')) {
			const input = field.querySelector('input')
			const level = field.querySelector('.level')
			const settled = field.querySelector('[data-form-state-settled]')
			const keep = field.querySelector<HTMLElement>('[data-form-state-keep]')
			const accept = field.querySelector<HTMLElement>('[data-form-state-accept]')
			const undo = field.querySelector<HTMLElement>('[data-form-state-undo]')
			const line = findExample(field).querySelector<HTMLElement>('[data-tone]')
			if (!input || !settled || !keep || !accept || !undo || !line) continue
			const theirs = field.dataset.formStateClash ?? ''
			const rest = line.querySelector('[role="status"]')?.textContent ?? ''
			this.#listen(input, 'input', () => keep.setAttribute('aria-label', `Keep ${input.value}`))
			// Each choice hides the button that holds the focus, so the focus moves to the field.
			this.#listen(keep, 'click', () => {
				settled.textContent = 'Your value stands.'
				showPane(level, 1)
				input.focus()
				writeState(line, `Kept ${input.value} pallets.`, 'success')
			})
			this.#listen(accept, 'click', () => {
				undo.dataset.formStateUndo = input.value
				input.value = theirs
				settled.textContent = 'Their value stands.'
				showPane(level, 1)
				input.focus()
				writeState(line, `Accepted ${theirs} pallets.`, 'success')
			})
			// Undo gives back the value that Accept replaced, and keeps an edit that followed it.
			this.#listen(undo, 'click', () => {
				if (undo.dataset.formStateUndo && input.value === theirs)
					input.value = undo.dataset.formStateUndo
				undo.dataset.formStateUndo = ''
				keep.setAttribute('aria-label', `Keep ${input.value}`)
				showPane(level, 0)
				keep.focus()
				writeState(line, rest, 'secondary')
			})
		}
	}
}

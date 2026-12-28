import type { VeneerComponentInterface, VeneerConfirmInterface } from '@src/browser'
import type { SpecimenTone } from '../types.js'
import {
	BOOTSTRAP_MODAL_EVENTS,
	BOOTSTRAP_OFFCANVAS_EVENTS,
	createBootstrapModal,
	createBootstrapOffcanvas,
	createVeneerConfirm,
	showPane,
	writeStatus,
} from '@src/browser'
import { findExample } from '../helpers.js'

/** Runs the dialog and action sheet specimens from their own controls; nothing starts on load. */
export class Modals implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #confirms = new Set<VeneerConfirmInterface>()
	// Whether Done ended the password dialog.
	#done = false

	/** Binds every specimen inside the host.
	 * @param element - The element that holds the dialog or the action sheet specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#delete()
		this.#rate()
		this.#book()
		this.#plan()
		this.#issue()
		this.#sheet()
	}

	/** Returns the element that holds the specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener, disarms the delete of the sheet, and clears a password on show. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		for (const confirm of this.#confirms) confirm.destroy()
		this.#confirms.clear()
		for (const secret of this.#element.querySelectorAll('[data-modals-password]'))
			secret.textContent = ''
	}

	#listen(target: EventTarget, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	#form(name: string): HTMLFormElement | null {
		return this.#element.querySelector<HTMLFormElement>(`[data-modals-form="${name}"]`)
	}

	#write(part: Element, text: string, tone: SpecimenTone): void {
		const line = findExample(part).querySelector<HTMLElement>('[data-modals-line]')
		if (line) writeStatus(line, text, tone)
	}

	// Closes the dialog of a sent form and says the answer after it, where the reader is again. The
	// form opens the next time as it was authored.
	#answer(form: HTMLFormElement, describe: () => string | undefined, rest?: () => void): void {
		const dialog = form.closest<HTMLElement>('.modal')
		if (dialog === null) return
		const answers: string[] = []
		this.#listen(form, 'submit', (event) => {
			event.preventDefault()
			if (form.querySelector('[type="submit"][aria-disabled="true"]') !== null) return
			const answer = describe()
			if (answer === undefined) return
			answers.push(answer)
			// Reset ahead of hide so a guarded dismiss host reads a clean form on submit.
			form.reset()
			createBootstrapModal(dialog).hide()
		})
		this.#listen(dialog, BOOTSTRAP_MODAL_EVENTS.hidden, () => {
			const answer = answers.pop()
			if (answer !== undefined) this.#write(dialog, answer, 'success')
			form.reset()
			rest?.()
		})
	}

	// The sending button stays in the tab order while the form cannot answer, so the focus holds.
	#gate(form: HTMLFormElement, ready: boolean): void {
		form.querySelector('[type="submit"]')?.setAttribute('aria-disabled', String(!ready))
	}

	#delete(): void {
		const form = this.#form('delete')
		const field = form?.querySelector('input')
		if (!form || !field) return
		const name = form.dataset.modalsName ?? ''
		this.#listen(form, 'input', () => this.#gate(form, field.value.trim() === name))
		this.#answer(
			form,
			() => `Lane ${name} deleted.`,
			() => this.#gate(form, false),
		)
	}

	#rate(): void {
		const form = this.#form('rate')
		if (form === null) return
		const note = form.querySelector('textarea')
		const cancel = form.querySelector<HTMLButtonElement>('[data-vn-confirm-guarded]')
		this.#listen(form, 'input', () => this.#gate(form, new FormData(form).has('score')))
		this.#answer(
			form,
			() => {
				const answer = new FormData(form)
				const text = String(answer.get('note')).trim() === '' ? '' : ', with a note'
				return `Nordvik Haulage rated ${String(answer.get('score'))} of 5${text}.`
			},
			() => this.#gate(form, false),
		)
		if (cancel !== null)
			this.#confirms.add(
				createVeneerConfirm(cancel, {
					duration: 0,
					when: () => new FormData(form).has('score') || (note?.value.trim() ?? '') !== '',
					describe: () => 'Press Cancel again to discard this rating.',
				}),
			)
	}

	#book(): void {
		const form = this.#form('book')
		if (form === null) return
		const price = form.querySelector('[data-modals-price]')?.textContent.trim() ?? ''
		this.#answer(form, () => `Booked for ${price}.`)
	}

	#plan(): void {
		const form = this.#form('plan')
		const steps = [...(form?.querySelectorAll('[data-modals-pane]') ?? [])]
		if (form === null) return
		this.#answer(
			form,
			() => {
				const index = steps.findIndex((step) => step.classList.contains('active'))
				if (index === steps.length - 1) {
					const answer = new FormData(form)
					const [from, to, carrier] = ['from', 'to', 'carrier'].map((name) => answer.get(name))
					return `${String(from)} to ${String(to)} goes with ${String(carrier)}.`
				}
				this.#step(form, steps, index + 1)
				return undefined
			},
			() => this.#step(form, steps, 0),
		)
		const back = form.querySelector('[data-modals-back]')
		if (back)
			this.#listen(back, 'click', () => {
				if (back.getAttribute('aria-disabled') !== 'true')
					this.#step(form, steps, steps.findIndex((step) => step.classList.contains('active')) - 1)
			})
	}

	// Every step stands in one frame, so no button moves under the pointer.
	#step(form: HTMLFormElement, steps: readonly Element[], index: number): void {
		showPane(form.querySelector('[data-modals-panes]'), index)
		showPane(form.querySelector('[data-modals-next]'), index === steps.length - 1 ? 1 : 0)
		form.querySelector('[data-modals-back]')?.setAttribute('aria-disabled', String(index === 0))
		const answer = new FormData(form)
		for (const value of form.querySelectorAll<HTMLElement>('[data-modals-value]'))
			value.textContent = String(answer.get(value.dataset.modalsValue ?? ''))
		const line = form.querySelector('[data-modals-step]')
		const step = steps[index]
		if (line && step instanceof HTMLElement)
			line.textContent = `Step ${index + 1} of ${steps.length}: ${step.dataset.modalsPane}`
	}

	#issue(): void {
		const dialog = this.#element.querySelector<HTMLElement>('[data-modals-secret]')
		const secret = dialog?.querySelector('[data-modals-password]')
		const done = dialog?.querySelector('[data-modals-done]')
		const close = dialog?.querySelector<HTMLButtonElement>('[data-vn-confirm-guarded]')
		if (!dialog || !secret || !done || !close) return
		this.#confirms.add(
			createVeneerConfirm(close, {
				duration: 0,
				when: () => !this.#done,
				describe: () => 'Press Close again to lose it.',
			}),
		)
		this.#listen(dialog, BOOTSTRAP_MODAL_EVENTS.show, () => {
			this.#done = false
			secret.textContent = this.#generate()
		})
		// The dismiss route answers a press before this listener, so Done closes the dialog itself.
		this.#listen(done, 'click', () => {
			this.#done = true
			createBootstrapModal(dialog).hide()
		})
		this.#listen(dialog, BOOTSTRAP_MODAL_EVENTS.hidden, () => {
			secret.textContent = ''
			if (this.#done) this.#write(dialog, 'Password issued to Mara Lind.', 'success')
			else this.#write(dialog, 'The password closed before Done.', 'warning')
		})
	}

	// Three groups of four signs, with none that reads as another. The set holds 32 signs, so the low
	// five bits of a random byte pick each one evenly.
	#generate(): string {
		const signs = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
		return Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => signs[byte % 32])
			.join('')
			.replaceAll(/(.{4})(?=.)/gu, '$1-')
	}

	#sheet(): void {
		const sheet = this.#element.querySelector<HTMLElement>('[data-modals-sheet]')
		const notice = sheet?.querySelector<HTMLElement>('[data-modals-warning]')
		if (!sheet || !notice) return
		const rest = notice.lastElementChild?.textContent ?? ''
		const answers: string[] = []
		for (const action of sheet.querySelectorAll<HTMLElement>('[data-modals-said]'))
			this.#listen(action, 'click', () => {
				answers.push(action.dataset.modalsSaid ?? '')
				createBootstrapOffcanvas(sheet).hide()
			})
		this.#listen(sheet, BOOTSTRAP_OFFCANVAS_EVENTS.hidden, () => {
			const answer = answers.pop()
			if (answer !== undefined) this.#write(sheet, answer, 'success')
		})
		const remove = sheet.querySelector<HTMLButtonElement>('[data-modals-delete]')
		if (remove)
			this.#confirms.add(
				createVeneerConfirm(remove, {
					on: {
						arm: () => writeStatus(notice, 'Press again. It also deletes 3 labels.', 'warning'),
						disarm: () => writeStatus(notice, rest, 'secondary'),
					},
				}),
			)
	}
}

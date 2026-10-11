import type { FormInterface, FormSubmission } from '@orkestrel/form'
import type { VeneerFormInterface } from '@src/browser'
import type { PreferenceRecord, SettingsOptions, SettingsState } from './types.js'
import template from './sections/settings.html?raw'
import { Form } from '@orkestrel/form'
import { createVeneerForm } from '@src/browser'
import { PREFERENCES_ID, PREFERENCES_SCHEMA } from './constants.js'
import { PreferenceError } from './errors.js'
import { Preferences } from './Preferences.js'

/** Composes native preference editing with acknowledged device-local persistence. */
export class Settings {
	#element: HTMLElement
	#content: HTMLElement
	#form: HTMLFormElement
	#fields: HTMLFieldSetElement
	#status: HTMLElement
	#preferences: Preferences
	#document: FormInterface | undefined
	#adapter: VeneerFormInterface | undefined
	#record: PreferenceRecord | undefined
	#saving: FormSubmission | undefined
	#state: SettingsState = 'loading'
	#canceling = false
	#destroyed = false
	#listeners = new AbortController()
	#ready: Promise<void>

	constructor(element: HTMLElement, options: SettingsOptions = {}) {
		this.#element = element
		element.insertAdjacentHTML('beforeend', template)
		const content = element.querySelector('[data-settings-content]')
		const form = content?.querySelector('form')
		const fields = content?.querySelector('[data-settings-fields]')
		const status = content?.querySelector('[data-settings-status]')
		if (
			!(content instanceof HTMLElement) ||
			!(form instanceof HTMLFormElement) ||
			!(fields instanceof HTMLFieldSetElement) ||
			!(status instanceof HTMLElement)
		)
			throw new Error('Settings template is incomplete')
		this.#content = content
		this.#form = form
		this.#fields = fields
		this.#status = status
		this.#preferences = new Preferences(options.database)
		content.addEventListener(
			'click',
			(event) => {
				if (!(event.target instanceof Element)) return
				if (event.target.closest('[data-settings-cancel]') !== null) this.#cancel()
				if (event.target.closest('[data-settings-reload]') !== null) void this.#load()
				if (event.target.closest('[data-settings-recover]') !== null) void this.#recover()
				if (event.target.closest('[data-settings-retry]') !== null) {
					if (this.#document === undefined) void this.#load()
					else this.#form.requestSubmit()
				}
			},
			{ signal: this.#listeners.signal },
		)
		this.#ready = this.#load()
	}

	/** Holds the caller's section, whose heading remains caller-owned. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Exposes the loaded form document; absent before a successful load. */
	get document(): FormInterface | undefined {
		return this.#document
	}
	/** Settles after the initial load or its visible failure state; never rejects for storage errors. */
	get ready(): Promise<void> {
		return this.#ready
	}
	/** Reports whether the section has released its resources. */
	get destroyed(): boolean {
		return this.#destroyed
	}

	/** Cancels transport, disposes the borrowed binding and owned document, and removes owned markup. */
	destroy(): void {
		if (this.#destroyed) return
		this.#destroyed = true
		this.#listeners.abort()
		if (this.#saving !== undefined) this.#document?.abort(this.#saving)
		this.#preferences.destroy()
		this.#adapter?.destroy()
		this.#document?.destroy()
		this.#content.remove()
	}

	async #load(): Promise<void> {
		if (this.#destroyed || this.#saving !== undefined) return
		this.#state = 'loading'
		this.#render()
		try {
			const record = await this.#preferences.read()
			if (this.#destroyed) return
			this.#adapter?.destroy()
			this.#document?.destroy()
			this.#record = record
			this.#fields.disabled = false
			this.#document = new Form(PREFERENCES_SCHEMA, {
				...(record === undefined ? {} : { values: record.values }),
				messages: {
					required: 'Enter a value for this field.',
					email: 'Enter a valid email address.',
				},
				on: {
					fill: () => this.#render(),
					clear: () => {
						if (this.#state !== 'conflict' && this.#state !== 'invalid') this.#state = 'ready'
						this.#render()
					},
				},
			})
			const feedback = new Map<string, HTMLElement>()
			for (const destination of this.#content.querySelectorAll<HTMLElement>(
				'[data-settings-feedback]',
			)) {
				const name = destination.dataset.settingsFeedback
				if (name !== undefined) feedback.set(name, destination)
			}
			const summary = this.#content.querySelector<HTMLElement>('[data-settings-summary]')
			this.#adapter = createVeneerForm(this.#form, this.#document, {
				binding: {
					feedback,
					...(summary === null ? {} : { summary }),
					on: {
						submit: (receipt) => {
							void this.#save(receipt)
						},
					},
				},
			})
			this.#state = 'ready'
		} catch (error) {
			if (this.#destroyed) return
			this.#state =
				error instanceof PreferenceError && error.code === 'invalid' ? 'invalid' : 'failed'
		}
		this.#render()
	}

	async #save(receipt: FormSubmission): Promise<void> {
		const document = this.#document
		if (
			this.#destroyed ||
			document === undefined ||
			document.pending !== receipt ||
			receipt.signal.aborted ||
			this.#saving !== undefined
		)
			return
		if (this.#state === 'loading' || this.#state === 'conflict' || this.#state === 'invalid') {
			document.abort(receipt)
			return
		}
		this.#saving = receipt
		this.#canceling = false
		this.#state = 'saving'
		this.#render()
		try {
			const record = await this.#preferences.save(
				{ id: PREFERENCES_ID, revision: this.#record?.revision, values: receipt.values },
				receipt.signal,
			)
			if (this.#destroyed || this.#document !== document) return
			this.#record = record
			this.#state =
				document.pending === receipt && !receipt.signal.aborted && document.accept(receipt)
					? 'saved'
					: 'conflict'
		} catch (error) {
			if (this.#destroyed || this.#document !== document) return
			this.#state = receipt.signal.aborted
				? 'canceled'
				: error instanceof PreferenceError && error.code === 'conflict'
					? 'conflict'
					: error instanceof PreferenceError && error.code === 'invalid'
						? 'invalid'
						: 'failed'
			if (document.pending === receipt) document.abort(receipt)
		} finally {
			if (this.#saving === receipt) this.#saving = undefined
			if (!this.#destroyed) this.#render()
		}
	}

	#cancel(): void {
		if (this.#saving === undefined) return
		this.#canceling = true
		this.#document?.abort(this.#saving)
		this.#render()
	}

	async #recover(): Promise<void> {
		if (this.#state !== 'invalid' || this.#destroyed) return
		this.#state = 'loading'
		this.#render()
		try {
			await this.#preferences.recover()
			await this.#load()
		} catch (error) {
			if (this.#destroyed) return
			this.#state =
				error instanceof PreferenceError && error.code === 'conflict' ? 'conflict' : 'invalid'
			this.#render()
		}
	}

	#render(): void {
		const dirty = this.#document?.dirty === true
		const pending = this.#saving !== undefined
		this.#status.textContent =
			this.#state === 'loading'
				? 'Loading preferences…'
				: pending
					? this.#canceling
						? 'Canceling save…'
						: 'Saving on this device… You can keep editing.'
					: this.#state === 'failed'
						? this.#document === undefined
							? 'Preferences could not be loaded on this device. Retry to try again.'
							: 'Changes could not be saved on this device. Your draft is unchanged.'
						: this.#state === 'invalid'
							? 'Saved preferences are unreadable. They have not been changed.'
							: this.#state === 'conflict'
								? 'Saved preferences changed while you were editing. Your draft is unchanged. Reload to use the saved preferences.'
								: this.#state === 'canceled'
									? 'Saving canceled. Your changes are still here.'
									: this.#state === 'saved'
										? dirty
											? 'Saved on this device. Newer changes are not saved.'
											: 'Saved on this device'
										: dirty
											? 'Unsaved changes'
											: this.#record === undefined
												? 'No saved preferences on this device yet.'
												: 'No unsaved changes'
		for (const button of this.#content.querySelectorAll<HTMLButtonElement>('button')) {
			if (button.hasAttribute('data-settings-save')) {
				button.disabled =
					pending ||
					this.#state === 'loading' ||
					this.#state === 'invalid' ||
					this.#state === 'conflict'
				button.setAttribute('aria-busy', String(pending))
			}
			if (button.hasAttribute('data-settings-discard'))
				button.disabled = pending || !dirty || this.#state === 'loading'
			if (button.hasAttribute('data-settings-cancel')) {
				button.hidden = !pending
				button.disabled = this.#canceling
			}
			if (button.hasAttribute('data-settings-retry')) button.hidden = this.#state !== 'failed'
			if (button.hasAttribute('data-settings-reload')) {
				button.hidden = this.#record === undefined && this.#state !== 'conflict'
				button.disabled = pending || this.#state === 'loading'
			}
		}
		const recovery = this.#content.querySelector<HTMLElement>('[data-settings-recovery]')
		if (recovery !== null) recovery.hidden = this.#state !== 'invalid'
		const conflict = this.#content.querySelector<HTMLElement>('[data-settings-conflict]')
		if (conflict !== null)
			conflict.hidden = this.#record === undefined && this.#state !== 'conflict'
	}
}

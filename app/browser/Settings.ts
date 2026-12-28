import type { FormInterface, FormSubmission } from '@orkestrel/form'
import type { VeneerConfirmInterface, VeneerFormInterface } from '@src/browser'
import type {
	PortraitInterface,
	PreferenceRecord,
	SettingsNotice,
	SettingsOptions,
	SettingsPane,
	SettingsState,
	WorkspaceKeysInterface,
} from './types.js'
import template from './sections/settings.html?raw'
import { Form } from '@orkestrel/form'
import {
	VeneerMarkupPolicy,
	createVeneerConfirm,
	createVeneerForm,
	returnFocus,
	showPane,
	writeStatus,
} from '@src/browser'
import { PREFERENCES_ID, PREFERENCES_SCHEMA, SETTINGS_PANES } from './constants.js'
import { PreferenceError } from './errors.js'
import { createIcon } from './factories.js'
import { selectSettingsPane } from './helpers.js'
import { Keychain } from './Keychain.js'
import { Portrait } from './Portrait.js'
import { Preferences } from './Preferences.js'

/**
 * Composes native preference editing with acknowledged device-local persistence.
 *
 * @remarks
 * One card holds the slot for the summary and the alerts, the fields, and the footer with the
 * actions and the status. Each field reserves its feedback line, and the summary waits for a refused
 * Save, so leaving a field moves nothing. Discard, Reload while the draft holds unsaved changes, and
 * the recovery Reset each confirm with a second press, keep their word, take the danger fill, and
 * write what the second press loses into the status output while armed. A Reload replaces the draft
 * with what the device holds, so the fields are `inert` while it reads. A Retry and a recovery keep
 * the draft, and a save takes a copy of it, so the fields take input through each. The switch over a
 * channel's column answers for each message under it and reads the draft back, so it is mixed while
 * they differ.
 */
export class Settings {
	#element: HTMLElement
	#root: HTMLElement
	#content: HTMLElement
	#portrait: PortraitInterface
	#keys: WorkspaceKeysInterface
	#form: HTMLFormElement
	#fields: HTMLFieldSetElement
	#strip: HTMLElement
	#spinner: HTMLElement
	#discard: VeneerConfirmInterface
	#reloads: readonly VeneerConfirmInterface[]
	#reset: VeneerConfirmInterface
	#slot: HTMLElement
	#summary: HTMLElement
	#pane: SettingsPane = 'rest'
	#focused: HTMLElement | undefined
	#preferences: Preferences
	#document: FormInterface | undefined
	#adapter: VeneerFormInterface | undefined
	#record: PreferenceRecord | undefined
	#submission: FormSubmission | undefined
	#state: SettingsState = 'initial'
	#cancelDue = false
	#locked = false
	#destroyed = false
	#listeners = new AbortController()
	#ready: Promise<void>

	/** Mounts the preferences card with its alert slot, its fields, its actions, and its polite status, then starts the device read.
	 * @param element - Example region with its title and lead already mounted.
	 * @param options - Optional IndexedDB database name for isolated proofs.
	 */
	constructor(element: HTMLElement, options: SettingsOptions = {}) {
		this.#element = element
		element.insertAdjacentHTML(
			'beforeend',
			new VeneerMarkupPolicy(element.ownerDocument.defaultView ?? window).trust(template),
		)
		const root = element.querySelector('[data-settings-root]')
		const content = root?.querySelector('[data-settings-content]')
		const pictureHost = root?.querySelector('[data-portrait]')
		const keysHost = root?.querySelector('[data-keychain]')
		const keyModal = root?.querySelector('[data-key-modal]')
		const form = content?.querySelector('form')
		const fields = content?.querySelector('[data-settings-fields]')
		const slot = content?.querySelector('[data-settings-slot]')
		const status = content?.querySelector('[data-settings-status]')
		const strip = content?.querySelector('[data-settings-strip]')
		const spinner = content?.querySelector('[data-settings-spinner]')
		const discard = content?.querySelector('[data-settings-discard]')
		const recover = content?.querySelector('[data-settings-recover]')
		if (
			!(root instanceof HTMLElement) ||
			!(content instanceof HTMLElement) ||
			!(pictureHost instanceof HTMLElement) ||
			!(keysHost instanceof HTMLElement) ||
			!(keyModal instanceof HTMLElement) ||
			!(form instanceof HTMLFormElement) ||
			!(fields instanceof HTMLFieldSetElement) ||
			!(slot instanceof HTMLElement) ||
			!(status instanceof HTMLElement) ||
			!(strip instanceof HTMLElement) ||
			!(spinner instanceof HTMLElement) ||
			!(discard instanceof HTMLButtonElement) ||
			!(recover instanceof HTMLButtonElement)
		)
			throw new Error('Settings template is incomplete')
		const panes = Array.from(slot.children)
		if (
			panes.length !== SETTINGS_PANES.length ||
			SETTINGS_PANES.some(
				(name, index) =>
					!(panes[index] instanceof HTMLElement) || panes[index].dataset.settingsPane !== name,
			)
		)
			throw new Error('Settings template is incomplete')
		const summary = panes[SETTINGS_PANES.indexOf('summary')]
		if (!(summary instanceof HTMLElement) || !summary.hasAttribute('data-vn-summary'))
			throw new Error('Settings template is incomplete')
		for (const icon of root.querySelectorAll<HTMLElement>('[data-workbench-icon]'))
			icon.replaceWith(createIcon(element.ownerDocument, icon.dataset.workbenchIcon ?? ''))
		this.#root = root
		this.#content = content
		this.#portrait = new Portrait(pictureHost)
		this.#keys = new Keychain(keysHost, keyModal)
		this.#form = form
		this.#fields = fields
		this.#slot = slot
		this.#summary = summary
		this.#strip = strip
		this.#spinner = spinner
		// Each armed button keeps its resting word, because a wider label moves its neighbor from under
		// a press, and writes what its second press loses into the status output.
		this.#discard = createVeneerConfirm(discard, {
			describe: () => 'Press Discard again to drop your changes.',
		})
		this.#reloads = Array.from(
			content.querySelectorAll<HTMLButtonElement>('button[data-settings-reload]'),
			(button) =>
				createVeneerConfirm(button, {
					when: () => this.#document?.dirty === true,
					describe: () => 'Press Reload again to replace your draft.',
				}),
		)
		this.#reset = createVeneerConfirm(recover, {
			describe: () => 'Press Reset again to remove the unreadable preferences.',
		})
		this.#preferences = new Preferences(options.database)
		fields.addEventListener(
			'focusin',
			(event) => {
				if (
					event.target instanceof HTMLInputElement ||
					event.target instanceof HTMLSelectElement ||
					event.target instanceof HTMLTextAreaElement
				)
					this.#focused = event.target
			},
			{ signal: this.#listeners.signal },
		)
		fields.addEventListener('change', (event) => this.#spread(event), {
			signal: this.#listeners.signal,
		})
		content.addEventListener(
			'click',
			(event) => {
				if (!(event.target instanceof Element)) return
				if (event.target.closest('[data-settings-cancel]') !== null) this.#cancel()
				if (event.target.closest('[data-settings-reload]') !== null) void this.#load()
				if (event.target.closest('[data-settings-recover]') !== null) void this.#recover()
				if (event.target.closest('[data-settings-retry]') !== null) {
					if (this.#state === 'unavailable') void this.#load(true)
					else if (this.#document === undefined) void this.#load()
					else this.#content.querySelector<HTMLButtonElement>('[data-settings-save]')?.click()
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
	/** Exposes the editable document after loading or a device-storage refusal. */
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

	/** Cancels transport, releases the confirmations, disposes the borrowed binding and owned document, and removes owned markup. */
	destroy(): void {
		if (this.#destroyed) return
		this.#destroyed = true
		this.#listeners.abort()
		this.#portrait.destroy()
		this.#keys.destroy()
		for (const confirm of [this.#discard, ...this.#reloads, this.#reset]) confirm.destroy()
		if (this.#submission !== undefined) this.#document?.abort(this.#submission)
		this.#preferences.destroy()
		this.#adapter?.destroy()
		this.#document?.destroy()
		this.#root.remove()
	}

	async #load(retain = false): Promise<void> {
		if (this.#destroyed || this.#submission !== undefined || this.#locked) return
		const page = this.#content.ownerDocument
		const held = page.activeElement
		this.#locked = true
		this.#state = 'initial'
		// Text typed under a read that replaces the draft would be dropped, so the fields take none.
		this.#fields.inert = !retain
		this.#render()
		const outcome = await this.#preferences.read().then(
			(record) => ({ record }),
			(error: unknown) => ({ error }),
		)
		this.#locked = false
		if (this.#destroyed) return
		this.#fields.inert = false
		if ('error' in outcome) {
			this.#state =
				outcome.error instanceof PreferenceError && outcome.error.code === 'invalid'
					? 'invalid'
					: 'unavailable'
			if (this.#state === 'unavailable' && this.#document === undefined) this.#compose(undefined)
		} else {
			this.#compose(outcome.record, retain)
			this.#state = 'ready'
		}
		this.#render()
		// The pressed button went inactive and no field could take its focus, so a field takes it here
		// unless the person moved on.
		if (held instanceof HTMLElement && this.#content.contains(held)) this.#returnFocus(held)
	}

	#compose(record: PreferenceRecord | undefined, retain = false): void {
		const values = retain && this.#document?.dirty === true ? this.#document.values : undefined
		const touched = retain ? this.#document?.touched : undefined
		this.#adapter?.destroy()
		this.#document?.destroy()
		this.#adapter = undefined
		this.#document = undefined
		this.#record = record
		this.#portrait.rename(
			typeof record?.values.name === 'string' && record.values.name.trim() !== ''
				? record.values.name
				: 'My workspace',
		)
		this.#fields.disabled = false
		const document = new Form(PREFERENCES_SCHEMA, {
			...(record === undefined ? {} : { values: record.values }),
			messages: {
				required: 'Enter a value for this field.',
				email: 'Enter a valid email address.',
			},
			on: {
				fill: () => this.#render(),
				clear: () => {
					if (
						this.#state !== 'conflict' &&
						this.#state !== 'invalid' &&
						this.#state !== 'unavailable' &&
						this.#state !== 'initial'
					)
						this.#state = 'ready'
					this.#render()
				},
			},
		})
		this.#document = document
		if (values !== undefined)
			for (const field of document.schema.fields) document.fill(field.name, values[field.name])
		if (touched !== undefined) for (const name of touched) document.touch(name)
		try {
			this.#adapter = createVeneerForm(this.#form, {
				document,
				reserved: true,
				binding: {
					defer: true,
					on: { submit: (receipt) => void this.#save(receipt) },
				},
				on: { render: () => this.#place() },
			})
		} catch (error) {
			document.destroy()
			this.#document = undefined
			throw error
		}
	}

	async #save(receipt: FormSubmission): Promise<void> {
		const document = this.#document
		if (
			this.#destroyed ||
			document === undefined ||
			document.pending !== receipt ||
			receipt.signal.aborted ||
			this.#submission !== undefined
		)
			return
		if (
			this.#state === 'initial' ||
			this.#state === 'unavailable' ||
			this.#state === 'conflict' ||
			this.#state === 'invalid'
		) {
			document.abort(receipt)
			return
		}
		this.#submission = receipt
		this.#cancelDue = false
		this.#state = 'submitted'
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
			if (this.#state === 'saved' && typeof record.values.name === 'string')
				this.#portrait.rename(record.values.name)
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
			if (this.#submission === receipt) this.#submission = undefined
			if (!this.#destroyed) this.#render()
		}
	}

	#cancel(): void {
		if (this.#submission === undefined) return
		this.#cancelDue = true
		this.#document?.abort(this.#submission)
		this.#render()
	}

	// Answers for every message of a channel from the switch over its column, in the schema's order.
	#spread(event: Event): void {
		const column = event.target
		if (!(column instanceof HTMLInputElement) || this.#document === undefined) return
		const channel = column.dataset.settingsColumn
		if (channel === undefined) return
		const { messages } = this.#document.values
		const boxes = this.#content.querySelectorAll<HTMLInputElement>('input[name="messages"]')
		this.#document.fill(
			'messages',
			Array.from(boxes, (box) => box.value).filter((value) =>
				value.endsWith(`-${channel}`)
					? column.checked
					: Array.isArray(messages) && messages.includes(value),
			),
		)
	}

	// Reads each column back from the draft: on, off, or mixed. A locked switch counts as it stands.
	#total(): void {
		const messages = this.#document?.values.messages
		for (const column of this.#content.querySelectorAll<HTMLInputElement>(
			'input[data-settings-column]',
		)) {
			const cells = Array.from(
				column.closest('table')?.querySelectorAll<HTMLTableRowElement>('tbody > tr') ?? [],
				(row) => row.cells.item(column.closest('th')?.cellIndex ?? 0)?.querySelector('input'),
			)
			const on = cells.filter((cell) =>
				cell?.name === 'messages'
					? Array.isArray(messages) && messages.includes(cell.value)
					: cell?.checked === true,
			).length
			column.checked = on === cells.length
			column.indeterminate = on > 0 && on < cells.length
			const word = column.nextElementSibling
			if (word !== null)
				word.textContent = column.indeterminate ? 'Mixed' : column.checked ? 'On' : 'Off'
		}
	}

	async #recover(): Promise<void> {
		if (this.#state !== 'invalid' || this.#destroyed) return
		this.#state = 'initial'
		this.#render()
		try {
			await this.#preferences.recover()
		} catch (error) {
			if (this.#destroyed) return
			this.#state =
				error instanceof PreferenceError && error.code === 'conflict' ? 'conflict' : 'invalid'
			this.#render()
			return
		}
		await this.#load(true)
	}

	#render(): void {
		const held = this.#content.ownerDocument.activeElement
		const dirty = this.#document?.dirty === true
		const submitted = this.#submission !== undefined
		const initial = this.#state === 'initial'
		const notice = this.#describe()
		writeStatus(this.#strip, notice.text, notice.tone)
		this.#total()
		// Nothing is left to save once the saved record matches the draft.
		const clean = this.#record !== undefined && !dirty
		this.#spinner.hidden = !submitted
		for (const button of this.#content.querySelectorAll<HTMLButtonElement>('button')) {
			if (button.hasAttribute('data-settings-save'))
				button.disabled =
					submitted ||
					initial ||
					clean ||
					this.#state === 'unavailable' ||
					this.#state === 'invalid' ||
					this.#state === 'conflict'
			if (button.hasAttribute('data-settings-discard'))
				button.disabled = submitted || !dirty || initial
			if (button.hasAttribute('data-settings-cancel')) {
				button.hidden = !submitted
				button.disabled = this.#cancelDue
			}
			if (button.hasAttribute('data-settings-retry')) button.disabled = submitted || initial
			if (button.hasAttribute('data-settings-recover')) button.disabled = initial
			if (button.hasAttribute('data-settings-reload')) {
				// The conflict alert carries its own Reload, so the bar's steps aside for it.
				if (button.closest('[data-settings-pane]') === null)
					button.hidden = this.#record === undefined || this.#state === 'conflict'
				button.disabled = submitted || initial
			}
		}
		this.#place(held)
	}

	// Reads the status sentence and its tone. A failed, conflicting, or unavailable state names its
	// sentence in the slot's alert, so the status carries the draft's own condition there.
	#describe(): SettingsNotice {
		const dirty = this.#document?.dirty === true
		if (this.#state === 'initial')
			return {
				text: this.#document === undefined ? 'Loading preferences…' : 'Checking device storage…',
				tone: 'secondary',
			}
		if (this.#submission !== undefined)
			return {
				text: this.#cancelDue ? 'Canceling save…' : 'Saving on this device… You can keep editing.',
				tone: 'secondary',
			}
		if (this.#state === 'invalid')
			return {
				text: 'Saved preferences are unreadable. They have not been changed.',
				tone: 'warning',
			}
		if (this.#state === 'canceled')
			return { text: 'Saving canceled. Your changes are still here.', tone: 'warning' }
		if (this.#state === 'saved')
			return dirty
				? { text: 'Saved on this device. Newer changes are not saved.', tone: 'warning' }
				: { text: 'Saved on this device', tone: 'success' }
		if (dirty) return { text: 'Unsaved changes', tone: 'warning' }
		return {
			text:
				this.#record === undefined
					? 'No saved preferences on this device yet.'
					: 'No unsaved changes',
			tone: 'secondary',
		}
	}

	// Shows one pane in the slot over the fields and moves focus off a control that left or turned off.
	#place(held = this.#content.ownerDocument.activeElement): void {
		this.#pane = selectSettingsPane(this.#state, !this.#summary.hidden, this.#pane)
		showPane(this.#slot, SETTINGS_PANES.indexOf(this.#pane))
		if (
			!(held instanceof HTMLElement) ||
			!this.#content.contains(held) ||
			(!held.matches(':disabled') && held.checkVisibility({ visibilityProperty: true }))
		)
			return
		this.#returnFocus(held)
	}

	// Returns focus to the field edited last, or to the first one, without scrolling past the actions.
	#returnFocus(part: HTMLElement): void {
		returnFocus(part, undefined, {
			fallback: [
				() => this.#focused,
				() => this.#fields.querySelector<HTMLElement>('input, select, textarea') ?? undefined,
			],
			preventScroll: true,
		})
	}
}

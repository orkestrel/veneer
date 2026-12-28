import type { FormInterface, FormSubmission } from '@orkestrel/form'
import type {
	BootstrapModalInterface,
	VeneerConfirmInterface,
	VeneerCopierInterface,
	VeneerFormInterface,
} from '@src/browser'
import type { WorkspaceKey, WorkspaceKeysInterface } from './types.js'
import { Form } from '@orkestrel/form'
import {
	BOOTSTRAP_MODAL_EVENTS,
	createBootstrapModal,
	createVeneerConfirm,
	createVeneerCopier,
	createVeneerForm,
	writeStatus,
} from '@src/browser'
import { WORKSPACE_KEYS, WORKSPACE_KEY_LIMIT, WORKSPACE_KEY_SCHEMA } from './constants.js'
import { buildElement, generateKey } from './helpers.js'

/**
 * Owns the workspace API keys list, the two-pane Create dialog with one-time copyable secret, and
 * per-row two-press Revoke confirmations.
 *
 * @remarks
 * Every key lives in memory for the page session. Revoke buttons arm through `createVeneerConfirm`
 * with `kept: true`, writing the warning into the keys status output while keeping their word and
 * width. Closing the secret pane before Done arms the dialog's Close button through
 * `data-vn-confirm-guarded`.
 */
export class Keychain implements WorkspaceKeysInterface {
	readonly #element: HTMLElement
	readonly #list: HTMLUListElement
	readonly #empty: HTMLElement
	readonly #createButton: HTMLButtonElement
	readonly #strip: HTMLElement
	readonly #status: HTMLOutputElement
	readonly #formPane: HTMLElement
	readonly #secretPane: HTMLElement
	readonly #form: HTMLFormElement
	readonly #nameInput: HTMLInputElement
	readonly #secret: HTMLElement
	readonly #copyButton: HTMLButtonElement
	readonly #modal: BootstrapModalInterface
	readonly #copier: VeneerCopierInterface
	readonly #closeConfirm: VeneerConfirmInterface
	readonly #rows = new Map<string, HTMLLIElement>()
	readonly #confirms = new Map<string, VeneerConfirmInterface>()
	readonly #lifetime = new AbortController()
	#entries: readonly WorkspaceKey[] = []
	#formDocument: FormInterface | undefined
	#formAdapter: VeneerFormInterface | undefined
	#phase: 'form' | 'secret' = 'form'
	#done = false
	#created: string | undefined
	#sequence = 0

	/**
	 * Mounts the initial workspace keys, binds the Create dialog and secret copier, and listens for
	 * row revocations.
	 * @param element - Section carrying the API keys list, empty note, Create button, and status line.
	 * @param dialog - Sibling Bootstrap modal holding the form pane and the one-time secret pane.
	 * @throws An `Error` when the keys section or dialog lacks a required element.
	 */
	constructor(element: HTMLElement, dialog: HTMLElement) {
		const list = element.querySelector('[data-keychain-list]')
		const empty = element.querySelector('[data-keychain-empty]')
		const createButton = element.querySelector('[data-keychain-create]')
		const strip = element.querySelector('[data-keychain-strip]')
		const status = element.querySelector('[data-keychain-status]')
		const formPane = dialog.querySelector('[data-key-pane="form"]')
		const secretPane = dialog.querySelector('[data-key-pane="secret"]')
		const form = dialog.querySelector('[data-key-form]')
		const nameInput = dialog.querySelector('#settings-key-name')
		const secret = dialog.querySelector('[data-key-secret]')
		const copyButton = dialog.querySelector('[data-key-copy]')
		const closeButton = dialog.querySelector('[data-key-close]')
		const doneButton = dialog.querySelector('[data-key-done]')
		if (
			!(list instanceof HTMLUListElement) ||
			!(empty instanceof HTMLElement) ||
			!(createButton instanceof HTMLButtonElement) ||
			!(strip instanceof HTMLElement) ||
			!(status instanceof HTMLOutputElement) ||
			!(formPane instanceof HTMLElement) ||
			!(secretPane instanceof HTMLElement) ||
			!(form instanceof HTMLFormElement) ||
			!(nameInput instanceof HTMLInputElement) ||
			!(secret instanceof HTMLElement) ||
			!(copyButton instanceof HTMLButtonElement) ||
			!(closeButton instanceof HTMLButtonElement) ||
			!(doneButton instanceof HTMLButtonElement)
		)
			throw new Error('Keychain template is incomplete')
		this.#element = element
		this.#list = list
		this.#empty = empty
		this.#createButton = createButton
		this.#strip = strip
		this.#status = status
		this.#formPane = formPane
		this.#secretPane = secretPane
		this.#form = form
		this.#nameInput = nameInput
		this.#secret = secret
		this.#copyButton = copyButton
		this.#modal = createBootstrapModal(dialog, {
			returnFocus: { fallback: [createButton] },
		})
		this.#copier = createVeneerCopier(secret)
		this.#closeConfirm = createVeneerConfirm(closeButton, {
			duration: 0,
			kept: true,
			guarded: true,
			when: () => this.#phase === 'secret' && !this.#done,
			describe: () => 'Press Close again to lose it.',
		})
		for (const entry of WORKSPACE_KEYS) this.#append(entry)
		this.#syncList()
		writeStatus(this.#strip, `${this.#entries.length} active keys.`, 'secondary')
		const signal = this.#lifetime.signal
		createButton.addEventListener('click', () => this.#open(), { signal })
		doneButton.addEventListener(
			'click',
			() => {
				this.#done = true
				this.#modal.hide()
			},
			{ signal },
		)
		dialog.addEventListener(
			'click',
			(event) => {
				if (event.defaultPrevented || !(event.target instanceof Element)) return
				if (
					event.target.closest('[data-bs-dismiss="modal"]') !== null &&
					this.#modal.phase === 'shown'
				)
					this.#modal.hide()
			},
			{ signal },
		)
		dialog.addEventListener(BOOTSTRAP_MODAL_EVENTS.hidden, () => this.#resetDialog(), { signal })
		list.addEventListener(
			'click',
			(event) => {
				if (event.defaultPrevented || !(event.target instanceof Element)) return
				const button = event.target.closest<HTMLButtonElement>('[data-key-revoke]')
				const id = button?.dataset.keyRevoke
				if (id !== undefined) this.#revoke(id)
			},
			{ signal },
		)
	}

	/** Returns the API keys section host. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Returns a snapshot of the active workspace keys in display order. */
	get entries(): readonly WorkspaceKey[] {
		return this.#entries
	}

	/** Reports whether listeners, confirmations, copier, form adapter, and modal were released. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases listeners, confirmations, copier, form binding, and modal, and clears any shown secret. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#releaseForm()
		this.#closeConfirm.destroy()
		this.#copier.destroy()
		for (const confirm of this.#confirms.values()) confirm.destroy()
		this.#confirms.clear()
		this.#rows.clear()
		this.#secret.textContent = ''
		this.#modal.dispose()
	}

	#open(): void {
		if (this.destroyed || this.#modal.phase !== 'hidden') return
		this.#releaseForm()
		this.#phase = 'form'
		this.#done = false
		this.#created = undefined
		this.#formPane.hidden = false
		this.#secretPane.hidden = true
		this.#secret.textContent = ''
		this.#form.reset()
		const document = new Form(WORKSPACE_KEY_SCHEMA, {
			messages: {
				required: 'Enter a name for this key.',
				maximum: 'Use 40 characters or fewer.',
			},
		})
		this.#formDocument = document
		try {
			this.#formAdapter = createVeneerForm(this.#form, {
				document,
				reserved: true,
				binding: {
					defer: true,
					on: { submit: (receipt) => this.#commit(receipt) },
				},
			})
		} catch (error) {
			document.destroy()
			this.#formDocument = undefined
			throw error
		}
		this.#modal.show(this.#createButton)
	}

	#commit(receipt: FormSubmission): void {
		const document = this.#formDocument
		if (
			this.destroyed ||
			document === undefined ||
			document.pending !== receipt ||
			receipt.signal.aborted
		)
			return
		const name = String(receipt.values.name ?? '').trim()
		if (name === '') return this.#reject(document, receipt, 'Enter a name for this key.')
		if (name.length > WORKSPACE_KEY_LIMIT)
			return this.#reject(document, receipt, 'Use 40 characters or fewer.')
		if (this.#entries.some((entry) => entry.name.toLowerCase() === name.toLowerCase()))
			return this.#reject(document, receipt, 'Another key already uses this name.')
		if (!document.accept(receipt)) return
		const secret = `ORK-${generateKey()}`
		const entry: WorkspaceKey = Object.freeze({
			id: `key-${++this.#sequence}`,
			name,
			last4: secret.slice(-4),
			created: new Date().toISOString().slice(0, 10),
		})
		this.#append(entry)
		this.#syncList()
		this.#phase = 'secret'
		this.#done = false
		this.#created = name
		this.#secret.textContent = secret
		this.#formPane.hidden = true
		this.#secretPane.hidden = false
		this.#copyButton.focus({ preventScroll: true })
	}

	#reject(document: FormInterface, receipt: FormSubmission, message: string): void {
		document.invalidate('name', message, receipt)
		document.abort(receipt)
		this.#nameInput.focus({ preventScroll: true })
	}

	#append(entry: WorkspaceKey): void {
		const owner = this.#element.ownerDocument
		const row = buildElement(
			owner,
			'li',
			'list-group-item d-flex align-items-start justify-content-between gap-2',
		)
		row.dataset.keyRow = entry.id
		const info = buildElement(owner, 'div', 'min-w-0 flex-grow-1')
		const title = buildElement(owner, 'span', 'd-block fw-semibold text-break', entry.name)
		title.dataset.keyName = ''
		const mask = buildElement(
			owner,
			'code',
			'd-block small text-body-secondary',
			`ORK-•••-${entry.last4}`,
		)
		mask.dataset.keyMask = ''
		const dates = buildElement(
			owner,
			'span',
			'd-flex flex-wrap column-gap-3 small text-body-secondary',
		)
		dates.dataset.keyDates = ''
		const createdTime = owner.createElement('time')
		createdTime.dateTime = entry.created
		createdTime.textContent = entry.created
		const created = buildElement(owner, 'span', 'text-nowrap')
		created.append('Created ', createdTime)
		const used = buildElement(owner, 'span', 'text-nowrap', 'Never used')
		if (entry.used !== undefined) {
			const usedTime = owner.createElement('time')
			usedTime.dateTime = entry.used
			usedTime.textContent = entry.used
			used.replaceChildren('Last used ', usedTime)
		}
		dates.append(created, ' ', used)
		info.append(title, mask, dates)
		const revoke = buildElement(owner, 'button', 'btn btn-sm btn-body flex-shrink-0', 'Revoke')
		revoke.type = 'button'
		revoke.id = `settings-key-revoke-${++this.#sequence}`
		revoke.setAttribute('aria-label', `Revoke ${entry.name}`)
		revoke.setAttribute('data-vn-confirm', '')
		revoke.setAttribute('data-vn-confirm-kept', '')
		revoke.dataset.keyRevoke = entry.id
		row.append(info, revoke)
		this.#list.append(row)
		this.#rows.set(entry.id, row)
		this.#entries = [...this.#entries, entry]
		this.#confirms.set(
			entry.id,
			createVeneerConfirm(revoke, {
				kept: true,
				describe: () => `Press Revoke again. ${entry.name} stops at once.`,
			}),
		)
	}

	#revoke(id: string): void {
		if (this.destroyed) return
		const index = this.#entries.findIndex((entry) => entry.id === id)
		if (index < 0) return
		const entry = this.#entries[index]
		if (entry === undefined) return
		const next = this.#entries[index + 1] ?? this.#entries[index - 1]
		const target =
			(next === undefined
				? undefined
				: this.#rows.get(next.id)?.querySelector<HTMLButtonElement>('[data-key-revoke]')) ??
			this.#createButton
		this.#confirms.get(id)?.destroy()
		this.#confirms.delete(id)
		this.#rows.get(id)?.remove()
		this.#rows.delete(id)
		this.#entries = this.#entries.filter((item) => item.id !== id)
		this.#syncList()
		writeStatus(this.#strip, `Key ${entry.name} revoked.`, 'secondary')
		target.focus({ preventScroll: true })
	}

	#syncList(): void {
		const count = this.#entries.length
		this.#list.hidden = count === 0
		this.#empty.hidden = count > 0
		const ids = Array.from(
			this.#list.querySelectorAll<HTMLButtonElement>('[data-key-revoke]'),
			(button) => button.id,
		).filter((id) => id !== '')
		if (ids.length === 0) this.#status.removeAttribute('for')
		else this.#status.setAttribute('for', ids.join(' '))
	}

	#resetDialog(): void {
		const created = this.#created
		const done = this.#done
		const phase = this.#phase
		this.#secret.textContent = ''
		this.#phase = 'form'
		this.#done = false
		this.#created = undefined
		this.#secretPane.hidden = true
		this.#formPane.hidden = false
		this.#releaseForm()
		this.#form.reset()
		if (created !== undefined && phase === 'secret')
			writeStatus(
				this.#strip,
				done ? `Key ${created} created.` : `Key ${created} created. Closed before Done.`,
				done ? 'success' : 'warning',
			)
	}

	#releaseForm(): void {
		if (this.#formDocument?.pending !== undefined)
			this.#formDocument.abort(this.#formDocument.pending)
		this.#formAdapter?.destroy()
		this.#formDocument?.destroy()
		this.#formAdapter = undefined
		this.#formDocument = undefined
	}
}

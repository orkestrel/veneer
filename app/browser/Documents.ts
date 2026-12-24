import type { FormInterface, FormSubmission } from '@orkestrel/form'
import type { WorkspaceInterface } from '@orkestrel/workspace'
import type {
	VeneerConfirmInterface,
	BootstrapModalInterface,
	VeneerFormInterface,
} from '@src/browser'
import type { DocumentsOptions } from './types.js'
import template from './sections/workspace.html?raw'
import { Form } from '@orkestrel/form'
import { createWorkspace } from '@orkestrel/workspace'
import {
	createVeneerConfirm,
	createBootstrapModal,
	createVeneerForm,
	BOOTSTRAP_MODAL_EVENTS,
	returnFocus,
} from '@src/browser'
import { DOCUMENT_SCHEMA, DOCUMENT_SEEDS } from './constants.js'
import { createIcon } from './factories.js'
import { buildElement, resolveUntitledName } from './helpers.js'

/**
 * Composes saved session text, one acknowledged draft, and guarded document actions.
 * @remarks
 * Remove and Discard confirm with a second press rather than a dialog: the first press arms the
 * button, and the status line names the document and the consequence until the button disarms.
 */
export class Documents {
	readonly #element: HTMLElement
	readonly #content: HTMLElement
	readonly #form: HTMLFormElement
	readonly #textarea: HTMLTextAreaElement
	readonly #query: HTMLInputElement
	readonly #list: HTMLElement
	readonly #status: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #dialogs = new Map<string, BootstrapModalInterface>()
	readonly #confirm: VeneerConfirmInterface
	readonly #discard: VeneerConfirmInterface
	readonly #handed: WorkspaceInterface | undefined
	#workspace: WorkspaceInterface | undefined
	#document: FormInterface | undefined
	#adapter: VeneerFormInterface | undefined
	#selected: string | undefined
	#source: string | undefined
	#opener: HTMLElement | undefined
	#composing = false
	#preparing = false
	#message = ''
	#destroyed = false

	/** Mounts page-session documents into the caller's section.
	 * @param element - The section whose heading remains caller-owned.
	 * @param options - The store to edit; without one, the screen creates and seeds its own.
	 */
	constructor(element: HTMLElement, options: DocumentsOptions = {}) {
		this.#element = element
		element.insertAdjacentHTML('beforeend', template)
		const content = element.querySelector('[data-documents-content]')
		const form = content?.querySelector('[data-documents-form]')
		const textarea = content?.querySelector('#documents-text')
		const query = content?.querySelector('#documents-query')
		const list = content?.querySelector('[data-documents-list]')
		const status = content?.querySelector('[data-documents-status]')
		const remove = content?.querySelector('[data-documents-remove]')
		const discard = content?.querySelector('[data-documents-discard]')
		if (
			!(content instanceof HTMLElement) ||
			!(form instanceof HTMLFormElement) ||
			!(textarea instanceof HTMLTextAreaElement) ||
			!(query instanceof HTMLInputElement) ||
			!(list instanceof HTMLElement) ||
			!(status instanceof HTMLElement) ||
			!(remove instanceof HTMLButtonElement) ||
			!(discard instanceof HTMLButtonElement)
		)
			throw new Error('Workspace template is incomplete')
		for (const slot of content.querySelectorAll<HTMLElement>('[data-workbench-icon]'))
			slot.replaceWith(createIcon(element.ownerDocument, slot.dataset.workbenchIcon ?? ''))
		this.#content = content
		this.#form = form
		this.#textarea = textarea
		this.#query = query
		this.#list = list
		this.#status = status
		this.#handed = options.workspace
		this.#workspace = options.workspace ?? createWorkspace({ id: 'showcase-documents' })
		if (options.workspace === undefined) this.#workspace.write(DOCUMENT_SEEDS)
		const signal = this.#lifetime.signal
		const media = (element.ownerDocument.defaultView ?? window).matchMedia('(min-width: 992px)')
		media.addEventListener('change', () => this.#layout(media), { signal })
		this.#layout(media)
		// An armed Remove takes its resting icon and word back from the gate's warning glyph, and an armed
		// Discard keeps its word alone, because a wider label moves the neighbor from under a press.
		const label = Array.from(remove.childNodes)
		this.#confirm = createVeneerConfirm(remove, {
			describe: () => 'Remove',
			on: {
				arm: () => {
					remove.replaceChildren(...label)
					remove.classList.replace('btn-outline-danger', 'btn-danger')
					this.#message = this.#warning()
					this.#render()
				},
				disarm: () => {
					remove.classList.replace('btn-danger', 'btn-outline-danger')
					if (this.#message !== this.#warning()) return
					this.#message = ''
					this.#render()
				},
			},
		})
		// Discard is disabled while the draft is clean, so every press that reaches it would lose work.
		this.#discard = createVeneerConfirm(discard, {
			describe: () => 'Discard',
			on: {
				arm: () => {
					discard.querySelector('svg')?.remove()
					discard.classList.replace('btn-outline-secondary', 'btn-danger')
					this.#message = this.#caution()
					this.#render()
				},
				disarm: () => {
					discard.classList.replace('btn-danger', 'btn-outline-secondary')
					if (this.#message !== this.#caution()) return
					this.#message = ''
					this.#render()
				},
			},
		})
		for (const name of ['new', 'rename']) {
			const dialog = content.querySelector<HTMLElement>(`#documents-${name}`)
			if (dialog === null) throw new Error('Workspace dialog is incomplete')
			this.#dialogs.set(name, createBootstrapModal(dialog))
			dialog.addEventListener(
				BOOTSTRAP_MODAL_EVENTS.close,
				() => {
					this.#source = undefined
					returnFocus(dialog, this.#opener, {
						fallback: [
							...this.#list.querySelectorAll<HTMLElement>('[aria-pressed="true"]'),
							...this.#content.querySelectorAll<HTMLElement>('[data-documents-new]'),
						],
					})
					this.#opener = undefined
				},
				{ signal },
			)
		}
		content.addEventListener('click', (event) => this.#act(event), { signal })
		content
			.querySelector('[data-documents-create]')
			?.addEventListener('submit', (event) => this.#create(event), { signal })
		content
			.querySelector('[data-documents-name]')
			?.addEventListener('submit', (event) => this.#rename(event), { signal })
		form.addEventListener(
			'submit',
			() => {
				this.#preparing = true
				this.#render()
				queueMicrotask(() => {
					this.#preparing = false
					this.#render()
				})
			},
			{ capture: true, signal },
		)
		query.addEventListener(
			'compositionstart',
			() => {
				this.#composing = true
			},
			{ signal },
		)
		query.addEventListener(
			'compositionend',
			() => {
				this.#composing = false
				this.#render()
			},
			{ signal },
		)
		query.addEventListener(
			'input',
			(event) => {
				if (query.value === '' && event instanceof InputEvent && !event.isComposing)
					this.#composing = false
				if (!this.#composing) this.#render()
			},
			{ signal },
		)
		this.#select('release-notes.txt')
		this.#render()
	}

	/** Holds the caller's section. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Exposes the edited saved-text workspace until disposal. */
	get workspace(): WorkspaceInterface | undefined {
		return this.#workspace
	}
	/** Exposes the active draft and its acknowledged baseline. */
	get document(): FormInterface | undefined {
		return this.#document
	}
	/** Reports the selected page-session key. */
	get selected(): string | undefined {
		return this.#selected
	}
	/** Reports whether bindings and saved session text were released. */
	get destroyed(): boolean {
		return this.#destroyed
	}

	/** Releases bindings, modals, the removal and discard confirmations, and the draft, clears and releases a store it created, then removes owned markup. */
	destroy(): void {
		if (this.#destroyed) return
		this.#destroyed = true
		this.#lifetime.abort()
		this.#confirm.destroy()
		this.#discard.destroy()
		this.#adapter?.destroy()
		this.#document?.destroy()
		this.#adapter = undefined
		this.#document = undefined
		for (const dialog of this.#dialogs.values()) dialog.destroy()
		this.#dialogs.clear()
		if (this.#workspace !== this.#handed) {
			this.#workspace?.clear()
			this.#workspace?.destroy()
		}
		this.#workspace = undefined
		this.#selected = undefined
		this.#source = undefined
		this.#opener = undefined
		this.#content.remove()
	}

	#blocked(): boolean {
		return (
			this.#destroyed ||
			this.#preparing ||
			this.#document?.dirty === true ||
			this.#document?.pending !== undefined
		)
	}

	#select(path: string): void {
		if (this.#blocked() || path === this.#selected) return
		const text = this.#workspace?.read(path)
		if (text === undefined) return
		this.#adapter?.destroy()
		this.#document?.destroy()
		this.#selected = path
		this.#message = ''
		const document = new Form(DOCUMENT_SCHEMA, {
			values: text === '' ? {} : { text },
			on: {
				fill: () => {
					this.#message = ''
					this.#render()
				},
				clear: () => {
					this.#message = 'Changes discarded.'
					this.#render()
				},
				prepare: () => this.#render(),
				abort: () => this.#render(),
			},
		})
		this.#document = document
		this.#adapter = createVeneerForm(this.#form, document, {
			binding: {
				on: {
					submit: (receipt) => this.#save(receipt),
					error: () => {
						this.#preparing = false
						this.#message = 'Changes could not be saved. Your draft is unchanged. Try Save again.'
						this.#render()
					},
				},
			},
		})
		this.#render()
	}

	#save(receipt: FormSubmission): void {
		const document = this.#document
		const workspace = this.#workspace
		const path = this.#selected
		if (
			this.#destroyed ||
			document === undefined ||
			workspace === undefined ||
			path === undefined ||
			document.pending !== receipt ||
			receipt.signal.aborted
		)
			return
		try {
			const text = receipt.values.text
			if (text !== undefined && typeof text !== 'string')
				throw new Error('Document text is invalid')
			if (!workspace.has(path)) throw new Error('Selected document is missing')
			workspace.write(path, text ?? '')
			if (this.#destroyed || this.#document !== document) return
			if (workspace.read(path) !== (text ?? '') || !document.accept(receipt))
				throw new Error('Submitted text was not saved')
			this.#message = 'Changes saved for this page session.'
		} catch {
			if (this.#destroyed) return
			if (document.pending === receipt) document.abort(receipt)
			this.#message = 'Changes could not be saved. Your draft is unchanged. Try Save again.'
		} finally {
			this.#preparing = false
			this.#render()
		}
	}

	#layout(media: MediaQueryList): void {
		const expanded =
			this.#content.querySelector('[data-documents-expand]')?.getAttribute('aria-expanded') ===
			'true'
		this.#textarea.rows = media.matches ? (expanded ? 28 : 14) : expanded ? 16 : 10
	}

	#act(event: MouseEvent): void {
		if (this.#destroyed || !(event.target instanceof Element)) return
		const button = event.target.closest('button')
		if (!(button instanceof HTMLButtonElement) || button.disabled) return
		const path = button.dataset.documentsPath
		if (path !== undefined) {
			if (!this.#blocked()) {
				this.#select(path)
				this.#textarea.focus()
			}
			return
		}
		if (button.hasAttribute('data-documents-expand')) {
			const expanded = button.getAttribute('aria-expanded') !== 'true'
			button.setAttribute('aria-expanded', String(expanded))
			button.textContent = expanded ? 'Reduce' : 'Expand'
			this.#layout(
				(this.#element.ownerDocument.defaultView ?? window).matchMedia('(min-width: 992px)'),
			)
		}
		if (button.hasAttribute('data-documents-new')) this.#openNew(button)
		if (button.hasAttribute('data-documents-rename')) this.#openRename(button)
		// The confirmation lets only the second press of Remove reach this listener.
		if (button.hasAttribute('data-documents-remove')) this.#remove()
	}

	#openNew(opener: HTMLElement): void {
		if (this.#blocked()) return
		const input = this.#content.querySelector<HTMLInputElement>('#documents-new-name')
		if (input === null) return
		input.value = resolveUntitledName((name) => this.#workspace?.has(name) === true)
		this.#error('new', '')
		this.#opener = opener
		this.#dialogs.get('new')?.show()
	}

	#openRename(opener: HTMLElement): void {
		if (this.#blocked() || this.#selected === undefined) return
		const input = this.#content.querySelector<HTMLInputElement>('#documents-rename-name')
		if (input === null) return
		this.#source = this.#selected
		input.value = this.#selected
		this.#error('rename', '')
		this.#opener = opener
		this.#dialogs.get('rename')?.show()
	}

	// Names what the armed Remove would take, so the status line carries the consequence a dialog did.
	#warning(): string {
		return this.#selected === undefined
			? ''
			: `Press Remove again to remove ${this.#selected} and its saved text from this page session. This cannot be undone.`
	}

	// Names what the armed Discard would drop, kept apart from Remove's warning.
	#caution(): string {
		return this.#selected === undefined
			? ''
			: `Press Discard again to drop your changes to ${this.#selected}. Its saved text stays.`
	}

	#name(dialog: string): string | undefined {
		const input = this.#content.querySelector<HTMLInputElement>(`#documents-${dialog}-name`)
		if (input === null) return undefined
		const name = input.value.trim()
		if (name === '' || name.includes('/') || name.includes('\\')) {
			this.#error(dialog, 'Enter a name without slash or backslash.')
			return undefined
		}
		return name
	}

	#error(dialog: string, message: string): void {
		const input = this.#content.querySelector<HTMLInputElement>(`#documents-${dialog}-name`)
		const feedback = this.#content.querySelector<HTMLElement>(`[data-documents-${dialog}-error]`)
		if (input === null || feedback === null) return
		input.classList.toggle('is-invalid', message !== '')
		input.setAttribute('aria-invalid', String(message !== ''))
		feedback.textContent = message
		feedback.classList.toggle('d-block', message !== '')
		if (message !== '') input.focus()
	}

	#create(event: Event): void {
		event.preventDefault()
		if (this.#blocked()) return
		const name = this.#name('new')
		const workspace = this.#workspace
		if (name === undefined || workspace === undefined) return
		if (workspace.has(name)) {
			this.#error('new', 'A document with this name already exists. Choose another name.')
			return
		}
		workspace.write(name, '')
		this.#query.value = ''
		this.#composing = false
		this.#select(name)
		this.#message = `${name} created.`
		this.#render()
		this.#opener = this.#textarea
		this.#dialogs.get('new')?.hide()
	}

	#rename(event: Event): void {
		event.preventDefault()
		if (this.#blocked()) return
		const name = this.#name('rename')
		const workspace = this.#workspace
		const source = this.#source
		if (name === undefined || workspace === undefined) return
		if (source === undefined || source !== this.#selected || !workspace.has(source)) {
			this.#error(
				'rename',
				'This document is no longer available. Close this dialog and choose a document.',
			)
			return
		}
		if (name !== source && workspace.has(name)) {
			this.#error('rename', 'A document with this name already exists. Choose another name.')
			return
		}
		if (name !== source && !workspace.move(source, name)) {
			this.#error('rename', 'The document could not be renamed. Try again.')
			return
		}
		this.#selected = name
		this.#query.value = ''
		this.#composing = false
		this.#message = name === source ? 'Document name unchanged.' : `Document renamed to ${name}.`
		this.#render()
		this.#dialogs.get('rename')?.hide()
	}

	#remove(): void {
		const workspace = this.#workspace
		const source = this.#selected
		if (this.#blocked() || workspace === undefined || source === undefined) return
		const files = workspace.files()
		const index = files.findIndex((file) => file.path === source)
		if (!workspace.remove(source)) return
		this.#adapter?.destroy()
		this.#document?.destroy()
		this.#adapter = undefined
		this.#document = undefined
		this.#selected = undefined
		this.#query.value = ''
		this.#composing = false
		const next = workspace.files()[Math.min(Math.max(index, 0), workspace.count - 1)]
		if (next !== undefined) this.#select(next.path)
		this.#message = `${source} removed.`
		this.#render()
		// Focus moves to the document that took the removed one's place, or to New in an empty session.
		const pressed = this.#list.querySelector<HTMLElement>('[aria-pressed="true"]')
		;(pressed ?? this.#content.querySelector<HTMLElement>('[data-documents-new]'))?.focus()
	}

	#render(): void {
		if (this.#destroyed) return
		const workspace = this.#workspace
		if (workspace === undefined) return
		const blocked = this.#blocked()
		const files = workspace.files()
		const held = this.#element.ownerDocument.activeElement
		this.#renderSearch()
		// A withheld row dims, because Bootstrap's disabled list color equals its action color and
		// leaves a row that cannot be chosen looking like one that can.
		for (const button of this.#list.querySelectorAll<HTMLButtonElement>('button')) {
			button.disabled = blocked && button.dataset.documentsPath !== this.#selected
			button.classList.toggle('opacity-50', button.disabled)
		}
		const active = this.#content.querySelector('[data-documents-active]')
		if (active !== null) {
			active.textContent = this.#selected ?? ''
			active.setAttribute('title', this.#selected ?? '')
		}
		this.#form.classList.toggle('flex-grow-1', this.#selected !== undefined)
		// The title bar, the commit buttons, and the text block hide together; the status between them
		// stays, so removal and recovery messages still read in the empty session.
		for (const editor of this.#content.querySelectorAll<HTMLElement>('[data-documents-editor]'))
			editor.hidden = this.#selected === undefined
		const empty = this.#content.querySelector<HTMLElement>('[data-documents-empty]')
		if (empty !== null) empty.hidden = files.length !== 0
		for (const button of this.#content.querySelectorAll<HTMLButtonElement>(
			'[data-documents-new], [data-documents-rename], [data-documents-remove]',
		))
			button.disabled =
				blocked || (!button.hasAttribute('data-documents-new') && this.#selected === undefined)
		// New carries the primary rank only while the session is empty, so the empty state's one
		// action dominates without a second button of the same name.
		const create = this.#content.querySelector('[data-documents-new]')
		create?.classList.toggle('btn-primary', files.length === 0)
		create?.classList.toggle('btn-outline-secondary', files.length !== 0)
		const pending = this.#preparing || this.#document?.pending !== undefined
		const dirty = this.#document?.dirty === true
		const state = this.#content.querySelector('[data-documents-state]')
		if (state !== null) {
			state.textContent = pending ? 'Saving' : dirty ? 'Unsaved' : 'Saved'
			state.classList.toggle('bg-secondary-subtle', pending)
			state.classList.toggle('text-secondary-emphasis', pending)
			state.classList.toggle('bg-warning-subtle', !pending && dirty)
			state.classList.toggle('text-warning-emphasis', !pending && dirty)
			state.classList.toggle('bg-success-subtle', !pending && !dirty)
			state.classList.toggle('text-success-emphasis', !pending && !dirty)
		}
		// Save and Discard have nothing to do while the draft matches the saved text or a save runs.
		const save = this.#content.querySelector<HTMLButtonElement>('[data-documents-save]')
		const discard = this.#content.querySelector<HTMLButtonElement>('[data-documents-discard]')
		for (const button of [save, discard]) if (button !== null) button.disabled = pending || !dirty
		// Focus moves to the text the person was editing before the action that holds it goes inactive.
		if ((held === save || held === discard) && held instanceof HTMLButtonElement && held.disabled)
			this.#textarea.focus()
		const recovery = dirty
			? 'Unsaved changes. Save or Discard before choosing, creating, renaming, or removing another document.'
			: pending
				? 'Finish saving before choosing, creating, renaming, or removing another document.'
				: this.#selected === undefined
					? 'No documents. Choose New to start writing.'
					: 'No unsaved changes.'
		// A failed save reports itself alone: its sentence already says the draft is unchanged and
		// what to do next, so the dirty-state sentence would only repeat it. An armed Discard's warning
		// also stands alone, because the recovery sentence would offer the Discard it is confirming.
		const failed =
			this.#message === 'Changes could not be saved. Your draft is unchanged. Try Save again.'
		const sentence =
			this.#message === ''
				? recovery
				: blocked && !failed && !this.#discard.armed
					? `${this.#message} ${recovery}`
					: this.#message
		// A failure is the one status that takes an alert; every other sentence stays quiet.
		for (const token of [
			'alert',
			'alert-danger',
			'd-flex',
			'align-items-center',
			'gap-2',
			'py-2',
			'mb-0',
		])
			this.#status.classList.toggle(token, failed)
		this.#status.classList.toggle('d-block', !failed)
		this.#status.classList.toggle('text-body-secondary', !failed)
		if (!failed) {
			this.#status.textContent = sentence
			return
		}
		const glyph = createIcon(this.#element.ownerDocument, 'exclamation-octagon-fill')
		glyph.classList.add('flex-shrink-0')
		this.#status.replaceChildren(glyph, sentence)
	}

	#renderSearch(): void {
		const workspace = this.#workspace
		if (workspace === undefined || this.#composing) return
		const files = workspace.files()
		const query = this.#query.value
		const found = query === '' ? [] : workspace.search(query, { sensitive: false })
		const matches = query === '' ? undefined : new Set(found.map((match) => match.path))
		const visible = files.filter((file) => matches === undefined || matches.has(file.path))
		this.#list.replaceChildren()
		for (const file of visible) {
			const button = buildElement(
				this.#element.ownerDocument,
				'button',
				`list-group-item list-group-item-action d-flex align-items-center gap-2${file.path === this.#selected ? ' active' : ''}`,
			)
			const glyph = createIcon(this.#element.ownerDocument, 'file-earmark-text')
			// The glyph keeps its size beside the truncating name.
			glyph.classList.add('flex-shrink-0')
			const text = buildElement(this.#element.ownerDocument, 'span', 'flex-grow-1 min-w-0')
			const name = buildElement(
				this.#element.ownerDocument,
				'span',
				'd-block text-truncate',
				file.path,
			)
			name.title = file.path
			text.append(name)
			const match = found.find((hit) => hit.path === file.path)
			if (match !== undefined) {
				const saved = match.content
				const start = match.column - 1
				const snippet = buildElement(
					this.#element.ownerDocument,
					'span',
					'd-block small text-truncate',
				)
				snippet.dataset.documentsSnippet = ''
				snippet.append(
					saved.slice(Math.max(0, start - 24), start),
					buildElement(
						this.#element.ownerDocument,
						'mark',
						'',
						saved.slice(start, start + match.length),
					),
					saved.slice(start + match.length, start + match.length + 48),
				)
				text.append(snippet)
			}
			button.append(glyph, text)
			button.setAttribute('aria-label', file.path)
			button.type = 'button'
			button.dataset.documentsPath = file.path
			// A row is a toggle that keeps the open document pressed, as the Files selector does.
			button.setAttribute('aria-pressed', String(file.path === this.#selected))
			this.#list.append(button)
		}
		const results = this.#content.querySelector('[data-documents-results]')
		if (results !== null)
			results.textContent =
				query === ''
					? `${files.length} saved ${files.length === 1 ? 'document' : 'documents'}`
					: visible.length === 0
						? 'No saved text matches. Clear your search to see all documents.'
						: `${visible.length} ${visible.length === 1 ? 'document matches' : 'documents match'} saved text`
		// Clear keeps its box while hidden, so the result row holds its height and the list does not
		// move when the first character is typed.
		this.#content
			.querySelector('[data-documents-clear]')
			?.classList.toggle('invisible', query === '')
	}
}

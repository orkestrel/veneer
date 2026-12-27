import type { FormInterface, FormSchema, FormSubmission, FormValues } from '@orkestrel/form'
import type {
	VeneerConfirmInterface,
	VeneerTaggerInterface,
	VeneerTaggerNotice,
	BootstrapModalInterface,
	BootstrapOffcanvasInterface,
	VeneerTimeInterface,
	VeneerToasterInterface,
	VeneerFormInterface,
} from '@src/browser'
import type {
	MailFolder,
	MailLabelEntry,
	MailMessage,
	MailUndo,
	MailView,
	PageInterface,
} from './types.js'
import flagFill from 'bootstrap-icons/icons/flag-fill.svg?raw'
import { Form } from '@orkestrel/form'
import { arrayOf, isString } from '@orkestrel/contract'
import {
	BOOTSTRAP_MODAL_EVENTS,
	BOOTSTRAP_OFFCANVAS_EVENTS,
	createVeneerConfirm,
	createVeneerTagger,
	describeTaggerNotice,
	createBootstrapModal,
	createBootstrapOffcanvas,
	createVeneerTime,
	createVeneerToaster,
	createVeneerForm,
} from '@src/browser'
import { ACCESS_ACCOUNT, MAIL_CONTACTS, MAIL_FOLDERS, MAIL_MESSAGES } from './constants.js'
import { createIcon } from './factories.js'
import { buildElement, showPane, writeState } from './helpers.js'

/**
 * Composes the inbox page: folders, matter labels, search, row flags, bulk actions, a reader with
 * quick reply, filing with Undo, and validated compose.
 *
 * @remarks
 * Holds a page-session copy of `MAIL_MESSAGES` and changes it copy-on-write. Folder views, unread
 * badges, the Flagged view, and the Customs, Billing, and Carrier label views derive from that copy.
 * Each list row carries a selection box, an opening button stretched across the row, and a flag
 * toggle button. Selecting rows swaps the list heading for the bulk bar in a `level` cell; Archive
 * files the chosen messages with one Undo receipt. The folders and reader are `offcanvas-lg` panels
 * that this controller creates directly; below `lg` choosing a message shows the reader as a drawer,
 * and closing it returns focus to the chosen message. The reader places its Flag toggle beside
 * Archive and More and pins the quick reply form under its body scroller. Compose binds a fresh
 * `Form` each time the dialog opens and releases it when the dialog closes. The To field suggests
 * the correspondents in `MAIL_CONTACTS` and admits any address; the field is created once with the
 * dialog and destroyed with the page. While the draft differs from what the dialog opened with,
 * Cancel confirms with a second press, and Close, Escape, and the backdrop arm Cancel instead of
 * closing; the footer strip shows the discard warning while it is armed. The strip under the bar
 * counts the messages of the view and reports flags and quick replies, and the strip beside the
 * reader's buttons tells the result of the last action inside the reader, because the reader covers
 * the bar below `lg`.
 */
export class Mail implements PageInterface {
	readonly #stage: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #folderList: HTMLElement
	readonly #labelList: HTMLElement
	readonly #listHead: HTMLElement
	readonly #title: HTMLElement
	readonly #bulkCount: HTMLElement
	readonly #bulkArchive: HTMLButtonElement
	readonly #strip: HTMLElement
	readonly #list: HTMLElement
	readonly #scroller: HTMLElement
	readonly #empty: HTMLElement
	readonly #emptyTitle: HTMLElement
	readonly #emptyBody: HTMLElement
	readonly #emptyClear: HTMLButtonElement
	readonly #reader: HTMLElement
	readonly #body: HTMLElement
	readonly #header: HTMLElement
	readonly #subject: HTMLElement
	readonly #content: HTMLElement
	readonly #track: HTMLElement
	readonly #shipment: HTMLElement
	readonly #attachment: HTMLElement
	readonly #file: HTMLElement
	readonly #actions: HTMLElement
	readonly #flagButton: HTMLButtonElement
	readonly #archiveButton: HTMLButtonElement
	readonly #more: HTMLButtonElement
	readonly #menu: HTMLElement
	readonly #status: HTMLElement
	readonly #replyFoot: HTMLElement
	readonly #replyForm: HTMLFormElement
	readonly #replyLabel: HTMLLabelElement
	readonly #replyInput: HTMLTextAreaElement
	readonly #form: HTMLFormElement
	readonly #cancel: HTMLButtonElement
	readonly #clearButton: HTMLButtonElement
	readonly #warning: HTMLElement
	readonly #confirm: VeneerConfirmInterface
	readonly #folders: BootstrapOffcanvasInterface
	readonly #drawer: BootstrapOffcanvasInterface
	readonly #modal: BootstrapModalInterface
	readonly #recipient: VeneerTaggerInterface
	readonly #toaster: VeneerToasterInterface
	readonly #labels: readonly MailLabelEntry[] = Object.freeze([
		Object.freeze({ id: 'customs', title: 'Customs', tone: 'warning' }),
		Object.freeze({ id: 'billing', title: 'Billing', tone: 'info' }),
		Object.freeze({ id: 'carrier', title: 'Carrier', tone: 'primary' }),
	])
	readonly #stamps = new Map<string, string>()
	readonly #items = new Map<string, HTMLLIElement>()
	readonly #openers = new Map<string, HTMLButtonElement>()
	readonly #times = new Map<string, HTMLTimeElement>()
	readonly #clocks = new Map<string, VeneerTimeInterface>()
	readonly #checked = new Set<string>()
	readonly #schema: FormSchema = {
		label: 'Compose message',
		fields: [
			{
				name: 'to',
				label: 'To',
				control: 'list',
				rule: {
					required: true,
					email: true,
				},
			},
			{
				name: 'subject',
				label: 'Subject',
				control: 'text',
				rule: {
					required: true,
					maximum: 120,
				},
			},
			{
				name: 'message',
				label: 'Message',
				control: 'editor',
				rule: {
					required: true,
					maximum: 2000,
				},
			},
		],
	}
	#messages: readonly MailMessage[] = MAIL_MESSAGES
	#viewId: MailView = 'inbox'
	#query = ''
	#selected: string | undefined
	#shown: string | undefined
	#undo: MailUndo | undefined
	#draft: FormInterface | undefined
	#adapter: VeneerFormInterface | undefined
	#clock: VeneerTimeInterface | undefined
	#notification: HTMLElement | undefined
	#sequence = 0

	/**
	 * Stamps message times, renders the folders, labels, and list, and binds every Mail control.
	 *
	 * @remarks
	 * Runs before the shared Veneer scope boots, so each `time[data-vn-time]` already carries its
	 * `datetime` and its relative-time controller when the scope discovers it.
	 *
	 * @param document - The owning document.
	 * @param stage - The mounted Mail page stage.
	 * @throws Error when the stage lacks a hook the Mail fragment declares.
	 */
	constructor(document: Document, stage: HTMLElement) {
		const folderList = stage.querySelector<HTMLElement>('[data-mail-folderlist]')
		const labelList = stage.querySelector<HTMLElement>('[data-mail-labellist]')
		const listHead = stage.querySelector<HTMLElement>('[data-mail-listhead]')
		const title = stage.querySelector<HTMLElement>('[data-mail-foldername]')
		const bulkCount = stage.querySelector<HTMLElement>('[data-mail-selected]')
		const bulkArchive = stage.querySelector<HTMLButtonElement>('button[data-mail-bulk-archive]')
		const strip = stage.querySelector<HTMLElement>('[data-mail-strip]')
		const list = stage.querySelector<HTMLElement>('[data-mail-messages]')
		const scroller = stage.querySelector<HTMLElement>('[data-mail-scroller]')
		const empty = stage.querySelector<HTMLElement>('[data-mail-empty]')
		const emptyTitle = stage.querySelector<HTMLElement>('[data-mail-empty-title]')
		const emptyBody = stage.querySelector<HTMLElement>('[data-mail-empty-body]')
		const emptyClear = stage.querySelector<HTMLButtonElement>('button[data-mail-empty-clear]')
		const search = stage.querySelector<HTMLInputElement>('input[data-mail-search]')
		const folders = stage.querySelector<HTMLElement>('[data-mail-folders]')
		const reader = stage.querySelector<HTMLElement>('[data-mail-reader]')
		const body = stage.querySelector<HTMLElement>('[data-mail-body]')
		const header = stage.querySelector<HTMLElement>('[data-mail-header]')
		const subject = stage.querySelector<HTMLElement>('[data-mail-subject]')
		const content = stage.querySelector<HTMLElement>('[data-mail-content]')
		const track = stage.querySelector<HTMLElement>('[data-mail-track]')
		const shipment = stage.querySelector<HTMLElement>('[data-mail-shipment]')
		const attachment = stage.querySelector<HTMLElement>('[data-mail-attachment]')
		const file = stage.querySelector<HTMLElement>('[data-mail-file]')
		const actions = stage.querySelector<HTMLElement>('[data-mail-actions]')
		const flagButton = stage.querySelector<HTMLButtonElement>('button[data-mail-flag]')
		const archiveButton = stage.querySelector<HTMLButtonElement>('button[data-mail-archive]')
		const more = stage.querySelector<HTMLButtonElement>('button[data-mail-more]')
		const menu = stage.querySelector<HTMLElement>('[data-mail-menu]')
		const status = stage.querySelector<HTMLElement>('[data-mail-note]')
		const replyFoot = stage.querySelector<HTMLElement>('[data-mail-replyfoot]')
		const replyForm = stage.querySelector<HTMLFormElement>('form[data-mail-quickreply]')
		const replyLabel = stage.querySelector<HTMLLabelElement>('label[data-mail-replylabel]')
		const replyInput = stage.querySelector<HTMLTextAreaElement>('textarea[data-mail-replyinput]')
		const dialog = stage.querySelector<HTMLElement>('[data-mail-modal]')
		const form = stage.querySelector<HTMLFormElement>('form[data-mail-form]')
		const recipient = stage.querySelector<HTMLElement>('[data-mail-recipient]')
		const contacts = stage.querySelector<HTMLElement>('[data-mail-contacts]')
		const notifications = stage.querySelector<HTMLElement>('[data-mail-notifications]')
		const cancel = stage.querySelector<HTMLButtonElement>('button[data-mail-cancel]')
		const clearButton = stage.querySelector<HTMLButtonElement>(
			'[data-mail-searchbar] button[data-mail-clear]',
		)
		const warning = stage.querySelector<HTMLElement>('[data-mail-warning]')
		if (
			folderList === null ||
			labelList === null ||
			listHead === null ||
			title === null ||
			bulkCount === null ||
			bulkArchive === null ||
			strip === null ||
			list === null ||
			scroller === null ||
			empty === null ||
			emptyTitle === null ||
			emptyBody === null ||
			emptyClear === null ||
			search === null ||
			folders === null ||
			reader === null ||
			body === null ||
			header === null ||
			subject === null ||
			content === null ||
			track === null ||
			shipment === null ||
			attachment === null ||
			file === null ||
			actions === null ||
			flagButton === null ||
			archiveButton === null ||
			more === null ||
			menu === null ||
			status === null ||
			replyFoot === null ||
			replyForm === null ||
			replyLabel === null ||
			replyInput === null ||
			dialog === null ||
			form === null ||
			recipient === null ||
			contacts === null ||
			notifications === null ||
			cancel === null ||
			clearButton === null ||
			warning === null
		)
			throw new Error('Mail fragment is incomplete')
		this.#stage = stage
		this.#folderList = folderList
		this.#labelList = labelList
		this.#listHead = listHead
		this.#title = title
		this.#bulkCount = bulkCount
		this.#bulkArchive = bulkArchive
		this.#strip = strip
		this.#list = list
		this.#scroller = scroller
		this.#empty = empty
		this.#emptyTitle = emptyTitle
		this.#emptyBody = emptyBody
		this.#emptyClear = emptyClear
		this.#reader = reader
		this.#body = body
		this.#header = header
		this.#subject = subject
		this.#content = content
		this.#track = track
		this.#shipment = shipment
		this.#attachment = attachment
		this.#file = file
		this.#actions = actions
		this.#flagButton = flagButton
		this.#archiveButton = archiveButton
		this.#more = more
		this.#menu = menu
		this.#status = status
		this.#replyFoot = replyFoot
		this.#replyForm = replyForm
		this.#replyLabel = replyLabel
		this.#replyInput = replyInput
		this.#form = form
		this.#cancel = cancel
		this.#clearButton = clearButton
		this.#warning = warning
		this.#confirm = createVeneerConfirm(cancel, {
			kept: true,
			when: () => this.#draft?.dirty === true,
			on: { arm: () => this.#warn(), disarm: () => this.#warn() },
		})
		const now = Date.now()
		for (const message of MAIL_MESSAGES) {
			this.#stamps.set(message.id, new Date(now - message.minutes * 60_000).toISOString())
			this.#item(message)
		}
		for (const entry of MAIL_FOLDERS) {
			const button = buildElement(
				document,
				'button',
				'nav-link d-flex align-items-center gap-2 w-100 text-start',
			)
			button.type = 'button'
			button.dataset.mailFolder = entry.id
			const badge = buildElement(
				document,
				'span',
				'badge bg-primary-subtle text-primary-emphasis rounded-pill ms-auto',
			)
			badge.dataset.mailUnread = ''
			button.append(
				createIcon(document, entry.icon),
				buildElement(document, 'span', '', entry.title),
				badge,
			)
			const item = buildElement(document, 'li', 'nav-item')
			item.append(button)
			folderList.append(item)
		}
		for (const entry of this.#labels) {
			const button = buildElement(
				document,
				'button',
				'nav-link d-flex align-items-center gap-2 w-100 text-start',
			)
			button.type = 'button'
			button.dataset.mailLabel = entry.id
			const dot = buildElement(
				document,
				'span',
				`status-dot status-dot-sm status-dot-${entry.tone}`,
			)
			dot.setAttribute('aria-hidden', 'true')
			button.append(dot, buildElement(document, 'span', '', entry.title))
			const item = buildElement(document, 'li', 'nav-item')
			item.append(button)
			labelList.append(item)
		}
		this.#folders = createBootstrapOffcanvas(folders)
		this.#drawer = createBootstrapOffcanvas(reader)
		this.#modal = createBootstrapModal(dialog, { returnFocus: { fallback: [title] } })
		contacts.replaceChildren(...MAIL_CONTACTS.map((contact) => this.#contact(contact)))
		this.#recipient = createVeneerTagger(recipient, {
			describe: (notice) => this.#describe(notice),
		})
		this.#toaster = createVeneerToaster(notifications)
		const listenerOptions = { signal: this.#lifetime.signal }
		this.#recipient.input.addEventListener(
			'blur',
			() => this.#recipient.add(this.#recipient.input.value),
			listenerOptions,
		)
		stage.addEventListener('click', (event) => this.#act(event), listenerOptions)
		list.addEventListener('change', (event) => this.#toggle(event), listenerOptions)
		search.addEventListener(
			'input',
			() => {
				this.#query = search.value
				this.#checked.clear()
				this.#drop()
				this.#render()
				this.#scroller.scrollTop = 0
			},
			listenerOptions,
		)
		stage
			.querySelector('[data-mail-searchbar]')
			?.addEventListener('submit', (event) => event.preventDefault(), listenerOptions)
		replyForm.addEventListener(
			'submit',
			(event) => {
				event.preventDefault()
				this.#reply()
			},
			listenerOptions,
		)
		replyInput.addEventListener(
			'input',
			() => {
				if (replyInput.value.trim() !== '') this.#reset()
			},
			listenerOptions,
		)
		reader.addEventListener(
			BOOTSTRAP_OFFCANVAS_EVENTS.hidden,
			() => this.#return(),
			listenerOptions,
		)
		dialog.addEventListener(
			BOOTSTRAP_MODAL_EVENTS.hide,
			(event) => this.#guard(event),
			listenerOptions,
		)
		dialog.addEventListener(BOOTSTRAP_MODAL_EVENTS.hidden, () => this.#release(), listenerOptions)
		// The stage hears a submit after the form's own binding has refused or prepared it.
		stage.addEventListener(
			'submit',
			(event) => {
				if (event.target === this.#form) this.#check()
			},
			listenerOptions,
		)
		for (const control of stage.querySelectorAll<HTMLButtonElement | HTMLInputElement>(
			'[data-mail-search], [data-mail-compose], [data-mail-archive], [data-mail-flag]',
		))
			control.disabled = false
		this.#render()
		this.#read()
	}

	/** Rewrites every relative message time so a returning reader sees current text. */
	reveal(): void {
		if (this.#lifetime.signal.aborted) return
		for (const clock of this.#clocks.values()) clock.refresh()
		this.#clock?.refresh()
	}

	/** Releases the two drawers, the dialog, the Cancel confirmation, the toast, the compose binding, timers, and listeners. */
	destroy(): void {
		if (this.#lifetime.signal.aborted) return
		this.#lifetime.abort()
		this.#confirm.destroy()
		this.#warn()
		this.#forget()
		for (const clock of this.#clocks.values()) clock.destroy()
		this.#clocks.clear()
		this.#clock?.destroy()
		this.#clock = undefined
		this.#folders.dispose()
		this.#drawer.dispose()
		this.#recipient.destroy()
		this.#modal.dispose()
		this.#toaster.destroy()
		this.#undo = undefined
		this.#notification = undefined
		writeState(this.#status, '')
	}

	// Below lg the stock offcanvas-lg panel is fixed; from lg it is static page flow.
	#drawn(): boolean {
		return getComputedStyle(this.#reader).position === 'fixed'
	}

	#glyph(filled: boolean): SVGSVGElement {
		const document = this.#stage.ownerDocument
		if (!filled) return createIcon(document, 'flag')
		const template = document.createElement('template')
		template.innerHTML = flagFill
			.replace(
				' width="16" height="16" ',
				' width="1em" height="1em" aria-hidden="true" focusable="false" ',
			)
			.trim()
		const icon = template.content.firstElementChild
		if (!(icon instanceof SVGSVGElement)) throw new Error('Flag icon markup is invalid')
		return icon
	}

	#view(query = this.#query): readonly MailMessage[] {
		const needle = query.trim().toLocaleLowerCase('en')
		const label = this.#labels.find((entry) => entry.id === this.#viewId)
		return this.#messages
			.filter((message) =>
				label !== undefined
					? message.label === label.id
					: this.#viewId === 'flagged'
						? message.flagged
						: message.folder === this.#viewId,
			)
			.filter(
				(message) =>
					needle === '' ||
					[message.sender, message.email, message.subject, ...message.body].some((text) =>
						text.toLocaleLowerCase('en').includes(needle),
					),
			)
			.sort((a, b) => (this.#stamps.get(b.id) ?? '').localeCompare(this.#stamps.get(a.id) ?? ''))
	}

	#update(id: string, change: Partial<Pick<MailMessage, 'folder' | 'unread' | 'flagged'>>): void {
		this.#messages = this.#messages.map((message) =>
			message.id === id ? { ...message, ...change } : message,
		)
	}

	#item(message: MailMessage): HTMLLIElement {
		const document = this.#stage.ownerDocument
		const row = buildElement(
			document,
			'li',
			'list-group-item list-group-item-action d-flex align-items-start gap-2 position-relative',
		)
		row.dataset.mailRow = message.id
		const time = buildElement(document, 'time')
		time.dateTime = this.#stamps.get(message.id) ?? ''
		time.setAttribute('data-vn-time', '')
		this.#items.set(message.id, row)
		this.#times.set(message.id, time)
		this.#clocks.set(message.id, createVeneerTime(time))
		return row
	}

	#paint(message: MailMessage): HTMLLIElement {
		const document = this.#stage.ownerDocument
		const row = this.#items.get(message.id) ?? this.#item(message)
		const time = this.#times.get(message.id)
		const selected = message.id === this.#selected
		row.classList.toggle('active', selected)
		const check = buildElement(
			document,
			'input',
			'form-check-input position-relative z-2 flex-shrink-0 mt-1',
		)
		check.type = 'checkbox'
		check.checked = this.#checked.has(message.id)
		check.dataset.mailCheck = message.id
		check.setAttribute('aria-label', `Select: ${message.subject}`)
		const sender = buildElement(
			document,
			'span',
			message.unread ? 'text-truncate fw-semibold' : 'text-truncate',
		)
		const topic = buildElement(document, 'span', 'd-flex align-items-center gap-2')
		topic.append(
			buildElement(
				document,
				'span',
				message.unread
					? 'flex-grow-1 min-w-0 text-truncate fw-semibold'
					: 'flex-grow-1 min-w-0 text-truncate',
				message.subject,
			),
		)
		if (message.unread) {
			// On the active row the mark takes the row's own ink.
			const dot = buildElement(
				document,
				'span',
				selected
					? 'status-dot small flex-shrink-0'
					: 'status-dot status-dot-primary small flex-shrink-0',
			)
			dot.setAttribute('aria-hidden', 'true')
			topic.append(dot)
			sender.append(buildElement(document, 'span', 'visually-hidden', 'Unread. '))
		}
		sender.append(message.sender)
		const when = buildElement(document, 'small', 'text-nowrap')
		if (time !== undefined) when.append(time)
		const head = buildElement(
			document,
			'span',
			'd-flex justify-content-between align-items-baseline gap-2',
		)
		head.append(sender, when)
		const opener = buildElement(
			document,
			'button',
			'border-0 bg-transparent p-0 text-start text-reset stretched-link d-block w-100',
		)
		opener.type = 'button'
		opener.dataset.mailMessage = message.id
		if (selected) opener.setAttribute('aria-current', 'true')
		opener.append(head, topic)
		this.#openers.set(message.id, opener)
		const middle = buildElement(document, 'div', 'flex-grow-1 min-w-0')
		middle.append(
			opener,
			buildElement(document, 'span', 'd-block small text-truncate', message.body[0] ?? ''),
		)
		const badges = buildElement(document, 'span', 'd-flex flex-wrap gap-1 mt-1')
		const labelEntry = this.#labels.find((entry) => entry.id === message.label)
		if (labelEntry !== undefined) {
			const badge = buildElement(
				document,
				'span',
				'badge border text-reset fw-normal d-inline-flex align-items-center gap-1',
			)
			const dot = buildElement(
				document,
				'span',
				selected && labelEntry.tone === 'primary'
					? 'status-dot status-dot-sm'
					: `status-dot status-dot-sm status-dot-${labelEntry.tone}`,
			)
			dot.setAttribute('aria-hidden', 'true')
			badge.append(dot, labelEntry.title)
			badges.append(badge)
		}
		for (const word of [
			...(message.shipment === undefined ? [] : ['Shipment']),
			...(message.attachment === undefined ? [] : ['Attachment']),
		])
			badges.append(buildElement(document, 'span', 'badge border text-reset fw-normal', word))
		if (badges.childElementCount > 0) middle.append(badges)
		const flag = buildElement(
			document,
			'button',
			'btn btn-sm btn-icon hit-area position-relative z-2 flex-shrink-0 text-reset d-inline-flex align-items-center',
		)
		flag.type = 'button'
		flag.dataset.mailRowFlag = message.id
		flag.setAttribute('aria-pressed', String(message.flagged))
		flag.setAttribute('aria-label', `Flag: ${message.subject}`)
		flag.title = `Flag: ${message.subject}`
		flag.append(this.#glyph(message.flagged))
		row.replaceChildren(check, middle, flag)
		return row
	}

	// Draws the initials of a sender, whose name always stands beside them.
	#avatar(sender: string): HTMLElement {
		const avatar = buildElement(
			this.#stage.ownerDocument,
			'span',
			'avatar bg-secondary-subtle text-secondary-emphasis small fw-semibold',
			sender
				.split(/\s+/u)
				.map((word) => word[0] ?? '')
				.slice(0, 2)
				.join('')
				.toLocaleUpperCase('en'),
		)
		avatar.setAttribute('aria-hidden', 'true')
		return avatar
	}

	#tally(): void {
		const count = this.#checked.size
		this.#bulkCount.textContent = count > 0 ? `${count} selected` : ''
		this.#bulkArchive.hidden = this.#viewId === 'archive'
		showPane(this.#listHead, count > 0 ? 1 : 0)
	}

	#render(): void {
		if (this.#lifetime.signal.aborted) return
		const document = this.#stage.ownerDocument
		for (const button of this.#folderList.querySelectorAll<HTMLButtonElement>(
			'[data-mail-folder]',
		)) {
			const id = button.dataset.mailFolder
			const current = id === this.#viewId
			button.classList.toggle('active', current)
			if (current) button.setAttribute('aria-current', 'true')
			else button.removeAttribute('aria-current')
			const count = this.#messages.filter(
				(message) => message.unread && (id === 'flagged' ? message.flagged : message.folder === id),
			).length
			const badge = button.querySelector<HTMLElement>('[data-mail-unread]')
			if (badge !== null) {
				badge.hidden = count === 0
				badge.replaceChildren(
					String(count),
					buildElement(document, 'span', 'visually-hidden', ' unread'),
				)
			}
		}
		for (const button of this.#labelList.querySelectorAll<HTMLButtonElement>('[data-mail-label]')) {
			const entry = this.#labels.find((label) => label.id === button.dataset.mailLabel)
			if (entry === undefined) continue
			const current = entry.id === this.#viewId
			button.classList.toggle('active', current)
			if (current) button.setAttribute('aria-current', 'true')
			else button.removeAttribute('aria-current')
			const dot = button.querySelector<HTMLElement>('.status-dot')
			if (dot !== null)
				dot.className =
					current && entry.tone === 'primary'
						? 'status-dot status-dot-sm'
						: `status-dot status-dot-sm status-dot-${entry.tone}`
		}
		const activeLabel = this.#labels.find((entry) => entry.id === this.#viewId)
		const viewTitle =
			MAIL_FOLDERS.find((entry) => entry.id === this.#viewId)?.title ?? activeLabel?.title ?? ''
		this.#title.textContent = viewTitle
		const view = this.#view()
		const visibleIds = new Set(view.map((entry) => entry.id))
		for (const id of [...this.#checked]) if (!visibleIds.has(id)) this.#checked.delete(id)
		const all = this.#view('')
		const focused = document.activeElement
		const restoreSelector =
			focused instanceof HTMLElement && this.#list.contains(focused)
				? focused.dataset.mailMessage !== undefined
					? `[data-mail-message="${CSS.escape(focused.dataset.mailMessage)}"]`
					: focused.dataset.mailCheck !== undefined
						? `[data-mail-check="${CSS.escape(focused.dataset.mailCheck)}"]`
						: focused.dataset.mailRowFlag !== undefined
							? `[data-mail-row-flag="${CSS.escape(focused.dataset.mailRowFlag)}"]`
							: undefined
				: undefined
		this.#list.replaceChildren(...view.map((message) => this.#paint(message)))
		// Reinserting a row rebuilds its controls, so focus returns to the same control in that row.
		if (restoreSelector !== undefined)
			this.#list.querySelector<HTMLElement>(restoreSelector)?.focus({ preventScroll: true })
		this.#tally()
		const query = this.#query.trim()
		const unread = all.filter((message) => message.unread).length
		writeState(
			this.#strip,
			query === ''
				? all.length === 0
					? activeLabel !== undefined
						? 'No messages with this label.'
						: `No messages in ${viewTitle}.`
					: `${all.length} ${this.#noun(all.length)} in ${viewTitle}, ${unread} unread.`
				: view.length === 0
					? `No messages in ${viewTitle} match “${query}”.`
					: `${view.length} of ${all.length} ${this.#noun(all.length)} in ${viewTitle} match “${query}”.`,
			query !== '' && view.length === 0 ? 'warning' : 'secondary',
		)
		this.#clearButton.classList.toggle('invisible', this.#query === '')
		if (query !== '' && view.length === 0) {
			this.#emptyTitle.textContent = 'No messages match'
			this.#emptyBody.textContent = 'Clear the search to see the folder.'
			this.#emptyBody.hidden = false
			this.#emptyClear.hidden = false
			this.#empty.hidden = false
		} else if (query === '' && view.length === 0 && activeLabel !== undefined) {
			this.#emptyTitle.textContent = 'No messages with this label.'
			this.#emptyBody.textContent = ''
			this.#emptyBody.hidden = true
			this.#emptyClear.hidden = true
			this.#empty.hidden = false
		} else this.#empty.hidden = true
	}

	// Names the message count in the result sentence.
	#noun(count: number): string {
		return count === 1 ? 'message' : 'messages'
	}

	// The name leads and the address follows on its own line; a pick writes the address.
	#contact(contact: Pick<MailMessage, 'sender' | 'email'>): HTMLElement {
		const document = this.#stage.ownerDocument
		const option = buildElement(document, 'div', 'dropdown-item', contact.sender)
		option.setAttribute('role', 'option')
		option.dataset.vnValue = contact.email
		option.dataset.vnLabel = contact.sender
		option.append(' ', buildElement(document, 'span', 'd-block small', contact.email))
		return option
	}

	// Counts the contacts the typed text matches; a blank field and a fresh draft say nothing.
	#describe(notice: VeneerTaggerNotice): string {
		if (notice.reason === 'reset') return ''
		if (notice.reason !== 'suggestions') return describeTaggerNotice(notice)
		if (notice.query.trim() === '') return ''
		if (notice.count === 0) return 'No matching contacts'
		return notice.count === 1 ? '1 contact' : `${notice.count} contacts`
	}

	#reset(): void {
		this.#replyForm.classList.remove('was-validated')
		this.#replyInput.classList.remove('is-invalid')
		this.#replyInput.removeAttribute('aria-invalid')
	}

	#read(): void {
		const document = this.#stage.ownerDocument
		const message = this.#messages.find((entry) => entry.id === this.#selected)
		// Another message opens at its top and clears any draft in quick reply; rereading the same
		// message after Flag or Mark unread keeps the reader where the person left it.
		if (message?.id !== this.#shown) {
			this.#shown = message?.id
			this.#reader.scrollTop = 0
			this.#body.scrollTop = 0
			this.#replyInput.value = ''
			this.#reset()
		}
		this.#clock?.destroy()
		this.#clock = undefined
		this.#header.hidden = message === undefined
		// The words for no message stand in the middle of the pane; a message starts at its top.
		this.#content.classList.toggle('flex-grow-1', message === undefined)
		if (message === undefined) {
			const empty = buildElement(
				document,
				'div',
				'd-flex flex-column flex-grow-1 align-items-center justify-content-center text-center py-5',
			)
			const icon = buildElement(document, 'span', 'fs-1 lh-1 mb-2 text-body-secondary')
			icon.setAttribute('aria-hidden', 'true')
			icon.append(createIcon(document, 'envelope-open'))
			empty.append(
				icon,
				buildElement(document, 'h2', 'h6 mb-1', 'Select a message'),
				buildElement(
					document,
					'p',
					'small text-body-secondary mb-0',
					'Choose a message to read it here.',
				),
			)
			this.#content.replaceChildren(empty)
			this.#track.hidden = true
			this.#attachment.hidden = true
			this.#actions.hidden = true
			this.#replyFoot.hidden = true
			this.#menu.replaceChildren()
			return
		}
		this.#subject.textContent = message.subject
		const from = buildElement(document, 'p', 'd-flex align-items-center gap-2 mb-0')
		from.append(buildElement(document, 'span', 'fw-semibold text-break', message.sender))
		const time = buildElement(document, 'time')
		time.dateTime = this.#stamps.get(message.id) ?? ''
		time.setAttribute('data-vn-time', '')
		const to = buildElement(document, 'p', 'small text-body-secondary mb-0 text-break')
		to.append(`To ${message.recipient.join(', ')} · `, time)
		const people = buildElement(document, 'div', 'flex-grow-1 min-w-0')
		people.append(
			from,
			buildElement(document, 'p', 'small text-body-secondary mb-0 text-break', message.email),
			to,
		)
		const head = buildElement(document, 'div', 'd-flex gap-2 mb-3')
		head.append(this.#avatar(message.sender), people)
		this.#content.replaceChildren(
			head,
			...message.body.map((paragraph) =>
				buildElement(document, 'p', 'mw-measure text-break', paragraph),
			),
		)
		this.#clock = createVeneerTime(time)
		this.#track.hidden = message.shipment === undefined
		this.#shipment.textContent = message.shipment ?? ''
		this.#attachment.hidden = message.attachment === undefined
		this.#file.textContent = message.attachment ?? ''
		this.#actions.hidden = false
		this.#flagButton.setAttribute('aria-pressed', String(message.flagged))
		this.#flagButton.classList.toggle('active', message.flagged)
		this.#flagButton.replaceChildren(this.#glyph(message.flagged), 'Flag')
		this.#archiveButton.hidden = message.folder === 'archive'
		const entries: Array<readonly [action: string, label: string]> = [['unread', 'Mark unread']]
		if (message.folder !== 'inbox') entries.push(['inbox', 'To Inbox'])
		this.#menu.replaceChildren(
			...entries.map(([action, label]) => {
				const button = buildElement(document, 'button', 'dropdown-item', label)
				button.type = 'button'
				button.dataset.mailAction = action
				const item = buildElement(document, 'li')
				item.append(button)
				return item
			}),
		)
		this.#replyLabel.textContent = `Reply to ${message.sender}`
		this.#replyFoot.hidden = false
	}

	#toggle(event: Event): void {
		if (this.#lifetime.signal.aborted || !(event.target instanceof HTMLInputElement)) return
		const id = event.target.dataset.mailCheck
		if (id === undefined) return
		if (event.target.checked) this.#checked.add(id)
		else this.#checked.delete(id)
		this.#tally()
	}

	#act(event: MouseEvent): void {
		if (this.#lifetime.signal.aborted || !(event.target instanceof Element)) return
		const button = event.target.closest('button')
		if (button === null || button.disabled || !this.#stage.contains(button)) return
		const folder = MAIL_FOLDERS.find((entry) => entry.id === button.dataset.mailFolder)
		if (folder !== undefined) this.#open(folder.id)
		const label = this.#labels.find((entry) => entry.id === button.dataset.mailLabel)
		if (label !== undefined) this.#open(label.id)
		const message = button.dataset.mailMessage
		if (message !== undefined) this.#choose(message, button)
		const rowFlag = button.dataset.mailRowFlag
		if (rowFlag !== undefined) this.#flag(rowFlag, 'row')
		if (button.hasAttribute('data-mail-flag') && this.#selected !== undefined)
			this.#flag(this.#selected, 'reader')
		if (button.hasAttribute('data-mail-compose')) this.#write(undefined, button)
		// The confirmation lets a press of Cancel reach this listener only while the draft is clean or
		// on its second press.
		if (button.hasAttribute('data-mail-cancel')) this.#discard()
		if (button.hasAttribute('data-mail-archive')) this.#move('archive')
		if (button.hasAttribute('data-mail-bulk-archive')) this.#archive()
		if (button.hasAttribute('data-mail-bulk-read')) this.#mark()
		if (button.hasAttribute('data-mail-bulk-clear')) this.#clear()
		if (button.hasAttribute('data-mail-undo')) this.#restore()
		const action = button.dataset.mailAction
		if (action === 'unread') this.#unread()
		if (action === 'inbox') this.#move('inbox')
	}

	// A folder, label, or search that leaves out the chosen message empties the reader, so it never
	// shows a message the list does not hold.
	#drop(): void {
		if (this.#selected === undefined || this.#view().some((entry) => entry.id === this.#selected))
			return
		this.#selected = undefined
		writeState(this.#status, '')
		this.#read()
	}

	// A folder, label, or query opens the list at its first message.
	#open(viewId: MailView): void {
		this.#viewId = viewId
		this.#checked.clear()
		this.#drop()
		this.#render()
		this.#scroller.scrollTop = 0
		if (this.#folders.phase !== 'hidden') this.#folders.hide()
	}

	#choose(id: string, button: HTMLButtonElement): void {
		if (id !== this.#selected) writeState(this.#status, '')
		this.#selected = id
		this.#update(id, { unread: false })
		this.#render()
		this.#read()
		if (!this.#drawn()) return
		this.#drawer.show(button)
	}

	#flag(id: string, source: 'row' | 'reader'): void {
		const message = this.#messages.find((entry) => entry.id === id)
		if (message === undefined) return
		const next = !message.flagged
		this.#update(message.id, { flagged: next })
		this.#drop()
		this.#render()
		this.#read()
		const total = this.#messages.filter((entry) => entry.flagged).length
		const sentence = next ? `Flagged. ${total} in Flagged.` : `Flag removed. ${total} in Flagged.`
		writeState(this.#strip, sentence, 'success')
		if (source === 'reader' || id === this.#selected) writeState(this.#status, sentence, 'success')
		if (source === 'reader' && this.#flagButton.checkVisibility({ visibilityProperty: true }))
			this.#flagButton.focus()
	}

	#unread(): void {
		const message = this.#messages.find((entry) => entry.id === this.#selected)
		if (message === undefined) return
		this.#update(message.id, { unread: true })
		this.#render()
		this.#read()
		writeState(this.#status, 'Marked as unread.', 'success')
		this.#more.focus()
	}

	#move(folder: MailFolder): void {
		const message = this.#messages.find((entry) => entry.id === this.#selected)
		if (message === undefined || message.folder === folder) return
		const before = this.#view()
		const index = before.findIndex((entry) => entry.id === message.id)
		this.#undo = { action: 'move', prior: [{ id: message.id, folder: message.folder }] }
		this.#update(message.id, { folder })
		const after = this.#view()
		if (!after.some((entry) => entry.id === message.id)) {
			const nearest = after[Math.max(index, 0)] ?? after[index - 1]
			this.#selected = nearest?.id
			// A closed drawer has shown the neighbour to no one, so it stays unread there.
			if (nearest !== undefined && !this.#drawn()) this.#update(nearest.id, { unread: false })
		}
		writeState(this.#status, '')
		this.#render()
		this.#read()
		const focused = this.#stage.ownerDocument.activeElement
		if (this.#drawer.phase !== 'hidden') this.#drawer.hide()
		else if (
			!(focused instanceof HTMLElement) ||
			focused === this.#stage.ownerDocument.body ||
			!focused.checkVisibility({ visibilityProperty: true })
		)
			this.#return()
		this.#notify(folder === 'archive' ? 'Message archived.' : 'Message moved to Inbox.', true)
	}

	#archive(): void {
		const chosen = this.#view().filter(
			(message) => this.#checked.has(message.id) && message.folder !== 'archive',
		)
		this.#checked.clear()
		if (chosen.length === 0) {
			this.#render()
			this.#focus()
			return
		}
		this.#undo = {
			action: 'move',
			prior: chosen.map(({ id, folder }) => ({ id, folder })),
		}
		for (const message of chosen) this.#update(message.id, { folder: 'archive' })
		this.#drop()
		writeState(this.#status, '')
		this.#render()
		this.#read()
		this.#focus()
		this.#notify(`${chosen.length} ${this.#noun(chosen.length)} archived.`, true)
	}

	#mark(): void {
		const chosen = this.#view().filter((message) => this.#checked.has(message.id))
		this.#checked.clear()
		for (const message of chosen) this.#update(message.id, { unread: false })
		this.#render()
		this.#read()
		if (chosen.length > 0)
			writeState(
				this.#strip,
				`${chosen.length} ${this.#noun(chosen.length)} marked as read.`,
				'success',
			)
		this.#focus()
	}

	#clear(): void {
		const first = [...this.#checked][0]
		this.#checked.clear()
		for (const input of this.#list.querySelectorAll<HTMLInputElement>('input[data-mail-check]'))
			input.checked = false
		this.#tally()
		const target =
			first === undefined
				? null
				: this.#list.querySelector<HTMLElement>(`input[data-mail-check="${CSS.escape(first)}"]`)
		if (target !== null && target.checkVisibility({ visibilityProperty: true })) target.focus()
		else this.#focus()
	}

	#focus(): void {
		const first = this.#list.querySelector<HTMLElement>('button[data-mail-message]')
		if (first !== null && first.checkVisibility({ visibilityProperty: true })) first.focus()
		else this.#title.focus()
	}

	#reply(): void {
		const message = this.#messages.find((entry) => entry.id === this.#selected)
		if (message === undefined) return
		const text = this.#replyInput.value.trim()
		if (text === '') {
			this.#replyInput.value = ''
			this.#replyInput.classList.add('is-invalid')
			this.#replyInput.setAttribute('aria-invalid', 'true')
			this.#replyForm.classList.add('was-validated')
			this.#replyInput.focus()
			return
		}
		this.#reset()
		this.#replyInput.value = ''
		this.#sequence += 1
		const entry: MailMessage = {
			id: `mail-sent-${this.#sequence}`,
			sender: ACCESS_ACCOUNT.name,
			email: ACCESS_ACCOUNT.email,
			recipient: message.folder === 'sent' ? message.recipient : [message.email],
			folder: 'sent',
			unread: false,
			flagged: false,
			minutes: 0,
			subject: message.subject.startsWith('Re: ') ? message.subject : `Re: ${message.subject}`,
			body: text
				.split('\n')
				.map((line) => line.trim())
				.filter((line) => line !== ''),
		}
		this.#stamps.set(entry.id, new Date().toISOString())
		this.#messages = [entry, ...this.#messages]
		this.#item(entry)
		this.#undo = { action: 'reply', id: entry.id }
		this.#render()
		const receipt = `Reply sent to ${message.sender}.`
		writeState(this.#strip, receipt, 'success')
		writeState(this.#status, receipt, 'success')
		this.#notify(receipt, true)
	}

	#restore(): void {
		const undo = this.#undo
		if (undo === undefined) return
		this.#undo = undefined
		if (undo.action === 'reply') {
			this.#messages = this.#messages.filter((entry) => entry.id !== undo.id)
			this.#clocks.get(undo.id)?.destroy()
			this.#clocks.delete(undo.id)
			this.#times.delete(undo.id)
			this.#items.delete(undo.id)
			this.#openers.delete(undo.id)
			this.#stamps.delete(undo.id)
			if (this.#selected === undo.id) this.#selected = undefined
			this.#render()
			this.#read()
			this.#notify('Reply removed.', false)
			return
		}
		for (const item of undo.prior) this.#update(item.id, { folder: item.folder })
		if (undo.prior.length === 1 && undo.prior[0] !== undefined) this.#selected = undo.prior[0].id
		writeState(this.#status, '')
		this.#render()
		this.#read()
		const sole = undo.prior.length === 1 ? undo.prior[0] : undefined
		const folderTitle =
			sole === undefined
				? ''
				: (MAIL_FOLDERS.find((entry) => entry.id === sole.folder)?.title ?? sole.folder)
		this.#notify(
			sole !== undefined
				? `Message returned to ${folderTitle}.`
				: `${undo.prior.length} messages returned.`,
			false,
		)
		this.#return()
	}

	#notify(text: string, undoable: boolean): void {
		this.#notification?.remove()
		this.#notification = this.#toaster.push({ text })
		const undo = this.#notification?.querySelector<HTMLButtonElement>('[data-mail-undo]')
		if (undo !== null && undo !== undefined) undo.hidden = !undoable
	}

	// Focus returns to the chosen message, or to the list heading when no message remains in view.
	#return(): void {
		if (this.#lifetime.signal.aborted || this.#modal.phase !== 'hidden') return
		const opener = this.#selected === undefined ? undefined : this.#openers.get(this.#selected)
		if (
			opener !== undefined &&
			opener.isConnected &&
			opener.checkVisibility({ visibilityProperty: true })
		)
			opener.focus()
		else this.#title.focus()
	}

	#write(id: string | undefined, opener: HTMLElement): void {
		if (this.#modal.phase !== 'hidden') return
		const message = this.#messages.find((entry) => entry.id === id)
		// The draft opens with an empty recipient list, so a refused Send of an empty draft leaves it
		// clean and Cancel closes without arming.
		const values: FormValues =
			message === undefined
				? { to: [] }
				: {
						to: message.folder === 'sent' ? message.recipient : [message.email],
						subject: message.subject.startsWith('Re: ')
							? message.subject
							: `Re: ${message.subject}`,
					}
		this.#bind(values)
		if (this.#drawer.phase !== 'hidden') this.#drawer.hide()
		this.#modal.show(opener)
	}

	#bind(values: FormValues): void {
		this.#release()
		const draft = new Form(this.#schema, {
			values,
			on: {
				clear: () => {
					this.#recipient.input.value = this.#recipient.input.defaultValue
					this.#recipient.input.dispatchEvent(new Event('input', { bubbles: true }))
					this.#recipient.hide()
				},
			},
			messages: {
				required: 'Complete this field.',
				email: 'Enter an email address such as name@example.com.',
			},
		})
		const feedback = new Map<string, HTMLElement>()
		for (const destination of this.#form.querySelectorAll<HTMLElement>('[data-mail-feedback]')) {
			const name = destination.dataset.mailFeedback
			if (name !== undefined) feedback.set(name, destination)
		}
		const summary = this.#form.querySelector<HTMLElement>('[data-mail-summary]')
		this.#draft = draft
		this.#adapter = createVeneerForm(this.#form, draft, {
			binding: {
				defer: true,
				feedback,
				presentations: new Map([[this.#recipient.control, this.#recipient.input]]),
				...(summary === null ? {} : { summary }),
				on: {
					submit: (receipt) => this.#send(receipt),
					write: (control) => {
						if (control === this.#recipient.control) this.#recipient.refresh()
					},
					render: () => this.#recipient.refresh(),
				},
			},
		})
	}

	// A refused Send that left focus outside the fields moves it to the summary that names them.
	#check(): void {
		const draft = this.#draft
		if (draft === undefined || draft.pending !== undefined || draft.errors.length === 0) return
		const focused = this.#stage.ownerDocument.activeElement
		if (
			focused instanceof Element &&
			this.#form.contains(focused) &&
			(focused.matches('[name]') || focused === this.#recipient.input)
		)
			return
		this.#form.querySelector<HTMLElement>('[data-mail-summary]')?.focus()
	}

	#send(receipt: FormSubmission): void {
		const draft = this.#draft
		if (
			this.#lifetime.signal.aborted ||
			draft === undefined ||
			draft.pending !== receipt ||
			receipt.signal.aborted
		)
			return
		const { to, subject, message } = receipt.values
		if (!arrayOf(isString)(to) || typeof subject !== 'string' || typeof message !== 'string') {
			draft.abort(receipt)
			return
		}
		if (!draft.accept(receipt)) return
		this.#sequence += 1
		const entry: MailMessage = {
			id: `mail-sent-${this.#sequence}`,
			sender: ACCESS_ACCOUNT.name,
			email: ACCESS_ACCOUNT.email,
			recipient: to,
			folder: 'sent',
			unread: false,
			flagged: false,
			minutes: 0,
			subject: subject.trim(),
			body: message
				.split('\n')
				.map((line) => line.trim())
				.filter((line) => line !== ''),
		}
		this.#stamps.set(entry.id, new Date().toISOString())
		this.#messages = [entry, ...this.#messages]
		this.#item(entry)
		this.#render()
		this.#modal.hide()
		this.#undo = undefined
		this.#notify('Saved to Sent. Nothing left this page.', false)
	}

	// A clean or confirmed Cancel drops the draft before the dialog hides, so the hide guard lets it
	// close; the fields keep their text until the dialog has closed.
	#discard(): void {
		if (this.#modal.phase !== 'shown') return
		this.#forget()
		this.#modal.hide()
	}

	// A draft that differs from what the dialog opened with turns Close, Escape, and the backdrop into
	// an arming press of Cancel, so every exit that would lose it passes through Cancel's second press.
	#guard(event: Event): void {
		if (this.#draft?.dirty !== true) return
		event.preventDefault()
		if (!this.#confirm.armed) this.#cancel.click()
	}

	// The footer strip holds one line in both states, and the armed Cancel keeps its word, so arming
	// moves neither button.
	#warn(): void {
		const armed = this.#confirm.armed
		this.#cancel.classList.toggle('btn-danger', armed)
		this.#cancel.classList.toggle('btn-body', !armed)
		writeState(
			this.#warning,
			armed
				? 'Press Cancel again to drop this message.'
				: 'Send files this message in Sent on this page.',
			armed ? 'warning' : 'secondary',
		)
	}

	#forget(): void {
		this.#adapter?.destroy()
		this.#draft?.destroy()
		this.#adapter = undefined
		this.#draft = undefined
	}

	// Cancel, Close, Escape, a sent message, and a departure all release the compose draft unsent.
	#release(): void {
		this.#forget()
		this.#form.reset()
	}
}

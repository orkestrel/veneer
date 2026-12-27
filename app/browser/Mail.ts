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
import type { MailFolder, MailFolderEntry, MailMessage, PageInterface } from './types.js'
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
import { buildElement, writeState } from './helpers.js'

/**
 * Composes the inbox page: folders, search, a reader, filing with Undo, and validated compose.
 *
 * @remarks
 * Holds a page-session copy of `MAIL_MESSAGES` and changes it copy-on-write. Folder views,
 * unread badges, and the Flagged view derive from that copy. The folders and reader are
 * `offcanvas-lg` panels that this controller creates directly; below `lg` choosing a message
 * shows the reader as a drawer, and closing it returns focus to the chosen message. Compose
 * binds a fresh `Form` each time the dialog opens and releases it when the dialog closes. The To
 * field suggests the correspondents in `MAIL_CONTACTS` and admits any address; the field is
 * created once with the dialog and destroyed with the page. While the draft differs from what the
 * dialog opened with, Cancel confirms with a second press, and Close, Escape, and the backdrop arm
 * Cancel instead of closing; the footer strip shows the discard warning while it is armed. The strip
 * under the bar counts the messages of the folder, and the strip beside the reader's buttons tells
 * the result of the last one, because the reader covers the bar below `lg`.
 */
export class Mail implements PageInterface {
	readonly #stage: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #folderList: HTMLElement
	readonly #title: HTMLElement
	readonly #strip: HTMLElement
	readonly #list: HTMLElement
	readonly #scroller: HTMLElement
	readonly #empty: HTMLElement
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
	readonly #archive: HTMLButtonElement
	readonly #more: HTMLButtonElement
	readonly #menu: HTMLElement
	readonly #status: HTMLElement
	readonly #form: HTMLFormElement
	readonly #cancel: HTMLButtonElement
	readonly #clear: HTMLButtonElement
	readonly #warning: HTMLElement
	readonly #confirm: VeneerConfirmInterface
	readonly #folders: BootstrapOffcanvasInterface
	readonly #drawer: BootstrapOffcanvasInterface
	readonly #modal: BootstrapModalInterface
	readonly #recipient: VeneerTaggerInterface
	readonly #toaster: VeneerToasterInterface
	readonly #stamps = new Map<string, string>()
	readonly #items = new Map<string, HTMLButtonElement>()
	readonly #times = new Map<string, HTMLTimeElement>()
	readonly #clocks = new Map<string, VeneerTimeInterface>()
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
	#folder: MailFolderEntry['id'] = 'inbox'
	#query = ''
	#selected: string | undefined
	#shown: string | undefined
	#filed: Pick<MailMessage, 'id' | 'folder'> | undefined
	#draft: FormInterface | undefined
	#adapter: VeneerFormInterface | undefined
	#clock: VeneerTimeInterface | undefined
	#notification: HTMLElement | undefined
	#sequence = 0

	/**
	 * Stamps message times, renders the folders and list, and binds every Mail control.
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
		const title = stage.querySelector<HTMLElement>('[data-mail-foldername]')
		const strip = stage.querySelector<HTMLElement>('[data-mail-strip]')
		const list = stage.querySelector<HTMLElement>('[data-mail-messages]')
		const scroller = stage.querySelector<HTMLElement>('[data-mail-scroller]')
		const empty = stage.querySelector<HTMLElement>('[data-mail-empty]')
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
		const archive = stage.querySelector<HTMLButtonElement>('button[data-mail-archive]')
		const more = stage.querySelector<HTMLButtonElement>('button[data-mail-more]')
		const menu = stage.querySelector<HTMLElement>('[data-mail-menu]')
		const status = stage.querySelector<HTMLElement>('[data-mail-note]')
		const dialog = stage.querySelector<HTMLElement>('[data-mail-modal]')
		const form = stage.querySelector<HTMLFormElement>('form[data-mail-form]')
		const recipient = stage.querySelector<HTMLElement>('[data-mail-recipient]')
		const contacts = stage.querySelector<HTMLElement>('[data-mail-contacts]')
		const notifications = stage.querySelector<HTMLElement>('[data-mail-notifications]')
		const cancel = stage.querySelector<HTMLButtonElement>('button[data-mail-cancel]')
		const clear = stage.querySelector<HTMLButtonElement>(
			'[data-mail-searchbar] button[data-mail-clear]',
		)
		const warning = stage.querySelector<HTMLElement>('[data-mail-warning]')
		if (
			folderList === null ||
			title === null ||
			strip === null ||
			list === null ||
			scroller === null ||
			empty === null ||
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
			archive === null ||
			more === null ||
			menu === null ||
			status === null ||
			dialog === null ||
			form === null ||
			recipient === null ||
			contacts === null ||
			notifications === null ||
			cancel === null ||
			clear === null ||
			warning === null
		)
			throw new Error('Mail fragment is incomplete')
		this.#stage = stage
		this.#folderList = folderList
		this.#title = title
		this.#strip = strip
		this.#list = list
		this.#scroller = scroller
		this.#empty = empty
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
		this.#archive = archive
		this.#more = more
		this.#menu = menu
		this.#status = status
		this.#form = form
		this.#cancel = cancel
		this.#clear = clear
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
		search.addEventListener(
			'input',
			() => {
				this.#query = search.value
				this.#drop()
				this.#render()
				this.#scroller.scrollTop = 0
			},
			listenerOptions,
		)
		stage
			.querySelector('[data-mail-searchbar]')
			?.addEventListener('submit', (event) => event.preventDefault(), listenerOptions)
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
			'[data-mail-search], [data-mail-compose], [data-mail-archive], [data-mail-reply]',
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
		this.#filed = undefined
		this.#notification = undefined
		writeState(this.#status, '')
	}

	// Below lg the stock offcanvas-lg panel is fixed; from lg it is static page flow.
	#drawn(): boolean {
		return getComputedStyle(this.#reader).position === 'fixed'
	}

	#view(query = this.#query): readonly MailMessage[] {
		const needle = query.trim().toLocaleLowerCase('en')
		return this.#messages
			.filter((message) =>
				this.#folder === 'flagged' ? message.flagged : message.folder === this.#folder,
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

	#item(message: MailMessage): HTMLButtonElement {
		const document = this.#stage.ownerDocument
		const button = buildElement(
			document,
			'button',
			'list-group-item list-group-item-action d-flex gap-2',
		)
		button.type = 'button'
		button.dataset.mailMessage = message.id
		const time = buildElement(document, 'time')
		time.dateTime = this.#stamps.get(message.id) ?? ''
		time.setAttribute('data-vn-time', '')
		this.#items.set(message.id, button)
		this.#times.set(message.id, time)
		this.#clocks.set(message.id, createVeneerTime(time))
		return button
	}

	#paint(message: MailMessage): HTMLButtonElement {
		const document = this.#stage.ownerDocument
		const button = this.#items.get(message.id) ?? this.#item(message)
		const time = this.#times.get(message.id)
		const selected = message.id === this.#selected
		button.classList.toggle('active', selected)
		if (selected) button.setAttribute('aria-current', 'true')
		else button.removeAttribute('aria-current')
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
		const body = buildElement(document, 'span', 'd-block flex-grow-1 min-w-0')
		body.append(
			head,
			topic,
			buildElement(document, 'span', 'd-block small text-truncate', message.body[0] ?? ''),
		)
		const labels = buildElement(document, 'span', 'd-flex flex-wrap gap-1 mt-1')
		for (const label of [
			...(message.flagged ? ['Flagged'] : []),
			...(message.shipment === undefined ? [] : ['Shipment']),
			...(message.attachment === undefined ? [] : ['Attachment']),
		])
			labels.append(buildElement(document, 'span', 'badge border text-reset fw-normal', label))
		body.append(labels)
		button.replaceChildren(this.#avatar(message.sender), body)
		return button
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

	#render(): void {
		if (this.#lifetime.signal.aborted) return
		for (const button of this.#folderList.querySelectorAll<HTMLButtonElement>(
			'[data-mail-folder]',
		)) {
			const id = button.dataset.mailFolder
			const current = id === this.#folder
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
					buildElement(this.#stage.ownerDocument, 'span', 'visually-hidden', ' unread'),
				)
			}
		}
		const folder = MAIL_FOLDERS.find((entry) => entry.id === this.#folder)?.title ?? ''
		this.#title.textContent = folder
		const view = this.#view()
		const all = this.#view('')
		const document = this.#stage.ownerDocument
		const focused = document.activeElement
		this.#list.replaceChildren(...view.map((message) => this.#paint(message)))
		// Reinserting a focused message button blurs it, so the focus a person had returns to it.
		if (focused instanceof HTMLElement && focused !== document.activeElement && focused.isConnected)
			focused.focus({ preventScroll: true })
		const query = this.#query.trim()
		const unread = all.filter((message) => message.unread).length
		writeState(
			this.#strip,
			query === ''
				? all.length === 0
					? `No messages in ${folder}.`
					: `${all.length} ${this.#noun(all.length)} in ${folder}, ${unread} unread.`
				: view.length === 0
					? `No messages in ${folder} match “${query}”.`
					: `${view.length} of ${all.length} ${this.#noun(all.length)} in ${folder} match “${query}”.`,
			query !== '' && view.length === 0 ? 'warning' : 'secondary',
		)
		this.#clear.classList.toggle('invisible', this.#query === '')
		this.#empty.hidden = query === '' || view.length > 0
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

	#read(): void {
		const document = this.#stage.ownerDocument
		const message = this.#messages.find((entry) => entry.id === this.#selected)
		// Another message opens at its top; rereading the same message after Flag or Mark unread
		// keeps the reader where the person left it, beside More.
		if (message?.id !== this.#shown) {
			this.#shown = message?.id
			this.#reader.scrollTop = 0
			this.#body.scrollTop = 0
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
			this.#menu.replaceChildren()
			return
		}
		this.#subject.textContent = message.subject
		const from = buildElement(document, 'p', 'd-flex align-items-center gap-2 mb-0')
		from.append(buildElement(document, 'span', 'fw-semibold text-break', message.sender))
		if (message.flagged) {
			const flag = buildElement(
				document,
				'span',
				'badge bg-warning-subtle text-warning-emphasis ms-auto',
			)
			flag.append(createIcon(document, 'flag'), ' Flagged')
			from.append(flag)
		}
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
		this.#archive.hidden = message.folder === 'archive'
		const entries: Array<readonly [action: string, label: string]> = [
			['flag', message.flagged ? 'Unflag' : 'Flag'],
			['unread', 'Mark unread'],
		]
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
	}

	#act(event: MouseEvent): void {
		if (this.#lifetime.signal.aborted || !(event.target instanceof Element)) return
		const button = event.target.closest('button')
		if (button === null || button.disabled || !this.#stage.contains(button)) return
		const folder = MAIL_FOLDERS.find((entry) => entry.id === button.dataset.mailFolder)
		if (folder !== undefined) this.#open(folder.id)
		const message = button.dataset.mailMessage
		if (message !== undefined) this.#choose(message, button)
		if (button.hasAttribute('data-mail-compose')) this.#write(undefined, button)
		if (button.hasAttribute('data-mail-reply')) this.#write(this.#selected, button)
		// The confirmation lets a press of Cancel reach this listener only while the draft is clean or
		// on its second press.
		if (button.hasAttribute('data-mail-cancel')) this.#discard()
		if (button.hasAttribute('data-mail-archive')) this.#move('archive')
		if (button.hasAttribute('data-mail-undo')) this.#restore()
		const action = button.dataset.mailAction
		if (action === 'flag') this.#flag()
		if (action === 'unread') this.#unread()
		if (action === 'inbox') this.#move('inbox')
	}

	// A folder or a search that leaves out the chosen message empties the reader, so it never shows a
	// message the list does not hold.
	#drop(): void {
		if (this.#selected === undefined || this.#view().some((entry) => entry.id === this.#selected))
			return
		this.#selected = undefined
		writeState(this.#status, '')
		this.#read()
	}

	// A folder or a query opens the list at its first message.
	#open(folder: MailFolderEntry['id']): void {
		this.#folder = folder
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

	#flag(): void {
		const message = this.#messages.find((entry) => entry.id === this.#selected)
		if (message === undefined) return
		this.#update(message.id, { flagged: !message.flagged })
		this.#render()
		this.#read()
		writeState(this.#status, message.flagged ? 'Flag removed.' : 'Flagged.', 'success')
		this.#more.focus()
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
		this.#filed = { id: message.id, folder: message.folder }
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

	#restore(): void {
		const filed = this.#filed
		if (filed === undefined) return
		const message = this.#messages.find((entry) => entry.id === filed.id)
		if (message === undefined) return
		this.#filed = undefined
		this.#update(message.id, { folder: filed.folder })
		this.#selected = message.id
		writeState(this.#status, '')
		this.#render()
		this.#read()
		const title = MAIL_FOLDERS.find((entry) => entry.id === filed.folder)?.title ?? filed.folder
		this.#notify(`Message returned to ${title}.`, false)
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
		const item = this.#selected === undefined ? undefined : this.#items.get(this.#selected)
		if (
			item !== undefined &&
			item.isConnected &&
			item.checkVisibility({ visibilityProperty: true })
		)
			item.focus()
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
		this.#filed = undefined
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

import type { VeneerComponentInterface, VeneerTimeInterface } from '@src/browser'
import type { SpecimenTone } from '../types.js'
import {
	BOOTSTRAP_COLLAPSE_EVENTS,
	BOOTSTRAP_DROPDOWN_EVENTS,
	createBootstrapOffcanvas,
	createVeneerTime,
	returnFocus,
	showPane,
	writeStatus,
} from '@src/browser'

/** Runs the notification center and the task list from their own controls; loading writes the sample times alone. */
export class Apps implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #clocks: readonly VeneerTimeInterface[]
	// Numbers the tasks a person adds after the ones the markup holds.
	#serial = 0

	/**
	 * Binds every notification and task specimen inside the host.
	 * @param element - The element that holds the specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#clocks = this.#date()
		for (const host of this.#collect('[data-apps-notices]')) this.#notices(host)
		for (const host of this.#collect('[data-apps-requests]')) this.#requests(host)
		for (const host of this.#collect('[data-apps-tasks]')) this.#tasks(host)
	}

	/** Returns the element that holds the specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners and their times. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener and every relative time. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		for (const clock of this.#clocks) clock.destroy()
	}

	#collect(selector: string): readonly HTMLElement[] {
		return [...this.#element.querySelectorAll<HTMLElement>(selector)]
	}

	#listen(target: EventTarget | null, name: string, execute: (event: Event) => void): void {
		target?.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	// Listens for a press on any control of a host that the selector matches, now or later.
	#press(host: HTMLElement, selector: string, execute: (control: HTMLElement) => void): void {
		this.#listen(host, 'click', ({ target }) => {
			const control = target instanceof Element ? target.closest<HTMLElement>(selector) : null
			if (control !== null) execute(control)
		})
	}

	#say(host: HTMLElement, text: string, tone: SpecimenTone): void {
		const line = host.querySelector<HTMLElement>('[data-apps-line]')
		if (line !== null) writeStatus(line, text, tone)
	}

	// An age of whole days in minutes lands on the same time of an earlier day, whatever the hour.
	#date(): readonly VeneerTimeInterface[] {
		return [...this.#element.querySelectorAll<HTMLTimeElement>('time[data-apps-age]')].map(
			(time) => {
				time.dateTime = new Date(Date.now() - Number(time.dataset.appsAge) * 60_000).toISOString()
				const clock = createVeneerTime(time)
				clock.refresh()
				return clock
			},
		)
	}

	#notices(host: HTMLElement): void {
		this.#bell(host)
		this.#press(host, 'button[data-apps-notice]', (entry) => this.#read(host, entry))
		this.#listen(host, BOOTSTRAP_COLLAPSE_EVENTS.show, ({ target }) => {
			const entry =
				target instanceof Element ? target.closest<HTMLElement>('[data-apps-notice]') : null
			if (entry !== null) this.#read(host, entry)
		})
		this.#press(host, '[data-apps-read]', (button) => {
			if (button.ariaDisabled === 'true') return
			for (const entry of host.querySelectorAll<HTMLElement>('[data-apps-notice="unread"]'))
				entry.dataset.appsNotice = 'marked'
			this.#count(host, 'success')
			this.#sift(host)
		})
		this.#press(host, '[data-apps-undo]', (button) => {
			for (const entry of host.querySelectorAll<HTMLElement>('[data-apps-notice="marked"]'))
				entry.dataset.appsNotice = 'unread'
			this.#count(host, 'secondary')
			this.#sift(host)
			// Undo leaves with its press, so the focus moves to the button whose work it undid.
			const heir = host.querySelector<HTMLElement>('[data-apps-read]')
			if (heir !== null) returnFocus(button, undefined, { fallback: [heir] })
		})
		this.#listen(host, 'change', () => {
			const { shown, unread } = this.#sift(host)
			this.#say(
				host,
				unread
					? `The list shows ${shown === 0 ? 'no' : shown} unread ${shown === 1 ? 'notification' : 'notifications'}.`
					: `The list shows ${shown} notifications.`,
				'secondary',
			)
		})
	}

	// Opens one panel in two forms: the menu of the bell from `md`, and a bottom sheet under it.
	#bell(host: HTMLElement): void {
		const bell = host.querySelector<HTMLElement>('[data-apps-bell]')
		const menu = host.querySelector<HTMLElement>('.dropdown-menu')
		const sheet = host.querySelector<HTMLElement>('.offcanvas')
		const slot = sheet?.querySelector<HTMLElement>('[data-apps-slot]')
		const panel = host.querySelector<HTMLElement>('[data-apps-panel]')
		if (!bell || !menu || !sheet || !slot || !panel) return
		const wide = (host.ownerDocument.defaultView ?? window).matchMedia('(min-width: 768px)')
		this.#listen(bell, BOOTSTRAP_DROPDOWN_EVENTS.show, (event) => {
			if (wide.matches) {
				menu.append(panel)
				return
			}
			event.preventDefault()
			slot.prepend(panel)
			createBootstrapOffcanvas(sheet).show(bell)
		})
	}

	#read(host: HTMLElement, entry: HTMLElement): void {
		if (entry.dataset.appsNotice !== 'unread') return
		entry.dataset.appsNotice = 'read'
		const title = entry.querySelector('[data-apps-title]')?.textContent.trim() ?? ''
		this.#count(host, 'secondary', `${title} is read. `)
	}

	// Writes the marks, the counts, and the line from the state each notification holds.
	#count(host: HTMLElement, tone: SpecimenTone, lead = ''): void {
		const entries = [...host.querySelectorAll<HTMLElement>('[data-apps-notice]')]
		const count = entries.filter((entry) => entry.dataset.appsNotice === 'unread').length
		for (const entry of entries) {
			const unread = entry.dataset.appsNotice === 'unread'
			entry.querySelector('[data-apps-mark]')?.classList.toggle('invisible', !unread)
			entry.querySelector('[data-apps-title]')?.classList.toggle('fw-semibold', unread)
		}
		for (const text of host.querySelectorAll('[data-apps-unread]')) text.textContent = String(count)
		host.querySelector('[data-apps-badge]')?.classList.toggle('invisible', count === 0)
		const read = host.querySelector<HTMLElement>('[data-apps-read]')
		if (read !== null) read.ariaDisabled = String(count === 0)
		host
			.querySelector('[data-apps-undo]')
			?.classList.toggle('invisible', host.querySelector('[data-apps-notice="marked"]') === null)
		this.#say(
			host,
			`${lead}${count === 0 ? 'All notifications are read.' : count === 1 ? '1 notification is unread.' : `${count} notifications are unread.`}`,
			tone,
		)
	}

	// Shows the notifications of the picked filter, and reports how many and which filter.
	#sift(host: HTMLElement): { readonly shown: number; readonly unread: boolean } {
		const unread = host.querySelector('[data-apps-filter][value="unread"]:checked') !== null
		const entries = [...host.querySelectorAll<HTMLElement>('[data-apps-notice]')]
		const shown = entries.filter((entry) => !unread || entry.dataset.appsNotice === 'unread')
		for (const entry of entries) entry.classList.toggle('d-none', !shown.includes(entry))
		for (const group of host.querySelectorAll('[data-apps-group]'))
			group.classList.toggle('d-none', !shown.some((entry) => group.contains(entry)))
		host.querySelector('[data-apps-empty]')?.classList.toggle('d-none', shown.length > 0)
		return { shown: shown.length, unread }
	}

	#requests(host: HTMLElement): void {
		this.#press(host, '[data-apps-answer]', (button) => {
			const row = button.closest<HTMLElement>('[data-apps-request]')
			const state = row?.querySelector<HTMLElement>('[data-vn-tone]')
			if (!row || !state) return
			const accepted = button.dataset.appsAnswer === 'Accepted'
			writeStatus(state, accepted ? 'Accepted' : 'Declined', accepted ? 'success' : 'secondary')
			row.dataset.appsRequest = button.dataset.appsAnswer
			showPane(row.querySelector('.level'), 1)
			// The answers leave with their pane, so the focus of either one moves to Undo.
			const heir = row.querySelector<HTMLElement>('[data-apps-undo]')
			if (heir !== null) returnFocus(button, undefined, { fallback: [heir] })
			this.#wait(host, row, accepted ? 'is accepted' : 'is declined')
		})
		this.#press(host, '[data-apps-undo]', (button) => {
			const row = button.closest<HTMLElement>('[data-apps-request]')
			if (row === null) return
			const answer = row.dataset.appsRequest
			row.dataset.appsRequest = ''
			showPane(row.querySelector('.level'), 0)
			const heir = [...row.querySelectorAll<HTMLElement>('[data-apps-answer]')].find(
				(choice) => choice.dataset.appsAnswer === answer,
			)
			if (heir !== undefined) returnFocus(button, undefined, { fallback: [heir] })
			this.#wait(host, row, 'waits again')
		})
	}

	#wait(host: HTMLElement, row: HTMLElement, event: string): void {
		const count = host.querySelectorAll('[data-apps-request=""]').length
		const title = row.querySelector('[data-apps-title]')?.textContent.trim() ?? ''
		this.#say(
			host,
			`${title} ${event}. ${count === 0 ? 'No request waits' : count === 1 ? '1 request waits' : `${count} requests wait`} for an answer.`,
			'secondary',
		)
	}

	#tasks(host: HTMLElement): void {
		const form = host.querySelector<HTMLFormElement>('[data-apps-add]')
		const field = form?.querySelector('input')
		const list = host.querySelector<HTMLElement>('[data-apps-list]')
		// Copies one row before any change, so a person can add a task after deleting them all.
		const sample = list?.querySelector('[data-apps-task]')?.cloneNode(true)
		if (!form || !field || !list || !(sample instanceof HTMLElement)) return
		this.#listen(form, 'submit', (event) => {
			event.preventDefault()
			this.#add(host, list, field, sample)
		})
		this.#listen(list, 'submit', (event) => {
			event.preventDefault()
			if (event.target instanceof Element) this.#save(host, event.target)
		})
		this.#listen(list, 'keydown', (event) => {
			if (!(event instanceof KeyboardEvent) || event.key !== 'Escape' || event.isComposing) return
			if (event.target instanceof HTMLInputElement && event.target.type === 'text')
				this.#leave(event.target)
		})
		this.#listen(host, 'change', ({ target }) => {
			if (!(target instanceof HTMLInputElement)) return
			if (target.type === 'checkbox') this.#check(host, target)
			if (target.type === 'radio') {
				this.#settle(host)
				this.#tell(host, '')
			}
		})
		this.#press(host, '[data-apps-rename]', (button) => {
			const row = button.closest<HTMLElement>('[data-apps-task]')
			const name = row?.querySelector<HTMLInputElement>('form input')
			if (!row || !name) return
			name.value = this.#name(row)
			showPane(row.querySelector('.level'), 1)
			returnFocus(button, undefined, { fallback: [name] })
			name.select()
		})
		this.#press(host, '[data-apps-cancel]', (button) => this.#leave(button))
		this.#press(host, '[data-apps-delete]', (button) => {
			const row = button.closest<HTMLElement>('[data-apps-task]')
			if (row === null) return
			const next = this.#next(host, row)
			this.#purge(host)
			row.dataset.appsTask = 'deleted'
			this.#settle(host)
			returnFocus(row, undefined, { fallback: [next] })
			this.#tell(host, `${this.#name(row)} is deleted. `)
		})
		this.#press(host, '[data-apps-undo]', (button) => {
			const row = host.querySelector<HTMLElement>('[data-apps-task="deleted"]')
			if (row === null) return
			row.dataset.appsTask = ''
			this.#settle(host)
			const heir = row.querySelector<HTMLElement>('input[type="checkbox"]')
			if (heir !== null) returnFocus(button, undefined, { fallback: [heir] })
			this.#tell(host, `${this.#name(row)} is back. `)
		})
	}

	#name(row: Element): string {
		return row.querySelector('.form-check-label')?.textContent.trim() ?? ''
	}

	// Writes a name into the text of a task and into the names of its two buttons.
	#label(row: Element, name: string): void {
		const label = row.querySelector('.form-check-label')
		if (label !== null) label.textContent = name
		for (const button of row.querySelectorAll<HTMLElement>('[data-apps-rename]')) {
			button.ariaLabel = `Rename ${name}`
			button.title = `Rename ${name}`
		}
		for (const button of row.querySelectorAll<HTMLElement>('[data-apps-delete]')) {
			button.ariaLabel = `Delete ${name}`
			button.title = `Delete ${name}`
		}
	}

	#add(host: HTMLElement, list: HTMLElement, field: HTMLInputElement, sample: HTMLElement): void {
		const name = field.value.trim()
		if (name === '') {
			this.#tell(host, 'Write a task first. ', 'warning')
			field.focus()
			return
		}
		this.#purge(host)
		const row = sample.cloneNode(true)
		if (!(row instanceof HTMLElement)) return
		this.#serial += 1
		const id = `${field.id}-${this.#serial}`
		const box = row.querySelector<HTMLInputElement>('input[type="checkbox"]')
		if (box !== null) {
			box.id = id
			box.checked = false
		}
		row.querySelector('.form-check-label')?.setAttribute('for', id)
		this.#label(row, name)
		list.append(row)
		field.value = ''
		// A task added under Done would not show, so the list turns to All.
		const done = host.querySelector('[data-apps-filter][value="done"]:checked')
		const all = host.querySelector<HTMLInputElement>('[data-apps-filter][value="all"]')
		if (done !== null && all !== null) all.checked = true
		this.#settle(host)
		field.focus()
		this.#tell(host, `${name} is added. `, 'success')
	}

	#check(host: HTMLElement, box: HTMLInputElement): void {
		const row = box.closest<HTMLElement>('[data-apps-task]')
		if (row === null) return
		const next = this.#next(host, row)
		this.#purge(host)
		this.#settle(host)
		// A task the filter leaves out takes its checkbox with it, so the focus moves on.
		if (row.matches('.d-none')) returnFocus(row, undefined, { fallback: [next] })
		this.#tell(
			host,
			`${this.#name(row)} is ${box.checked ? 'done' : 'open again'}. `,
			box.checked ? 'success' : 'secondary',
		)
	}

	#save(host: HTMLElement, form: Element): void {
		const row = form.closest<HTMLElement>('[data-apps-task]')
		const field = form.querySelector('input')
		if (!row || !field) return
		const name = field.value.trim()
		const before = this.#name(row)
		if (name === '') {
			this.#tell(host, 'A task needs a name. ', 'warning')
			field.focus()
			return
		}
		this.#label(row, name)
		this.#leave(field)
		if (name === before) return
		this.#purge(host)
		this.#settle(host)
		this.#tell(host, `Renamed to ${name}. `)
	}

	// Closes the field of a task and returns the focus to the button that opened it.
	#leave(source: HTMLElement): void {
		const row = source.closest<HTMLElement>('[data-apps-task]')
		const pane = source.closest<HTMLElement>('.tab-pane')
		showPane(row?.querySelector('.level'), 0)
		const heir = row?.querySelector<HTMLElement>('[data-apps-rename]')
		if (pane && heir) returnFocus(pane, undefined, { fallback: [heir] })
	}

	// Returns the checkbox of the task shown after a row, or the field for a new task.
	#next(host: HTMLElement, row: HTMLElement): HTMLElement {
		const rows = [...host.querySelectorAll<HTMLElement>('[data-apps-task]:not(.d-none)')]
		return (
			rows[rows.indexOf(row) + 1]?.querySelector<HTMLElement>('input[type="checkbox"]') ??
			host.querySelector<HTMLElement>('[data-apps-add] input') ??
			row
		)
	}

	// Removes the task a delete holds for Undo; the next change makes the delete final.
	#purge(host: HTMLElement): void {
		host.querySelector('[data-apps-task="deleted"]')?.remove()
	}

	// Writes the rows, the counts, the empty text, and Undo from the state each task holds.
	#settle(host: HTMLElement): void {
		const filter =
			host.querySelector<HTMLInputElement>('[data-apps-filter]:checked')?.value ?? 'all'
		const rows = [...host.querySelectorAll<HTMLElement>('[data-apps-task]')]
		const kept = rows.filter((row) => row.dataset.appsTask !== 'deleted')
		const done = kept.filter((row) => row.querySelector('input:checked') !== null)
		const open = kept.filter((row) => !done.includes(row))
		const shown = filter === 'done' ? done : filter === 'open' ? open : kept
		for (const row of rows) {
			row.classList.toggle('d-none', !shown.includes(row))
			const label = row.querySelector('.form-check-label')
			label?.classList.toggle('text-decoration-line-through', done.includes(row))
			label?.classList.toggle('text-body-secondary', done.includes(row))
		}
		for (const total of host.querySelectorAll<HTMLElement>('[data-apps-total]')) {
			const kind = total.dataset.appsTotal
			total.textContent = String((kind === 'done' ? done : kind === 'open' ? open : kept).length)
		}
		const empty = host.querySelector('[data-apps-empty]')
		if (empty !== null) {
			empty.classList.toggle('d-none', shown.length > 0)
			empty.textContent =
				kept.length === 0
					? 'No tasks yet. Add the first one.'
					: filter === 'done'
						? 'No task is done yet.'
						: 'Every task is done.'
		}
		host
			.querySelector('[data-apps-undo]')
			?.classList.toggle('invisible', kept.length === rows.length)
	}

	// Says what changed and how many tasks stay open.
	#tell(host: HTMLElement, lead: string, tone: SpecimenTone = 'secondary'): void {
		const rows = [...host.querySelectorAll<HTMLElement>('[data-apps-task]')]
		const count = rows.filter(
			(row) => row.dataset.appsTask !== 'deleted' && row.querySelector('input:checked') === null,
		).length
		this.#say(
			host,
			`${lead}${count === 0 ? 'No task is' : count === 1 ? '1 task is' : `${count} tasks are`} open.`,
			tone,
		)
	}
}

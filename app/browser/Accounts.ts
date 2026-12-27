import type { FormInterface, FormSchema, FormSubmission } from '@orkestrel/form'
import type {
	CellMatcher,
	GridCell,
	GridFilter,
	GridInterface,
	GridKey,
	GridRow,
} from '@orkestrel/table'
import type {
	VeneerConfirmInterface,
	BootstrapModalInterface,
	BootstrapOffcanvasInterface,
	VeneerResizerInterface,
	BootstrapTabInterface,
	VeneerTimeInterface,
	VeneerToasterInterface,
	VeneerFormInterface,
	VeneerTableInterface,
} from '@src/browser'
import type {
	AccountChange,
	AccountContact,
	AccountMetrics,
	PageActivity,
	SpecimenTone,
} from './types.js'
import { Form } from '@orkestrel/form'
import { createGrid, filterGridRows, isGridError, sortGridRows } from '@orkestrel/table'
import {
	createVeneerConfirm,
	createBootstrapModal,
	createBootstrapOffcanvas,
	createVeneerResizer,
	createBootstrapTab,
	createVeneerTime,
	createVeneerToaster,
	returnFocus,
	createVeneerForm,
	createVeneerTable,
	BOOTSTRAP_MODAL_EVENTS,
	BOOTSTRAP_OFFCANVAS_EVENTS,
} from '@src/browser'
import { ACCOUNT_BASELINE, ACCOUNT_OWNERS, ACCOUNT_ROWS, ACCOUNT_SCHEMA } from './constants.js'
import { createIcon } from './factories.js'
import { buildElement, describeDate, matchesText, writeState } from './helpers.js'

/**
 * Composes the customer page: a managed table, a detail drawer, and a validated editor.
 *
 * @remarks
 * Bulk Assign and Move write every selected row and offer Undo in their notification. While the
 * editor's draft differs from what it opened with, Cancel confirms with a second press, and Close,
 * Escape, and the backdrop arm Cancel instead of closing; the footer strip shows the discard warning
 * while it is armed. Every other result goes to the state strip under the bar.
 */
export class Accounts {
	readonly #host: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #table: GridInterface
	readonly #binding: VeneerTableInterface
	readonly #resizer: VeneerResizerInterface
	readonly #drawer: BootstrapOffcanvasInterface
	readonly #filters: BootstrapOffcanvasInterface
	readonly #dialog: BootstrapModalInterface
	readonly #toaster: VeneerToasterInterface
	readonly #tab: BootstrapTabInterface
	readonly #form: HTMLFormElement
	readonly #entryForm: HTMLFormElement
	readonly #entry: HTMLTextAreaElement
	readonly #search: HTMLInputElement
	readonly #owner: HTMLSelectElement
	readonly #wipe: HTMLButtonElement
	readonly #strip: HTMLElement
	readonly #region: HTMLElement
	readonly #cancel: HTMLButtonElement
	readonly #warning: HTMLElement
	readonly #confirm: VeneerConfirmInterface
	readonly #matchers: Readonly<Record<string, CellMatcher>>
	readonly #stages: readonly string[]
	readonly #regions: readonly string[]

	readonly #compact = new Intl.NumberFormat('en-US', {
		style: 'currency',
		currency: 'USD',
		notation: 'compact',
		maximumFractionDigits: 1,
	})
	readonly #numbers = new Intl.NumberFormat('en-US')
	// The sample's account day is its latest contacted date, so the 30-day window stays stable on any clock.
	readonly #dayText: string
	readonly #day: number
	readonly #mounted = Date.now()
	readonly #contacts = new Map<GridKey, readonly AccountContact[]>()
	readonly #activity = new Map<GridKey, readonly PageActivity[]>()
	#times: readonly VeneerTimeInterface[] = []
	#document: FormInterface | undefined
	#adapter: VeneerFormInterface | undefined
	#segment = ''
	#opened: GridKey | undefined
	#editKey: GridKey | undefined
	#opener: HTMLElement | undefined
	#restore: HTMLElement | undefined
	#handoff = false
	#sequence = 0
	#undo: AccountChange | undefined
	#origin: HTMLElement | undefined
	#receipt: HTMLElement | undefined

	/**
	 * Mounts the account table, filters, bulk actions, drawer, and editor over the page fragment.
	 * @param document - The owning document.
	 * @param stage - The mounted page stage holding the Accounts fragment.
	 * @throws An `Error` when the fragment lacks the table, drawer, editor, toast, or toolbar hooks.
	 */
	constructor(document: Document, stage: HTMLElement) {
		this.#host = stage
		const table = stage.querySelector<HTMLTableElement>('table[data-accounts-table]')
		const detail = stage.querySelector<HTMLElement>('[data-accounts-detail]')
		const filters = stage.querySelector<HTMLElement>('[data-accounts-filters]')
		const editor = stage.querySelector<HTMLElement>('[data-accounts-modal]')
		const form = stage.querySelector<HTMLFormElement>('form[data-accounts-form]')
		const entryForm = stage.querySelector<HTMLFormElement>('form[data-accounts-entry-form]')
		const field = stage.querySelector<HTMLTextAreaElement>('textarea[data-accounts-entry]')
		const notifications = stage.querySelector<HTMLElement>('[data-accounts-notifications]')
		const tab = stage.querySelector<HTMLElement>('#accounts-overview-tab')
		const search = stage.querySelector<HTMLInputElement>('input[data-accounts-search]')
		const owner = stage.querySelector<HTMLSelectElement>('select[data-accounts-owner]')
		const wipe = stage.querySelector<HTMLButtonElement>('button[data-accounts-wipe]')
		const strip = stage.querySelector<HTMLElement>('[data-accounts-strip]')
		const region = stage.querySelector<HTMLElement>('[data-accounts-region]')
		const pills = stage.querySelector<HTMLElement>('[data-accounts-stages]')
		const moves = stage.querySelector<HTMLElement>('[data-accounts-moves]')
		const cancel = stage.querySelector<HTMLButtonElement>('button[data-accounts-cancel]')
		const warning = stage.querySelector<HTMLElement>('[data-accounts-warning]')
		if (
			table === null ||
			detail === null ||
			filters === null ||
			editor === null ||
			form === null ||
			entryForm === null ||
			field === null ||
			notifications === null ||
			tab === null ||
			search === null ||
			owner === null ||
			wipe === null ||
			strip === null ||
			region === null ||
			pills === null ||
			moves === null ||
			cancel === null ||
			warning === null
		)
			throw new Error(
				'Accounts fragment is incomplete: table, drawer, editor, toast, and toolbar hooks are required',
			)
		this.#form = form
		this.#entryForm = entryForm
		this.#entry = field
		this.#search = search
		this.#owner = owner
		this.#wipe = wipe
		this.#strip = strip
		this.#region = region
		this.#cancel = cancel
		this.#warning = warning
		this.#confirm = createVeneerConfirm(cancel, {
			kept: true,
			when: () => this.#document?.dirty === true,
			on: { arm: () => this.#warn(), disarm: () => this.#warn() },
		})
		this.#matchers = Object.freeze({ name: matchesText })
		const column = ACCOUNT_SCHEMA.columns.find((entry) => entry.key === 'stage')
		this.#stages = column?.cell === 'choice' ? column.choices.map((choice) => choice.value) : []
		this.#regions = [...new Set(ACCOUNT_ROWS.map((account) => account.region))].sort()
		this.#dayText = ACCOUNT_ROWS.reduce(
			(latest, account) => (account.contacted > latest ? account.contacted : latest),
			'',
		)
		this.#day = Date.parse(`${this.#dayText}T00:00:00Z`)
		for (const account of ACCOUNT_ROWS) {
			this.#contacts.set(account.id, account.contacts)
			this.#activity.set(account.id, account.activity)
			this.#sequence = Math.max(this.#sequence, Number(account.id.replace(/\D/gu, '')))
		}
		for (const value of ['', ...this.#stages]) {
			const item = buildElement(document, 'li', 'nav-item')
			const pill = buildElement(
				document,
				'button',
				'nav-link d-flex align-items-center gap-2 px-2 px-md-3',
			)
			pill.type = 'button'
			pill.setAttribute('data-accounts-filter', value)
			const count = buildElement(document, 'span', 'badge rounded-pill text-bg-secondary')
			count.setAttribute('data-accounts-count', value)
			pill.append(
				value === '' ? 'All' : value,
				count,
				buildElement(document, 'span', 'visually-hidden', ' accounts'),
			)
			item.append(pill)
			pills.append(item)
		}
		for (const name of ACCOUNT_OWNERS) owner.append(new Option(name, name))
		for (const value of this.#stages) {
			const item = buildElement(document, 'li')
			const move = buildElement(document, 'button', 'dropdown-item', value)
			move.type = 'button'
			move.setAttribute('data-accounts-to', value)
			item.append(move)
			moves.append(item)
		}
		for (const value of this.#regions)
			form.querySelector('select[name="region"]')?.append(new Option(value, value))
		for (const value of this.#stages)
			form.querySelector('select[name="stage"]')?.append(new Option(value, value))
		for (const name of ACCOUNT_OWNERS)
			form.querySelector('select[name="owner"]')?.append(new Option(name, name))
		this.#table = createGrid(ACCOUNT_SCHEMA, {
			rows: ACCOUNT_ROWS.map((account) => ({
				id: account.id,
				name: account.name,
				region: account.region,
				stage: account.stage,
				owner: account.owner,
				value: account.value,
				contacted: account.contacted,
				notes: account.notes,
			})),
			limit: 5,
			matchers: this.#matchers,
			on: {
				write: () => this.#render(),
				remove: () => this.#render(),
				select: () => this.#render(),
				filter: () => {
					this.#render()
					this.#rewind()
				},
				paginate: () => {
					this.#render()
					this.#rewind()
				},
				clear: () => this.#render(),
				sort: (orders) => {
					this.#render()
					this.#rewind()
					const order = orders[0]
					const label = ACCOUNT_SCHEMA.columns.find((entry) => entry.key === order?.column)?.label
					this.#announce(
						order === undefined
							? 'Original order restored.'
							: `Sorted by ${label ?? order.column}, ${order.direction}.`,
					)
				},
			},
		})
		this.#binding = createVeneerTable(table, this.#table, {
			binding: {
				row: (element, row) => this.#paint(element, row),
				scope: stage,
				describe: {
					range: ({ first, last, count }) =>
						count === 0 ? 'No matching accounts' : `${first}–${last} of ${count} accounts`,
				},
			},
		})
		this.#resizer = createVeneerResizer(table)
		this.#drawer = createBootstrapOffcanvas(detail, { returnFocus: { fallback: [region] } })
		this.#filters = createBootstrapOffcanvas(filters)
		this.#dialog = createBootstrapModal(editor, { returnFocus: { fallback: [region] } })
		this.#toaster = createVeneerToaster(notifications, {
			overlay: true,
			on: {
				release: (event) => {
					if (event.detail.toast !== this.#receipt) return
					this.#undo = undefined
					this.#receipt = undefined
					this.#origin = undefined
				},
			},
		})
		this.#tab = createBootstrapTab(tab)
		const signal = this.#lifetime.signal
		stage.addEventListener('click', (event) => this.#act(event), { signal })
		stage.addEventListener(
			'input',
			(event) => {
				if (event.target === search && (!(event instanceof InputEvent) || !event.isComposing))
					this.#filter()
			},
			{ signal },
		)
		search.addEventListener('compositionend', () => this.#filter(), { signal })
		owner.addEventListener('change', () => this.#filter(), { signal })
		entryForm.addEventListener('submit', (event) => this.#submitEntry(event), { signal })
		field.addEventListener(
			'input',
			() => {
				if (field.value.trim() !== '') {
					entryForm.classList.remove('was-validated')
					field.removeAttribute('aria-invalid')
				}
			},
			{ signal },
		)
		detail.addEventListener(BOOTSTRAP_OFFCANVAS_EVENTS.hidden, () => this.#close(), { signal })
		editor.addEventListener(BOOTSTRAP_MODAL_EVENTS.hide, (event) => this.#guard(event), { signal })
		editor.addEventListener(BOOTSTRAP_MODAL_EVENTS.hidden, () => this.#dismiss(), { signal })
		this.#render()
		this.#announce(this.#describe())
	}

	/** Rewrites the relative activity times after the page becomes visible again. */
	reveal(): void {
		if (this.#lifetime.signal.aborted) return
		for (const time of this.#times) time.refresh()
	}

	/** Aborts a pending save and releases the table, its column resizer, form, Cancel confirmation, overlays, and relative times. */
	destroy(): void {
		if (this.#lifetime.signal.aborted) return
		this.#lifetime.abort()
		this.#confirm.destroy()
		this.#warn()
		this.#release()
		for (const time of this.#times) time.destroy()
		this.#times = []
		this.#resizer.destroy()
		this.#binding.destroy()
		this.#table.destroy()
		this.#drawer.dispose()
		this.#filters.dispose()
		this.#dialog.dispose()
		this.#toaster.destroy()
		this.#tab.dispose()
		this.#contacts.clear()
		this.#activity.clear()
		this.#undo = undefined
		this.#origin = undefined
		this.#receipt = undefined
	}

	// A page, filter, or order change opens the rows at their top; the region keeps its sideways offset.
	#rewind(): void {
		this.#region.scrollTop = 0
	}

	#act(event: Event): void {
		if (!(event.target instanceof Element)) return
		const button = event.target.closest('button')
		if (button === null || button.disabled || !this.#host.contains(button)) return
		if (button.hasAttribute('data-accounts-filter')) {
			this.#segment = button.getAttribute('data-accounts-filter') ?? ''
			this.#filter()
		} else if (button.hasAttribute('data-accounts-clear')) {
			this.#search.value = ''
			this.#owner.value = ''
			this.#segment = ''
			this.#filter()
			if (this.#filters.isShown()) {
				this.#filters.element.addEventListener(
					BOOTSTRAP_OFFCANVAS_EVENTS.hidden,
					() => this.#search.focus(),
					{
						once: true,
						signal: this.#lifetime.signal,
					},
				)
				this.#filters.hide()
			} else this.#search.focus()
		} else if (button.hasAttribute('data-accounts-assign')) {
			const owner = ACCOUNT_OWNERS[0] ?? ''
			this.#update('owner', owner, `assigned to ${owner}`, button)
		} else if (button.hasAttribute('data-accounts-to')) {
			const value = button.getAttribute('data-accounts-to') ?? ''
			const toggle =
				this.#host.querySelector<HTMLButtonElement>('[data-accounts-move]') ?? undefined
			this.#update('stage', value, `moved to ${value}`, toggle)
			toggle?.focus()
		} else if (button.hasAttribute('data-accounts-undo')) this.#revert()
		else if (button.hasAttribute('data-accounts-open'))
			this.#open(button.getAttribute('data-accounts-open') ?? '', button)
		else if (button.hasAttribute('data-accounts-edit') && this.#opened !== undefined) {
			this.#handoff = true
			this.#drawer.hide()
		} else if (button.hasAttribute('data-accounts-new')) this.#compose(undefined, button)
		// The confirmation lets a press of Cancel reach this listener only while the draft is clean or
		// on its second press.
		else if (button.hasAttribute('data-accounts-cancel')) this.#discard()
	}

	#filter(): void {
		const filters: GridFilter[] = []
		const text = this.#search.value.trim()
		if (text !== '') filters.push({ column: 'name', operator: 'contains', text })
		if (this.#segment !== '')
			filters.push({ column: 'stage', operator: 'equals', value: this.#segment })
		if (this.#owner.value !== '')
			filters.push({ column: 'owner', operator: 'equals', value: this.#owner.value })
		this.#table.filter.remove()
		if (filters.length > 0) this.#table.filter.set(filters)
		this.#table.pagination.move(1)
		this.#render()
		this.#announce(this.#describe(), this.#table.count === 0 ? 'warning' : 'secondary')
	}

	// Writes one value into every selected row, reports which rows the filters drop, and offers Undo
	// in a notification, so the bulk write is reversible rather than confirmed.
	#update(
		column: AccountChange['column'],
		value: string,
		action: string,
		origin: HTMLElement | undefined,
	): void {
		const keys = [...this.#table.selection.keys]
		if (keys.length === 0) return
		const prior = keys.flatMap((id) => {
			const row = this.#table.rows.row(id)
			return row === undefined ? [] : [{ id, [column]: row[column] ?? '' }]
		})
		const before = this.#matched(keys)
		this.#table.rows.update(keys.map((id) => ({ id, [column]: value })))
		const after = this.#matched(keys)
		const left = [...before].filter((key) => !after.has(key)).length
		const subject = keys.length === 1 ? '1 account' : `${keys.length} accounts`
		this.#announce(`${subject} ${action}${left === 0 ? '' : `, ${left} hidden`}.`, 'success')
		this.#receipt?.remove()
		this.#receipt = undefined
		this.#undo = { column, value, prior }
		this.#origin = origin
		this.#receipt = this.#notify(`${subject} ${action}.`, true)
	}

	// Restores each changed row that still holds the bulk value, so a later edit in the editor stays.
	#revert(): void {
		const undo = this.#undo
		if (undo === undefined) return
		this.#undo = undefined
		const rows = undo.prior.filter(
			(row) => this.#table.rows.row(String(row.id ?? ''))?.[undo.column] === undo.value,
		)
		this.#table.rows.update(rows)
		this.#announce(
			`${undo.column === 'owner' ? 'Assignment' : 'Move'} undone for ${rows.length} ${rows.length === 1 ? 'account' : 'accounts'}.`,
		)
		const origin = this.#origin
		;(origin !== undefined && origin.isConnected && !origin.matches(':disabled')
			? origin
			: this.#region
		).focus()
		this.#origin = undefined
		this.#receipt?.remove()
		this.#receipt = undefined
	}

	// Shows Undo only on the notification of a bulk write.
	#notify(text: string, undoable: boolean): HTMLElement | undefined {
		const toast = this.#toaster.push({ text })
		const undo = toast?.querySelector<HTMLButtonElement>('[data-accounts-undo]')
		if (undo !== null && undo !== undefined) undo.hidden = !undoable
		return toast
	}

	#matched(keys: readonly GridKey[]): ReadonlySet<GridKey> {
		const wanted = new Set(keys)
		return new Set(
			filterGridRows(
				this.#table.schema,
				this.#table.rows.rows().filter((row) => wanted.has(String(row.id))),
				this.#table.filter.filters(),
				this.#matchers,
			).map((row) => String(row.id)),
		)
	}

	#render(): void {
		const table = this.#table
		if (table.destroyed) return
		const rows = table.rows.rows()
		const filters = table.filter.filters()
		const base = filterGridRows(
			table.schema,
			rows,
			filters.filter((filter) => filter.column !== 'stage'),
			this.#matchers,
		)
		for (const pill of this.#host.querySelectorAll<HTMLButtonElement>('[data-accounts-filter]')) {
			const value = pill.getAttribute('data-accounts-filter') ?? ''
			const pressed = value === this.#segment
			pill.classList.toggle('active', pressed)
			pill.setAttribute('aria-pressed', String(pressed))
			const count = pill.querySelector('[data-accounts-count]')
			if (count !== null)
				count.textContent = String(
					value === '' ? base.length : base.filter((row) => row.stage === value).length,
				)
		}
		const selected = table.selection.keys
		const summary = this.#host.querySelector('[data-accounts-selected]')
		if (summary !== null)
			summary.textContent = selected.size === 0 ? 'Select this page' : `${selected.size} selected`
		for (const button of this.#host.querySelectorAll<HTMLButtonElement>(
			'[data-accounts-assign], [data-accounts-move]',
		))
			button.disabled = selected.size === 0
		// With no match the header leaves with the rows, so the sentence stands alone in a region that
		// scrolls no way sideways. The hint keeps its place, so a filter moves nothing over the region.
		const none = table.count === 0
		const empty = this.#host.querySelector<HTMLElement>('[data-accounts-empty]')
		if (empty !== null) empty.hidden = !none
		this.#binding.element.hidden = none
		this.#host.querySelector('[data-accounts-hint]')?.classList.toggle('invisible', none)
		this.#wipe.classList.toggle('invisible', this.#search.value === '')
		const page = this.#host.querySelector<HTMLInputElement>('input[data-table-page]')
		if (page !== null) page.disabled = table.view.length === 0
		this.#metrics(rows)
		this.#syncBars(rows)
	}

	#metrics(rows: readonly GridRow[]): void {
		const live: AccountMetrics = {
			accounts: rows.length,
			open: rows.reduce(
				(sum, row) =>
					sum + (row.stage === 'Customer' || typeof row.value !== 'number' ? 0 : row.value),
				0,
			),
			customers: rows.filter((row) => row.stage === 'Customer').length,
			contact: rows.filter((row) => this.#overdue(row.contacted)).length,
		}
		this.#writeMetric(
			'accounts',
			this.#numbers.format(live.accounts),
			live.accounts - ACCOUNT_BASELINE.accounts,
			'',
			false,
		)
		const openDelta =
			ACCOUNT_BASELINE.open === 0
				? 0
				: Math.round(((live.open - ACCOUNT_BASELINE.open) / ACCOUNT_BASELINE.open) * 100)
		this.#writeMetric('open', this.#compact.format(live.open), openDelta, '%', false)
		this.#writeMetric(
			'customers',
			this.#numbers.format(live.customers),
			live.customers - ACCOUNT_BASELINE.customers,
			'',
			false,
		)
		this.#writeMetric(
			'contact',
			this.#numbers.format(live.contact),
			live.contact - ACCOUNT_BASELINE.contact,
			'',
			true,
		)
	}

	#writeMetric(
		key: keyof AccountMetrics,
		value: string,
		delta: number,
		unit: string,
		lowerBetter: boolean,
	): void {
		const figure = this.#host.querySelector(`[data-accounts-metric="${key}"]`)
		if (figure !== null) figure.textContent = value
		const badge = this.#host.querySelector(`[data-accounts-change="${key}"]`)
		if (badge === null) return
		const size = Math.abs(delta)
		const better = lowerBetter ? delta < 0 : delta > 0
		const tone: SpecimenTone = delta === 0 ? 'secondary' : better ? 'success' : 'danger'
		badge.replaceChildren(
			createIcon(
				this.#host.ownerDocument,
				delta === 0 ? 'dash' : delta > 0 ? 'arrow-up-right' : 'arrow-down-right',
			),
			delta === 0 ? 'No change' : `${delta > 0 ? 'Up' : 'Down'} ${size}${unit}`,
		)
		badge.className = `badge bg-${tone}-subtle text-${tone}-emphasis d-inline-flex align-items-center gap-1`
	}

	#overdue(contacted: GridCell | undefined): boolean {
		if (typeof contacted !== 'string' || contacted === '') return true
		const time = Date.parse(`${contacted}T00:00:00Z`)
		return Number.isNaN(time) || (this.#day - time) / 86_400_000 > 30
	}

	#peak(rows: readonly GridRow[]): number {
		return rows.reduce(
			(highest, row) =>
				typeof row.value === 'number' && row.value > highest ? row.value : highest,
			0,
		)
	}

	#share(value: GridCell | undefined, peak: number): number {
		return typeof value === 'number' && peak > 0 ? Math.round((value / peak) * 100) : 0
	}

	#syncBars(rows: readonly GridRow[]): void {
		const peak = this.#peak(rows)
		for (const element of this.#host.querySelectorAll<HTMLTableRowElement>(
			'tbody > tr[data-table-key]',
		)) {
			const key = element.getAttribute('data-table-key')
			if (key === null) continue
			const row = this.#table.rows.row(key)
			element
				.querySelector('[data-accounts-bar]')
				?.setAttribute('data-vn-share', String(this.#share(row?.value, peak)))
		}
	}

	#describe(): string {
		const table = this.#table
		const total = table.rows.rows().length
		if (table.filter.filters().length === 0) return `${total} accounts, no filters set.`
		const found = `${table.count === 0 ? 'No' : `${table.count} of ${total}`} accounts match`
		const keys = [...table.selection.keys]
		const hidden = keys.length - this.#matched(keys).size
		return hidden === 0 ? `${found} these filters.` : `${found}, ${hidden} selected hidden.`
	}

	#paint(element: HTMLTableRowElement, row: GridRow): void {
		const document = element.ownerDocument
		if (element.cells.length === 0) {
			const check = buildElement(document, 'td')
			const box = buildElement(document, 'input', 'form-check-input')
			box.type = 'checkbox'
			box.setAttribute('data-table-select', '')
			check.append(box)
			const identity = buildElement(document, 'th', 'text-nowrap')
			identity.scope = 'row'
			for (const [key, classes] of [
				['name', 'd-block'],
				['id', 'd-block small fw-normal text-body-secondary'],
			] as const) {
				const part = buildElement(document, 'span', classes)
				part.setAttribute('data-accounts-cell', key)
				identity.append(part)
			}
			const region = buildElement(document, 'td', 'text-nowrap')
			region.setAttribute('data-accounts-cell', 'region')
			const stage = buildElement(document, 'td')
			const badge = buildElement(document, 'span', 'badge')
			badge.setAttribute('data-accounts-cell', 'stage')
			stage.append(badge)
			const owner = buildElement(document, 'td', 'text-nowrap')
			owner.setAttribute('data-accounts-cell', 'owner')
			const value = buildElement(document, 'td', 'text-end text-nowrap font-tabular pe-4')
			const amount = buildElement(document, 'span', 'd-block')
			amount.setAttribute('data-accounts-cell', 'value')
			const bar = buildElement(
				document,
				'span',
				'chart-bar chart-bar-sm rounded-1 text-primary mt-1',
			)
			bar.setAttribute('data-accounts-bar', '')
			bar.setAttribute('aria-hidden', 'true')
			value.append(amount, bar)
			const contacted = buildElement(document, 'td', 'text-nowrap')
			contacted.append(buildElement(document, 'time'))
			const action = buildElement(document, 'td', 'text-end')
			const open = buildElement(document, 'button', 'btn btn-sm btn-body', 'Open')
			open.type = 'button'
			action.append(open)
			element.append(check, identity, region, stage, owner, value, contacted, action)
			// Each row draws its rule above its cells, so the last row has no bottom rule to double the
			// region's own border when a short stage leaves a band between them.
			for (const cell of element.cells) cell.classList.add('border-top', 'border-bottom-0')
		}
		this.#write(element, row)
	}

	#write(element: HTMLTableRowElement, row: GridRow): void {
		const name = String(row.name ?? '')
		const stage = String(row.stage ?? '')
		for (const cell of element.querySelectorAll<HTMLElement>('[data-accounts-cell]')) {
			const key = cell.getAttribute('data-accounts-cell')
			if (key === 'value') cell.textContent = this.#money(row.value)
			else if (key === 'stage') {
				cell.className = `badge ${this.#tone(stage)}`
				cell.textContent = stage
			} else if (key !== null) cell.textContent = String(row[key] ?? '')
		}
		element
			.querySelector('[data-accounts-bar]')
			?.setAttribute(
				'data-vn-share',
				String(this.#share(row.value, this.#peak(this.#table.rows.rows()))),
			)
		const time = element.querySelector('time')
		if (time !== null) {
			if (typeof row.contacted === 'string') {
				time.dateTime = row.contacted
				time.textContent = describeDate(row.contacted)
			} else {
				time.removeAttribute('datetime')
				time.textContent = 'No contact yet'
			}
		}
		element.querySelector('input')?.setAttribute('aria-label', `Select ${name}`)
		const open = element.querySelector('button')
		if (open !== null) {
			open.setAttribute('data-accounts-open', String(row.id ?? ''))
			open.setAttribute('aria-label', `Open ${name}`)
		}
	}

	#tone(stage: string): string {
		if (stage === 'Lead') return 'bg-info-subtle text-info-emphasis'
		if (stage === 'Proposal') return 'bg-primary-subtle text-primary-emphasis'
		if (stage === 'Contract') return 'bg-warning-subtle text-warning-emphasis'
		return 'bg-success-subtle text-success-emphasis'
	}

	#money(value: GridCell | undefined): string {
		return typeof value === 'number'
			? new Intl.NumberFormat('en-US', {
					style: 'currency',
					currency: 'USD',
					maximumFractionDigits: 0,
				}).format(value)
			: ''
	}

	#open(key: GridKey, opener: HTMLElement): void {
		const row = this.#table.rows.row(key)
		if (row === undefined || this.#drawer.phase !== 'hidden') return
		const document = this.#host.ownerDocument
		this.#opened = key
		this.#opener = opener
		const title = this.#host.querySelector('[data-accounts-name]')
		if (title !== null) title.textContent = String(row.name ?? '')
		this.#renderOverview(row)
		const contacts = this.#host.querySelector('[data-accounts-contacts]')
		if (contacts !== null) {
			const people = this.#contacts.get(key) ?? []
			contacts.replaceChildren(
				...(people.length === 0
					? [buildElement(document, 'li', 'list-group-item', 'No contacts yet.')]
					: people.map((person) => {
							const item = buildElement(document, 'li', 'list-group-item d-flex gap-2 px-0')
							const avatar = buildElement(
								document,
								'span',
								'avatar bg-secondary-subtle text-secondary-emphasis small fw-semibold',
								person.name
									.split(' ')
									.map((word) => word[0] ?? '')
									.join(''),
							)
							avatar.setAttribute('aria-hidden', 'true')
							const lines = buildElement(document, 'div', 'min-w-0 text-break')
							lines.append(
								buildElement(document, 'div', 'fw-semibold', person.name),
								buildElement(document, 'div', 'small text-body-secondary', person.role),
								buildElement(document, 'div', 'small', person.email),
								buildElement(document, 'div', 'small font-tabular', person.phone),
							)
							item.append(avatar, lines)
							return item
						})),
			)
		}
		this.#entry.value = ''
		this.#entryForm.classList.remove('was-validated')
		this.#entry.removeAttribute('aria-invalid')
		this.#renderActivity(key)
		const edit = this.#host.querySelector<HTMLButtonElement>('[data-accounts-edit]')
		if (edit !== null) {
			edit.disabled = false
			edit.setAttribute('aria-label', `Edit ${String(row.name ?? 'account')}`)
		}
		this.#tab.show()
		this.#drawer.show(opener)
	}

	#renderOverview(row: GridRow): void {
		const document = this.#host.ownerDocument
		const overview = this.#host.querySelector('[data-accounts-overview]')
		if (overview === null) return
		overview.replaceChildren()
		for (const [term, detail] of [
			['Account ID', String(row.id ?? '')],
			['Region', String(row.region ?? '')],
			['Stage', String(row.stage ?? '')],
			['Owner', String(row.owner ?? '')],
			['Annual value', this.#money(row.value)],
			[
				'Last contact',
				typeof row.contacted === 'string' ? describeDate(row.contacted) : 'No contact yet',
			],
			['Notes', String(row.notes ?? '') || 'No notes.'],
		] as const) {
			const description = buildElement(document, 'dd', 'col-7 text-break')
			if (term === 'Stage') {
				const step = Math.max(1, this.#stages.indexOf(detail) + 1)
				const bar = buildElement(document, 'progress', 'w-100 d-block mb-1')
				bar.max = this.#stages.length
				bar.value = step
				bar.setAttribute(
					'aria-label',
					`Stage progress: ${detail}, ${step} of ${this.#stages.length}`,
				)
				description.append(
					bar,
					buildElement(
						document,
						'span',
						'small text-body-secondary',
						`${detail}, ${step} of ${this.#stages.length}`,
					),
				)
			} else description.textContent = detail
			overview.append(buildElement(document, 'dt', 'col-5', term), description)
		}
	}

	#renderActivity(key: GridKey): void {
		const document = this.#host.ownerDocument
		const activity = this.#host.querySelector('[data-accounts-activity]')
		if (activity === null) return
		for (const time of this.#times) time.destroy()
		const entries = [...(this.#activity.get(key) ?? [])].sort(
			(left, right) => left.minutes - right.minutes,
		)
		const items = entries.map((entry) => {
			const item = buildElement(document, 'li', 'list-group-item')
			const instant = new Date(this.#mounted - entry.minutes * 60_000)
			const time = buildElement(
				document,
				'time',
				'small text-body-secondary',
				instant.toISOString().slice(0, 16).replace('T', ' '),
			)
			time.dateTime = instant.toISOString()
			time.setAttribute('data-vn-time', '')
			item.append(buildElement(document, 'p', 'mb-0 text-balance text-break', entry.text), time)
			return item
		})
		activity.replaceChildren(
			...(items.length === 0
				? [buildElement(document, 'li', 'list-group-item', 'No activity yet.')]
				: items),
		)
		this.#times = [...activity.querySelectorAll<HTMLElement>('time[data-vn-time]')].map((time) =>
			createVeneerTime(time),
		)
	}

	#submitEntry(event: SubmitEvent): void {
		event.preventDefault()
		const key = this.#opened
		if (key === undefined) return
		const row = this.#table.rows.row(key)
		if (row === undefined) return
		const text = this.#entry.value.trim()
		if (text === '') {
			this.#entry.value = ''
			this.#entryForm.classList.add('was-validated')
			this.#entry.setAttribute('aria-invalid', 'true')
			this.#entry.focus()
			return
		}
		this.#entryForm.classList.remove('was-validated')
		this.#entry.removeAttribute('aria-invalid')
		this.#entry.value = ''
		this.#activity.set(key, [
			{
				id: `${key}-${Date.now()}`,
				minutes: (this.#mounted - Date.now()) / 60_000,
				text,
			},
			...(this.#activity.get(key) ?? []),
		])
		this.#table.rows.update([{ id: key, contacted: this.#dayText }])
		const updated = this.#table.rows.row(key)
		if (updated !== undefined) this.#renderOverview(updated)
		this.#renderActivity(key)
		this.#announce(`Entry added to ${String(row.name ?? '')}.`, 'success')
	}

	// Hands the drawer over to the editor, or returns focus to the row that opened it.
	#close(): void {
		if (this.#handoff) {
			this.#handoff = false
			if (this.#opened !== undefined && this.#opener !== undefined)
				this.#compose(this.#opened, this.#opener)
			return
		}
	}

	#compose(key: GridKey | undefined, opener: HTMLElement): void {
		if (this.#dialog.phase !== 'hidden') return
		const row = key === undefined ? undefined : this.#table.rows.row(key)
		if (key !== undefined && row === undefined) return
		this.#release()
		this.#editKey = key
		this.#opener = opener
		this.#restore = undefined
		const heading = this.#host.querySelector('[data-accounts-heading]')
		if (heading !== null) heading.textContent = row === undefined ? 'New account' : 'Edit account'
		const failure = this.#form.querySelector<HTMLElement>('[data-accounts-failure]')
		if (failure !== null) {
			failure.hidden = true
			failure.textContent = ''
		}
		const values: Record<string, GridCell> = {}
		for (const name of ['name', 'region', 'stage', 'owner', 'value', 'notes']) {
			const value = row?.[name]
			if (value !== undefined) values[name] = value
		}
		const document = new Form(this.#schema(), {
			values,
			messages: {
				required: 'Enter a name for the account.',
				maximum: 'Use {limit} characters or fewer.',
				minimum: 'Enter 0 or more dollars.',
				integer: 'Enter a whole number of dollars.',
			},
		})
		const feedback = new Map<string, HTMLElement>()
		for (const destination of this.#form.querySelectorAll<HTMLElement>(
			'[data-accounts-feedback]',
		)) {
			const name = destination.getAttribute('data-accounts-feedback')
			if (name !== null) feedback.set(name, destination)
		}
		const summary = this.#form.querySelector<HTMLElement>('[data-accounts-summary]')
		this.#document = document
		try {
			this.#adapter = createVeneerForm(this.#form, document, {
				binding: {
					defer: true,
					feedback,
					...(summary === null ? {} : { summary }),
					on: { submit: (receipt) => this.#save(receipt) },
				},
			})
		} catch (error) {
			document.destroy()
			this.#document = undefined
			throw error
		}
		this.#dialog.show(opener)
	}

	#schema(): FormSchema {
		return {
			label: 'Account',
			fields: [
				{
					control: 'text',
					name: 'name',
					label: 'Name',
					rule: {
						required: true,
						maximum: 80,
					},
				},
				{
					control: 'select',
					name: 'region',
					label: 'Region',
					default: this.#regions[0] ?? '',
					choices: this.#regions.map((value) => ({ value, label: value })),
				},
				{
					control: 'select',
					name: 'stage',
					label: 'Stage',
					default: this.#stages[0] ?? '',
					choices: this.#stages.map((value) => ({ value, label: value })),
				},
				{
					control: 'select',
					name: 'owner',
					label: 'Owner',
					default: ACCOUNT_OWNERS[0] ?? '',
					choices: ACCOUNT_OWNERS.map((value) => ({ value, label: value })),
				},
				{
					control: 'number',
					name: 'value',
					label: 'Annual value',
					rule: {
						minimum: 0,
						integer: true,
						// Form messages are keyed by rule, so value presence keeps its own sentence.
						custom: (value) =>
							typeof value === 'number' ? true : 'Enter a whole number of dollars, 0 or more.',
					},
				},
				{ control: 'editor', name: 'notes', label: 'Notes', rule: { maximum: 500 } },
			],
		}
	}

	// Writes an accepted editor receipt into the Table document; a refusal keeps the editor open.
	#save(receipt: FormSubmission): void {
		const document = this.#document
		if (document === undefined || document.pending !== receipt || receipt.signal.aborted) return
		const values = receipt.values
		const name = String(values.name ?? '').trim()
		const key = this.#editKey ?? `AC-${this.#sequence + 1}`
		const previous = this.#editKey === undefined ? undefined : this.#table.rows.row(this.#editKey)
		if (
			this.#table.rows
				.rows()
				.some(
					(row) =>
						row.id !== key &&
						String(row.name ?? '').toLocaleLowerCase() === name.toLocaleLowerCase(),
				)
		) {
			document.invalidate(
				'name',
				`Another account is already named ${name}. Choose a different name.`,
				receipt,
			)
			document.abort(receipt)
			this.#form.querySelector<HTMLInputElement>('input[name="name"]')?.focus()
			return
		}
		const row: Record<string, GridCell> = {
			id: key,
			name,
			region: String(values.region ?? ''),
			stage: String(values.stage ?? ''),
			owner: String(values.owner ?? ''),
			value: typeof values.value === 'number' ? values.value : 0,
			notes: String(values.notes ?? '').trim(),
		}
		if (typeof previous?.contacted === 'string') row.contacted = previous.contacted
		try {
			if (previous === undefined) this.#table.rows.add(row)
			else this.#table.rows.replace(row)
		} catch (error) {
			if (!isGridError(error)) throw error
			document.abort(receipt)
			const failure = this.#form.querySelector<HTMLElement>('[data-accounts-failure]')
			if (failure !== null) {
				failure.textContent =
					'The account table refused these values, so nothing was saved. Your changes are still here; check them and save again.'
				failure.hidden = false
				failure.focus()
			}
			return
		}
		if (previous === undefined) this.#sequence += 1
		if (!document.accept(receipt)) return
		this.#activity.set(key, [
			{
				id: `${key}-${Date.now()}`,
				minutes: (this.#mounted - Date.now()) / 60_000,
				text:
					previous === undefined ? 'Created in this page session.' : 'Edited in this page session.',
			},
			...(this.#activity.get(key) ?? []),
		])
		if (previous === undefined) this.#contacts.set(key, [])
		this.#locate(key, previous === undefined)
		this.#notify(`${name} saved.`, false)
		this.#dialog.hide()
	}

	// Chooses where focus lands after the editor closes and reports a row the filters or sort moved.
	#locate(key: GridKey, created: boolean): void {
		const table = this.#table
		const filters = table.filter.filters()
		const matched = filterGridRows(table.schema, table.rows.rows(), filters, this.#matchers)
		const index = sortGridRows(table.schema, matched, table.sort.orders()).findIndex(
			(row) => row.id === key,
		)
		const clear = this.#host.querySelector<HTMLButtonElement>('[data-accounts-clear]')
		if (index < 0) {
			this.#restore = clear?.checkVisibility()
				? clear
				: (this.#host.querySelector<HTMLElement>('[data-accounts-filters-trigger]') ?? this.#region)
			this.#announce(
				`Account ${created ? 'created' : 'saved'}, hidden by these filters.`,
				'warning',
			)
			return
		}
		const limit = table.pagination.limit
		const page = limit === undefined ? 1 : Math.floor(index / limit) + 1
		const moved = page !== table.pagination.page
		if (moved) table.pagination.move(page)
		this.#announce(
			`Account ${created ? 'created' : 'saved'}.${moved ? ` It is on page ${page}.` : ''}`,
			'success',
		)
		// The binding renders on a later task; render now so the row's controls exist to focus. The
		// row's selection box takes focus because it sits at the table start: where the table scrolls
		// sideways, focusing Open would carry the saved name out of view.
		this.#binding.binding.refresh()
		this.#restore =
			this.#host
				.querySelector(`[data-accounts-open="${CSS.escape(key)}"]`)
				?.closest('tr')
				?.querySelector<HTMLElement>('input') ?? undefined
	}

	// A clean or confirmed Cancel drops the draft before the editor hides, so the hide guard lets it
	// close.
	#discard(): void {
		if (this.#dialog.phase !== 'shown') return
		this.#release()
		this.#dialog.hide()
	}

	// A draft that differs from what the editor opened with turns Close, Escape, and the backdrop into
	// an arming press of Cancel, so every exit that would lose it passes through Cancel's second press.
	#guard(event: Event): void {
		if (this.#document?.dirty !== true) return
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
			armed ? 'Press Cancel again to drop your changes.' : 'Changes last for this page session.',
			armed ? 'warning' : 'secondary',
		)
	}

	// Aborts an unsaved receipt, releases the editor document, and restores focus.
	#dismiss(): void {
		this.#release()
		if (this.#restore !== undefined)
			returnFocus(this.#dialog.element, this.#restore, { fallback: [this.#region] })
		this.#restore = undefined
	}

	#release(): void {
		const document = this.#document
		if (document?.pending !== undefined) document.abort(document.pending)
		this.#adapter?.destroy()
		document?.destroy()
		this.#adapter = undefined
		this.#document = undefined
	}

	#announce(message: string, tone: SpecimenTone = 'secondary'): void {
		writeState(this.#strip, message, tone)
	}
}

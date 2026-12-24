import type { GridCell, GridFilter, GridInterface, GridRow } from '@orkestrel/table'
import type {
	VeneerConfirmInterface,
	BootstrapOffcanvasInterface,
	VeneerResizerInterface,
	BootstrapTabInterface,
	VeneerTimeInterface,
	VeneerToasterInterface,
	VeneerTableInterface,
} from '@src/browser'
import type { DispatchException, DispatchMetrics } from './types.js'
import { createGrid } from '@orkestrel/table'
import { readTableSchema } from '@orkestrel/table/browser'
import {
	BOOTSTRAP_OFFCANVAS_EVENTS,
	VeneerRegistry,
	BOOTSTRAP_TAB_EVENTS,
	createVeneerConfirm,
	createBootstrapOffcanvas,
	createVeneerResizer,
	createBootstrapTab,
	createBootstrapTabPlugin,
	createVeneerTime,
	createVeneerToaster,
	createVeneerTable,
} from '@src/browser'
import {
	DISPATCH_ACTIVITY,
	DISPATCH_EXCEPTIONS,
	DISPATCH_METRICS,
	DISPATCH_ROUTES,
	DISPATCH_SHIPMENTS,
} from './constants.js'
import { createIcon } from './factories.js'
import { describeDate } from './helpers.js'

/**
 * Runs the operations page: period metrics, the shipments Table with saved views and delivery
 * Undo, resolvable exceptions, and the responsive Views drawer.
 *
 * @remarks
 * The controller is constructed before the shell's root Veneer scope boots, so the activity times
 * it stamps reach the scope's relative-time plugin. It owns the shipments Table document, its
 * Bootstrap binding, its column resizer, the delivery toast, the drawer, any tab it had to create,
 * the confirmation of each exception's Resolve, and the time controllers of the entries it adds
 * after boot. Shipment changes use the polite Dispatch status; period changes use the Dispatch
 * figures output beside Period. Resolve cannot be undone, so it confirms with a second press, and
 * the status names the exception while it is armed.
 *
 * @example
 * ```ts
 * const dispatch = new Dispatch(document, stage)
 * dispatch.reveal()
 * dispatch.destroy()
 * ```
 */
export class Dispatch {
	readonly #owner: Document
	readonly #stage: HTMLElement
	readonly #panes: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #document: GridInterface
	readonly #binding: VeneerTableInterface
	readonly #resizer: VeneerResizerInterface
	readonly #drawer: BootstrapOffcanvasInterface | undefined
	readonly #toaster: VeneerToasterInterface | undefined
	readonly #tabs = new Set<BootstrapTabInterface>()
	readonly #times = new Set<VeneerTimeInterface>()
	readonly #confirms = new Map<HTMLButtonElement, VeneerConfirmInterface>()
	readonly #numbers = new Intl.NumberFormat('en')
	// The sample's dispatch day is its latest ship date, so "Due today" stays stable on any clock.
	readonly #day: string
	#view = 'all'
	#undo: readonly GridRow[] | undefined
	#origin: HTMLElement | undefined
	#receipt: HTMLElement | undefined
	// The status sentence an armed Resolve replaced, which returns when it disarms.
	#rest = ''

	/**
	 * Mounts the Dispatch behavior on the page stage before shared engine discovery.
	 * @param document - The owning document.
	 * @param stage - The mounted page stage holding the Dispatch fragment.
	 * @throws An `Error` when the fragment lacks its shipments table or its panes.
	 */
	constructor(document: Document, stage: HTMLElement) {
		this.#owner = document
		this.#stage = stage
		const signal = this.#lifetime.signal
		const table = stage.querySelector<HTMLTableElement>('table[data-dispatch-table]')
		const panes = stage.querySelector<HTMLElement>('[data-dispatch-panes]')
		if (table === null || panes === null) throw new Error('Dispatch fragment is incomplete')
		this.#panes = panes
		const media = (document.defaultView ?? window).matchMedia('(min-width: 992px)')
		table.classList.toggle('text-nowrap', !media.matches)
		media.addEventListener('change', () => table.classList.toggle('text-nowrap', !media.matches), {
			signal,
		})
		this.#day = DISPATCH_SHIPMENTS.reduce(
			(day, shipment) => (shipment.ship > day ? shipment.ship : day),
			'',
		)
		this.#document = createGrid(readTableSchema(table), {
			rows: DISPATCH_SHIPMENTS.map((shipment) => ({ ...shipment })),
			limit: 5,
			matchers: { id: (cell, filter) => this.#match(cell, filter) },
			on: {
				write: () => this.#refresh(),
				select: () => this.#refresh(),
				filter: () => this.#refresh(),
				paginate: () => this.#refresh(),
				sort: (orders) => {
					this.#refresh()
					const order = orders[0]
					const label = this.#document.schema.columns.find(
						(column) => column.key === order?.column,
					)?.label
					this.#announce(
						order === undefined
							? 'Sample order restored.'
							: `Sorted by ${label ?? order.column}, ${order.direction}.`,
					)
				},
			},
		})
		this.#binding = createVeneerTable(table, this.#document, {
			binding: {
				row: (element, row) => this.#draw(element, row),
				scope: stage,
				describe: {
					sort: ({ column, direction, priority, count }) =>
						`Sorted by ${this.#document.schema.columns.find((entry) => entry.key === column)?.label ?? column}, ${direction}. Sort priority ${priority} of ${count}.`,
					range: ({ first, last, count, page, pages }) =>
						count === 0
							? 'No matching shipments'
							: `${first}–${last} of ${count} shipments · Page ${page} of ${pages}`,
				},
			},
		})
		this.#resizer = createVeneerResizer(table)
		const sidebar = stage.querySelector<HTMLElement>('[data-dispatch-sidebar]')
		this.#drawer = sidebar === null ? undefined : createBootstrapOffcanvas(sidebar)
		const notifications = stage.querySelector<HTMLElement>('[data-dispatch-notifications]')
		this.#toaster =
			notifications === null
				? undefined
				: createVeneerToaster(notifications, {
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
		const now = Date.now()
		const activity = stage.querySelector('[data-dispatch-activity]')
		for (const entry of DISPATCH_ACTIVITY)
			activity?.append(
				this.#entry(entry.text, new Date(now - entry.minutes * 60_000).toISOString()),
			)
		this.#chart()
		for (const exception of DISPATCH_EXCEPTIONS) this.#raise(exception)
		this.#measure()
		stage.addEventListener('click', (event) => this.#act(event), { signal })
		stage.addEventListener(
			'input',
			(event) => {
				if (
					event.target instanceof HTMLInputElement &&
					event.target.hasAttribute('data-dispatch-search') &&
					(!(event instanceof InputEvent) || !event.isComposing)
				)
					this.#filter()
			},
			{ signal },
		)
		stage.addEventListener(
			'compositionend',
			(event) => {
				if (event.target instanceof Element && event.target.hasAttribute('data-dispatch-search'))
					this.#filter()
			},
			{ signal },
		)
		stage.addEventListener(
			'change',
			(event) => {
				if (!(event.target instanceof HTMLSelectElement)) return
				if (event.target.hasAttribute('data-dispatch-period')) this.#measure()
				if (event.target.hasAttribute('data-dispatch-status')) {
					if (this.#view !== 'due')
						this.#view = event.target.value === 'Delayed' ? 'delayed' : 'all'
					this.#filter()
				}
			},
			{ signal },
		)
		stage.addEventListener(
			BOOTSTRAP_TAB_EVENTS.show,
			(event) => {
				// The incoming pane opens at its top; the show event runs before the panes swap, and the
				// scroller would keep the outgoing pane's offset.
				if (
					!event.defaultPrevented &&
					event.target instanceof Element &&
					event.target.closest('[data-dispatch-tab]') !== null
				)
					this.#panes.scrollTop = 0
			},
			{ signal },
		)
		this.#refresh()
	}

	/**
	 * Refreshes the selection, pager, and saved-view readouts when the page becomes visible.
	 *
	 * @remarks
	 * No Dispatch engine measures geometry, so arrival only re-reads the Table state that the
	 * readouts mirror.
	 */
	reveal(): void {
		if (!this.#lifetime.signal.aborted) this.#refresh()
	}

	/** Releases listeners, added time controllers, Resolve confirmations, created tabs, the toast, the drawer, the column resizer, the Table binding, and the Table document. */
	destroy(): void {
		this.#lifetime.abort()
		for (const time of this.#times) time.destroy()
		this.#times.clear()
		for (const confirm of this.#confirms.values()) confirm.destroy()
		this.#confirms.clear()
		for (const tab of this.#tabs) tab.destroy()
		this.#tabs.clear()
		this.#toaster?.destroy()
		this.#drawer?.destroy()
		this.#resizer.destroy()
		this.#binding.destroy()
		this.#document.destroy()
		this.#undo = undefined
		this.#origin = undefined
	}

	#act(event: Event): void {
		if (!(event.target instanceof Element)) return
		if (event.target.closest('[data-dispatch-tab]') !== null) {
			this.#collapse()
			return
		}
		const button = event.target.closest('button')
		if (button === null || button.disabled || !this.#stage.contains(button)) return
		const table = this.#document
		if (button.hasAttribute('data-dispatch-view'))
			this.#choose(button.dataset.dispatchView ?? 'all')
		else if (button.hasAttribute('data-dispatch-clear')) this.#clear()
		else if (button.hasAttribute('data-dispatch-deliver'))
			this.#deliver(Array.from(table.selection.keys), button)
		else if (button.hasAttribute('data-dispatch-deliver-row'))
			this.#deliver(
				[button.value],
				button.closest('.dropdown')?.querySelector<HTMLElement>('[data-bs-toggle="dropdown"]') ??
					undefined,
			)
		else if (button.hasAttribute('data-dispatch-undo')) this.#restore()
		else if (button.hasAttribute('data-dispatch-resolve')) this.#resolve(button)
	}

	// Below lg the sidebar is a drawer; a choice inside it closes it and returns focus to Views.
	#collapse(): void {
		const drawer = this.#drawer
		if (drawer === undefined || !drawer.visible) return
		drawer.element.addEventListener(
			BOOTSTRAP_OFFCANVAS_EVENTS.close,
			() => this.#stage.querySelector<HTMLElement>('[data-dispatch-menu]')?.focus(),
			{ once: true, signal: this.#lifetime.signal },
		)
		drawer.hide()
	}

	#choose(view: string): void {
		const search = this.#stage.querySelector<HTMLInputElement>('[data-dispatch-search]')
		const status = this.#stage.querySelector<HTMLSelectElement>('[data-dispatch-status]')
		if (search !== null) search.value = ''
		if (status !== null) status.value = view === 'delayed' ? 'Delayed' : ''
		this.#view = view === 'delayed' || view === 'due' ? view : 'all'
		this.#filter(false)
		const trigger = this.#stage.querySelector<HTMLElement>('#dispatch-shipments-tab')
		if (trigger !== null) {
			const existing = new VeneerRegistry(this.#owner).component(
				createBootstrapTabPlugin(),
				trigger,
			)
			const tab = existing ?? createBootstrapTab(trigger)
			if (existing === undefined) this.#tabs.add(tab)
			tab.show()
		}
		// A saved view can keep Shipments active, which fires no tab event.
		this.#panes.scrollTop = 0
		this.#collapse()
		const count = this.#document.count
		const shipments = `${count} ${count === 1 ? 'shipment' : 'shipments'}`
		this.#announce(
			this.#view === 'delayed'
				? `Delayed view: ${shipments}.`
				: this.#view === 'due'
					? `Due today: ${shipments} with an ETA on ${describeDate(this.#day)}, the sample's dispatch day.`
					: `All shipments: ${shipments}.`,
		)
	}

	#clear(): void {
		const search = this.#stage.querySelector<HTMLInputElement>('[data-dispatch-search]')
		const status = this.#stage.querySelector<HTMLSelectElement>('[data-dispatch-status]')
		if (search !== null) search.value = ''
		if (status !== null) status.value = ''
		this.#view = 'all'
		this.#filter(false)
		this.#announce(`Filters cleared. ${this.#document.count} shipments.`)
		search?.focus()
	}

	#filter(announce = true): void {
		const search = this.#stage.querySelector<HTMLInputElement>('[data-dispatch-search]')
		const status = this.#stage.querySelector<HTMLSelectElement>('[data-dispatch-status]')
		const text = search?.value.trim() ?? ''
		const filters: GridFilter[] = []
		if (text !== '') filters.push({ column: 'id', operator: 'contains', text })
		if (status !== null && status.value !== '')
			filters.push({ column: 'status', operator: 'equals', value: status.value })
		if (this.#view === 'due')
			filters.push({
				column: 'eta',
				operator: 'between',
				minimum: `${this.#day}T00:00:00Z`,
				maximum: `${this.#day}T23:59:59Z`,
			})
		this.#document.filter.remove()
		if (filters.length > 0) this.#document.filter.set(filters)
		this.#document.pagination.move(1)
		this.#refresh()
		if (!announce) return
		const count = this.#document.count
		this.#announce(
			count === 0
				? 'No shipments match these filters. Clear the filters to see every shipment.'
				: `${count} ${count === 1 ? 'shipment matches' : 'shipments match'}.`,
		)
	}

	// Search reads the tracking number and the destination of the row the key names, ignoring case.
	#match(cell: GridCell | undefined, filter: GridFilter): boolean {
		if (filter.operator !== 'contains' || typeof cell !== 'string') return false
		const query = filter.text.toLocaleLowerCase('en')
		const row = this.#document.rows.row(cell)
		return [cell, String(row?.destination ?? '')].some((value) =>
			value.toLocaleLowerCase('en').includes(query),
		)
	}

	#deliver(keys: readonly string[], origin: HTMLElement | undefined): void {
		const prior = keys
			.map((key) => this.#document.rows.row(key))
			.filter((row): row is GridRow => row !== undefined && row.status !== 'Delivered')
		if (prior.length === 0) {
			this.#announce(
				keys.length === 1
					? 'That shipment is already delivered.'
					: 'The selected shipments are already delivered.',
			)
			return
		}
		this.#undo = prior
		this.#origin = origin
		this.#document.rows.update(prior.map((row) => ({ id: row.id ?? '', status: 'Delivered' })))
		const message = `${prior.length} ${prior.length === 1 ? 'shipment' : 'shipments'} marked delivered.`
		this.#receipt?.remove()
		this.#receipt = this.#toaster?.push({ text: message })
		this.#announce(`${message} Undo is in the notification.`)
		this.#focus(origin)
	}

	#restore(): void {
		const prior = this.#undo
		if (prior === undefined) return
		this.#undo = undefined
		this.#document.rows.replace(prior)
		this.#announce(
			`Delivery undone. ${prior.length} ${prior.length === 1 ? 'shipment returns' : 'shipments return'} to the previous status.`,
		)
		this.#focus(this.#origin)
		this.#origin = undefined
		this.#receipt?.remove()
		this.#receipt = undefined
	}

	#focus(origin: HTMLElement | undefined): void {
		const target =
			origin !== undefined && origin.isConnected && !origin.matches(':disabled')
				? origin
				: this.#stage.querySelector<HTMLElement>('#dispatch-shipments [role="region"]')
		target?.focus()
	}

	#resolve(button: HTMLButtonElement): void {
		const item = button.closest('[data-dispatch-exception-item]')
		const exception = DISPATCH_EXCEPTIONS.find((entry) => entry.id === button.value)
		if (item === null || exception === undefined) return
		const next =
			item.nextElementSibling?.querySelector<HTMLElement>('[data-dispatch-resolve]') ??
			item.previousElementSibling?.querySelector<HTMLElement>('[data-dispatch-resolve]') ??
			this.#stage.querySelector<HTMLElement>('#dispatch-exceptions')
		// The gate listens on the window, so it goes with the button it guards.
		this.#confirms.get(button)?.destroy()
		this.#confirms.delete(button)
		item.remove()
		const entry = this.#entry(
			`Resolved: ${exception.title} for ${exception.shipment}.`,
			new Date().toISOString(),
		)
		this.#stage.querySelector('[data-dispatch-activity]')?.prepend(entry)
		const time = entry.querySelector('time')
		if (time !== null) this.#times.add(createVeneerTime(time))
		const remaining = this.#stage.querySelectorAll('[data-dispatch-exception-item]').length
		const empty = this.#stage.querySelector<HTMLElement>('[data-dispatch-resolved]')
		if (empty !== null) empty.hidden = remaining !== 0
		this.#announce(
			`${exception.title} resolved. ${remaining === 0 ? 'No' : remaining} open ${remaining === 1 ? 'exception' : 'exceptions'} left; Activity lists the change.`,
		)
		next?.focus()
	}

	#measure(): void {
		const select = this.#stage.querySelector<HTMLSelectElement>('[data-dispatch-period]')
		const period = select?.value ?? 'today'
		const metrics: DispatchMetrics =
			period === 'week'
				? DISPATCH_METRICS.week
				: period === 'month'
					? DISPATCH_METRICS.month
					: DISPATCH_METRICS.today
		const comparison =
			period === 'week' ? 'vs. last week' : period === 'month' ? 'vs. last month' : 'vs. yesterday'
		this.#write('shipments', this.#numbers.format(metrics.shipments), comparison, metrics)
		this.#write('punctuality', `${metrics.punctuality}%`, comparison, metrics)
		this.#write('exceptions', this.#numbers.format(metrics.exceptions), comparison, metrics)
		this.#write('parcels', this.#numbers.format(metrics.parcels), comparison, metrics)
		const note = this.#stage.querySelector('[data-dispatch-figures]')
		if (note !== null)
			note.textContent = `Showing ${period === 'week' ? "this week's" : period === 'month' ? "this month's" : "today's"} figures.`
	}

	#write(
		key: keyof DispatchMetrics['changes'],
		value: string,
		comparison: string,
		metrics: DispatchMetrics,
	): void {
		const figure = this.#stage.querySelector(`[data-dispatch-metric="${key}"]`)
		if (figure !== null) figure.textContent = value
		const change = this.#stage.querySelector(`[data-dispatch-change="${key}"]`)
		if (change === null) return
		const delta = metrics.changes[key]
		const size = Math.abs(delta)
		const unit =
			key === 'punctuality'
				? ` ${size === 1 ? 'point' : 'points'}`
				: key === 'exceptions'
					? ''
					: '%'
		// Fewer exceptions is the good direction; every other metric improves as it rises.
		const better = key === 'exceptions' ? delta < 0 : delta > 0
		const badge = this.#owner.createElement('span')
		badge.className = 'badge'
		badge.textContent = delta === 0 ? 'No change' : `${delta > 0 ? 'Up' : 'Down'} ${size}${unit}`
		this.#paint(badge, delta === 0 ? 'secondary' : better ? 'success' : 'danger')
		const context = this.#owner.createElement('span')
		context.className = 'text-body-secondary'
		context.textContent = comparison
		change.replaceChildren(badge, ' ', context)
	}

	#chart(): void {
		const body = this.#stage.querySelector('[data-dispatch-routes]')
		for (const route of DISPATCH_ROUTES) {
			const row = this.#clone('template[data-dispatch-route]')
			const title = row.querySelector('[data-dispatch-route-title]')
			if (title !== null) title.textContent = route.title
			const value = row.querySelector('[data-dispatch-route-value]')
			if (value !== null) value.textContent = `${route.punctuality}%`
			const progress = row.querySelector('progress')
			if (progress !== null) {
				progress.value = route.punctuality
				progress.setAttribute('aria-label', `${route.title} on time`)
			}
			const band = row.querySelector('[data-dispatch-route-band]')
			if (band !== null) {
				band.textContent =
					route.punctuality >= 95 ? 'On target' : route.punctuality >= 90 ? 'Watch' : 'Behind'
				this.#paint(
					band,
					route.punctuality >= 95 ? 'success' : route.punctuality >= 90 ? 'warning' : 'danger',
				)
			}
			body?.append(row)
		}
	}

	#raise(exception: DispatchException): void {
		const item = this.#clone('template[data-dispatch-exception]')
		item
			.querySelector('[data-workbench-icon]')
			?.replaceWith(createIcon(this.#owner, 'exclamation-triangle-fill'))
		const section = item.querySelector('[data-dispatch-exception-item]')
		section?.setAttribute('aria-labelledby', `dispatch-exception-${exception.id}`)
		const title = item.querySelector('[data-dispatch-exception-title]')
		if (title !== null) {
			title.id = `dispatch-exception-${exception.id}`
			title.textContent = exception.title
		}
		const text = item.querySelector('[data-dispatch-exception-text]')
		if (text !== null) text.textContent = `${exception.description} Shipment ${exception.shipment}.`
		const subject = item.querySelector('[data-dispatch-exception-subject]')
		if (subject !== null) subject.textContent = ` ${exception.title}`
		const resolve = item.querySelector('button[data-dispatch-resolve]')
		this.#stage.querySelector('[data-dispatch-exceptions]')?.append(item)
		if (!(resolve instanceof HTMLButtonElement)) return
		resolve.value = exception.id
		const warning = `Press Resolve again to resolve ${exception.title}. It cannot be reopened.`
		// An armed Resolve takes its word and hidden subject back from the gate's warning glyph, so its
		// width and its accessible name stay.
		const label = Array.from(resolve.childNodes)
		this.#confirms.set(
			resolve,
			createVeneerConfirm(resolve, {
				describe: () => 'Resolve',
				on: {
					arm: () => {
						resolve.replaceChildren(...label)
						resolve.classList.replace('btn-outline-secondary', 'btn-danger')
						this.#arm(warning)
					},
					disarm: () => {
						resolve.classList.replace('btn-danger', 'btn-outline-secondary')
						this.#disarm(warning)
					},
				},
			}),
		)
	}

	#arm(warning: string): void {
		this.#rest = this.#statusline()?.value ?? ''
		this.#announce(warning)
	}

	#disarm(warning: string): void {
		if (this.#statusline()?.value === warning) this.#announce(this.#rest)
	}

	#entry(text: string, instant: string): HTMLElement {
		const entry = this.#clone('template[data-dispatch-entry]')
		const item = entry.querySelector<HTMLElement>('li')
		if (item === null) throw new Error('Dispatch activity template is incomplete')
		const paragraph = item.querySelector('[data-dispatch-entry-text]')
		if (paragraph !== null) paragraph.textContent = text
		item.querySelector('time')?.setAttribute('datetime', instant)
		return item
	}

	#draw(element: HTMLTableRowElement, row: GridRow): void {
		if (element.cells.length === 0) element.append(this.#clone('template[data-dispatch-row]'))
		const id = String(row.id ?? '')
		const status = String(row.status ?? '')
		for (const cell of element.querySelectorAll<HTMLElement>('[data-dispatch-cell]')) {
			const column = cell.dataset.dispatchCell ?? ''
			const value = row[column]
			if (column === 'ship' || column === 'eta') {
				cell.setAttribute('datetime', String(value ?? ''))
				cell.textContent = describeDate(String(value ?? ''), column === 'eta')
			} else if (column === 'parcels')
				cell.textContent = typeof value === 'number' ? this.#numbers.format(value) : ''
			else cell.textContent = String(value ?? '')
		}
		const tracking = element.querySelector('[data-dispatch-cell="id"]')
		if (tracking !== null) tracking.id = `dispatch-tracking-${id}`
		const badge = element.querySelector('[data-dispatch-cell="status"]')
		if (badge !== null)
			this.#paint(
				badge,
				status === 'Delivered'
					? 'success'
					: status === 'Delayed'
						? 'danger'
						: status === 'At customs'
							? 'warning'
							: 'primary',
			)
		element.querySelector('[data-table-select]')?.setAttribute('aria-label', `Select ${id}`)
		const subject = element.querySelector('[data-dispatch-subject]')
		if (subject !== null) subject.textContent = ` for ${id}`
		const copied = element.querySelector('[data-dispatch-copy-subject]')
		if (copied !== null) copied.textContent = ` ${id}`
		const deliver = element.querySelector('button[data-dispatch-deliver-row]')
		if (deliver instanceof HTMLButtonElement) {
			deliver.value = id
			deliver.disabled = status === 'Delivered'
		}
		const copy = element.querySelector('button[data-dispatch-copy]')
		if (copy instanceof HTMLButtonElement) {
			copy.id = `dispatch-copy-${id}`
			copy.setAttribute('commandfor', `dispatch-tracking-${id}`)
			const output = copy.nextElementSibling
			if (output instanceof HTMLOutputElement) output.htmlFor.value = copy.id
		}
	}

	#refresh(): void {
		const table = this.#document
		const size = table.selection.keys.size
		const selected = this.#stage.querySelector('[data-dispatch-selected]')
		if (selected !== null) selected.textContent = `${size} selected across pages`
		const deliver = this.#stage.querySelector<HTMLButtonElement>('button[data-dispatch-deliver]')
		if (deliver !== null) deliver.disabled = size === 0
		const empty = this.#stage.querySelector<HTMLElement>('[data-dispatch-empty]')
		if (empty !== null) empty.hidden = table.count !== 0
		const checkbox = this.#stage.querySelector<HTMLInputElement>('[data-table-page]')
		if (checkbox !== null) checkbox.disabled = table.view.length === 0
		const views = [...this.#stage.querySelectorAll<HTMLElement>('[data-dispatch-view]')]
		for (const button of views) {
			const current = button.dataset.dispatchView === this.#view
			button.classList.toggle('active', current)
			if (current) button.setAttribute('aria-current', 'true')
			else button.removeAttribute('aria-current')
		}
		const name =
			views.findLast((button) => button.dataset.dispatchView === this.#view)?.textContent.trim() ??
			'All'
		const label = this.#stage.querySelector('[data-dispatch-viewname]')
		if (label !== null) label.textContent = `Saved view: ${name}`
	}

	#paint(element: Element, tone: string): void {
		const classes = element.classList
		classes.toggle('bg-primary-subtle', tone === 'primary')
		classes.toggle('text-primary-emphasis', tone === 'primary')
		classes.toggle('bg-secondary-subtle', tone === 'secondary')
		classes.toggle('text-secondary-emphasis', tone === 'secondary')
		classes.toggle('bg-success-subtle', tone === 'success')
		classes.toggle('text-success-emphasis', tone === 'success')
		classes.toggle('bg-warning-subtle', tone === 'warning')
		classes.toggle('text-warning-emphasis', tone === 'warning')
		classes.toggle('bg-danger-subtle', tone === 'danger')
		classes.toggle('text-danger-emphasis', tone === 'danger')
	}

	#clone(selector: string): DocumentFragment {
		const template = this.#stage.querySelector<HTMLTemplateElement>(selector)
		if (template === null) throw new Error(`Dispatch fragment lacks ${selector}`)
		return this.#owner.importNode(template.content, true)
	}

	#statusline(): HTMLOutputElement | null {
		return this.#stage.querySelector<HTMLOutputElement>('output[aria-label="Dispatch status"]')
	}

	#announce(message: string): void {
		const output = this.#statusline()
		if (output !== null) output.value = message
	}
}

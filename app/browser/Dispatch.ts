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
import type { DispatchEvent, DispatchException, DispatchMetrics, SpecimenTone } from './types.js'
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
import { describeDate, writeState } from './helpers.js'

/**
 * Runs the operations page: period metrics, the shipments Table with saved views and delivery
 * Undo, resolvable exceptions, and the responsive Views drawer.
 *
 * @remarks
 * The controller is constructed before the shell's root Veneer scope boots, so the activity times
 * it stamps reach the scope's relative-time plugin. It owns the shipments Table document, its
 * Bootstrap binding, its column resizer, the delivery toast, the drawer, any tab it had to create,
 * the confirmation of each exception's Resolve, and the time controllers of the entries it adds
 * after boot. Every result goes to the one state strip under the bar. Resolve cannot be undone, so it
 * confirms with a second press, and the strip names the exception while it is armed.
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
	readonly #strip: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #document: GridInterface
	readonly #binding: VeneerTableInterface
	readonly #resizer: VeneerResizerInterface
	readonly #drawer: BootstrapOffcanvasInterface | undefined
	readonly #toaster: VeneerToasterInterface | undefined
	readonly #tabs = new Set<BootstrapTabInterface>()
	readonly #times = new Map<HTMLElement, VeneerTimeInterface>()
	readonly #confirms = new Map<HTMLButtonElement, VeneerConfirmInterface>()
	readonly #needConfirms = new Map<HTMLButtonElement, VeneerConfirmInterface>()
	readonly #open = new Set<string>()
	readonly #events: Readonly<Record<DispatchEvent, Readonly<{ tone: string; word: string }>>> =
		Object.freeze({
			arrived: Object.freeze({ tone: 'success', word: 'Arrived' }),
			received: Object.freeze({ tone: 'info', word: 'Received' }),
			departed: Object.freeze({ tone: 'primary', word: 'Departed' }),
			delayed: Object.freeze({ tone: 'warning', word: 'Delayed' }),
			resolved: Object.freeze({ tone: 'success', word: 'Resolved' }),
			delivered: Object.freeze({ tone: 'success', word: 'Delivered' }),
		})
	readonly #numbers = new Intl.NumberFormat('en')
	// The sample's dispatch day is its latest ship date, so "Due today" stays stable on any clock.
	readonly #day: string
	#view = 'all'
	#undo: readonly GridRow[] | undefined
	#origin: HTMLElement | undefined
	#fromNeeds = false
	#receipt: HTMLElement | undefined
	// The last state an armed Resolve covers, which returns when it disarms.
	#rest: readonly [text: string, tone: SpecimenTone] = ['', 'secondary']

	/**
	 * Mounts the Dispatch behavior on the page stage before shared engine discovery.
	 * @param document - The owning document.
	 * @param stage - The mounted page stage holding the Dispatch fragment.
	 * @throws An `Error` when the fragment lacks its shipments table, its panes, or its state strip.
	 */
	constructor(document: Document, stage: HTMLElement) {
		this.#owner = document
		this.#stage = stage
		const signal = this.#lifetime.signal
		const table = stage.querySelector<HTMLTableElement>('table[data-dispatch-table]')
		const panes = stage.querySelector<HTMLElement>('[data-dispatch-panes]')
		const strip = stage.querySelector<HTMLElement>('[data-dispatch-strip]')
		if (table === null || panes === null || strip === null)
			throw new Error('Dispatch fragment is incomplete')
		this.#panes = panes
		this.#strip = strip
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
				filter: () => {
					this.#refresh()
					this.#rewind()
				},
				paginate: () => {
					this.#refresh()
					this.#rewind()
				},
				sort: (orders) => {
					this.#refresh()
					this.#rewind()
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
					range: ({ first, last, count }) =>
						count === 0 ? 'No matching shipments' : `${first}–${last} of ${count} shipments`,
				},
				// The page items follow the buttons the binding drew last.
				on: { render: () => this.#pager() },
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
								this.#fromNeeds = false
							},
						},
					})
		const now = Date.now()
		const activity = stage.querySelector('[data-dispatch-activity]')
		for (const entry of DISPATCH_ACTIVITY.slice(0, 5))
			activity?.append(
				this.#entry(
					entry.event ?? 'received',
					entry.text,
					new Date(now - entry.minutes * 60_000).toISOString(),
				),
			)
		this.#chart()
		for (const exception of DISPATCH_EXCEPTIONS) {
			this.#open.add(exception.id)
			this.#raise(exception)
		}
		this.#needs()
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
				if (event.target.hasAttribute('data-dispatch-period')) this.#measure(true)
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
		this.#announce(`${this.#left()} to resolve.`, 'warning')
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
		for (const time of this.#times.values()) time.destroy()
		this.#times.clear()
		for (const confirm of this.#confirms.values()) confirm.destroy()
		this.#confirms.clear()
		for (const confirm of this.#needConfirms.values()) confirm.destroy()
		this.#needConfirms.clear()
		for (const tab of this.#tabs) tab.dispose()
		this.#tabs.clear()
		this.#toaster?.destroy()
		this.#drawer?.dispose()
		this.#resizer.destroy()
		this.#binding.destroy()
		this.#document.destroy()
		this.#undo = undefined
		this.#origin = undefined
		this.#fromNeeds = false
	}

	#act(event: Event): void {
		if (!(event.target instanceof Element)) return
		if (event.target.closest('[data-dispatch-all-exceptions]') !== null) {
			event.preventDefault()
			this.#showExceptions()
			return
		}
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
		else if (
			button.hasAttribute('data-dispatch-deliver-row') ||
			button.hasAttribute('data-dispatch-need-deliver')
		)
			this.#deliver([button.value], button)
		else if (button.hasAttribute('data-dispatch-undo')) this.#restore()
		else if (
			button.hasAttribute('data-dispatch-resolve') ||
			button.hasAttribute('data-dispatch-need-resolve')
		)
			this.#resolve(button)
	}

	#showExceptions(): void {
		const trigger = this.#stage.querySelector<HTMLElement>('#dispatch-exceptions-tab')
		if (trigger !== null) {
			const incumbent = new VeneerRegistry(this.#owner).component(
				createBootstrapTabPlugin(),
				trigger,
			)
			const tab = incumbent ?? createBootstrapTab(trigger)
			if (incumbent === undefined) this.#tabs.add(tab)
			tab.show()
		}
		this.#panes.scrollTop = 0
		this.#stage.querySelector<HTMLElement>('#dispatch-exceptions')?.focus()
	}

	// Below lg the sidebar is a drawer; a choice inside it closes it and returns focus to Views.
	#collapse(): void {
		const drawer = this.#drawer
		if (drawer === undefined || !drawer.isShown()) return
		drawer.element.addEventListener(
			BOOTSTRAP_OFFCANVAS_EVENTS.hidden,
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
			const incumbent = new VeneerRegistry(this.#owner).component(
				createBootstrapTabPlugin(),
				trigger,
			)
			const tab = incumbent ?? createBootstrapTab(trigger)
			if (incumbent === undefined) this.#tabs.add(tab)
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
					? `Due today: ${shipments}, ETA ${describeDate(this.#day)}.`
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
				? 'No shipments match these filters.'
				: `${count} ${count === 1 ? 'shipment matches' : 'shipments match'}.`,
			count === 0 ? 'warning' : 'secondary',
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
					: 'Those shipments are already delivered.',
			)
			return
		}
		this.#undo = prior
		this.#origin = origin
		this.#fromNeeds = origin?.hasAttribute('data-dispatch-need-deliver') === true
		this.#document.rows.update(prior.map((row) => ({ id: row.id ?? '', status: 'Delivered' })))
		const [first] = prior
		this.#prepend(
			'delivered',
			prior.length === 1 && first !== undefined
				? `${String(first.id ?? '')} delivered to ${String(first.destination ?? '')}.`
				: `${prior.length} shipments marked delivered.`,
		)
		this.#needs()
		const message = `${prior.length} ${prior.length === 1 ? 'shipment' : 'shipments'} marked delivered.`
		this.#receipt?.remove()
		this.#receipt = this.#toaster?.push({ text: message })
		this.#announce(message, 'success')
		this.#focus(origin, this.#fromNeeds)
	}

	#restore(): void {
		const prior = this.#undo
		if (prior === undefined) return
		this.#undo = undefined
		this.#document.rows.replace(prior)
		this.#needs()
		this.#announce(
			`Delivery undone for ${prior.length} ${prior.length === 1 ? 'shipment' : 'shipments'}.`,
		)
		this.#focus(this.#origin, this.#fromNeeds)
		this.#origin = undefined
		this.#fromNeeds = false
		this.#receipt?.remove()
		this.#receipt = undefined
	}

	#focus(origin: HTMLElement | undefined, fromNeeds = false): void {
		if (fromNeeds) {
			const target =
				this.#stage.querySelector<HTMLElement>('[data-dispatch-needs] button') ??
				this.#stage.querySelector<HTMLElement>('[data-dispatch-all-exceptions]') ??
				this.#stage.querySelector<HTMLElement>('#dispatch-overview')
			target?.focus()
			return
		}
		const target =
			origin !== undefined && origin.isConnected && !origin.matches(':disabled')
				? origin
				: this.#stage.querySelector<HTMLElement>('#dispatch-shipments [role="region"]')
		target?.focus()
	}

	#resolve(button: HTMLButtonElement): void {
		const fromNeeds = button.hasAttribute('data-dispatch-need-resolve')
		const exception = DISPATCH_EXCEPTIONS.find((entry) => entry.id === button.value)
		if (exception === undefined || !this.#open.has(exception.id)) return
		const tabButton = [
			...this.#stage.querySelectorAll<HTMLButtonElement>('[data-dispatch-resolve]'),
		].find((candidate) => candidate.value === exception.id)
		const item = tabButton?.closest('[data-dispatch-exception-item]') ?? null
		const next = fromNeeds
			? undefined
			: (item?.nextElementSibling?.querySelector<HTMLElement>('[data-dispatch-resolve]') ??
				item?.previousElementSibling?.querySelector<HTMLElement>('[data-dispatch-resolve]') ??
				this.#stage.querySelector<HTMLElement>('#dispatch-exceptions'))
		// The gate listens on the window, so it goes with the button it guards.
		if (tabButton !== undefined) {
			this.#confirms.get(tabButton)?.destroy()
			this.#confirms.delete(tabButton)
		}
		item?.remove()
		this.#open.delete(exception.id)
		this.#prepend('resolved', `${exception.title} for ${exception.shipment}.`)
		const empty = this.#stage.querySelector<HTMLElement>('[data-dispatch-resolved]')
		if (empty !== null) empty.hidden = this.#open.size !== 0
		this.#needs()
		const left = this.#open.size
		this.#announce(`${exception.title} resolved. ${left === 0 ? 'None' : left} left.`, 'success')
		if (fromNeeds) this.#focus(undefined, true)
		else next?.focus()
	}

	// Counts the exceptions that still wait, in the words the state strip uses.
	#left(): string {
		const count = this.#open.size
		return `${count === 0 ? 'No' : count} open ${count === 1 ? 'exception' : 'exceptions'}`
	}

	#measure(announce = false): void {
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
		this.#write('shipments', this.#numbers.format(metrics.shipments), metrics)
		this.#write('punctuality', `${metrics.punctuality}%`, metrics)
		this.#write('exceptions', this.#numbers.format(metrics.exceptions), metrics)
		this.#write('parcels', this.#numbers.format(metrics.parcels), metrics)
		const note = this.#stage.querySelector('[data-dispatch-comparison]')
		if (note !== null) note.textContent = comparison
		if (announce)
			this.#announce(
				`Showing ${period === 'week' ? "this week's" : period === 'month' ? "this month's" : "today's"} figures.`,
			)
	}

	#write(key: keyof DispatchMetrics['changes'], value: string, metrics: DispatchMetrics): void {
		const figure = this.#stage.querySelector(`[data-dispatch-metric="${key}"]`)
		if (figure !== null) figure.textContent = value
		const badge = this.#stage.querySelector(`[data-dispatch-change="${key}"]`)
		if (badge === null) return
		const delta = metrics.changes[key]
		const size = Math.abs(delta)
		const unit =
			key === 'punctuality' ? ` ${size === 1 ? 'pt' : 'pts'}` : key === 'exceptions' ? '' : '%'
		// Fewer exceptions is the good direction; every other metric improves as it rises.
		const better = key === 'exceptions' ? delta < 0 : delta > 0
		// The word and the arrow carry the direction, and the color carries the judgment.
		badge.replaceChildren(
			createIcon(
				this.#owner,
				delta === 0 ? 'dash' : delta > 0 ? 'arrow-up-right' : 'arrow-down-right',
			),
			delta === 0 ? 'No change' : `${delta > 0 ? 'Up' : 'Down'} ${size}${unit}`,
		)
		this.#paint(badge, delta === 0 ? 'secondary' : better ? 'success' : 'danger')
		badge.classList.add('d-inline-flex', 'align-items-center', 'gap-1')
	}

	#chart(): void {
		const body = this.#stage.querySelector('[data-dispatch-routes]')
		for (const route of DISPATCH_ROUTES) {
			const row = this.#clone('template[data-dispatch-route]')
			const title = row.querySelector('[data-dispatch-route-title]')
			if (title !== null) title.textContent = route.title
			const value = row.querySelector('[data-dispatch-route-value]')
			if (value !== null) value.textContent = `${route.punctuality}%`
			row.querySelector('.chart-bar')?.setAttribute('data-vn-share', String(route.punctuality))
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
		const title = item.querySelector('[data-dispatch-exception-title]')
		if (title !== null) title.textContent = exception.title
		const text = item.querySelector('[data-dispatch-exception-text]')
		if (text !== null) text.textContent = exception.description
		const shipment = item.querySelector('[data-dispatch-exception-shipment]')
		if (shipment !== null) shipment.textContent = `Shipment ${exception.shipment}.`
		const subject = item.querySelector('[data-dispatch-exception-subject]')
		if (subject !== null) subject.textContent = ` ${exception.title}`
		const resolve = item.querySelector('button[data-dispatch-resolve]')
		this.#stage.querySelector('[data-dispatch-exceptions]')?.append(item)
		if (!(resolve instanceof HTMLButtonElement)) return
		resolve.value = exception.id
		this.#confirms.set(
			resolve,
			createVeneerConfirm(resolve, {
				kept: true,
				on: {
					arm: () => {
						resolve.classList.replace('btn-body', 'btn-danger')
						writeState(this.#strip, 'Press Resolve again. It cannot be reopened.', 'warning')
					},
					disarm: () => {
						resolve.classList.replace('btn-danger', 'btn-body')
						this.#disarm()
					},
				},
			}),
		)
	}

	// Arming a second Resolve disarms the first, so the strip keeps the warning while one stays armed.
	#disarm(): void {
		if (
			this.#stage.querySelector(
				'[data-dispatch-resolve].btn-danger, [data-dispatch-need-resolve].btn-danger',
			) === null
		)
			writeState(this.#strip, ...this.#rest)
	}

	#needs(): void {
		const list = this.#stage.querySelector<HTMLElement>('[data-dispatch-needs]')
		if (list === null) return
		for (const confirm of this.#needConfirms.values()) confirm.destroy()
		this.#needConfirms.clear()
		const exceptions = DISPATCH_EXCEPTIONS.filter((entry) => this.#open.has(entry.id)).map(
			(entry) => ({
				kind: 'resolve' as const,
				value: entry.id,
				shipment: entry.shipment,
				title: entry.title,
				meta: `Exception · ${entry.shipment}`,
				label: 'Resolve',
			}),
		)
		const due = this.#document.rows
			.rows()
			.filter(
				(row) =>
					row.status !== 'Delivered' &&
					typeof row.eta === 'string' &&
					row.eta.startsWith(this.#day),
			)
			.map((row) => ({
				kind: 'deliver' as const,
				value: String(row.id ?? ''),
				shipment: String(row.id ?? ''),
				title: `${String(row.id ?? '')} to ${String(row.destination ?? '')}`,
				meta: `Due today · ${String(row.status ?? '')}`,
				label: 'Deliver',
			}))
		const items = [...exceptions, ...due].slice(0, 3)
		list.replaceChildren()
		for (const row of items) {
			const fragment = this.#clone('template[data-dispatch-need]')
			const title = fragment.querySelector('[data-dispatch-need-title]')
			if (title !== null) title.textContent = row.title
			const meta = fragment.querySelector('[data-dispatch-need-meta]')
			if (meta !== null) meta.textContent = row.meta
			const label = fragment.querySelector('[data-dispatch-need-label]')
			if (label !== null) label.textContent = row.label
			const subject = fragment.querySelector('[data-dispatch-need-subject]')
			if (subject !== null) subject.textContent = ` ${row.shipment}`
			const button = fragment.querySelector<HTMLButtonElement>('[data-dispatch-need-action]')
			list.append(fragment)
			if (button === null) continue
			button.value = row.value
			if (row.kind === 'resolve') {
				button.setAttribute('data-dispatch-need-resolve', '')
				button.setAttribute('data-vn-confirm', '')
				this.#needConfirms.set(
					button,
					createVeneerConfirm(button, {
						kept: true,
						on: {
							arm: () => {
								button.classList.replace('btn-body', 'btn-danger')
								writeState(this.#strip, 'Press Resolve again. It cannot be reopened.', 'warning')
							},
							disarm: () => {
								button.classList.replace('btn-danger', 'btn-body')
								this.#disarm()
							},
						},
					}),
				)
			} else button.setAttribute('data-dispatch-need-deliver', '')
		}
		list.hidden = items.length === 0
		const empty = this.#stage.querySelector<HTMLElement>('[data-dispatch-needs-empty]')
		if (empty !== null) empty.hidden = items.length !== 0
	}

	#prepend(event: DispatchEvent, text: string): void {
		const activity = this.#stage.querySelector('[data-dispatch-activity]')
		if (activity === null) return
		const entry = this.#entry(event, text, new Date().toISOString())
		activity.prepend(entry)
		const time = entry.querySelector('time')
		if (time !== null) this.#times.set(entry, createVeneerTime(time))
		while (activity.children.length > 5) {
			const removed = activity.lastElementChild
			if (!(removed instanceof HTMLElement)) break
			this.#times.get(removed)?.destroy()
			this.#times.delete(removed)
			removed.remove()
		}
	}

	#entry(event: DispatchEvent, text: string, instant: string): HTMLElement {
		const entry = this.#clone('template[data-dispatch-entry]')
		const item = entry.querySelector<HTMLElement>('li')
		if (item === null) throw new Error('Dispatch activity template is incomplete')
		const { tone, word } = this.#events[event]
		const dot = item.querySelector('[data-dispatch-entry-dot]')
		if (dot !== null) dot.className = `status-dot status-dot-${tone} flex-shrink-0 mt-1`
		const label = item.querySelector('[data-dispatch-entry-word]')
		if (label !== null) label.textContent = word
		const paragraph = item.querySelector('[data-dispatch-entry-text]')
		if (paragraph !== null) paragraph.textContent = text
		item.querySelector('time')?.setAttribute('datetime', instant)
		return item
	}

	#draw(element: HTMLTableRowElement, row: GridRow): void {
		if (element.cells.length === 0) {
			element.append(this.#clone('template[data-dispatch-row]'))
			element
				.querySelector('[data-dispatch-copy] [data-workbench-icon]')
				?.replaceWith(createIcon(this.#owner, 'copy'))
		}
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
		const cell = element.querySelector('[data-dispatch-cell="id"]')
		if (cell !== null) {
			cell.id = `dispatch-tracking-${id}`
			// The row header names the row by its number alone, without the Copy button beside it.
			cell.closest('th')?.setAttribute('aria-labelledby', cell.id)
		}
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
		const deliver = element.querySelector('button[data-dispatch-deliver-row]')
		if (deliver instanceof HTMLButtonElement) {
			deliver.value = id
			deliver.disabled = status === 'Delivered'
		}
		const copy = element.querySelector('button[data-dispatch-copy]')
		if (copy instanceof HTMLButtonElement) {
			copy.id = `dispatch-copy-${id}`
			copy.setAttribute('commandfor', `dispatch-tracking-${id}`)
			copy.setAttribute('aria-label', `Copy ${id}`)
			copy.title = `Copy ${id}`
			const output = copy.nextElementSibling
			if (output instanceof HTMLOutputElement) output.htmlFor.value = copy.id
		}
	}

	#refresh(): void {
		const table = this.#document
		const size = table.selection.keys.size
		const selected = this.#stage.querySelector('[data-dispatch-selected]')
		if (selected !== null)
			selected.textContent = size === 0 ? 'Select this page' : `${size} selected`
		const deliver = this.#stage.querySelector<HTMLButtonElement>('button[data-dispatch-deliver]')
		if (deliver !== null) deliver.disabled = size === 0
		this.#stage
			.querySelector('[data-dispatch-wipe]')
			?.classList.toggle(
				'invisible',
				this.#stage.querySelector<HTMLInputElement>('[data-dispatch-search]')?.value === '',
			)
		const clear = this.#stage.querySelector<HTMLButtonElement>(
			'[data-dispatch-toolbar] button[data-dispatch-clear]',
		)
		if (clear !== null) clear.disabled = table.filter.filters().length === 0
		const empty = this.#stage.querySelector<HTMLElement>('[data-dispatch-empty]')
		if (empty !== null) empty.hidden = table.count !== 0
		const checkbox = this.#stage.querySelector<HTMLInputElement>('[data-table-page]')
		if (checkbox !== null) checkbox.disabled = table.view.length === 0
		const views = [...this.#stage.querySelectorAll<HTMLElement>('[data-dispatch-view]')]
		for (const button of views) {
			const current = button.dataset.dispatchView === this.#view
			// The tab list paints the one active entry, so the saved view carries a check mark alone.
			button.querySelector('[data-dispatch-check]')?.classList.toggle('invisible', !current)
			if (current) button.setAttribute('aria-current', 'true')
			else button.removeAttribute('aria-current')
		}
		const label = this.#stage.querySelector('[data-dispatch-viewname]')
		if (label !== null)
			label.textContent =
				this.#view === 'delayed' ? 'Delayed' : this.#view === 'due' ? 'Due today' : ''
	}

	// Marks each page item disabled with the button the binding disabled.
	#pager(): void {
		for (const button of this.#stage.querySelectorAll<HTMLButtonElement>('[data-table-move]'))
			button.closest('.page-item')?.classList.toggle('disabled', button.disabled)
	}

	// A page, filter, or order change opens the rows at their top.
	#rewind(): void {
		this.#panes.scrollTop = 0
	}

	#paint(badge: Element, tone: SpecimenTone): void {
		badge.className = `badge bg-${tone}-subtle text-${tone}-emphasis`
	}

	#clone(selector: string): DocumentFragment {
		const template = this.#stage.querySelector<HTMLTemplateElement>(selector)
		if (template === null) throw new Error(`Dispatch fragment lacks ${selector}`)
		return this.#owner.importNode(template.content, true)
	}

	#announce(message: string, tone: SpecimenTone = 'secondary'): void {
		this.#rest = [message, tone]
		writeState(this.#strip, message, tone)
	}
}

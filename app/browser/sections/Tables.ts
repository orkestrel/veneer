import type { FormSubmission } from '@orkestrel/form'
import type {
	VeneerComponentInterface,
	VeneerFormInterface,
	VeneerTableOptions,
} from '@src/browser'
import type { GridInterface } from '@orkestrel/table'
import type { SpecimenTone } from '../types.js'
import {
	BOOTSTRAP_BUTTON_EVENTS,
	createBootstrapButton,
	createVeneerCopier,
	createVeneerForm,
	createVeneerResizer,
	createVeneerTable,
	returnFocus,
	showPane,
	writeStatus,
} from '@src/browser'
import { createGrid } from '@orkestrel/table'
import { readTable } from '@orkestrel/table/browser'
import { delayAnswer, describeConsignments, findExample } from '../helpers.js'

/** Runs the table specimens from their own controls: sums, folds, views, loading, and rows that save themselves; nothing starts on load. */
export class Tables implements VeneerComponentInterface {
	static readonly #money = new Intl.NumberFormat('en-US', {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	})
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	// The request each row or table waits for; its abort returns the row or the table to rest.
	readonly #runs = new Map<HTMLElement, AbortController>()

	/** Binds every specimen control inside the host.
	 * @param element - The element that holds the table specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		for (const table of this.#find<HTMLTableElement>('table[data-vn-table]')) this.#grid(table)
		this.#sum()
		this.#fold()
		for (const host of this.#find('[data-tables-view]')) this.#view(host)
		for (const host of this.#find('[data-tables-load]')) this.#load(host)
		this.#price()
	}

	/** Returns the element that holds the table specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners and dropped their requests. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Drops the running requests, returns what waited for them to rest, and releases every listener. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		for (const run of [...this.#runs.values()]) run.abort()
	}

	#find<T extends HTMLElement = HTMLElement>(selector: string): readonly T[] {
		return [...this.#element.querySelectorAll<T>(selector)]
	}

	#listen(target: EventTarget, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	#clean(run: () => void, signal = this.#lifetime.signal): void {
		signal.addEventListener('abort', run, { once: true })
	}

	// Each figure holds one state line, which speaks for every control of the figure.
	#say(within: Element, text: string, tone: SpecimenTone, busy = false): void {
		const line = findExample(within).querySelector<HTMLElement>('[data-vn-tone]')
		if (line) writeStatus(line, text, tone, busy)
	}

	// Stands for the answer of a source, and settles in the same way when the answer comes and when the
	// wait is dropped.
	#wait(host: HTMLElement, settle: () => void, answer: () => void): void {
		this.#runs.get(host)?.abort()
		const run = new AbortController()
		this.#runs.set(host, run)
		this.#clean(() => {
			this.#runs.delete(host)
			settle()
		}, run.signal)
		delayAnswer(run.signal, () => {
			run.abort()
			answer()
		})
	}

	#bind(
		table: HTMLTableElement,
		model: GridInterface,
		options?: VeneerTableOptions,
		after?: () => void,
	): void {
		const controller = createVeneerTable(table, model, options)
		this.#clean(() => {
			after?.()
			controller.destroy()
			model.destroy()
		})
	}

	#sum(): void {
		for (const table of this.#find<HTMLTableElement>('table[data-tables-sum]')) {
			const { schema, rows } = readTable(table)
			const model = createGrid(schema, {
				rows,
				on: {
					select: () => {
						const picked = rows.filter((row) => model.selection.keys.has(String(row.invoice)))
						const parcels = picked.reduce((sum, row) => sum + Number(row.parcels), 0)
						const amount = picked.reduce((sum, row) => sum + Number(row.amount), 0)
						const text =
							picked.length === 0
								? 'No invoice is checked.'
								: `${picked.length} checked: ${parcels} parcels, ${Tables.#money.format(amount)} euros.`
						this.#say(table, text, 'secondary')
					},
				},
			})
			this.#bind(table, model)
		}
	}

	#fold(): void {
		for (const button of this.#find('[data-tables-fold]'))
			this.#listen(button, 'click', () => {
				const open = button.getAttribute('aria-expanded') !== 'true'
				button.setAttribute('aria-expanded', String(open))
				this.#reveal(button, true)
			})
	}

	// A row shows while every button over it is open, so a branch keeps its own folds while its parent
	// is closed.
	#reveal(button: Element, shown: boolean): void {
		const open = shown && button.getAttribute('aria-expanded') === 'true'
		const keys = new Set(button.getAttribute('aria-controls')?.split(' '))
		for (const row of button.closest('table')?.rows ?? []) {
			if (!keys.has(row.id)) continue
			row.classList.toggle('d-none', !open)
			const inner = row.querySelector('[data-tables-fold]')
			if (inner) this.#reveal(inner, open)
		}
	}

	// The select keeps each view as the value of its option: the shown columns, then the density.
	#view(host: HTMLElement): void {
		const table = host.querySelector('table')
		const select = host.querySelector('select')
		const compact = host.querySelector<HTMLElement>('[data-tables-compact]')
		const sheet = host.querySelector<HTMLElement>('[data-tables-sheet]')
		const form = host.querySelector('form')
		if (!table || !select || !compact || !sheet || !form) return
		const boxes = [...host.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')]
		const density = createBootstrapButton(compact)
		this.#clean(() => density.dispose())
		this.#rank(table)
		for (const box of boxes)
			this.#listen(box, 'change', () => {
				this.#paint(table, density.isActive(), boxes)
				this.#match(select, density.isActive(), boxes)
				const label = box.labels?.[0]?.textContent.trim() ?? ''
				this.#say(host, `${label} is ${box.checked ? 'shown' : 'hidden'}.`, 'secondary')
			})
		this.#listen(compact, BOOTSTRAP_BUTTON_EVENTS.toggle, () => {
			const on = density.isActive()
			this.#paint(table, on, boxes)
			if (this.#describe(on, boxes) === select.value) return
			this.#match(select, on, boxes)
			this.#say(host, `Compact rows are ${on ? 'on' : 'off'}.`, 'secondary')
		})
		this.#listen(select, 'change', () => {
			const names = select.value.split(' ')
			for (const box of boxes) box.checked = names.includes(box.value)
			if (density.isActive() !== names.includes('compact')) density.toggle()
			this.#paint(table, density.isActive(), boxes)
			this.#say(host, `The view ${select.selectedOptions[0]?.text ?? ''} is open.`, 'secondary')
		})
		const adapter: VeneerFormInterface = createVeneerForm(form, {
			guarded: false,
			reserved: true,
			rules: {
				name: {
					custom: (value) => {
						const text = typeof value === 'string' ? value.trim() : ''
						// The options the markup authors are the way back to every column and the word for a view
						// that is not saved, so no saved view takes their names.
						const taken = [...select.options].find(
							(option) => option.text.toLowerCase() === text.toLowerCase(),
						)
						return taken?.defaultSelected === true || taken?.disabled === true
							? `${text} is taken. Enter another name.`
							: true
					},
				},
			},
			binding: {
				on: {
					submit: (receipt) =>
						this.#keep(adapter, receipt, select, this.#describe(density.isActive(), boxes)),
				},
			},
			on: {
				refuse: () => this.#say(host, 'The view is not saved.', 'danger'),
			},
		})
		this.#clean(() => adapter.destroy())
		this.#export(host, table, sheet)
	}

	// The page drives every marked table of its section with its own model and status, so this table
	// takes the mark that the sort paint reads here, together with its model.
	#rank(table: HTMLTableElement): void {
		table.setAttribute('data-vn-table', '')
		const { schema, rows } = readTable(table)
		const model = createGrid(schema, {
			rows,
			on: {
				sort: ([order]) =>
					this.#say(
						table,
						order
							? `Sorted by ${schema.columns.find(({ key }) => key === order.column)?.label}, ${order.direction}.`
							: 'The first order is back.',
						'secondary',
					),
			},
		})
		this.#bind(table, model, {}, () => table.removeAttribute('data-vn-table'))
	}

	#describe(compact: boolean, boxes: readonly HTMLInputElement[]): string {
		const names = boxes.filter((box) => box.checked).map((box) => box.value)
		return (compact ? [...names, 'compact'] : names).join(' ')
	}

	#paint(table: HTMLTableElement, compact: boolean, boxes: readonly HTMLInputElement[]): void {
		for (const box of boxes)
			for (const cell of table.querySelectorAll(`[data-table-column="${box.value}"]`))
				cell.classList.toggle('d-none', !box.checked)
		table.classList.toggle('table-sm', compact)
	}

	// Names the view the table stands in, or says that no saved view holds it.
	#match(select: HTMLSelectElement, compact: boolean, boxes: readonly HTMLInputElement[]): void {
		select.value = this.#describe(compact, boxes)
		if (select.selectedIndex === -1) select.value = 'unsaved'
	}

	#keep(
		adapter: VeneerFormInterface,
		receipt: FormSubmission,
		select: HTMLSelectElement,
		view: string,
	): void {
		const name = String(receipt.values.name ?? '').trim()
		const taken = [...select.options].find(
			(option) => option.text.toLowerCase() === name.toLowerCase(),
		)
		const option = taken ?? new Option(name)
		option.value = view
		select.add(option)
		option.selected = true
		adapter.document.abort(receipt)
		adapter.document.clear()
		this.#say(select, `The view ${name} is ${taken ? 'updated' : 'saved'}.`, 'success')
	}

	#export(host: HTMLElement, table: HTMLTableElement, sheet: HTMLElement): void {
		const button = host.querySelector('[data-tables-export]')
		if (!button) return
		// The state line reports the copy, so the button keeps its own word.
		const copier = createVeneerCopier(sheet, {
			duration: 0,
			on: {
				result: ({ detail: { error } }) =>
					this.#say(
						host,
						error
							? 'The rows are not copied.'
							: `${table.tBodies[0]?.rows.length ?? 0} rows copied as CSV.`,
						error ? 'danger' : 'success',
					),
			},
		})
		this.#clean(() => copier.destroy())
		this.#listen(button, 'click', () => {
			sheet.textContent = [...table.rows]
				.map((row) =>
					[...row.cells]
						.filter((cell) => !cell.classList.contains('d-none'))
						.map((cell) => this.#quote(cell.textContent.trim()))
						.join(','),
				)
				.join('\n')
			void copier.copy()
		})
	}

	// A field that holds a comma, a quote, or a line break stands in quotes, as RFC 4180 writes it.
	#quote(text: string): string {
		return /[",\n]/u.test(text) ? `"${text.replaceAll('"', '""')}"` : text
	}

	#load(host: HTMLElement): void {
		const reload = host.querySelector<HTMLElement>('[data-tables-reload]')
		const retry = host.querySelector<HTMLElement>('[data-tables-retry]')
		if (!reload || !retry) return
		this.#listen(reload, 'click', () => {
			if (!this.#runs.has(host)) this.#request(host, reload, false)
		})
		this.#listen(retry, 'click', () => {
			// Retry leaves with the failure it stands under, so the focus goes to the button that stays.
			returnFocus(retry, undefined, { fallback: [reload] })
			this.#request(host, reload, true)
		})
	}

	// The sample source fails a reload and answers a retry, so each press shows one outcome.
	#request(host: HTMLElement, reload: HTMLElement, answered: boolean): void {
		const level = host.querySelector('.level')
		showPane(level, 0)
		this.#stand(host, reload, true)
		this.#say(host, 'Loading the rates.', 'primary', true)
		this.#wait(
			host,
			() => this.#stand(host, reload, false),
			() => {
				if (!answered) showPane(level, 1)
				this.#say(
					host,
					answered ? 'The rates are loaded.' : 'The rates did not load.',
					answered ? 'success' : 'danger',
				)
			},
		)
	}

	#stand(host: HTMLElement, reload: HTMLElement, busy: boolean): void {
		reload.setAttribute('aria-disabled', String(busy))
		host.querySelector('table')?.setAttribute('aria-busy', String(busy))
		for (const body of host.querySelectorAll<HTMLElement>('[data-tables-rows]'))
			body.classList.toggle('d-none', (body.dataset.tablesRows === 'busy') !== busy)
	}

	#price(): void {
		for (const table of this.#find('table[data-tables-price]')) {
			this.#listen(table, 'change', (event) => {
				const row = event.target instanceof Element ? event.target.closest('tr') : null
				if (row) this.#check(row)
			})
			for (const button of table.querySelectorAll<HTMLElement>('[data-tables-again]')) {
				const row = button.closest('tr')
				if (!row) continue
				this.#listen(button, 'click', () => {
					// Retry leaves the row with its failure, so the focus goes to the row's first field.
					const heir = row.querySelector<HTMLElement>('input')
					if (heir !== null) returnFocus(button, undefined, { fallback: [heir] })
					this.#settle(row)
				})
			}
		}
	}

	#check(row: HTMLTableRowElement): void {
		const fields = [...row.querySelectorAll('input')]
		for (const field of fields) {
			const refused = !field.checkValidity()
			field.classList.toggle('is-invalid', refused)
			field.setAttribute('aria-invalid', String(refused))
		}
		const count = fields.filter((field) => !field.checkValidity()).length
		if (count === 0) {
			this.#settle(row)
			return
		}
		this.#runs.get(row)?.abort()
		const words = count === 1 ? '1 error' : `${count} errors`
		const badge = row.querySelector('[data-tables-errors]')
		const cost = row.querySelector('[data-tables-cost]')
		if (badge) badge.textContent = words
		if (cost) cost.textContent = 'No price'
		showPane(row.querySelector('.level'), 1)
		this.#say(row, `${row.dataset.tablesName} has ${words} and is not saved.`, 'danger')
	}

	// Saves a changed row and prices it again. A dropped request leaves the row with its Retry.
	#settle(row: HTMLTableRowElement): void {
		const level = row.querySelector('.level')
		const cost = row.querySelector('[data-tables-cost]')
		const name = row.dataset.tablesName
		this.#wait(
			row,
			() => {
				row.setAttribute('aria-busy', 'false')
				showPane(level, 3)
			},
			() => {
				const amount = [...row.querySelectorAll('input')].reduce(
					(sum, field) => sum + Number(field.value) * Number(field.dataset.tablesRate),
					0,
				)
				if (cost) cost.textContent = Tables.#money.format(amount)
				showPane(level, 0)
				this.#say(row, `${name} is saved.`, 'success')
			},
		)
		row.setAttribute('aria-busy', 'true')
		showPane(level, 2)
		this.#say(row, `Saving ${name}.`, 'primary', true)
	}

	// Sorts, resizes, finds, turns, and selects the rows of a table that its markup describes.
	#grid(host: HTMLTableElement): void {
		const scope = host.closest<HTMLElement>('[data-table-scope]')
		const { schema, rows } = readTable(host)
		const model = createGrid(schema, {
			rows,
			...(scope ? { limit: 3 } : {}),
			on: {
				sort: ([order]) => {
					const output = findExample(host).querySelector<HTMLOutputElement>(
						'[aria-label="Dispatch sort status"]',
					)
					if (!output) return
					const column = schema.columns.find(({ key }) => key === order?.column)?.label
					output.value = order ? `Sorted by ${column}, ${order.direction}` : 'Unsorted'
				},
				select: () => {
					const output = scope?.querySelector<HTMLOutputElement>(
						'[aria-label="Consignment selection"]',
					)
					const count = model.selection.keys.size
					if (output)
						output.value =
							count === 0
								? 'No consignment selected'
								: `${count} ${count === 1 ? 'consignment' : 'consignments'} selected`
				},
			},
		})
		const resizer = host.hasAttribute('data-vn-resizer') ? createVeneerResizer(host) : undefined
		const options = scope
			? { binding: { scope, describe: { range: describeConsignments } } }
			: undefined
		this.#bind(host, model, options, () => resizer?.destroy())
		const find = scope?.querySelector<HTMLInputElement>('input[type="search"]')
		if (find)
			this.#listen(find, 'input', () => {
				const text = find.value.trim()
				model.filter.remove()
				if (text !== '') model.filter.set({ column: 'reference', operator: 'contains', text })
				model.pagination.move(1)
			})
	}
}

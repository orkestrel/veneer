import type { VeneerComponentInterface } from '@src/browser'
import type { SpecimenTone } from '../types.js'
import { createVeneerCopier, createVeneerResizer, createVeneerTable } from '@src/browser'
import { createGrid } from '@orkestrel/table'
import { readTable } from '@orkestrel/table/browser'
import { delayAnswer, describeConsignments, findExample, showPane, writeState } from '../helpers.js'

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
		for (const table of element.querySelectorAll<HTMLTableElement>('table[data-vn-table]'))
			this.#grid(table)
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

	#find(selector: string): readonly HTMLElement[] {
		return [...this.#element.querySelectorAll<HTMLElement>(selector)]
	}

	#listen(target: EventTarget, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	// Each figure holds one state line, which speaks for every control of the figure.
	#say(within: Element, text: string, tone: SpecimenTone, busy = false): void {
		const line = findExample(within).querySelector<HTMLElement>('[data-tone]')
		if (line) writeState(line, text, tone, busy)
	}

	// Stands for the answer of a source, and settles in the same way when the answer comes and when the
	// wait is dropped.
	#wait(host: HTMLElement, settle: () => void, answer: () => void): void {
		this.#runs.get(host)?.abort()
		const run = new AbortController()
		this.#runs.set(host, run)
		run.signal.addEventListener(
			'abort',
			() => {
				this.#runs.delete(host)
				settle()
			},
			{ once: true },
		)
		delayAnswer(run.signal, () => {
			run.abort()
			answer()
		})
	}

	#sum(): void {
		for (const table of this.#find('table[data-tables-sum]')) {
			const boxes = [...table.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')]
			this.#listen(table, 'change', () => {
				for (const box of boxes) box.closest('tr')?.classList.toggle('table-active', box.checked)
				const picked = boxes.filter((box) => box.checked)
				const parcels = picked.reduce((sum, box) => sum + Number(box.dataset.tablesParcels), 0)
				const amount = picked.reduce((sum, box) => sum + Number(box.dataset.tablesAmount), 0)
				this.#say(
					table,
					picked.length === 0
						? 'No invoice is checked.'
						: `${picked.length} checked: ${parcels} parcels, ${Tables.#money.format(amount)} euros.`,
					'secondary',
				)
			})
		}
	}

	#fold(): void {
		for (const button of this.#find('[data-tables-fold]'))
			this.#listen(button, 'click', () => {
				const open = button.getAttribute('aria-expanded') !== 'true'
				button.setAttribute('aria-expanded', String(open))
				showPane(button.querySelector('.level'), open ? 1 : 0)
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
		this.#rank(table)
		for (const box of boxes)
			this.#listen(box, 'change', () => {
				this.#paint(table, compact, boxes)
				this.#match(select, compact, boxes)
				const label = box.labels?.[0]?.textContent.trim() ?? ''
				this.#say(host, `${label} is ${box.checked ? 'shown' : 'hidden'}.`, 'secondary')
			})
		this.#listen(compact, 'click', () => {
			const on = compact.getAttribute('aria-pressed') !== 'true'
			compact.setAttribute('aria-pressed', String(on))
			this.#paint(table, compact, boxes)
			this.#match(select, compact, boxes)
			this.#say(host, `Compact rows are ${on ? 'on' : 'off'}.`, 'secondary')
		})
		this.#listen(select, 'change', () => {
			const names = select.value.split(' ')
			for (const box of boxes) box.checked = names.includes(box.value)
			compact.setAttribute('aria-pressed', String(names.includes('compact')))
			this.#paint(table, compact, boxes)
			this.#say(host, `The view ${select.selectedOptions[0]?.text ?? ''} is open.`, 'secondary')
		})
		this.#listen(form, 'submit', (event) => {
			event.preventDefault()
			const field = form.querySelector<HTMLInputElement>('input[type="text"]')
			if (field) this.#keep(field, select, this.#describe(compact, boxes))
		})
		this.#export(host, table, sheet)
	}

	// The page drives every marked table of its section with its own model and status, so this table
	// takes the mark that the sort paint reads here, together with its model.
	#rank(table: HTMLTableElement): void {
		table.setAttribute('data-vn-table', '')
		const projection = readTable(table)
		const model = createGrid(projection.schema, {
			rows: projection.rows,
			on: {
				sort: ([order]) => {
					const label = projection.schema.columns.find(({ key }) => key === order?.column)?.label
					this.#say(
						table,
						order ? `Sorted by ${label}, ${order.direction}.` : 'The first order is back.',
						'secondary',
					)
				},
			},
		})
		const controller = createVeneerTable(table, model)
		this.#lifetime.signal.addEventListener(
			'abort',
			() => {
				controller.destroy()
				model.destroy()
				table.removeAttribute('data-vn-table')
			},
			{ once: true },
		)
	}

	#describe(compact: HTMLElement, boxes: readonly HTMLInputElement[]): string {
		return [
			...boxes.filter((box) => box.checked).map((box) => box.value),
			...(compact.getAttribute('aria-pressed') === 'true' ? ['compact'] : []),
		].join(' ')
	}

	#paint(table: HTMLTableElement, compact: HTMLElement, boxes: readonly HTMLInputElement[]): void {
		for (const box of boxes)
			for (const cell of table.querySelectorAll(`[data-table-column="${box.value}"]`))
				cell.classList.toggle('d-none', !box.checked)
		const on = compact.getAttribute('aria-pressed') === 'true'
		table.classList.toggle('table-sm', on)
		compact.classList.toggle('active', on)
	}

	// Names the view the table stands in, or says that no saved view holds it.
	#match(
		select: HTMLSelectElement,
		compact: HTMLElement,
		boxes: readonly HTMLInputElement[],
	): void {
		select.value = this.#describe(compact, boxes)
		if (select.selectedIndex === -1) select.value = 'unsaved'
	}

	#keep(field: HTMLInputElement, select: HTMLSelectElement, view: string): void {
		const name = field.value.trim()
		// The options the markup authors are the way back to every column and the word for a view that
		// is not saved, so no saved view takes their names.
		const taken = [...select.options].find(
			(option) => option.text.toLowerCase() === name.toLowerCase(),
		)
		const refused = name === '' || taken?.defaultSelected === true || taken?.disabled === true
		field.classList.toggle('is-invalid', refused)
		field.setAttribute('aria-invalid', String(refused))
		if (refused) {
			field.focus()
			this.#say(
				field,
				name === '' ? 'Enter a name for the view.' : `${name} is taken. Enter another name.`,
				'danger',
			)
			return
		}
		const option = taken ?? new Option(name)
		option.value = view
		select.add(option)
		option.selected = true
		field.value = ''
		this.#say(field, `The view ${name} is ${taken ? 'updated' : 'saved'}.`, 'success')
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
		this.#lifetime.signal.addEventListener('abort', () => copier.destroy(), { once: true })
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
			reload.focus()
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

	#stand(host: HTMLElement, reload: HTMLElement, waiting: boolean): void {
		reload.setAttribute('aria-disabled', String(waiting))
		host.querySelector('table')?.setAttribute('aria-busy', String(waiting))
		for (const body of host.querySelectorAll<HTMLElement>('[data-tables-rows]'))
			body.classList.toggle('d-none', (body.dataset.tablesRows === 'waiting') !== waiting)
	}

	#price(): void {
		for (const table of this.#find('table[data-tables-price]')) {
			this.#listen(table, 'change', (event) => {
				const row = event.target instanceof Element ? event.target.closest('tr') : null
				if (row) this.#check(row)
			})
			for (const button of table.querySelectorAll('[data-tables-again]')) {
				const row = button.closest('tr')
				if (!row) continue
				this.#listen(button, 'click', () => {
					// Retry leaves the row with its failure, so the focus goes to the row's first field.
					row.querySelector('input')?.focus()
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
		const { signal } = this.#lifetime
		const scope = host.closest<HTMLElement>('[data-table-scope]')
		const figure = findExample(host)
		const projection = readTable(host)
		const model = createGrid(projection.schema, {
			rows: projection.rows,
			...(scope ? { limit: 3 } : {}),
			on: {
				sort: ([order]) => {
					const output = figure.querySelector<HTMLOutputElement>(
						'[aria-label="Dispatch sort status"]',
					)
					const column = projection.schema.columns.find(({ key }) => key === order?.column)?.label
					if (output) output.value = order ? `Sorted by ${column}, ${order.direction}` : 'Unsorted'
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
		const table = createVeneerTable(
			host,
			model,
			scope ? { binding: { scope, describe: { range: describeConsignments } } } : {},
		)
		const find = scope?.querySelector<HTMLInputElement>('input[type="search"]')
		if (find)
			this.#listen(find, 'input', () => {
				const text = find.value.trim()
				model.filter.remove()
				if (text !== '') model.filter.set({ column: 'reference', operator: 'contains', text })
				model.pagination.move(1)
			})
		const resizer = host.hasAttribute('data-vn-resizer') ? createVeneerResizer(host) : undefined
		signal.addEventListener(
			'abort',
			() => {
				resizer?.destroy()
				table.destroy()
				model.destroy()
			},
			{ once: true },
		)
	}
}

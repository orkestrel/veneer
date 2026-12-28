import type { FormInterface, FormSubmission, FormValues } from '@orkestrel/form'
import type { FormControl } from '@orkestrel/form/browser'
import type { GridInterface, GridRow } from '@orkestrel/table'
import type {
	VeneerConfirmInterface,
	VeneerFormInterface,
	VeneerIntervalInterface,
	VeneerResizerInterface,
	VeneerTableInterface,
} from '@src/browser'
import type { PriceNotice } from './types.js'
import { extractChanges, Form } from '@orkestrel/form'
import { createGrid, isGridError } from '@orkestrel/table'
import {
	VeneerMarkupPolicy,
	createVeneerConfirm,
	createVeneerForm,
	createVeneerInterval,
	createVeneerResizer,
	createVeneerTable,
} from '@src/browser'
import { PRICE_MESSAGES, PRICE_ROWS, PRICE_SCHEMA } from './constants.js'
import {
	buildPricePatches,
	buildPriceSchema,
	buildPriceValues,
	describePriceChanges,
	extractPriceCell,
	matchesText,
	renderPriceRow,
	writeState,
} from './helpers.js'
import { PRICES_TEMPLATE } from './templates.js'

/**
 * Composes an editable price list: flush cells in a Table-bound table whose edits one Form holds
 * until Save writes them into the table.
 *
 * @remarks
 * The Table document holds the saved prices, and sort, search, the price filter, and paging read
 * them; the Form document holds every unsaved cell, so a row that leaves the view keeps its edits.
 * The form adapter marks each edited cell, and the status counts the changes across every page in a
 * tint, a glyph, and words. Save refuses an invalid cell or a product name another row holds, and
 * shows the first refused cell, clearing the filters and turning the page where it must. A change to
 * any name judges the refused names again, because the row that held a name can give it up. Save
 * otherwise writes one partial row per changed product and acknowledges the receipt. Discard confirms
 * with a second press and returns every cell to the saved list. Reset confirms with a second press
 * while anything differs from the sample, and otherwise clears the filters at once. Each keeps its
 * content and takes the danger fill while armed.
 */
export class Prices {
	readonly #host: HTMLElement
	readonly #form: HTMLFormElement
	readonly #element: HTMLTableElement
	readonly #region: HTMLElement
	readonly #search: HTMLInputElement
	readonly #wipe: HTMLElement
	readonly #low: HTMLInputElement
	readonly #high: HTMLInputElement
	readonly #readout: HTMLOutputElement
	readonly #strip: HTMLElement
	readonly #save: HTMLButtonElement
	readonly #discard: HTMLButtonElement
	readonly #table: GridInterface
	readonly #document: FormInterface
	readonly #feedback: ReadonlyMap<string, HTMLElement>
	readonly #interval: VeneerIntervalInterface
	readonly #discardConfirm: VeneerConfirmInterface
	readonly #resetConfirm: VeneerConfirmInterface
	readonly #binding: VeneerTableInterface
	readonly #resizer: VeneerResizerInterface
	readonly #adapter: VeneerFormInterface
	readonly #observer: ResizeObserver
	readonly #lifetime = new AbortController()
	// What a save, a refusal, a discard, or a reset left, which the next edit replaces.
	#result: PriceNotice | undefined
	// What the last reveal changed in the view, which the refusal's sentence takes.
	#moved = ''
	// The field edited last, which takes focus when Save and Discard go inactive.
	#last: string | undefined

	/** Mounts the editable price list example.
	 * @param host - Example region with its title and lead already mounted.
	 */
	constructor(host: HTMLElement) {
		this.#host = host
		host.insertAdjacentHTML(
			'beforeend',
			new VeneerMarkupPolicy(host.ownerDocument.defaultView ?? window).trust(PRICES_TEMPLATE),
		)
		const form = host.querySelector<HTMLFormElement>('form[data-price-form]')
		const table = host.querySelector('table')
		const region = host.querySelector<HTMLElement>('[role="region"]')
		const search = host.querySelector<HTMLInputElement>('#prices-search')
		const wipe = host.querySelector<HTMLElement>('[data-price-wipe]')
		const track = host.querySelector<HTMLElement>('[data-vn-interval]')
		const low = host.querySelector<HTMLInputElement>('#prices-low')
		const high = host.querySelector<HTMLInputElement>('#prices-high')
		const readout = host.querySelector<HTMLOutputElement>('output[aria-label="Price filter"]')
		const status = host.querySelector<HTMLOutputElement>('output[aria-label="Prices status"]')
		const strip = host.querySelector<HTMLElement>('[data-price-strip]')
		const save = host.querySelector<HTMLButtonElement>('button[data-price-save]')
		const discard = host.querySelector<HTMLButtonElement>('button[data-price-discard]')
		const reset = host.querySelector<HTMLButtonElement>('button[data-price-reset]')
		if (
			form === null ||
			table === null ||
			region === null ||
			search === null ||
			wipe === null ||
			track === null ||
			low === null ||
			high === null ||
			readout === null ||
			status === null ||
			strip === null ||
			save === null ||
			discard === null ||
			reset === null
		)
			throw new Error('Prices template is incomplete')
		this.#form = form
		this.#element = table
		this.#region = region
		this.#search = search
		this.#wipe = wipe
		this.#low = low
		this.#high = high
		this.#readout = readout
		this.#strip = strip
		this.#save = save
		this.#discard = discard
		this.#interval = createVeneerInterval(track)
		this.#table = createGrid(PRICE_SCHEMA, {
			rows: PRICE_ROWS,
			limit: 5,
			matchers: { name: matchesText },
			on: {
				filter: () => this.#rewind(),
				paginate: () => this.#rewind(),
				sort: () => this.#rewind(),
			},
		})
		const schema = buildPriceSchema(PRICE_ROWS)
		this.#document = new Form(schema, {
			values: buildPriceValues(PRICE_ROWS),
			messages: PRICE_MESSAGES,
			on: {
				fill: (name) => {
					this.#result = undefined
					if (extractPriceCell(this.#document.field(name))?.column === 'name') this.#judge()
				},
			},
		})
		this.#feedback = new Map(
			schema.fields.map((field) => [field.name, host.ownerDocument.createElement('div')]),
		)
		this.#discardConfirm = createVeneerConfirm(discard, {
			describe: () => {
				const count = extractChanges(this.#document.values, this.#document.baseline).size
				return `Press Discard again to drop ${count} unsaved ${count === 1 ? 'change' : 'changes'}.`
			},
		})
		this.#resetConfirm = createVeneerConfirm(reset, {
			when: () => this.#changed(),
			describe: () => 'Press Reset again to restore the sample prices and drop every change.',
		})
		this.#binding = createVeneerTable(table, this.#table, {
			binding: {
				row: (element, row) => this.#draw(element, row),
				scope: host,
				describe: {
					range: (range) =>
						range.count === 0
							? 'No matching products'
							: `${range.first}–${range.last} of ${range.count} products`,
				},
				// The pager items and the status follow the rows the binding drew last.
				on: {
					render: () => {
						this.#pager()
						this.#paint()
					},
				},
			},
		})
		this.#resizer = createVeneerResizer(table)
		this.#adapter = createVeneerForm(form, {
			document: this.#document,
			binding: {
				defer: true,
				feedback: this.#feedback,
				reveal: (name) => this.#reveal(name),
				on: {
					submit: (receipt) => this.#commit(receipt),
					write: (control) => this.#price(control),
				},
			},
			on: { render: () => this.#paint() },
		})
		const signal = this.#lifetime.signal
		// The binding's own submit and reset listeners run first; these read what they left.
		form.addEventListener('submit', () => this.#refuse(), { signal })
		form.addEventListener('reset', () => this.#discarded(), { signal })
		form.addEventListener('input', (event) => this.#track(event), { signal })
		form.addEventListener('change', (event) => this.#track(event), { signal })
		host.addEventListener(
			'input',
			(event) => {
				if (event.target === search && (!(event instanceof InputEvent) || !event.isComposing))
					this.#filter()
				else if (event.target === low || event.target === high) this.#span()
			},
			{ signal },
		)
		host.addEventListener(
			'compositionend',
			(event) => {
				if (event.target === search) this.#filter()
			},
			{ signal },
		)
		host.addEventListener('click', (event) => this.#act(event), { signal })
		// The region's box and the table's box both change what overflows: the first with the window,
		// the second with a column the resizer drags or a page of different rows.
		this.#observer = new ResizeObserver(() => this.#hint())
		this.#observer.observe(region)
		this.#observer.observe(table)
		this.#paint()
		this.#hint()
	}

	/** Releases the interval, the confirmations, the form and table adapters, and the resizer before destroying the owned Form and Table documents. */
	destroy(): void {
		this.#lifetime.abort()
		this.#observer.disconnect()
		this.#interval.destroy()
		this.#discardConfirm.destroy()
		this.#resetConfirm.destroy()
		this.#adapter.destroy()
		this.#resizer.destroy()
		this.#binding.destroy()
		this.#document.destroy()
		this.#table.destroy()
	}

	// Draws a row's cells and places each control's feedback destination after it.
	#draw(element: HTMLTableRowElement, row: GridRow): void {
		renderPriceRow(element, row)
		for (const control of element.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
			'[data-price-cell]',
		)) {
			const feedback = this.#feedback.get(control.name)
			if (feedback !== undefined && control.nextElementSibling !== feedback) control.after(feedback)
		}
	}

	// Shows the cents of a price the document wrote. The binding keeps a control's own text while it
	// parses to the document's number, so this text stands as a typed 1.50 does.
	#price(control: FormControl): void {
		if (!(control instanceof HTMLInputElement) || control.value === '') return
		if (extractPriceCell(this.#document.field(control.name))?.column !== 'price') return
		control.value = control.valueAsNumber.toFixed(2)
	}

	// Writes an accepted receipt into the Table document; a duplicate name or a refused write keeps
	// every edit and leaves the refusal to the submit listener or the status.
	#commit(receipt: FormSubmission): void {
		const document = this.#document
		if (document.pending !== receipt || receipt.signal.aborted) return
		const changes = extractChanges(receipt.values, document.baseline)
		const duplicate = document.schema.fields.find(
			({ name }) => changes.has(name) && this.#collides(name, receipt.values),
		)?.name
		if (duplicate !== undefined) {
			document.invalidate(duplicate, 'Another product has this name.', receipt)
			document.abort(receipt)
			// The binding focuses only what it refused before it handed over the receipt, so this refusal
			// shows and focuses its own cell, after a refresh that names the refusal on it.
			this.#reveal(duplicate)
			this.#adapter.binding.refresh()
			const control = this.#form.elements.namedItem(duplicate)
			if (control instanceof HTMLInputElement) control.focus()
			return
		}
		const patches = buildPricePatches(receipt.values, changes, document.schema)
		const held = this.#host.ownerDocument.activeElement
		// The table refuses a patch by throwing a GridError, or by returning false where a key names
		// no row; both leave the table unwritten and take the one refusal below.
		if (!this.#write(patches)) {
			document.abort(receipt)
			this.#result = {
				text: 'The price list refused these values, so nothing was saved. Your changes are still here.',
				tone: 'danger',
			}
			this.#paint()
			return
		}
		// The binding renders on a later task; this render puts a row the save moved in its place
		// before the receipt settles and focus is read.
		this.#binding.binding.refresh()
		if (!document.accept(receipt)) return
		this.#result = {
			text: `Saved ${changes.size} ${changes.size === 1 ? 'change' : 'changes'} in ${patches.length} ${patches.length === 1 ? 'product' : 'products'}.`,
			tone: 'success',
		}
		this.#paint()
		if (held instanceof HTMLElement && !held.isConnected) this.#refocus()
	}

	// Writes the patches into the table, answering whether it took them; a GridError refusal is false.
	#write(patches: readonly GridRow[]): boolean {
		try {
			return this.#table.rows.update(patches)
		} catch (error) {
			if (!isGridError(error)) throw error
			return false
		}
	}

	// Reports whether a field is a product name that another row's name matches, trimmed and folded.
	#collides(name: string, values: FormValues): boolean {
		const names = new Map(
			this.#document.schema.fields
				.filter((field) => extractPriceCell(field)?.column === 'name')
				.map((field) => [
					field.name,
					String(values[field.name] ?? '')
						.trim()
						.toLocaleLowerCase(),
				]),
		)
		const folded = names.get(name)
		return (
			folded !== undefined &&
			[...names].some(([other, value]) => other !== name && value === folded)
		)
	}

	// Drops the refusal of each name no other row holds. A refusal set from outside the rules carries no
	// rule and lasts until its field is filled, so the field takes its own value again.
	#judge(): void {
		const document = this.#document
		for (const { field, rule } of document.errors)
			if (
				rule === undefined &&
				extractPriceCell(document.field(field))?.column === 'name' &&
				!this.#collides(field, document.values)
			)
				document.fill(field, document.values[field])
	}

	// Names a refused submission in the status, after the refused cell took focus.
	#refuse(): void {
		const document = this.#document
		const moved = this.#moved
		this.#moved = ''
		if (document.pending !== undefined || (document.valid && !this.#form.matches(':invalid')))
			return
		const count = new Set([
			...document.errors.map((error) => error.field),
			...Array.from(
				this.#form.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
					'input:invalid, select:invalid',
				),
				(control) => control.name,
			),
		]).size
		this.#result = {
			text: `Fix ${count} ${count === 1 ? 'cell' : 'cells'} before saving.${moved}`,
			tone: 'danger',
		}
		this.#paint()
	}

	// Brings a field's row into view for the focus that follows, clearing the filters where they hide
	// the row and turning to the page the table locates, and holds what the status adds about the view.
	#reveal(name: string): void {
		const key = extractPriceCell(this.#document.field(name))?.row
		if (key === undefined) return
		const { pagination } = this.#table
		const cleared = pagination.locate(key) === undefined
		if (cleared) this.#clear()
		const page = pagination.locate(key)
		const turned = page !== undefined && page !== pagination.page
		if (turned) pagination.move(page)
		this.#binding.binding.refresh()
		this.#moved = `${cleared ? ' Filters cleared.' : ''}${turned ? ` Showing page ${page}.` : ''}`
	}

	#discarded(): void {
		this.#result = { text: 'Unsaved changes discarded.', tone: 'success' }
		this.#paint()
	}

	#track(event: Event): void {
		const control = event.target
		if (
			(control instanceof HTMLInputElement || control instanceof HTMLSelectElement) &&
			control.form === this.#form &&
			this.#document.field(control.name) !== undefined
		)
			this.#last = control.name
	}

	#act(event: Event): void {
		if (!(event.target instanceof Element)) return
		const button = event.target.closest('button')
		if (button === null || button.disabled) return
		if (button.hasAttribute('data-price-reset')) this.#reset()
		else if (button.hasAttribute('data-price-clear')) {
			this.#clear()
			this.#table.pagination.move(1)
			this.#search.focus()
		}
	}

	#filter(): void {
		const text = this.#search.value.trim()
		if (text === '') this.#table.filter.remove('name')
		else this.#table.filter.set({ column: 'name', operator: 'contains', text })
		this.#table.pagination.move(1)
	}

	#span(): void {
		const { low, high } = this.#interval
		const whole = low === Number(this.#low.min) && high === Number(this.#high.max)
		this.#readout.value = whole ? 'Any price' : `${low.toFixed(2)} to ${high.toFixed(2)}`
		if (whole) this.#table.filter.remove('price')
		else
			this.#table.filter.set({
				column: 'price',
				operator: 'between',
				minimum: low,
				maximum: high,
			})
		this.#table.pagination.move(1)
	}

	#clear(): void {
		this.#search.value = ''
		// `refresh()` holds the higher knob, so the higher knob writes first.
		this.#high.value = this.#high.max
		this.#low.value = this.#low.min
		this.#interval.refresh()
		this.#readout.value = 'Any price'
		this.#table.filter.remove()
	}

	// Writes the sample into both documents: the table takes the sample rows, and the form takes the
	// sample values as its saved baseline, because writing the sample is a save.
	#reset(): void {
		this.#clear()
		this.#table.clear()
		this.#table.rows.add(PRICE_ROWS)
		this.#table.pagination.resize(5)
		const document = this.#document
		document.clear()
		document.fill(buildPriceValues(PRICE_ROWS))
		const prepared = document.prepare()
		if (prepared.success) document.accept(prepared.value)
		this.#result = { text: 'Sample prices restored.', tone: 'success' }
		this.#paint()
		this.#search.focus()
	}

	// Reports whether Reset would lose work: a saved cell that differs from the sample, or an edit.
	#changed(): boolean {
		const rows = this.#table.rows
		return (
			this.#document.dirty ||
			rows.rows().length !== PRICE_ROWS.length ||
			PRICE_ROWS.some((sample) => {
				const row = rows.row(String(sample[PRICE_SCHEMA.key]))
				return (
					row === undefined ||
					PRICE_SCHEMA.columns.some((column) => row[column.key] !== sample[column.key])
				)
			})
		)
	}

	// Projects the form's changes onto the actions, the empty state, and the status. Each write is
	// skipped when it would change nothing, because the form binding observes the document.
	#paint(): void {
		const document = this.#document
		const table = this.#table
		const cells = [...extractChanges(document.values, document.baseline)].flatMap(
			(name) => extractPriceCell(document.field(name)) ?? [],
		)
		const clean = !document.dirty
		const held = this.#host.ownerDocument.activeElement
		for (const button of [this.#save, this.#discard])
			if (button.disabled !== clean) button.disabled = clean
		if (clean && (held === this.#save || held === this.#discard)) this.#refocus()
		// A search that matches nothing folds the header and the rows into one row inside the frame,
		// and the sideways hint goes with the columns it describes.
		const none = table.count === 0
		this.#element.classList.toggle('h-100', none)
		for (const [element, hidden] of [
			[this.#element.tHead, none],
			[this.#element.tBodies[0], none],
			[this.#element.querySelector<HTMLElement>('[data-price-empty]'), !none],
			[this.#host.querySelector<HTMLElement>('#prices-table-help'), none],
		] as const)
			if (element !== null && element !== undefined && element.hidden !== hidden)
				element.hidden = hidden
		this.#wipe.classList.toggle('invisible', this.#search.value === '')
		const view = new Set(table.view.map((row) => String(row[PRICE_SCHEMA.key])))
		const invalid = new Set(
			document.errors
				.filter((error) => document.touched.has(error.field))
				.map((error) => error.field),
		).size
		if (this.#result !== undefined) this.#announce(this.#result)
		else {
			const text = describePriceChanges(cells, view, invalid)
			if (invalid > 0) this.#announce({ text, tone: 'danger' })
			else if (cells.length > 0) this.#announce({ text, tone: 'warning' })
			else this.#announce({ text })
		}
	}

	#announce(notice: PriceNotice): void {
		writeState(this.#strip, notice.text, notice.tone ?? 'secondary')
	}

	// Moves focus to the edited cell while it is in view, else to the search field.
	#refocus(): void {
		const control = this.#last === undefined ? null : this.#form.elements.namedItem(this.#last)
		if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement) control.focus()
		else this.#search.focus()
	}

	// Shows the sideways hint exactly while the region scrolls sideways, as the region measures it.
	#hint(): void {
		const hint = this.#host.querySelector<HTMLElement>('#prices-table-help')
		if (hint === null) return
		const overflows = this.#region.scrollWidth > this.#region.clientWidth
		hint.classList.toggle('d-none', !overflows)
		// The last instruction shown carries no margin, so the table keeps one distance from it.
		const help = this.#host.querySelector('#prices-help')
		help?.classList.toggle('mb-2', overflows)
		help?.classList.toggle('mb-0', !overflows)
	}

	// Marks each page item disabled with the button the binding disabled.
	#pager(): void {
		for (const button of this.#host.querySelectorAll<HTMLButtonElement>('[data-table-move]'))
			button.closest('.page-item')?.classList.toggle('disabled', button.disabled)
	}

	// Opens the rows from their top after a change that keeps the region's height and its sideways offset.
	#rewind(): void {
		this.#region.scrollTop = 0
	}
}

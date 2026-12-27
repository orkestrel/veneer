import type { FormField, FormSchema, FormValues } from '@orkestrel/form'
import type { GridCell, GridFilter, GridRow } from '@orkestrel/table'
import type { GridRange } from '@orkestrel/table/browser'
import type {
	ComponentContract,
	ComponentKey,
	PluginInterface,
	VeneerIntakeIssue,
	VeneerInterface,
	VeneerOptions,
	VeneerToasterInterface,
} from '@src/browser'
import type {
	Breakpoint,
	Matrix,
	MatrixRow,
	Owner,
	Pack,
	PriceCell,
	Section,
	SettingsPane,
	SettingsState,
	SpecimenTone,
	Theme,
	Variant,
	WakeRefusal,
	PlaygroundGrammar,
	PlaygroundImportEntry,
	PlaygroundScript,
	PlaygroundScriptImports,
	PlaygroundSource,
	PlaygroundToken,
	SpecimenClass,
	SpecimenPart,
} from './types.js'
import { isError, isInstance } from '@orkestrel/contract'
import {
	createVeneer,
	createVeneerModePlugin,
	createVeneerStickyPlugin,
	describeListboxCount,
	isRealmElement,
	VeneerForm,
	VeneerTable,
} from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import {
	BREAKPOINTS,
	DATE_FORMS,
	PACKS,
	PRICE_CATEGORIES,
	PRICE_SCHEMA,
	RECORD_TONES,
	THEMES,
	WAKE_STATUS,
	EVENT_ROWS,
	PLAYGROUND_BOOTSTRAP,
	PLAYGROUND_CLASSES,
	PLAYGROUND_SHAPE_END,
	PLAYGROUND_FOLD,
	PLAYGROUND_GRAMMARS,
	PLAYGROUND_COMMENT_WIDTH,
	PLAYGROUND_PACKAGES,
	PLAYGROUND_OWN,
	PLAYGROUND_REFERENCES,
	PLAYGROUND_REFUSED,
	PLAYGROUND_SCRIPT_IMPORTS,
	PLAYGROUND_SHARED,
	PLAYGROUND_VOID,
	PLAYGROUND_WIDTH,
	SPECIMEN_MODULE,
	SPECIMEN_HOSTS,
} from './constants.js'
import { ICONS, PRICE_ROW_TEMPLATE, RECORD_ROW_TEMPLATE } from './templates.js'

/**
 * Describes a date, or a date with its time of day, in the one form every page reads.
 *
 * @param value - An ISO date or date-time text, an epoch millisecond count, or a `Date`.
 * @param time - If `true`, the 24-hour time follows the date and `UTC` ends the text; if `false`,
 * the date alone. Default: `false`.
 * @returns The medium English date in UTC, such as `Oct 9, 2026`, or with its time such as
 * `Oct 12, 2026, 10:00 UTC`; the value as text when it names no date.
 * @example
 * ```ts
 * describeDate('2026-10-09') // 'Oct 9, 2026'
 * describeDate('2026-10-12T10:00:00Z', true) // 'Oct 12, 2026, 10:00 UTC'
 * ```
 */
export function describeDate(value: string | number | Date, time = false): string {
	const date = value instanceof Date ? value : new Date(value)
	if (Number.isNaN(date.getTime())) return String(value)
	const text = new Intl.DateTimeFormat('en', time ? DATE_FORMS.moment : DATE_FORMS.day).format(date)
	return time ? `${text} UTC` : text
}

/**
 * Describes a color as the one lowercase hex form every reference readout prints.
 *
 * @param value - A resolved value: a hex color of three, four, six, or eight digits, an `rgb()` or
 * `rgba()` in the comma or space syntax, or a `color(srgb …)`; channels may be numbers, percentages,
 * or `none`.
 * @returns `#rrggbb`, or `#rrggbbaa` when the alpha rounds below 1; each channel and the alpha round
 * to the nearest of 256 steps and a channel outside the sRGB gamut clamps to its edge. Any other value,
 * such as a length, a keyword, a `var()` reference, or a color in another space, comes back unchanged.
 *
 * @example
 * ```ts
 * describeColor('rgb(222, 226, 230)') // '#dee2e6'
 * describeColor('color(srgb 0.0098 0.0863 0.198 / 0.5)') // '#02163280'
 * describeColor('1.25rem') // '1.25rem'
 * ```
 */
export function describeColor(value: string): string {
	const text = value.trim()
	const digits = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/iu.exec(text)?.[1]
	const form = /^(rgba?\(|color\(\s*srgb\s)\s*([^()]*?)\s*\)$/iu.exec(text)
	const whole = form?.[1]?.toLowerCase().startsWith('rgb') === true ? 255 : 1
	const fractions =
		digits === undefined
			? (form?.[2] ?? '')
					.split(/[\s,/]+/u)
					.filter((part) => part !== '')
					.map((part, index) =>
						part === 'none'
							? 0
							: part.endsWith('%')
								? Number(part.slice(0, -1)) / 100
								: Number(part) / (index < 3 ? whole : 1),
					)
			: (digits.length <= 4 ? [...digits].map((digit) => `${digit}${digit}`).join('') : digits)
					.match(/../gu)
					?.map((pair) => Number.parseInt(pair, 16) / 255)
	if (fractions === undefined || fractions.length < 3 || fractions.length > 4) return value
	if (fractions.some((fraction) => Number.isNaN(fraction))) return value
	const [red = 0, green = 0, blue = 0, alpha = 255] = fractions.map((fraction) =>
		Math.round(Math.min(1, Math.max(0, fraction)) * 255),
	)
	const bytes = [red, green, blue, ...(alpha < 255 ? [alpha] : [])]
	return `#${bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('')}`
}

/** Formats bytes without implying a content inspection.
 * @param size - Native file byte length.
 * @returns The byte count and its readable binary unit.
 * @example
 * describeFileSize(1024) // '1024 bytes (1 KiB)'
 */
export function describeFileSize(size: number): string {
	if (size < 1024) return `${size} ${size === 1 ? 'byte' : 'bytes'}`
	const divisor = size < 1024 * 1024 ? 1024 : 1024 * 1024
	return `${size} bytes (${Number((size / divisor).toFixed(2))} ${divisor === 1024 ? 'KiB' : 'MiB'})`
}

/** Translates an intake issue into a plain-language refusal.
 * @param issue - Engine-owned validation issue.
 * @param control - Name of the file control an unreadable entry sends the person to. Default: `Add files`.
 * @returns A sentence naming the refused constraint.
 * @example
 * describeFileRefusal({ reason: 'unreadable' }, 'Attach files') // 'A dropped entry could not be read as a file. Choose files with Attach files instead.'
 */
export function describeFileRefusal(issue: VeneerIntakeIssue, control = 'Add files'): string {
	const subject = issue.file?.name ?? 'A file'
	if (issue.reason === 'count') return 'Choose up to 5 files per batch.'
	if (issue.reason === 'size') return `${subject} exceeds 5 MiB.`
	if (issue.reason === 'format') return `${subject} must be PDF, PNG, JPEG, or plain text.`
	return `A dropped entry could not be read as a file. Choose files with ${control} instead.`
}

/** Translates an intake issue into one row of a refusal list.
 * @param issue - Engine-owned validation issue.
 * @returns A `name: reason` row for an issue that names its file, otherwise the plain-language refusal.
 * @example
 * describeFileRow({ reason: 'size', index: 0, file: new File([], 'a.txt') }) // 'a.txt: exceeds 5 MiB.'
 */
export function describeFileRow(issue: VeneerIntakeIssue): string {
	const { file } = issue
	if (file !== undefined && issue.reason === 'size') return `${file.name}: exceeds 5 MiB.`
	if (file !== undefined && issue.reason === 'format')
		return `${file.name}: must be PDF, PNG, JPEG, or plain text.`
	return describeFileRefusal(issue)
}

/** Chooses the pane that holds the one slot over the Settings fields.
 * @param state - The Settings feedback state.
 * @param summary - True if the form summary lists a refusal; false otherwise.
 * @param current - The pane the slot shows.
 * @returns The alert of a state whose action Save cannot stand in for, then the summary while it
 * lists a refusal, then the failure alert, then the rest text.
 * @remarks
 * Unreadable storage, a revision conflict, and unavailable storage disable Save, so a refusal
 * cannot come from a submission there, and each alert keeps the one control that recovers. A failed
 * save leaves Save available, so a refusal of its next submission takes the slot. A load in
 * progress keeps the alert the slot shows, so the action that started the load stays in place,
 * disabled, until the load settles.
 * @example
 * selectSettingsPane('failed', false, 'rest') // 'failure'
 */
export function selectSettingsPane(
	state: SettingsState,
	summary: boolean,
	current: SettingsPane,
): SettingsPane {
	if (state === 'invalid') return 'recovery'
	if (state === 'conflict') return 'conflict'
	if (state === 'unavailable') return 'unavailable'
	if (summary) return 'summary'
	if (state === 'failed') return 'failure'
	if (state === 'initial' && current !== 'summary') return current
	return 'rest'
}

/** Patches a retained record row without replacing its focusable controls.
 * @param element - Binding-owned row.
 * @param row - Current document values.
 * @remarks
 * Each cell draws its rule on its top edge, so the last row leaves the region's border as the only
 * bottom edge when a short page ends above it. The status badge takes the tone its status names in
 * `RECORD_TONES`, and a status the map lacks takes the Open tone. The Updated cell reads the
 * record's date through `describeDate`, while the document keeps the sortable ISO value.
 */
export function renderRecordRow(element: HTMLTableRowElement, row: GridRow): void {
	if (element.cells.length === 0) {
		element.innerHTML = RECORD_ROW_TEMPLATE
		for (const cell of element.cells) cell.classList.add('border-top', 'border-bottom-0')
	}
	for (const cell of element.querySelectorAll<HTMLElement>('[data-record-cell]')) {
		const column = cell.getAttribute('data-record-cell')
		if (column !== null) {
			const value = String(row[column] ?? '')
			cell.textContent = column === 'updated' ? describeDate(value) : value
		}
		if (column === 'status') {
			// The previous status leaves none of its tone behind.
			cell.classList.remove(...Object.values(RECORD_TONES).flat())
			cell.classList.add(...(RECORD_TONES[String(row.status)] ?? RECORD_TONES.Open ?? []))
		}
	}
	element.querySelector('input')?.setAttribute('aria-label', `Select ${row.title}`)
	element.querySelector('button')?.setAttribute('aria-label', `Details ${row.title}`)
}

/** Patches the binding-owned detail row from the record's full notes.
 * @param element - Generated detail row with its spanning cell.
 * @param row - Current document values.
 * @remarks
 * The binding hands over one cell spanning the row. The first column keeps its own cell, so the note
 * starts under the titles and not under the selection boxes, and the note's box sticks to the
 * region's leading edge, so a table that scrolls sideways keeps it in view. Both cells carry the
 * tertiary surface and no rule, so the detail reads as part of the record above it. The note sits in
 * a `collapse` panel that the table adapter opens through Collapse, and both cells give up their
 * block padding to the box inside it, so the row grows from no height. A row with no cell is left
 * alone.
 */
export function renderRecordDetail(element: HTMLTableRowElement, row: GridRow): void {
	const lead = element.cells[0]
	if (lead === undefined) return
	if (element.cells.length === 1) {
		const span = lead.colSpan
		lead.colSpan = 1
		element.insertCell().colSpan = Math.max(1, span - 1)
	}
	for (const cell of element.cells) cell.className = 'bg-body-tertiary border-0 py-0'
	const note = element.cells[1]
	if (note === undefined) return
	// The box carries the padding the cell gives up, so the text aligns under the titles at rest and
	// keeps a gap from the region's edge while the box sticks to it. Collapse owns the panel's classes
	// after the first draw.
	note.classList.add('ps-0')
	const previous = note.firstElementChild
	const panel = previous ?? note.appendChild(element.ownerDocument.createElement('div'))
	if (previous === null) panel.className = 'collapse'
	const box =
		panel.firstElementChild ?? panel.appendChild(element.ownerDocument.createElement('div'))
	box.className = 'position-sticky start-0 col-4 col-xl-6 ps-2 py-2'
	box.textContent = `${row.id} · ${row.notes}`
}

/**
 * Builds the price form's schema: one field for each editable cell of each product row.
 *
 * @param rows - The price rows whose cells the form edits, each keyed by its `sku`.
 * @returns A schema whose field names read `SKU.COLUMN`, each field labelled such as `Price for
 * PL-104` and carrying its `PriceCell` in `meta`.
 *
 * @remarks
 * Product is required and holds 60 characters at most. Category is a select over
 * `PRICE_CATEGORIES`. Price is a required number from 0.01 to 99999.99 with two decimals at most, which
 * a `custom` rule holds, because the `step` rule's tolerance refuses whole cents near the top of that
 * range. Pack size is a required whole number of 1 or more, and Effective a required date.
 *
 * @example
 * ```ts
 * buildPriceSchema(PRICE_ROWS).fields.length // 40
 * ```
 */
export function buildPriceSchema(rows: readonly GridRow[]): FormSchema {
	return {
		label: 'Price list',
		fields: rows.flatMap((row): readonly FormField[] => {
			const sku = String(row[PRICE_SCHEMA.key] ?? '')
			return [
				{
					control: 'text',
					name: `${sku}.name`,
					label: `Product for ${sku}`,
					meta: { row: sku, column: 'name' },
					rule: { required: true, maximum: 60 },
				},
				{
					control: 'select',
					name: `${sku}.category`,
					label: `Category for ${sku}`,
					meta: { row: sku, column: 'category' },
					choices: PRICE_CATEGORIES.map((value) => ({ value, label: value })),
				},
				{
					control: 'number',
					name: `${sku}.price`,
					label: `Price for ${sku}`,
					meta: { row: sku, column: 'price' },
					rule: {
						required: true,
						minimum: 0.01,
						// A value under the minimum passes here, so a value never carries both refusals.
						custom: (value) => {
							if (typeof value !== 'number' || value < 0.01) return true
							if (value > 99999.99) return 'Use 99999.99 or less.'
							return Number(value.toFixed(2)) === value ? true : 'Use cents, as in 12.50.'
						},
					},
				},
				{
					control: 'number',
					name: `${sku}.pack`,
					label: `Pack size for ${sku}`,
					meta: { row: sku, column: 'pack' },
					rule: { required: true, minimum: 1, integer: true },
				},
				{
					control: 'date',
					name: `${sku}.effective`,
					label: `Effective for ${sku}`,
					meta: { row: sku, column: 'effective' },
					rule: { required: true },
				},
			]
		}),
	}
}

/**
 * Builds the price form's values from price rows, so the form opens on what the table holds.
 *
 * @param rows - The price rows, each keyed by its `sku`.
 * @returns The values keyed `SKU.COLUMN`, with each price and pack size as a number.
 *
 * @example
 * ```ts
 * buildPriceValues(PRICE_ROWS)['PL-104.price'] // 18.5
 * ```
 */
export function buildPriceValues(rows: readonly GridRow[]): FormValues {
	return Object.freeze(
		Object.fromEntries(
			rows.flatMap((row): ReadonlyArray<readonly [string, string | number]> => {
				const sku = String(row[PRICE_SCHEMA.key] ?? '')
				return [
					[`${sku}.name`, String(row.name ?? '')],
					[`${sku}.category`, String(row.category ?? '')],
					[`${sku}.price`, Number(row.price ?? 0)],
					[`${sku}.pack`, Number(row.pack ?? 0)],
					[`${sku}.effective`, String(row.effective ?? '')],
				]
			}),
		),
	)
}

/**
 * Extracts the price cell a form field edits from the field's `meta`.
 *
 * @param field - A price form field, or `undefined` for a name the schema does not declare.
 * @returns The cell's row and column, or `undefined` when the field carries no price cell.
 *
 * @example
 * ```ts
 * extractPriceCell({ control: 'text', name: 'PL-104.price', meta: { row: 'PL-104', column: 'price' } }) // { row: 'PL-104', column: 'price' }
 * ```
 */
export function extractPriceCell(field: FormField | undefined): PriceCell | undefined {
	const row = field?.meta?.row
	const column = field?.meta?.column
	return typeof row === 'string' && typeof column === 'string'
		? Object.freeze({ row, column })
		: undefined
}

/**
 * Builds one partial price row for each product a set of changed fields touches.
 *
 * @param values - The form values to write, such as a save receipt's.
 * @param changes - The names of the fields whose values differ from the saved ones.
 * @param schema - The price form's schema, whose fields carry their cells.
 * @returns One frozen row per changed product, in the order the changes name them, carrying its
 * `sku` and each changed cell. A name the schema does not declare, and a value the table cannot hold,
 * write nothing.
 *
 * @example
 * ```ts
 * const schema = buildPriceSchema(PRICE_ROWS)
 * buildPricePatches({ 'PL-104.price': 19.25 }, new Set(['PL-104.price']), schema) // [{ sku: 'PL-104', price: 19.25 }]
 * ```
 */
export function buildPricePatches(
	values: FormValues,
	changes: ReadonlySet<string>,
	schema: FormSchema,
): readonly GridRow[] {
	const fields = new Map(schema.fields.map((field) => [field.name, field]))
	const cells = [...changes].flatMap((name) => {
		const cell = extractPriceCell(fields.get(name))
		const value = values[name]
		if (cell === undefined || (typeof value !== 'string' && typeof value !== 'number')) return []
		return [{ cell, written: value }]
	})
	return Object.freeze(
		[...new Set(cells.map(({ cell }) => cell.row))].map((row) =>
			Object.freeze(
				Object.fromEntries<GridCell>([
					[PRICE_SCHEMA.key, row],
					...cells
						.filter(({ cell }) => cell.row === row)
						.map(({ cell, written }): readonly [string, GridCell] => [cell.column, written]),
				]),
			),
		),
	)
}

/**
 * Describes the price list's unsaved changes: how many, across how many products, how many of
 * those products the view leaves out, and how many cells need a fix.
 *
 * @param cells - The changed cells, one per changed field.
 * @param view - The keys of the products the table shows.
 * @param invalid - The number of cells whose refusal shows.
 * @returns `No unsaved changes.` with nothing changed, otherwise the count sentence, each count
 * worded in its singular for one, followed by an out-of-view sentence and a fix sentence where
 * either count is more than zero.
 *
 * @example
 * ```ts
 * describePriceChanges([{ row: 'PL-101', column: 'price' }, { row: 'PL-107', column: 'pack' }], new Set(['PL-101']), 1)
 * // '2 unsaved changes in 2 products. 1 product is out of view. 1 cell needs a fix.'
 * ```
 */
export function describePriceChanges(
	cells: readonly PriceCell[],
	view: ReadonlySet<string>,
	invalid: number,
): string {
	const products = new Set(cells.map((cell) => cell.row))
	const hidden = [...products].filter((row) => !view.has(row)).length
	return [
		cells.length === 0
			? 'No unsaved changes.'
			: `${cells.length} unsaved ${cells.length === 1 ? 'change' : 'changes'} in ${products.size} ${products.size === 1 ? 'product' : 'products'}.`,
		hidden === 0 ? '' : `${hidden} ${hidden === 1 ? 'product is' : 'products are'} out of view.`,
		invalid === 0 ? '' : `${invalid} ${invalid === 1 ? 'cell needs' : 'cells need'} a fix.`,
	]
		.filter((sentence) => sentence !== '')
		.join(' ')
}

/**
 * Patches a retained price row: draws its cells on the first call, and writes its read-only text.
 *
 * @param element - Binding-owned row.
 * @param row - The saved price row.
 * @remarks
 * The first call draws `PRICE_ROW_TEMPLATE`, gives each cell its top-edge rule, fills the Category
 * select from `PRICE_CATEGORIES`, ids the SKU span `prices-sku-SKU`, names each control
 * `SKU.COLUMN`, and appends the SKU span to the control's `aria-labelledby`, so a control reads
 * such as "Price (required) PL-104". Every call writes the SKU and the quantity on hand. The controls'
 * values belong to the price form, so no call writes one.
 */
export function renderPriceRow(element: HTMLTableRowElement, row: GridRow): void {
	const sku = String(row[PRICE_SCHEMA.key] ?? '')
	if (element.cells.length === 0) {
		element.innerHTML = PRICE_ROW_TEMPLATE
		for (const cell of element.cells) cell.classList.add('border-top', 'border-bottom-0')
		element
			.querySelector('select')
			?.append(
				...PRICE_CATEGORIES.map((value) =>
					Object.assign(element.ownerDocument.createElement('option'), { value, text: value }),
				),
			)
		const header = element.querySelector('[data-price-sku]')
		if (header !== null) header.id = `prices-sku-${sku}`
		for (const control of element.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
			'[data-price-cell]',
		)) {
			control.name = `${sku}.${control.getAttribute('data-price-cell') ?? ''}`
			control.setAttribute(
				'aria-labelledby',
				`${control.getAttribute('aria-labelledby') ?? ''} prices-sku-${sku}`.trim(),
			)
		}
	}
	const label = element.querySelector('[data-price-sku]')
	if (label !== null) label.textContent = sku
	const stock = element.querySelector('[data-price-stock]')
	if (stock !== null) stock.textContent = String(row.stock ?? '')
}

/**
 * Collects every class name at the leaves of a registry tree, in key order.
 *
 * @param tree - A class name, or a group whose members are names or groups.
 * @returns The leaf names in depth-first key order, duplicates included.
 * @throws An `Error` when a node is neither a string nor a non-null object.
 *
 * @example
 * ```ts
 * collectNames({ btn: { base: 'btn', primary: 'btn-primary' } }) // ['btn', 'btn-primary']
 * ```
 */
export function collectNames(tree: unknown): readonly string[] {
	if (typeof tree === 'string') return [tree]
	if (typeof tree !== 'object' || tree === null) {
		throw new Error('A registry node is neither a class name nor a group')
	}
	return Object.values(tree).flatMap((node: unknown) => collectNames(node))
}

/**
 * Returns the first ownership row whose prefix, and values when the row lists them, match a class
 * name.
 *
 * @param name - The class name to route.
 * @param owners - The ownership rows in match order.
 * @returns The first row whose prefix equals the name or precedes a hyphen in it and, for a row
 * with `values`, whose values hold the name's value as `parseUtility` reads it with no family; or
 * `undefined` when no row matches.
 *
 * @example
 * ```ts
 * const owners = [
 * 	{ prefix: 'btn-check', section: 'checks-radios' },
 * 	{ prefix: 'btn', section: 'buttons' },
 * ]
 * matchOwner('btn-check', owners)?.section // 'checks-radios'
 * matchOwner('btn', owners)?.section // 'buttons'
 * matchOwner('text-md-end', [{ prefix: 'text', values: ['end'], section: 'text' }])?.section // 'text'
 * ```
 */
export function matchOwner(name: string, owners: readonly Owner[]): Owner | undefined {
	return owners.find((owner) => {
		const variant = parseUtility(name, owner.prefix, [])
		return variant !== undefined && (owner.values?.includes(variant.value) ?? true)
	})
}

/**
 * Selects the fixed surface a white, light, black, or dark color token needs to show on.
 *
 * @param name - A class name.
 * @returns `dark` for a `text-`, `border-`, or `link-underline-` token in white, half-opaque
 * white, or light; `light` for one in black, half-opaque black, or dark; `undefined` for every other
 * name, adaptive and subtle tokens included.
 *
 * @remarks
 * The returned value is a color mode, so a frame can carry it as `data-bs-theme` and pair it with
 * the matching `text-bg-*` helper. Those six tokens read the same in both modes and vanish on a page
 * surface of their own tone.
 *
 * @example
 * ```ts
 * selectSurface('text-white-50') // 'dark'
 * selectSurface('border-dark-subtle') // undefined
 * ```
 */
export function selectSurface(name: string): Theme | undefined {
	const tone = /^(?:text|border|link-underline)-(white|light|black|dark)(?:-50)?$/u.exec(name)?.[1]
	if (tone === undefined) return undefined
	return tone === 'white' || tone === 'light' ? 'dark' : 'light'
}

/**
 * Parses a class name into its infix column and value row within one family.
 *
 * @param name - The class name to parse.
 * @param prefix - The family prefix the name extends.
 * @param family - Every name of the family, which settles a trailing infix segment.
 * @returns The variant, or `undefined` when the name neither equals nor extends the prefix.
 *
 * @remarks
 * An infix segment directly after the prefix is the column when another segment follows it. A
 * trailing infix segment is the column only when the family also names that infix with a value, so
 * `col-sm` is the `sm` column of the `col` family while `shadow-sm` is the `sm` value of the
 * `shadow` family.
 *
 * @example
 * ```ts
 * parseUtility('d-md-none', 'd', ['d-none', 'd-md-none']) // { breakpoint: 'md', value: 'none' }
 * parseUtility('shadow-sm', 'shadow', ['shadow', 'shadow-sm']) // { breakpoint: undefined, value: 'sm' }
 * ```
 */
export function parseUtility(
	name: string,
	prefix: string,
	family: readonly string[],
): Variant | undefined {
	if (name === prefix) return { breakpoint: undefined, value: '' }
	if (!name.startsWith(`${prefix}-`)) return undefined
	const rest = name.slice(prefix.length + 1)
	const [head, ...tail] = rest.split('-')
	const breakpoint = BREAKPOINTS.find((candidate) => candidate === head)
	if (breakpoint === undefined) return { breakpoint: undefined, value: rest }
	if (tail.length > 0) return { breakpoint, value: tail.join('-') }
	return family.some((member) => member.startsWith(`${prefix}-${breakpoint}-`))
		? { breakpoint, value: '' }
		: { breakpoint: undefined, value: rest }
}

/**
 * Resolves a stored or pressed theme value to the theme pack it names.
 *
 * @param value - The stored or pressed string, or `null` when nothing is stored.
 * @returns The `PACKS` value equal to `value`, or `undefined` when no pack carries it.
 *
 * @example
 * ```ts
 * resolvePack('onehalf') // 'onehalf'
 * resolvePack('onehalf-dark') // undefined
 * ```
 */
export function resolvePack(value: string | null): Pack | undefined {
	return PACKS.find((choice) => choice.value === value)?.value
}

/**
 * Describes the selected color mode and theme pack as the status line reads them.
 *
 * @param theme - The selected color mode.
 * @param pack - The selected theme pack. Omit it when Bootstrap's own look applies.
 * @returns The color mode's button label, then `color mode`, then `with the`, the pack's button
 * label, and `theme` when a pack is given.
 *
 * @example
 * ```ts
 * describeState('dark') // 'Dark color mode'
 * describeState('light', 'onehalf') // 'Light color mode with the One Half theme'
 * ```
 */
export function describeState(theme: Theme, pack?: Pack): string {
	const mode = `${THEMES.find((choice) => choice.value === theme)?.label ?? theme} color mode`
	if (pack === undefined) return mode
	return `${mode} with the ${PACKS.find((choice) => choice.value === pack)?.label ?? pack} theme`
}

/**
 * Describes how many destinations a contents or Go to query matches.
 *
 * @param count - The number of matching destinations.
 * @param query - The typed query.
 * @returns An empty string for a blank query, `No matching sections` when nothing matches,
 * `1 matching section` for one, and `N matching sections` otherwise, which the contents search
 * also writes.
 *
 * @example
 * ```ts
 * describeSections(2, 'board') // '2 matching sections'
 * ```
 */
export function describeSections(count: number, query: string): string {
	if (query.trim() === '') return ''
	if (count === 0) return 'No matching sections'
	return count === 1 ? '1 matching section' : `${count} matching sections`
}

/**
 * Collects each class name under the first ownership row that matches it.
 *
 * @param names - The class names to route.
 * @param owners - The ownership rows in match order.
 * @returns Every row in its given order, each with the names it owns in their given order; a row
 * no name reaches maps to an empty list, and a name no row matches appears nowhere.
 *
 * @example
 * ```ts
 * const owners = [{ prefix: 'btn', section: 'buttons' }]
 * collectFamilies(['btn', 'btn-sm', 'card'], owners).get(owners[0]) // ['btn', 'btn-sm']
 * ```
 */
export function collectFamilies(
	names: readonly string[],
	owners: readonly Owner[],
): ReadonlyMap<Owner, readonly string[]> {
	const families = new Map<Owner, string[]>(owners.map((owner) => [owner, []]))
	for (const name of names) {
		const owner = matchOwner(name, owners)
		if (owner !== undefined) families.get(owner)?.push(name)
	}
	return families
}

/**
 * Collects one family's names into a matrix of value rows against infix columns.
 *
 * @param names - The family's names in registry order.
 * @param prefix - The family prefix.
 * @returns The base column when any name has no infix, then every infix the names use in
 * `BREAKPOINTS` order, and one row per value in order of first appearance.
 *
 * @remarks
 * A name that does not extend the prefix is left out.
 *
 * @example
 * ```ts
 * collectMatrix(['d-none', 'd-md-none'], 'd')
 * // { columns: [undefined, 'md'], rows: [{ value: 'none', names: ['d-none', 'd-md-none'] }] }
 * ```
 */
export function collectMatrix(names: readonly string[], prefix: string): Matrix {
	const placed = names.flatMap((name) => {
		const variant = parseUtility(name, prefix, names)
		return variant === undefined ? [] : [{ name, variant }]
	})
	const columns: Array<Breakpoint | undefined> = [
		...(placed.some(({ variant }) => variant.breakpoint === undefined) ? [undefined] : []),
		...BREAKPOINTS.filter((breakpoint) =>
			placed.some(({ variant }) => variant.breakpoint === breakpoint),
		),
	]
	const values = [...new Set(placed.map(({ variant }) => variant.value))]
	const rows = values.map((value): MatrixRow => ({
		value,
		names: columns.map(
			(column) =>
				placed.find(({ variant }) => variant.value === value && variant.breakpoint === column)
					?.name,
		),
	}))
	return { columns, rows }
}

/**
 * Renders the class pattern a matrix figure's caption lists.
 *
 * @param prefix - The family prefix.
 * @param matrix - The family's matrix.
 * @returns The prefix alone when every value is empty, `PREFIX-{value}` for a base-only family,
 * and `PREFIX-{breakpoint}-{value}` when the family ships infixes.
 *
 * @example
 * ```ts
 * renderPattern('d', { columns: [undefined, 'md'], rows: [] }) // 'd-{breakpoint}-{value}'
 * ```
 */
export function renderPattern(prefix: string, matrix: Matrix): string {
	const responsive = matrix.columns.some((column) => column !== undefined)
	if (matrix.rows.length > 0 && matrix.rows.every((row) => row.value === '')) {
		return responsive ? `${prefix}-{breakpoint}` : prefix
	}
	return responsive ? `${prefix}-{breakpoint}-{value}` : `${prefix}-{value}`
}

/**
 * Collects the top-level figures of a rendered section: the exhibits its chrome frames.
 *
 * @param root - The section, or any element, whose figures to read.
 * @returns Every `figure[aria-labelledby]` inside `root`, in document order, that has no `figure`,
 * `[role="region"]`, or `.card-body` ancestor inside `root`.
 *
 * @remarks
 * A figure inside a specimen's card body, inside another figure, or inside a scrolling region such
 * as the JavaScript demo is part of that exhibit, so it is left out.
 *
 * @example
 * ```ts
 * const section = document.createElement('section')
 * section.innerHTML =
 * 	'<figure aria-labelledby="a-title"><div class="card-body"><figure aria-labelledby="b-title"></figure></div></figure>'
 * collectFigures(section).length // 1
 * ```
 */
export function collectFigures(root: Element): readonly HTMLElement[] {
	return [...root.querySelectorAll<HTMLElement>('figure[aria-labelledby]')].filter((figure) => {
		const outer = figure.parentElement?.closest('figure, [role="region"], .card-body')
		return outer === null || outer === undefined || !root.contains(outer)
	})
}

/**
 * Builds one HTML element carrying the given classes and text.
 *
 * @param document - The document that owns the element.
 * @param tag - The element's tag name.
 * @param classes - Space-separated class names; a repeated name is added once. Default: none.
 * @param text - The element's text content. Default: none.
 * @returns The detached element.
 *
 * @example
 * ```ts
 * buildElement(document, 'p', 'small mb-0', 'Ready').outerHTML // '<p class="small mb-0">Ready</p>'
 * ```
 */
export function buildElement<TTag extends keyof HTMLElementTagNameMap>(
	document: Document,
	tag: TTag,
	classes = '',
	text?: string,
): HTMLElementTagNameMap[TTag] {
	const element = document.createElement(tag)
	const tokens = classes.split(' ').filter((token) => token !== '')
	if (tokens.length > 0) element.classList.add(...tokens)
	if (text !== undefined) element.textContent = text
	return element
}

/**
 * Builds the detached tree rows a lazy parent answers its child request with.
 *
 * @param document - The document that owns the rows.
 * @param level - The `aria-level` every row takes.
 * @param labels - The row labels in order.
 * @returns One `div.list-group-item.list-group-item-action` with `role="treeitem"` and the level per
 * label, in the given order; none for no label.
 *
 * @example
 * ```ts
 * createTreeRows(document, 2, ['Baltic sailings']).map((row) => row.getAttribute('aria-level')) // ['2']
 * ```
 */
export function createTreeRows(
	document: Document,
	level: number,
	labels: readonly string[],
): readonly HTMLElement[] {
	return labels.map((label) => {
		const row = buildElement(document, 'div', 'list-group-item list-group-item-action', label)
		row.setAttribute('role', 'treeitem')
		row.setAttribute('aria-level', String(level))
		return row
	})
}

/**
 * Describes the consignment rows a page of the Data tables reference shows.
 *
 * @param range - The visible bounds, the total, and the page the binding reports.
 * @returns `No matching consignments` for an empty view, otherwise the first and last row, the
 * total, and the page, such as `1–3 of 5 · Page 1`.
 *
 * @example
 * ```ts
 * describeConsignments({ first: 1, last: 3, count: 5, page: 1, pages: 2, limit: 3 }) // '1–3 of 5 · Page 1'
 * ```
 */
export function describeConsignments(range: GridRange): string {
	return range.count === 0
		? 'No matching consignments'
		: `${range.first}–${range.last} of ${range.count} · Page ${range.page}`
}

/**
 * Writes a status sentence into the state line of the figure that holds a tree row, as `writeState` does.
 *
 * @param node - A row, or any element, inside the figure.
 * @param text - The sentence the line reads.
 * @param tone - The theme color of the state, as `paintState` takes it.
 *
 * @remarks
 * A page without a state line changes nothing. A node outside any figure takes the first state line of
 * the page. Words that the line already holds leave it empty until the next frame writes them again, so
 * a screen reader speaks an outcome that repeats. A sentence that arrives before that frame stays.
 *
 * @example
 * ```ts
 * writeTreeStatus(row, '2 folders opened', 'secondary')
 * ```
 */
export function writeTreeStatus(node: HTMLElement, text: string, tone: SpecimenTone): void {
	const line = findExample(node).querySelector<HTMLElement>('[data-tone]')
	const words = line?.children[1]
	if (!line || words?.textContent !== text) {
		if (line) writeState(line, text, tone)
		return
	}
	words.textContent = ''
	requestAnimationFrame(() => {
		if (words.textContent === '') writeState(line, text, tone)
	})
}

/**
 * Chooses the status sentence that names why the browser refused a screen lock request.
 *
 * @param refusal - The page facts read when the refusal arrived.
 * @returns The first reason that applies, in this order: an insecure context; a missing screen
 * lock, read from an `Error` named `NotSupportedError` or from `unsupported`; a permissions policy
 * that blocks the lock, worded for a frame or for the top-level page; a request that started while
 * the page was hidden; otherwise the plain refusal. An `allowed` value of `undefined` never reads
 * as a policy refusal.
 *
 * @example
 * ```ts
 * const refusal: WakeRefusal = {
 * 	error: new DOMException('Access to Screen Wake Lock features is disallowed', 'NotAllowedError'),
 * 	protocol: 'https:',
 * 	secure: true,
 * 	unsupported: false,
 * 	framed: true,
 * 	allowed: false,
 * 	visibility: 'visible',
 * 	agent: 'Dispatch Tablet',
 * 	permission: undefined,
 * }
 * describeWakeRefusal(refusal) // 'Screen lock refused: the app showing this page withholds it'
 * ```
 */
export function describeWakeRefusal(refusal: WakeRefusal): string {
	if (!refusal.secure) return WAKE_STATUS.insecure
	if ((isError(refusal.error) && refusal.error.name === 'NotSupportedError') || refusal.unsupported)
		return WAKE_STATUS.unsupported
	if (refusal.allowed === false) return refusal.framed ? WAKE_STATUS.framed : WAKE_STATUS.policy
	if (refusal.visibility === 'hidden') return WAKE_STATUS.hidden
	return WAKE_STATUS.refused
}

/**
 * Renders the detail lines that print the facts behind a refused screen lock request.
 *
 * @param refusal - The page facts read when the refusal arrived.
 * @returns `error name: NAME` for an `Error` and `error name: unknown` otherwise, then
 * `location.protocol`, `isSecureContext`, whether `navigator.wakeLock` is undefined, whether `self`
 * is `top`, the policy answer or `unknown`, the visibility at request, and `navigator.userAgent`,
 * each as `LABEL: VALUE`; the permission state follows last when `permission` is defined.
 *
 * @example
 * ```ts
 * const refusal: WakeRefusal = {
 * 	error: new DOMException('Wake Lock permission request denied', 'NotAllowedError'),
 * 	protocol: 'https:',
 * 	secure: true,
 * 	unsupported: false,
 * 	framed: false,
 * 	allowed: undefined,
 * 	visibility: 'visible',
 * 	agent: 'Dispatch Tablet',
 * 	permission: 'denied',
 * }
 * renderWakeRefusal(refusal)[5] // 'featurePolicy screen-wake-lock: unknown'
 * renderWakeRefusal(refusal)[8] // 'permission screen-wake-lock: denied'
 * ```
 */
export function renderWakeRefusal(refusal: WakeRefusal): readonly string[] {
	const error = refusal.error
	return [
		`error name: ${isError(error) ? error.name : 'unknown'}`,
		`location.protocol: ${refusal.protocol}`,
		`isSecureContext: ${refusal.secure}`,
		`navigator.wakeLock === undefined: ${refusal.unsupported}`,
		`self === top: ${!refusal.framed}`,
		`featurePolicy screen-wake-lock: ${refusal.allowed ?? 'unknown'}`,
		`visibilityState at request: ${refusal.visibility}`,
		`navigator.userAgent: ${refusal.agent}`,
		...(refusal.permission === undefined
			? []
			: [`permission screen-wake-lock: ${refusal.permission}`]),
	]
}

/**
 * Disables or enables a button, handing focus to another element before it disables the one that
 * holds it.
 *
 * @param button - The button to disable or enable.
 * @param held - If `true`, disables the button; if `false`, enables it.
 * @param heir - The element that takes focus when `held` is `true` and the button holds it. Without
 * one, a disabled button that held focus drops it to the page.
 *
 * @remarks
 * A disabled control cannot keep focus, so the person pressing it would lose their place; the heir
 * keeps it where the work continues.
 *
 * @example
 * ```ts
 * holdButton(save, true, field) // field takes focus when save held it
 * ```
 */
export function holdButton(
	button: HTMLButtonElement,
	held: boolean,
	heir?: HTMLElement | null,
): void {
	if (held && !button.disabled && button.ownerDocument.activeElement === button) heir?.focus()
	button.disabled = held
}

/**
 * Finds the element that holds the parts of one example: its controls, its state line, and its panes.
 *
 * @param part - An element of the example.
 * @returns The figure around the part, or the body where the example stands in a page of its own.
 *
 * @example
 * ```ts
 * findExample(button).querySelector('[role="status"]')
 * ```
 */
export function findExample(part: Element): HTMLElement {
	return part.closest('figure') ?? part.ownerDocument.body
}

/**
 * Empties every stack of toasts but one. The stacks of a page stand in one corner, so an admission to
 * one of them takes the corner from the others.
 *
 * @param toasters - The engine of each stack.
 * @param stack - The stack that takes the corner.
 *
 * @example
 * ```ts
 * clearStacks(toasters, stack) // each other stack is empty
 * ```
 */
export function clearStacks(
	toasters: ReadonlyMap<HTMLElement, VeneerToasterInterface>,
	stack: HTMLElement,
): void {
	for (const [other, toaster] of toasters) if (other !== stack) toaster.clear()
}

/**
 * Paints a Reset button that asks for a second press: the danger fill while it is armed.
 *
 * @param reset - The button, which wears `btn-body` or `btn-danger`.
 * @param armed - If `true`, the button takes the danger fill; if `false`, it takes its resting class.
 *
 * @example
 * ```ts
 * fillReset(reset, true) // btn btn-danger
 * ```
 */
export function fillReset(reset: HTMLButtonElement, armed: boolean): void {
	reset.classList.toggle('btn-danger', armed)
	reset.classList.toggle('btn-body', !armed)
}

/**
 * Collects the sortable command buttons that have nowhere to move their row.
 *
 * @param root - The element whose `data-vn-drag` lists to read.
 * @returns The `button[command]` of each list row that would move nothing: `--previous` and
 * `--first` on a list's first row, `--next` and `--last` on its last row, `--backward` on a row of
 * the first list of its group or of a list outside every group, and `--forward` on a row of the last
 * list of its group. A group is the lists that share one non-empty `data-vn-drag` value, in
 * document order.
 *
 * @example
 * ```ts
 * collectIdleCommands(section).map((button) => button.getAttribute('aria-label'))
 * // ['Move Review orders up', 'Move Confirm dispatch down', ...]
 * ```
 */
export function collectIdleCommands(root: ParentNode): readonly HTMLButtonElement[] {
	const hosts = [...root.querySelectorAll<HTMLElement>('[data-vn-drag]')]
	return hosts.flatMap((host) => {
		const group = host.getAttribute('data-vn-drag') ?? ''
		const peers =
			group === '' ? [host] : hosts.filter((peer) => peer.getAttribute('data-vn-drag') === group)
		const rows = [...host.children]
		return [...host.querySelectorAll<HTMLButtonElement>('button[command]')].filter((button) => {
			if (button.closest('[data-vn-drag]') !== host) return false
			const row = rows.findIndex((child) => child.contains(button))
			const command = button.getAttribute('command')
			if (command === '--previous' || command === '--first') return row === 0
			if (command === '--next' || command === '--last') return row === rows.length - 1
			if (command === '--backward') return host === peers[0]
			if (command === '--forward') return host === peers.at(-1)
			return false
		})
	})
}

/**
 * Disables the sortable command buttons that have nowhere to move their row and enables the rest.
 *
 * @param root - The element whose `data-vn-drag` lists and command buttons to sync.
 *
 * @remarks
 * A button that holds focus when it becomes idle hands focus to its row's grip, the first
 * `[draggable="true"]` handle in the row, so a keyboard user stays on the row they moved.
 *
 * @example
 * ```ts
 * syncCommands(section) // the first row's Up and the last row's Down are disabled
 * ```
 */
export function syncCommands(root: ParentNode): void {
	const idle = new Set(collectIdleCommands(root))
	for (const button of root.querySelectorAll<HTMLButtonElement>('button[command]')) {
		const row = button.closest('[data-vn-drag] > *')
		holdButton(button, idle.has(button), row?.querySelector<HTMLElement>('[draggable="true"]'))
	}
}

/**
 * Makes each figure cell that would stand alone in its row span the grid.
 *
 * @param cells - The figure cells of one row, in order, each holding a card or a bare figure.
 *
 * @remarks
 * A cell holding a display heading spans the grid. Every run of cells between spanning cells pairs
 * off from its start, and the cell left over in a run of odd length spans the grid too.
 *
 * @example
 * ```ts
 * widenStrayCells([...row.children]) // the unpaired final cell gains `col-12 col-xl-12`
 * ```
 */
export function widenStrayCells(cells: readonly Element[]): void {
	for (const cell of cells) {
		if (cell.querySelector('[class*="display-"]') !== null)
			cell.classList.add('col-12', 'col-xl-12')
	}
	const wide = cells.map(
		(cell) => cell.classList.contains('col-12') || cell.classList.contains('col-xl-12'),
	)
	for (const [index, cell] of cells.entries()) {
		if (wide[index] === true || wide[index + 1] === false) continue
		if ((index - wide.lastIndexOf(true, index)) % 2 === 1) cell.classList.add('col-12', 'col-xl-12')
	}
}

/**
 * Finds the first id in a figure id's `-figure` chain that no element of the root holds.
 *
 * @param root - The element whose descendants' ids the result avoids.
 * @param id - The id to start from.
 * @returns `id`, or `id` with `-figure` appended as many times as it takes to be free.
 *
 * @example
 * ```ts
 * resolveFigureId(section, 'tokens') // 'tokens-figure' while another element holds `tokens`
 * ```
 */
export function resolveFigureId(root: Element, id: string): string {
	return root.querySelector(`#${CSS.escape(id)}`) === null
		? id
		: resolveFigureId(root, `${id}-figure`)
}

/**
 * Maps each id that the fragments author to the section whose fragment holds it.
 *
 * @param fragments - The markup of each fragment, under the id of its section.
 * @returns The section id under each authored element id. The first fragment that holds an id owns it.
 *
 * @example
 * ```ts
 * scanFragments({ badge: '<span id="badge-count">4</span>' }).get('badge-count') // 'badge'
 * ```
 */
export function scanFragments(
	fragments: Readonly<Record<string, string>>,
): ReadonlyMap<string, string> {
	return new Map(
		Object.entries(fragments)
			.flatMap(([section, markup]) =>
				Array.from(
					markup.matchAll(/<[a-z][^<>]*?\sid="([^"]+)"/gu),
					([, id = '']): [string, string] => [id, section],
				),
			)
			.toReversed(),
	)
}

/**
 * Infers the section whose screen holds an id, before that screen is built.
 *
 * @param id - The id a hash names.
 * @param index - The section id under each authored id, as `scanFragments` returns it.
 * @param sections - The sections to choose from.
 * @returns The section that the id names, or whose fragment authors it or the id with `-title` after
 * it. Any other id drops its last hyphenated part until one of these answers, because `createSection`
 * names a figure after its title and extends the id of a section or a figure with a hyphen.
 * `undefined` when none ever answers.
 *
 * @example
 * ```ts
 * inferSection('spacing-tab-top', new Map(), SECTIONS)?.id // 'spacing'
 * ```
 */
export function inferSection(
	id: string,
	index: ReadonlyMap<string, string>,
	sections: readonly Section[],
): Section | undefined {
	const name = index.get(id) ?? index.get(`${id}-title`)
	const owner =
		sections.find((section) => section.id === id) ?? sections.find((section) => section.id === name)
	const end = id.lastIndexOf('-')
	return owner ?? (end === -1 ? undefined : inferSection(id.slice(0, end), index, sections))
}

/**
 * Finds the first untitled file name the workspace does not hold.
 *
 * @param held - Answers whether the workspace already holds a name.
 * @param sequence - The number to try first. Default: 1.
 * @returns `untitled-N.txt` for the smallest `N` from `sequence` that `held` refuses.
 *
 * @example
 * ```ts
 * resolveUntitledName((name) => name === 'untitled-1.txt') // 'untitled-2.txt'
 * ```
 */
export function resolveUntitledName(held: (name: string) => boolean, sequence = 1): string {
	const name = `untitled-${sequence}.txt`
	return held(name) ? resolveUntitledName(held, sequence + 1) : name
}

/**
 * Shows one pane of a level swap, whose cell keeps the size of its largest pane.
 *
 * @param level - The `level` element whose children are the panes. An absent element changes nothing.
 * @param index - The position of the pane to show; every other pane loses `active`.
 *
 * @example
 * ```ts
 * showPane(button.querySelector('.level'), 1) // the second label shows
 * ```
 */
export function showPane(level: Element | null | undefined, index: number): void {
	for (const [position, pane] of [...(level?.children ?? [])].entries())
		pane.classList.toggle('active', position === index)
}

/**
 * Paints the tint of a state surface and the glyph that names the same state.
 *
 * @param surface - The element that wears the tint and holds the tone in `data-tone`.
 * @param glyph - The element that wears the `status-dot`, or the spinner while the work runs.
 * @param tone - The theme color of the state. Without one, the surface takes no tint and the glyph
 * hides in its place.
 * @param busy - If `true`, the glyph is a small spinner; if `false`, it is a dot. Default: `false`.
 *
 * @remarks
 * The `secondary` tone keeps its glyph and takes no fill, so a line at rest reads as space.
 *
 * @example
 * ```ts
 * paintState(badge, dot, 'success') // bg-success-subtle, text-success-emphasis, status-dot-success
 * ```
 */
export function paintState(
	surface: HTMLElement,
	glyph: Element,
	tone?: SpecimenTone,
	busy = false,
): void {
	const held = surface.dataset.tone
	surface.classList.remove(`bg-${held}-subtle`, `text-${held}-emphasis`)
	glyph.classList.remove(`status-dot-${held}`)
	glyph.classList.toggle('status-dot', !busy)
	glyph.classList.toggle('spinner-border', busy)
	glyph.classList.toggle('spinner-border-sm', busy)
	glyph.classList.toggle('invisible', tone === undefined)
	surface.dataset.tone = tone ?? ''
	if (tone === undefined) return
	surface.classList.toggle(`bg-${tone}-subtle`, tone !== 'secondary')
	surface.classList.add(`text-${tone}-emphasis`)
	if (!busy) glyph.classList.add(`status-dot-${tone}`)
}

/**
 * Writes a state line: its tint, its glyph, and its words.
 *
 * @param line - The line, whose first child is the glyph and whose second is the live region.
 * @param text - The words of the state. Equal words change nothing, so the live region speaks each
 * state one time.
 * @param tone - The theme color of the state, as `paintState` takes it.
 * @param busy - If `true`, the glyph is a small spinner; if `false`, it is a dot. Default: `false`.
 *
 * @example
 * ```ts
 * writeState(line, 'Saved at 09:40', 'success')
 * ```
 */
export function writeState(
	line: HTMLElement,
	text: string,
	tone?: SpecimenTone,
	busy = false,
): void {
	const [glyph, words] = line.children
	if (glyph === undefined || words === undefined || words.textContent === text) return
	paintState(line, glyph, tone, busy)
	words.textContent = text
}

/**
 * Reads the local time of day as the 24-hour clock shows it.
 *
 * @returns The hour and the minute, such as `09:40`.
 *
 * @example
 * ```ts
 * readClock() // '09:40'
 * ```
 */
export function readClock(): string {
	return new Date().toTimeString().slice(0, 5)
}

/**
 * Stands for an application's request: runs a callback 600 ms later unless the signal aborts first.
 *
 * @param signal - The lifetime of the specimen that waits for the answer.
 * @param execute - The work that the answer starts.
 *
 * @example
 * ```ts
 * delayAnswer(lifetime.signal, () => writeState(line, 'Saved', 'success'))
 * ```
 */
export function delayAnswer(signal: AbortSignal, execute: () => void): void {
	const timer = window.setTimeout(execute, 600)
	signal.addEventListener('abort', () => window.clearTimeout(timer), { once: true })
}

/**
 * Describes the matches of a suggestion list in the noun of its field, for a screen reader.
 *
 * @param nouns - The singular and the plural of the noun, parted by a comma.
 * @param count - Number of options that match and can be picked.
 * @param query - The text in the field.
 * @param barred - Number of disabled options that match. Default: 0.
 * @returns An empty string for a blank text, `No ports`, `1 port`, or `2 ports`, with `, not available` where disabled options alone match.
 *
 * @example
 * ```ts
 * describeMatches('port,ports', 2, 'gd') // '2 ports'
 * ```
 */
export function describeMatches(nouns: string, count: number, query: string, barred = 0): string {
	if (query.trim() === '') return ''
	const [one = '', many = one] = nouns.split(',')
	const shown = count === 0 ? barred : count
	if (shown === 0) return `No ${many}`
	return `${shown} ${shown === 1 ? one : many}${count === 0 ? ', not available' : ''}`
}

/**
 * Describes the result of a command palette, where an empty result speaks the words the list shows.
 *
 * @param words - The text of the palette's `data-vn-empty` row.
 * @param count - Number of options that match and can be chosen.
 * @param query - The text in the field.
 * @param barred - Number of disabled options that match. Default: 0.
 * @param more - If `true`, the limit holds further matches back; if `false`, every match shows.
 * Default: `false`.
 * @returns The words in one line where nothing matches a typed text, and the sentence of
 * `describeListboxCount` otherwise.
 *
 * @example
 * ```ts
 * describeFound('No port has those words.', 0, 'xq') // 'No port has those words.'
 * ```
 */
export function describeFound(
	words: string,
	count: number,
	query: string,
	barred = 0,
	more = false,
): string {
	return query.trim() !== '' && count + barred === 0
		? words.replace(/\s+/gu, ' ').trim()
		: describeListboxCount(count, query, barred, more)
}

/**
 * Infers the name of the key that a shortcut holds down on the person's keyboard.
 *
 * @param agent - The browser's `navigator.userAgent`.
 * @returns `⌘` for a browser on an Apple system, and `Ctrl` for every other browser.
 *
 * @example
 * ```ts
 * inferModifier('Mozilla/5.0 (Windows NT 10.0; Win64; x64)') // 'Ctrl'
 * ```
 */
export function inferModifier(agent: string): string {
	return /Mac/u.test(agent) ? '⌘' : 'Ctrl'
}

/**
 * Answers the press of a submit button where the browser holds submissions back, as it does in a
 * frame whose `sandbox` leaves `allow-forms` out.
 *
 * @remarks
 * Such a frame drops a submission before the `submit` event, so the page hears nothing. A probe form
 * reads whether the event arrives. Where it does, this helper listens to nothing. Where it does not,
 * each press that no listener prevented checks the form and dispatches the event on it, and no
 * request leaves the page.
 * @param root - A connected element of the page that holds the forms.
 * @param signal - Releases the listener at its abort.
 *
 * @example
 * ```ts
 * bindSubmission(document.body, lifetime.signal)
 * ```
 */
export function bindSubmission(root: HTMLElement, signal: AbortSignal): void {
	const view = root.ownerDocument.defaultView
	if (view === null) return
	const probe = root.ownerDocument.createElement('form')
	probe.hidden = true
	probe.addEventListener('submit', (event) => {
		event.preventDefault()
		event.stopPropagation()
		probe.remove()
	})
	root.append(probe)
	probe.requestSubmit()
	// The event that arrives takes the probe away.
	if (!probe.isConnected) return
	probe.remove()
	// The window hears a press last, after every listener that can prevent it.
	view.addEventListener(
		'click',
		(event) => {
			const submitter = isRealmElement(event.target)
				? event.target.closest<HTMLButtonElement | HTMLInputElement>('button, input')
				: null
			const form = submitter?.form
			if (
				event.defaultPrevented ||
				!submitter ||
				!form ||
				!/^(submit|image)$/u.test(submitter.type)
			)
				return
			event.preventDefault()
			if (form.noValidate || submitter.formNoValidate || form.reportValidity())
				form.dispatchEvent(
					new view.SubmitEvent('submit', { bubbles: true, cancelable: true, submitter }),
				)
		},
		{ signal },
	)
}

/**
 * Reads the authored markup of an example, as a person reads and edits it.
 *
 * @param element - The element whose markup to read, from the parsed fragment.
 * @param whole - If `true`, the markup holds the element itself; if `false`, what stands inside it.
 * @param symbols - The icons that the markup refers to. Default: none.
 * @returns The markup with two spaces for each level, no common indentation, and a numbered fold
 * in place of each path and each `data:` address longer than `PLAYGROUND_FOLD`. A hidden `svg` with
 * the icons ends it where it refers to any.
 *
 * @example
 * ```ts
 * readSource(template.content.querySelector('.card-body'), false).text // '<button type="button">…'
 * ```
 */
export function readSource(
	element: Element,
	whole: boolean,
	symbols: readonly Element[] = [],
): PlaygroundSource {
	const copy = element.cloneNode(true)
	const folds: string[] = []
	if (!isRealmElement(copy)) return { text: '', folds }
	const icons = symbols.map((symbol) => symbol.cloneNode(true)).filter(isRealmElement)
	for (const icon of [...copy.querySelectorAll('svg'), ...icons])
		for (const node of [icon, ...icon.querySelectorAll('*')])
			for (const child of [...node.childNodes])
				if (child.nodeType === Node.TEXT_NODE && child.textContent?.trim() === '') child.remove()
	for (const node of [
		copy,
		...copy.querySelectorAll('*'),
		...icons,
		...icons.flatMap((icon) => [...icon.querySelectorAll('*')]),
	])
		for (const { name, value } of [...node.attributes]) {
			if (value.length <= PLAYGROUND_FOLD || (name !== 'd' && !value.startsWith('data:'))) continue
			folds.push(value)
			node.setAttribute(name, `[${name === 'd' ? 'path' : 'data'} ${folds.length}]`)
		}
	const lines = (whole ? copy.outerHTML : copy.innerHTML)
		.replaceAll(PLAYGROUND_SHAPE_END, '/>')
		.replaceAll(/ (?!alt=|value=)([\w-]+)=""/gu, ' $1')
		.split('\n')
		.map((line) => line.trimEnd().replace(/^\t+/u, (tabs) => '  '.repeat(tabs.length)))
	// The first line of a whole element starts at its tag, so the last line tells its depth.
	const depths = lines
		.slice(whole ? -1 : 0)
		.filter((line) => line !== '')
		.map((line) => line.length - line.trimStart().length)
	const depth = Math.min(...depths)
	const text = lines
		.map((line) => (line.startsWith(' ') ? line.slice(depth) : line))
		.join('\n')
		.replaceAll(/\n{2,}/gu, '\n')
		.trim()
	if (icons.length === 0) return { text, folds }
	const sheet = icons.map((icon) => `  ${icon.outerHTML.replaceAll(PLAYGROUND_SHAPE_END, '/>')}`)
	return {
		text: [
			text,
			'<svg class="d-none" aria-hidden="true" focusable="false">',
			...sheet,
			'</svg>',
		].join('\n'),
		folds,
	}
}

/**
 * Collects the icons that an example takes from the icon sheet of its section.
 *
 * @param element - The element that holds the example, from the parsed fragment of the section.
 * @param sheet - The parsed fragment, whose `symbol` elements are the icons.
 * @param script - The script of the example. One that changes an icon needs each icon of the section.
 * @returns The `symbol` elements in the order of the sheet. None for an example that refers to none.
 *
 * @example
 * ```ts
 * collectSymbols(template.content.querySelector('.card-body'), template.content, '')
 * ```
 */
export function collectSymbols(
	element: Element,
	sheet: ParentNode,
	script: string,
): readonly Element[] {
	const names = new Set(
		Array.from(element.querySelectorAll('use'), (use) => use.getAttribute('href')?.slice(1)),
	)
	return names.size === 0
		? []
		: [...sheet.querySelectorAll('symbol')].filter(
				({ id }) => script.includes("'use'") || names.has(id),
			)
}

/**
 * Puts the long values back in the place of their folds.
 *
 * @param text - The markup that the editor holds.
 * @param folds - The long values, in the order of their folds.
 * @returns The whole markup. A fold with no value stays as written.
 *
 * @example
 * ```ts
 * expandSource('<path d="[path 1]"/>', ['M0 0h16']) // '<path d="M0 0h16"/>'
 * ```
 */
export function expandSource(text: string, folds: readonly string[]): string {
	return text.replaceAll(
		/\[(?:path|data) (\d+)\]/gu,
		(fold, index: string) => folds[Number(index) - 1] ?? fold,
	)
}

/**
 * Splits a text into the tokens of one grammar.
 *
 * @param text - The text to split.
 * @param grammar - The pattern to match and the family of each of its groups.
 * @returns The tokens in the order of the text, which join to the text. None for an empty text.
 *
 * @example
 * ```ts
 * tokenizeText('Oslo &rarr;', PLAYGROUND_GRAMMARS.source)
 * // [{ text: 'Oslo ', family: undefined }, { text: '&rarr;', family: 'escape' }]
 * ```
 */
export function tokenizeText(text: string, grammar: PlaygroundGrammar): readonly PlaygroundToken[] {
	return Array.from(text.matchAll(grammar.pattern), (match) => ({
		text: match[0],
		family: grammar.families[match.slice(1).findIndex((group) => group !== undefined)],
	}))
}

/**
 * Splits a markup into the tokens that the playground shows in color.
 *
 * @param text - The markup that the editor holds, complete or half typed.
 * @returns The tokens in the order of the text, which join to the text. None for an empty text.
 *
 * @example
 * ```ts
 * tokenizeSource('<br>').map(({ family }) => family) // ['punctuation', 'tag', 'punctuation']
 * ```
 */
export function tokenizeSource(text: string): readonly PlaygroundToken[] {
	return tokenizeText(text, PLAYGROUND_GRAMMARS.source).flatMap((token) =>
		token.family === 'tag' ? tokenizeText(token.text, PLAYGROUND_GRAMMARS.tag) : [token],
	)
}

/**
 * Checks whether a node of a painted source shows a token as it stands.
 *
 * @param node - The node at the place of the token.
 * @param token - The token to show.
 * @returns True if the node holds the text of the token in the ink of its family; false otherwise,
 * and for no node.
 *
 * @example
 * ```ts
 * matchesToken(document.createTextNode('Oslo'), { text: 'Oslo', family: undefined }) // true
 * ```
 */
export function matchesToken(node: Node | undefined, token: PlaygroundToken): boolean {
	if (node === undefined || node.textContent !== token.text) return false
	if (token.family === undefined) return node.nodeType === Node.TEXT_NODE
	return (
		isRealmElement(node) &&
		node.classList.contains(CLASS_NAMES.veneer.components.syntax[token.family])
	)
}

/**
 * Finds the first tag of a markup that does not stand complete.
 *
 * @param text - The markup that the editor holds.
 * @returns What to repair and on which line, or `undefined` where every element that needs a
 * closing tag has one.
 *
 * @example
 * ```ts
 * inspectSource('<p>One') // 'Line 1: p has no closing tag.'
 * ```
 */
export function inspectSource(text: string): string | undefined {
	const open: Array<readonly [name: string, at: number]> = []
	// A comment holds no tag, so it blanks in its place and keeps its lines.
	const markup = text.replaceAll(/<!--[\s\S]*?-->/gu, (part) => part.replaceAll(/[^\n]/gu, ' '))
	const tags = /<(\/?)([a-z][\w-]*)((?:"[^"]*"|'[^']*'|[^"'<>])*)(>?)/giu
	for (const match of markup.matchAll(tags)) {
		const [, close, word = '', rest = '', end] = match
		const name = word.toLowerCase()
		if (end === '')
			return `Line ${markup.slice(0, match.index).split('\n').length}: ${name} has no end of its tag.`
		if (close === '') {
			if (!PLAYGROUND_VOID.has(name) && !rest.endsWith('/')) open.push([name, match.index])
			continue
		}
		const last = open.pop()
		if (last === undefined)
			return `Line ${markup.slice(0, match.index).split('\n').length}: ${name} closes and never opened.`
		if (last[0] !== name)
			return `Line ${markup.slice(0, last[1]).split('\n').length}: ${last[0]} has no closing tag.`
	}
	const [left] = open
	return left === undefined
		? undefined
		: `Line ${markup.slice(0, left[1]).split('\n').length}: ${left[0]} has no closing tag.`
}

/**
 * Removes from an edited example what runs a script or reaches past the example.
 *
 * @param root - The parsed markup, which this function changes.
 * @returns How many elements and attributes left.
 *
 * @example
 * ```ts
 * cleanSource(template.content) // 1 for '<button onclick="run()">Run</button>'
 * ```
 */
export function cleanSource(root: DocumentFragment): number {
	const refused = [...root.querySelectorAll(PLAYGROUND_REFUSED)]
	for (const element of refused) element.remove()
	const attributes = [...root.querySelectorAll('*')].flatMap((element) =>
		[...element.attributes]
			.filter(({ name, value }) => name.startsWith('on') || /^\s*javascript:/iu.test(value))
			.map(({ name }) => {
				element.removeAttribute(name)
				return name
			}),
	)
	// A frame that holds its own page runs no script there either.
	for (const frame of root.querySelectorAll('iframe[srcdoc]')) frame.setAttribute('sandbox', '')
	return refused.length + attributes.length
}

/**
 * Finds the first id of an example that repeats, or that an attribute names and no element has.
 *
 * @param root - The example, in its document.
 * @returns One sentence that names the id, or `undefined` where every id resolves.
 *
 * @remarks
 * An edited example holds a copy of each icon that it draws, and the icon sheet of its section holds
 * the original, so the id of a `symbol` counts inside `root` alone.
 *
 * @example
 * ```ts
 * findStrayId(stage) // 'for names email, and no element has that id.'
 * ```
 */
export function findStrayId(root: HTMLElement): string | undefined {
	const document = root.ownerDocument
	for (const { id, localName } of root.querySelectorAll('[id]')) {
		const scope = localName === 'symbol' ? root : document
		if (id !== '' && scope.querySelectorAll(`#${CSS.escape(id)}`).length > 1)
			return `Two elements have the id ${id}.`
	}
	for (const name of PLAYGROUND_REFERENCES)
		for (const element of root.querySelectorAll(`[${name}]`))
			for (const id of (element.getAttribute(name) ?? '').split(/\s+/u))
				if (id !== '' && document.getElementById(id) === null)
					return `${name} names ${id}, and no element has that id.`
	return undefined
}

/**
 * Collects every class name worn by an element inside a root, in its templates too.
 *
 * @param root - The example, or its parsed markup.
 * @returns The distinct class names present on descendants and inside nested templates.
 *
 * @example
 * ```ts
 * collectClasses(template.content).has('btn') // true
 * ```
 */
export function collectClasses(root: ParentNode): ReadonlySet<string> {
	return new Set(
		[...root.querySelectorAll('[class], template')].flatMap((element) => [
			...element.classList,
			...(element instanceof HTMLTemplateElement ? collectClasses(element.content) : []),
		]),
	)
}

/**
 * Finds the first element of a markup that the browser moves or drops when parsing it.
 *
 * @param text - The markup that the editor holds.
 * @returns One sentence that names the line, the element, its written parent, and whether the
 * browser moves or drops it; `undefined` where every element stands where the text puts it.
 *
 * @example
 * ```ts
 * findStrayTag('<div>\n<tr><td>One</td></tr></div>')
 * // 'Line 2: tr has no place in div, so the browser drops it.'
 * ```
 */
export function findStrayTag(text: string): string | undefined {
	// A comment holds no tag, so it blanks in its place and keeps its lines.
	const markup = text.replaceAll(/<!--[\s\S]*?-->/gu, (part) => part.replaceAll(/[^\n]/gu, ' '))
	const open: number[] = []
	const written: Array<{
		readonly name: string
		readonly at: number
		readonly parent: number | undefined
	}> = []
	const stamped = markup.replaceAll(
		/<(\/?)([a-z][\w-]*)((?:"[^"]*"|'[^']*'|[^"'<>])*)>/giu,
		(tag, close: string, word: string, rest: string, at: number) => {
			const name = word.toLowerCase()
			if (close !== '') {
				open.pop()
				return tag
			}
			const index = written.length
			written.push({ name, at, parent: open.at(-1) })
			if (!PLAYGROUND_VOID.has(name) && !rest.endsWith('/')) open.push(index)
			return `<${word} data-n="${index}"${rest}>`
		},
	)
	const template = document.createElement('template')
	template.innerHTML = `<div>${stamped}</div>`
	const found = new Map<number, number | undefined>()
	const queue: Array<readonly [root: ParentNode, host: number | undefined]> = [
		[template.content, undefined],
	]
	for (const [root, host] of queue) {
		for (const node of root.children) {
			const mark = node.getAttribute('data-n')
			const number = mark === null ? undefined : Number(mark)
			if (number !== undefined && !found.has(number)) found.set(number, host)
			const next = number ?? host
			queue.push([node instanceof HTMLTemplateElement ? node.content : node, next])
		}
	}
	const index = written.findIndex((entry, at) => !found.has(at) || found.get(at) !== entry.parent)
	const fault = written[index]
	if (fault === undefined) return undefined
	const line = markup.slice(0, fault.at).split('\n').length
	const host = fault.parent === undefined ? undefined : written[fault.parent]
	const place = host === undefined ? 'here' : `in ${host.name}`
	return `Line ${line}: ${fault.name} has no place ${place}, so the browser ${found.has(index) ? 'moves' : 'drops'} it.`
}

/**
 * Finds the first class of an example that belongs to neither Bootstrap, Veneer, nor the authored source.
 *
 * @param root - The example, or its parsed markup.
 * @param known - The classes of the authored source, which pass beside `PLAYGROUND_CLASSES`.
 * Default: none.
 * @returns One sentence that names the class, or `undefined` where every class is known.
 *
 * @example
 * ```ts
 * findStrayClass(stage, new Set()) // 'btn-primry is no class of Bootstrap or Veneer.'
 * ```
 */
export function findStrayClass(
	root: ParentNode,
	known: ReadonlySet<string> = new Set(),
): string | undefined {
	for (const element of root.querySelectorAll('[class], template')) {
		for (const name of element.classList)
			if (!PLAYGROUND_CLASSES.has(name) && !known.has(name))
				return `${name} is no class of Bootstrap or Veneer.`
		if (element instanceof HTMLTemplateElement) {
			const inside = findStrayClass(element.content, known)
			if (inside !== undefined) return inside
		}
	}
	return undefined
}

/**
 * Finds the first inline style declaration of an example that the browser refuses.
 *
 * @param root - The example, or its parsed markup.
 * @returns One sentence that names the refused declaration, or `undefined` where every declaration
 * passes `CSS.supports` or declares a custom property.
 *
 * @example
 * ```ts
 * findStrayStyle(stage) // 'The browser refuses the style color: redd.'
 * ```
 */
export function findStrayStyle(root: ParentNode): string | undefined {
	for (const element of root.querySelectorAll('[style], template')) {
		const style = element.getAttribute('style')
		if (style !== null) {
			// A semicolon inside quotes or parentheses ends no declaration.
			const entries = style
				.replaceAll(/\/\*[\s\S]*?\*\//gu, '')
				.match(/(?:"[^"]*"|'[^']*'|\([^)]*\)|[^;])+/gu)
			for (const entry of (entries ?? []).map((text) => text.trim()).filter(Boolean)) {
				const [property = '', ...value] = entry.split(':')
				if (/^--\S/u.test(property) && value.length > 0) continue
				if (
					!CSS.supports(
						property.trim(),
						value
							.join(':')
							.replace(/\s*!\s*important\s*$/iu, '')
							.trim(),
					)
				)
					return `The browser refuses the style ${entry}.`
			}
		}
		if (element instanceof HTMLTemplateElement) {
			const inside = findStrayStyle(element.content)
			if (inside !== undefined) return inside
		}
	}
	return undefined
}

/**
 * Checks whether a markup holds an element that a selector names, in its templates too.
 *
 * @param root - The parsed markup.
 * @param selector - The selector to look for.
 * @returns True if an element matches, there or in the content of a template; false otherwise.
 *
 * @example
 * ```ts
 * matchesMarkup(template.content, '[data-bs-toggle="collapse"]') // true
 * ```
 */
export function matchesMarkup(root: ParentNode, selector: string): boolean {
	return (
		root.querySelector(selector) !== null ||
		[...root.querySelectorAll('template')].some(({ content }) => matchesMarkup(content, selector))
	)
}

/**
 * Names the classes of the page that can run an example.
 *
 * @param figure - The example, in the page.
 * @returns The names in the order of `SPECIMEN_HOSTS`: each class whose element holds the example or
 * stands in it.
 *
 * @example
 * ```ts
 * findSpecimens(figure) // ['Navbar']
 * ```
 */
export function findSpecimens(figure: Element): readonly string[] {
	return SPECIMEN_HOSTS.filter(
		([, host]) => figure.closest(host) !== null || figure.querySelector(host) !== null,
	).map(([name]) => name)
}

/**
 * Cuts the code of a class down to what a markup needs.
 *
 * @remarks
 * A statement of the constructor stays when the markup holds an element it looks for and, where its
 * code reads hooks of the page (`data-` attributes), one of those hooks. Every member and field that
 * a kept statement reaches stays with it, and so does a statement that fills such a field. A statement
 * of `destroy` goes when it serves only fields that went. The state line (`[data-tone]`) is no hook, so
 * it keeps no statement by itself.
 *
 * @param name - The name of the class.
 * @param specimen - The parts of the class.
 * @param root - The parsed markup. Default: absent, which keeps every statement.
 * @returns The class and the names it reads, or `undefined` where the markup needs none of it.
 *
 * @example
 * ```ts
 * trimSpecimen('Badge', SPECIMEN_MODULE.classes.Badge, template.content)?.text // 'class Badge {…'
 * ```
 */
export function trimSpecimen(
	name: string,
	specimen: SpecimenClass,
	root?: ParentNode,
): SpecimenPart | undefined {
	const { fields, head, members, destroy, statements } = specimen
	const near = statements.filter(
		({ selectors = [] }) =>
			root === undefined ||
			selectors.some((selector) => selector !== '[data-tone]' && matchesMarkup(root, selector)),
	)
	const found = new Set(
		near.filter(
			({ hooks = [] }) =>
				root === undefined || hooks.length === 0 || hooks.some((hook) => matchesMarkup(root, hook)),
		),
	)
	if (found.size === 0) return undefined
	const pool = [
		...Object.entries(fields),
		...Object.entries(members),
		...statements.flatMap((part) => (part.binds ?? []).map((bind) => [bind, part] as const)),
	]
	// A statement that only fills a name waits for a reader, unless it runs a method of the class.
	const kept = new Set(
		statements.filter(
			(part) =>
				(found.has(part) || part.selectors === undefined) &&
				(part.binds === undefined || part.uses.some((use) => use in members)),
		),
	)
	const reached = new Set([head, ...kept].flatMap(({ uses }) => uses))
	for (const use of reached) {
		for (const [owner, part] of pool)
			if (owner === use) for (const next of part.uses) reached.add(next)
		// What a kept part reads from a field needs the statement that fills it.
		for (const part of near)
			if (part.fills?.includes(use) === true) {
				kept.add(part)
				for (const next of part.uses) reached.add(next)
			}
	}
	const ends = destroy.filter(
		({ selectors, uses }) =>
			(root === undefined ||
				selectors === undefined ||
				selectors.some((selector) => matchesMarkup(root, selector))) &&
			uses.every(
				(use) =>
					!use.startsWith('#') ||
					reached.has(use) ||
					members[use]?.uses.every((next) => !(next in fields) || reached.has(next)) === true,
			),
	)
	for (const { uses } of ends)
		for (const use of uses) {
			reached.add(use)
			for (const next of members[use]?.uses ?? []) reached.add(next)
		}
	const body = statements.filter(
		(part) => kept.has(part) || part.binds?.some((bind) => reached.has(bind)) === true,
	)
	const blocks = [
		Object.entries(fields)
			.filter(([field]) => reached.has(field))
			.map(([, { text }]) => text)
			.join('\n'),
		joinParts(head.text, body, '}'),
		ends.length === 0 ? '' : joinParts('destroy() {', ends, '}'),
		...Object.entries(members)
			.filter(([member]) => reached.has(member))
			.map(([, { text }]) => text),
	]
	return {
		text: [
			`class ${name} {`,
			blocks
				.filter((block) => block !== '')
				.map((block) => indentText(block.replace(/^\n+/u, ''), 1))
				.join('\n\n'),
			'}',
		].join('\n'),
		uses: [...reached].filter(
			(use) => /^\w/u.test(use) && !statements.some(({ binds }) => binds?.includes(use)),
		),
	}
}

/**
 * Sets the lines of a code in, with 2 spaces for each step.
 *
 * @param text - The code, whose own steps are tabs or 2 spaces.
 * @param depth - The steps to add.
 * @returns The code, set in with spaces alone.
 *
 * @example
 * ```ts
 * indentText('run() {\n\tstop()\n}', 1) // '  run() {\n    stop()\n  }'
 * ```
 */
export function indentText(text: string, depth: number): string {
	return text.replaceAll(/^(\t*)(?=[^\t\n])/gmu, (tabs) => '  '.repeat(tabs.length + depth))
}

/**
 * Joins statements between two lines, without a blank line at the start.
 *
 * @param open - The line before the statements.
 * @param parts - The statements, each with the blank line that leads it.
 * @param close - The line after the statements.
 * @returns The block.
 *
 * @example
 * ```ts
 * joinParts('run() {', [{ text: '\nstop()', uses: [] }], '}') // 'run() {\n  stop()\n}'
 * ```
 */
export function joinParts(open: string, parts: readonly SpecimenPart[], close: string): string {
	const text = parts.map((part) => part.text).join('\n')
	return [open, indentText(text.replace(/^\n+/u, ''), 1), close].join('\n')
}

/**
 * Lists names of the page and everything they read, each after the ones it reads.
 *
 * @param names - The names to start from.
 * @param classes - The text of each class that is cut to a markup.
 * @param order - The parts that the list holds already.
 * @param visited - The names that need no visit, so names that read each other end the walk.
 * @returns The part of each name. A name that a package exports has no part.
 *
 * @example
 * ```ts
 * [...orderParts(['writeState'], new Map()).keys()] // ['paintState', 'writeState']
 * ```
 */
export function orderParts(
	names: readonly string[],
	classes: ReadonlyMap<string, SpecimenPart>,
	order: Map<string, SpecimenPart> = new Map(),
	visited: Set<string> = new Set(),
): ReadonlyMap<string, SpecimenPart> {
	for (const name of names) {
		if (visited.has(name)) continue
		visited.add(name)
		const whole = SPECIMEN_MODULE.classes[name]
		const part =
			classes.get(name) ?? SPECIMEN_MODULE.parts[name] ?? (whole && trimSpecimen(name, whole))
		if (part === undefined) continue
		orderParts(part.uses, classes, order, visited)
		order.set(name, part)
	}
	return order
}

/**
 * Collects what an example needs a script for: its plugins, and the code of the page that runs it.
 *
 * @param root - The parsed markup of the example.
 * @param plugins - The plugins that can start its components.
 * @param names - The classes that can run the example.
 * @returns The plugins, the classes, and their parts, each in the order to print and each empty where
 * nothing matches.
 *
 * @example
 * ```ts
 * collectScript(template.content, createBootstrapPlugins(), []).plugins.map(({ name }) => name) // ['collapse']
 * ```
 */
export function collectScript(
	root: ParentNode,
	plugins: readonly PluginInterface[],
	names: readonly string[],
): PlaygroundScript {
	const needed = plugins.filter(({ boot, routes }) =>
		[boot, ...routes].some(
			(part) =>
				part !== undefined &&
				!PLAYGROUND_SHARED.has(part.selector) &&
				matchesMarkup(root, part.selector),
		),
	)
	const classes = new Map(
		names.flatMap((name) => {
			const specimen = SPECIMEN_MODULE.classes[name]
			const part = specimen && trimSpecimen(name, specimen, root)
			return part ? [[name, part] as const] : []
		}),
	)
	const parts = orderParts(
		[...needed.map(({ name }) => nameFactory(name)), ...classes.keys()],
		classes,
	)
	return {
		plugins: needed,
		classes: [...classes.keys()],
		parts: new Map(
			[...parts].map(([name, part]) => [
				name,
				name === 'ICONS'
					? { text: renderIcons(parts), uses: [] }
					: { ...part, text: indentText(part.text, 0) },
			]),
		),
	}
}

/**
 * Renders the icons that a script names, in place of the whole `ICONS` record.
 *
 * @param parts - The code of the script. An icon stays where this code holds its name as a string.
 * @returns The constant.
 *
 * @example
 * ```ts
 * renderIcons(new Map()) // 'const ICONS = {}'
 * ```
 */
export function renderIcons(parts: ReadonlyMap<string, SpecimenPart>): string {
	const code = [...parts]
		.filter(([name]) => name !== 'ICONS')
		.map(([, { text }]) => text)
		.join('\n')
	const rows = Object.entries(ICONS)
		.filter(([name]) => code.includes(`'${name}'`))
		.map(([name, markup]) => `  ${/^\w+$/u.test(name) ? name : `'${name}'`}: \`${markup.trim()}\`,`)
	return rows.length === 0 ? 'const ICONS = {}' : `const ICONS = {\n${rows.join('\n')}\n}`
}

/**
 * Names the function that creates a plugin.
 *
 * @param name - The name of the plugin.
 * @returns The name of the export of `@orkestrel/veneer/browser`, or of the function of the page for a
 * plugin of `PLAYGROUND_OWN`.
 *
 * @example
 * ```ts
 * nameFactory('collapse') // 'createBootstrapCollapsePlugin'
 * nameFactory('copier') // 'createVeneerCopierPlugin'
 * ```
 */
export function nameFactory(name: string): string {
	const family = PLAYGROUND_BOOTSTRAP.has(name) ? 'Bootstrap' : 'Veneer'
	const owner = PLAYGROUND_OWN.has(name) ? '' : family
	return `create${owner}${name.charAt(0).toUpperCase()}${name.slice(1)}Plugin`
}

/**
 * Renders a list between two marks: on one line where it fits, and on a line each where it does not.
 *
 * @param names - The items, in the order to show.
 * @param open - The mark before the items.
 * @param close - The mark after the items.
 * @param indent - The spaces before the line that holds the list. Default: none.
 * @returns The list, in the shape that the formatter of the repository gives it.
 *
 * @example
 * ```ts
 * renderNames(['a', 'b'], 'import { ', " } from 'c'") // "import { a, b } from 'c'"
 * ```
 */
export function renderNames(
	names: readonly string[],
	open: string,
	close: string,
	indent = '',
): string {
	const line = `${indent}${open}${names.join(', ')}${close}`
	if (line.length <= PLAYGROUND_WIDTH) return line
	return [
		`${indent}${open.trimEnd()}`,
		...names.map((name) => `${indent}  ${name},`),
		`${indent}${close.trimStart()}`,
	].join('\n')
}

/**
 * Renders one item of a comment list, in lines of at most `PLAYGROUND_COMMENT_WIDTH` characters.
 *
 * @param lead - What the item names. It stands whole on the first line, however long it is.
 * @param text - What the item says.
 * @returns The lines, broken at spaces, with each later line set in under the first.
 *
 * @example
 * ```ts
 * renderComment('Button:', 'toggle.vn.button') // '//   Button: toggle.vn.button'
 * ```
 */
export function renderComment(lead: string, text: string): string {
	return text
		.split(' ')
		.reduce<readonly string[]>(
			(lines, word) => {
				const line = `${lines.at(-1)} ${word}`
				return line.length <= PLAYGROUND_COMMENT_WIDTH
					? [...lines.slice(0, -1), line]
					: [...lines, `//     ${word}`]
			},
			[`//   ${lead}`],
		)
		.join('\n')
}

/**
 * Renders the script of an example as a module that runs its markup.
 *
 * @param script - What the example needs a script for.
 * @returns The packages, the stylesheets, the imports, the plugins, the helpers, the class, and the
 * line that starts it. The events of the plugins follow for an example without a class. An empty text
 * where the example needs no script.
 *
 * @example
 * ```ts
 * renderScript({ plugins: [], classes: [], parts: new Map() }) // ''
 * ```
 */
export function renderScript({ classes, parts, plugins }: PlaygroundScript): string {
	if (plugins.length === 0 && classes.length === 0) return ''
	// Only the tooltip and the popover start on request.
	const calls = plugins.map(
		({ boot, name }) =>
			`${nameFactory(name)}(${boot?.selector === `[data-bs-toggle="${name}"]` ? '{ boot: true }' : ''})`,
	)
	// A scope creates its components at once on a page that is loaded, so what its plugins read stands
	// before it.
	const early = orderParts(
		plugins.map(({ name }) => nameFactory(name)),
		parts,
	)
	const modules = new Map<string, Set<string>>()
	const names = [
		...(plugins.length === 0 ? [] : ['createVeneer']),
		...plugins.map(({ name }) => nameFactory(name)).filter((name) => !parts.has(name)),
		...[...parts.values()].flatMap(({ uses }) => uses),
	]
	for (const name of names.toSorted()) {
		const owner = SPECIMEN_MODULE.imports[name] ?? '@src/browser'
		if (parts.has(name)) continue
		const module = PLAYGROUND_PACKAGES[owner] ?? owner
		modules.set(module, (modules.get(module) ?? new Set()).add(name))
	}
	const packages = new Set(
		['@orkestrel/veneer', ...modules.keys()].map((module) =>
			module.split('/').slice(0, 2).join('/'),
		),
	)
	const inline = `createVeneer(document, { plugins: [${calls.join(', ')}] })`
	const events =
		classes.length > 0
			? []
			: plugins.flatMap(({ name }) => {
					const row = EVENT_ROWS.find((entry) =>
						Object.values(entry.events).some((event) => event.endsWith(`.${name}`)),
					)
					return row === undefined
						? []
						: [renderComment(`${row.component}:`, Object.values(row.events).join(', '))]
				})
	return [
		[
			`// npm install ${[...packages].join(' ')}`,
			'// In your stylesheet:',
			"//   @import '@orkestrel/veneer/bootstrap';",
			"//   @import '@orkestrel/veneer/styles';",
			...[...modules]
				.toSorted(([one], [other]) => one.localeCompare(other, 'en'))
				.map(([module, exports]) => renderNames([...exports], 'import { ', ` } from '${module}'`)),
		].join('\n'),
		...[...early.values()].map(({ text }) => text),
		...(calls.length === 0
			? []
			: [
					inline.length <= PLAYGROUND_WIDTH
						? inline
						: `createVeneer(document, {\n${renderNames(calls, 'plugins: [', '],', '  ')}\n})`,
				]),
		...[...parts].filter(([name]) => !early.has(name)).map(([, { text }]) => text),
		...(classes.length === 0
			? []
			: [classes.map((name) => `new ${name}(document.body)`).join('\n')]),
		...(events.length === 0 ? [] : [['// Events:', ...events].join('\n')]),
	].join('\n\n')
}

/**
 * Formats a module parse error from a browser error event into the playground's status sentence.
 *
 * @param event - The error event dispatched when the browser parsed the module blob.
 * @returns `Line N of the JavaScript: MESSAGE.`, with the browser's `Uncaught ...Error:` lead
 * removed and a period at the end.
 *
 * @example
 * ```ts
 * describeScriptSyntax(new ErrorEvent('error', { lineno: 3, message: "Uncaught SyntaxError: Identifier 'a' has already been declared" }))
 * // "Line 3 of the JavaScript: Identifier 'a' has already been declared."
 * ```
 */
export function describeScriptSyntax(event: ErrorEvent): string {
	const raw = isError(event.error)
		? event.error.message
		: event.message.replace(/^Uncaught\s+\w+Error:\s*/u, '')
	const trimmed = raw.trim()
	const detail = /[.!?]$/u.test(trimmed) ? trimmed : `${trimmed}.`
	return event.lineno > 0
		? `Line ${event.lineno} of the JavaScript: ${detail}`
		: `The JavaScript has a syntax error: ${detail}`
}

/**
 * Formats a value thrown while executing an edited script into the playground's status sentence.
 *
 * @param error - The thrown value.
 * @returns `The JavaScript stopped: MESSAGE.`
 *
 * @example
 * ```ts
 * describeScriptError(new ReferenceError('port is not defined'))
 * // 'The JavaScript stopped: port is not defined.'
 * ```
 */
export function describeScriptError(error: unknown): string {
	const raw = (isError(error) ? error.message : String(error)).trim()
	const detail = raw === '' ? 'Unknown error.' : /[.!?]$/u.test(raw) ? raw : `${raw}.`
	return `The JavaScript stopped: ${detail}`
}

/**
 * Checks JavaScript module syntax through the browser's parser without executing the script.
 *
 * @remarks
 * Prepends `import 'playground:none';` before the first character so line numbers match the editor
 * and the unresolvable specifier halts the module before execution. Every created blob URL is
 * revoked when the check settles or aborts.
 *
 * @param document - The document that hosts the temporary module script element.
 * @param text - The JavaScript source text to check.
 * @param signal - Aborts the check, removes the script element, and revokes its blob URL.
 * @returns The formatted syntax error sentence, or `undefined` when the syntax is complete or the
 * check aborted.
 *
 * @example
 * ```ts
 * await inspectScript(document, 'const port = 1') // undefined
 * ```
 */
export function inspectScript(
	document: Document,
	text: string,
	signal?: AbortSignal,
): Promise<string | undefined> {
	if (signal?.aborted) return Promise.resolve(undefined)
	const view = document.defaultView
	if (view === null) return Promise.resolve(undefined)
	const blob = new Blob([`import 'playground:none';${text}`], { type: 'text/javascript' })
	const url = URL.createObjectURL(blob)
	const script = document.createElement('script')
	script.type = 'module'
	script.src = url
	return new Promise((resolve) => {
		const watch = new AbortController()
		watch.signal.addEventListener(
			'abort',
			() => {
				script.remove()
				URL.revokeObjectURL(url)
			},
			{ once: true },
		)
		view.addEventListener(
			'error',
			(event) => {
				if (event.filename === url) {
					event.preventDefault()
					watch.abort()
					resolve(
						isInstance(event.error, SyntaxError) || /\bSyntaxError\b/u.test(event.message)
							? describeScriptSyntax(event)
							: undefined,
					)
					return
				}
				if (
					isInstance(event.error, TypeError) &&
					event.message.includes('Failed to resolve module specifier')
				) {
					event.preventDefault()
				}
			},
			{ signal: watch.signal },
		)
		script.addEventListener(
			'error',
			() => {
				watch.abort()
				resolve(undefined)
			},
			{ once: true, signal: watch.signal },
		)
		script.addEventListener(
			'load',
			() => {
				watch.abort()
				resolve(undefined)
			},
			{ once: true, signal: watch.signal },
		)
		signal?.addEventListener(
			'abort',
			() => {
				watch.abort()
				resolve(undefined)
			},
			{ once: true, signal: watch.signal },
		)
		;(document.head ?? document.documentElement).append(script)
	})
}

/**
 * Strips top-level static `import` statements from JavaScript source and resolves their bindings
 * against a map of bundled modules.
 *
 * @param text - Complete JavaScript module source text.
 * @param modules - Available modules keyed by their import specifier.
 * @returns The import-free body and parallel `names`/`values` arrays, or `{ fault }` naming the
 * first missing module or missing export.
 *
 * @example
 * ```ts
 * extractScriptImports("import { createVeneer } from '@orkestrel/veneer/browser'", {
 * 	'@orkestrel/veneer/browser': { createVeneer },
 * })
 * ```
 */
export function extractScriptImports(
	text: string,
	modules: Readonly<Record<string, object>>,
): PlaygroundScriptImports {
	const resolved = [...text.matchAll(PLAYGROUND_SCRIPT_IMPORTS)].flatMap<PlaygroundImportEntry>(
		(match) => {
			const [statement, , specifier] = match
			if (specifier === undefined) return []
			const record = Object.hasOwn(modules, specifier) ? modules[specifier] : undefined
			if (record === undefined) return [{ fault: `The playground has no module ${specifier}.` }]
			const clause = statement
				.replace(/^import\b/u, '')
				.replace(/\s*(?:from\s*)?['"][^'"\n]+['"]\s*;?$/u, '')
				.replaceAll(/\/\/[^\n]*|\/\*[\s\S]*?\*\//gu, '')
				.trim()
			if (clause === '') return []
			const parts = /^(?:([\w$]+)\s*,?)?\s*(?:\*\s+as\s+([\w$]+)|\{([\s\S]*)\})?$/u.exec(clause)
			const fallback = parts?.[1]
			const namespace = parts?.[2]
			const list = parts?.[3]
			return [
				...(fallback === undefined
					? []
					: Object.hasOwn(record, 'default')
						? [{ name: fallback, value: Reflect.get(record, 'default') }]
						: [{ fault: `The module ${specifier} has no default.` }]),
				...(namespace === undefined ? [] : [{ name: namespace, value: record }]),
				...(list === undefined
					? []
					: list
							.split(',')
							.map((part) => part.trim())
							.filter((part) => part !== '')
							.flatMap<PlaygroundImportEntry>((entry) => {
								const pair = /^(?:(['"])([^'"]+)\1|([\w$]+))(?:\s+as\s+([\w$]+))?$/u.exec(entry)
								const imported = pair?.[2] ?? pair?.[3]
								const local = pair?.[4] ?? imported
								if (imported === undefined || local === undefined) return []
								return Object.hasOwn(record, imported)
									? [{ name: local, value: Reflect.get(record, imported) }]
									: [{ fault: `The module ${specifier} has no ${imported}.` }]
							})),
			]
		},
	)
	const failed = resolved.find((entry): entry is { readonly fault: string } => 'fault' in entry)
	if (failed !== undefined) return failed
	const bindings = new Map<string, unknown>(
		resolved.flatMap((entry) => ('name' in entry ? [[entry.name, entry.value] as const] : [])),
	)
	const body = text.replaceAll(
		PLAYGROUND_SCRIPT_IMPORTS,
		(statement, _quote: string | undefined, specifier: string | undefined) =>
			specifier === undefined ? statement : statement.replaceAll(/[^\n]/gu, ''),
	)
	return {
		body,
		names: [...bindings.keys()],
		values: [...bindings.values()],
	}
}

/**
 * Builds a document view scoped to an example's stage so `document.body`, queries, and listeners
 * stay inside the example alone.
 *
 * @param stage - The example's fresh stage element.
 * @returns A `Document` proxy whose `body` is `stage`, whose queries and listeners target `stage`,
 * and whose remaining properties forward to `stage.ownerDocument`.
 *
 * @example
 * ```ts
 * buildStageDocument(stage).body === stage // true
 * ```
 */
export function buildStageDocument(stage: HTMLElement): Document {
	return new Proxy(stage.ownerDocument, {
		get: (target, property) => {
			if (property === 'body') return stage
			if (property === 'getElementById')
				return (id: string) => (id === '' ? null : stage.querySelector(`#${CSS.escape(id)}`))
			if (property === 'getElementsByName')
				return (name: string) => stage.querySelectorAll(`[name="${CSS.escape(name)}"]`)
			if (
				property === 'querySelector' ||
				property === 'querySelectorAll' ||
				property === 'getElementsByClassName' ||
				property === 'getElementsByTagName' ||
				property === 'getElementsByTagNameNS' ||
				property === 'addEventListener' ||
				property === 'removeEventListener'
			) {
				const method: unknown = Reflect.get(stage, property, stage)
				return typeof method === 'function' ? method.bind(stage) : method
			}
			const value: unknown = Reflect.get(target, property, target)
			return typeof value === 'function' ? value.bind(target) : value
		},
	})
}

/**
 * Builds the registry keys that playground teardown releases on a stage after a script runs.
 *
 * @param plugins - The page plugins configured on the playground.
 * @returns Every configured plugin key plus the standalone mode, sticky, form, and table keys.
 *
 * @example
 * ```ts
 * collectPlaygroundKeys([]).map(({ name }) => name) // ['mode', 'sticky', 'form', 'table']
 * ```
 */
export function collectPlaygroundKeys(
	plugins: readonly PluginInterface[],
): ReadonlyArray<ComponentKey<ComponentContract>> {
	return [
		...plugins,
		createVeneerModePlugin(),
		createVeneerStickyPlugin(),
		{ name: 'form', is: (value): value is VeneerForm => isInstance(value, VeneerForm) },
		{ name: 'table', is: (value): value is VeneerTable => isInstance(value, VeneerTable) },
	]
}

/**
 * Executes a complete example script on its stage alone, supplying imports from the bundled
 * modules, a stage-scoped `document`, and a `createVeneer` bound to `stage`.
 *
 * @param stage - The example's fresh stage element.
 * @param text - Complete JavaScript module source text.
 * @param modules - Available bundled modules keyed by import specifier.
 * @param scopes - Collects every `Veneer` scope created by the script so the caller can destroy it.
 * @returns An error sentence when an import is absent or the script throws, or `undefined` on a
 * clean run.
 *
 * @example
 * ```ts
 * executeScript(stage, 'document.body.dataset.ready = "yes"', {}, []) // undefined
 * ```
 */
export function executeScript(
	stage: HTMLElement,
	text: string,
	modules: Readonly<Record<string, object>>,
	scopes: VeneerInterface[],
): string | undefined {
	const stageDocument = buildStageDocument(stage)
	const browserModule = modules['@orkestrel/veneer/browser']
	const scopedModules: Readonly<Record<string, object>> =
		browserModule === undefined
			? modules
			: {
					...modules,
					'@orkestrel/veneer/browser': Object.freeze({
						...browserModule,
						createVeneer: (
							root: Document | HTMLElement = stageDocument,
							options?: VeneerOptions,
						): VeneerInterface => {
							const scope = createVeneer(root === stageDocument ? stage : root, options)
							scopes.push(scope)
							return scope
						},
					}),
				}
	const extracted = extractScriptImports(text, scopedModules)
	if ('fault' in extracted) return extracted.fault
	try {
		const execute = new Function('document', ...extracted.names, `'use strict';\n${extracted.body}`)
		execute(stageDocument, ...extracted.values)
		return undefined
	} catch (error) {
		return describeScriptError(error)
	}
}

/**
 * Reports whether a text cell contains the text of a filter, in any letter case.
 *
 * @param cell - The cell a filter reads.
 * @param filter - The filter; an operator other than `contains` matches nothing.
 * @returns True when the cell is text that contains the filter's text.
 *
 * @example
 * ```ts
 * matchesText('Navigation', { column: 'title', operator: 'contains', text: 'nav' }) // true
 * ```
 */
export function matchesText(cell: GridCell | undefined, filter: GridFilter): boolean {
	return (
		filter.operator === 'contains' &&
		typeof cell === 'string' &&
		cell.toLocaleLowerCase('en').includes(filter.text.toLocaleLowerCase('en'))
	)
}

/**
 * Names the face the showcase document holds.
 *
 * @remarks
 * `bootstrap` holds the built Bootstrap sheet alone. `unexcluded` holds the recipe compile without
 * the Veneer import directly before that sheet. `tailwindcss` holds the whole recipe compile alone,
 * which embeds Bootstrap for Tailwind.
 *
 * @example
 * ```ts
 * const face: Face = 'tailwindcss'
 * ```
 */
export type Face = 'bootstrap' | 'unexcluded' | 'tailwindcss'

/**
 * Names the Bootstrap color mode the document root carries in `data-bs-theme`.
 *
 * @example
 * ```ts
 * const theme: Theme = 'dark'
 * ```
 */
export type Theme = 'light' | 'dark'

/**
 * Names one Bootstrap class infix a matrix column shows.
 *
 * @remarks
 * `sm` through `xxl` mirror Bootstrap's `$grid-breakpoints` map, and `print` mirrors the infix of
 * the display utilities that apply to print media.
 *
 * @example
 * ```ts
 * const breakpoint: Breakpoint = 'md'
 * ```
 */
export type Breakpoint = 'sm' | 'md' | 'lg' | 'xl' | 'xxl' | 'print'

/**
 * Names the closed set of specimen shapes a matrix cell renders one class on.
 *
 * @remarks
 * Each member fixes the element, the classes beside the shown one, and where the shown class sits:
 * `swatch` paints a fill, `tint` adds opacity to a primary fill, `edge` and `stroke` draw a border,
 * `corner` rounds a box, `raise` casts a shadow, `display` sets a box's display, `container` and
 * `item` place the class on a flex container or its middle child, `float` floats a label beside
 * text, `link` styles an anchor, `image` fits a data-URI image, `scroll` clips a long frame, `size`
 * sizes a box inside a ratio frame, `margin` and `padding` show spacing against a subtle band,
 * `text` and `tone` style a label, `inline` aligns a label within a larger line, `row`,
 * `column`, `offset`, and `gutter` lay out grid columns, `stack` spaces three items in a vertical
 * flex container, `wrap` places wide items on separate lines with free cross-axis space, and
 * `align` aligns a short label within a full-width box.
 *
 * @example
 * ```ts
 * const template: Template = 'padding'
 * ```
 */
export type Template =
	| 'swatch'
	| 'tint'
	| 'edge'
	| 'stroke'
	| 'corner'
	| 'raise'
	| 'display'
	| 'container'
	| 'wrap'
	| 'item'
	| 'float'
	| 'link'
	| 'image'
	| 'scroll'
	| 'size'
	| 'margin'
	| 'padding'
	| 'text'
	| 'tone'
	| 'inline'
	| 'row'
	| 'column'
	| 'offset'
	| 'gutter'
	| 'stack'
	| 'align'

/**
 * Pairs a selectable value with the visible label of the button that selects it.
 *
 * @typeParam TValue - The value the button selects.
 * @example
 * ```ts
 * const choice: Choice<Theme> = { value: 'dark', label: 'Dark' }
 * ```
 */
export interface Choice<TValue extends string> {
	readonly value: TValue
	readonly label: string
}

/**
 * Describes one group of sections, rendered as a heading in the page and a label in the contents.
 *
 * @example
 * ```ts
 * const group: Group = { id: 'utilities', title: 'Utilities' }
 * ```
 */
export interface Group {
	readonly id: string
	readonly title: string
}

/**
 * Describes one page section: its anchor, its unique title, its group, and its one-sentence lead.
 *
 * @remarks
 * `caption`, when present, holds the HTML caption for a section of generated matrix specimens.
 *
 * @example
 * ```ts
 * const section: Section = {
 * 	id: 'display',
 * 	title: 'Display',
 * 	group: 'utilities',
 * 	lead: 'Display values for every breakpoint and for print.',
 * }
 * ```
 */
export interface Section {
	readonly id: string
	readonly title: string
	readonly group: string
	readonly lead: string
	readonly caption?: string
}

/**
 * Routes registry class names to the section that shows them.
 *
 * @remarks
 * `prefix` matches a name equal to it or followed by a hyphen. `values`, when present, narrows the
 * match to the names whose value, read after the prefix and any infix, it lists; the empty string
 * stands for the prefix alone. `section` names the owning section's id. `template` and `title` are
 * present together when the section generates the family as a matrix, `title` naming the one
 * concept that matrix shows, and both are absent when a hand-written fragment shows the family.
 * `note`, when present, is the sentence the matrix figure's caption states after its class list,
 * each backticked span a class or element name.
 *
 * @example
 * ```ts
 * const owner: Owner = {
 * 	prefix: 'border',
 * 	values: ['1', '2', '3', '4', '5'],
 * 	section: 'borders',
 * 	template: 'edge',
 * 	title: 'Border widths',
 * }
 * ```
 */
export interface Owner {
	readonly prefix: string
	readonly values?: readonly string[]
	readonly section: string
	readonly template?: Template
	readonly title?: string
	readonly note?: string
}

/**
 * Locates one class name inside its family's matrix.
 *
 * @remarks
 * `breakpoint` is the infix column, or `undefined` for the base column. `value` is the row, and the
 * empty string when the name is the family prefix itself or the prefix with an infix alone.
 *
 * @example
 * ```ts
 * const variant: Variant = { breakpoint: 'md', value: 'none' }
 * ```
 */
export interface Variant {
	readonly breakpoint: Breakpoint | undefined
	readonly value: string
}

/**
 * Records what one Bootstrap JavaScript module writes and what Veneer's engine will add for it.
 *
 * @remarks
 * `module` names the module, `classes` lists the registry classes it writes, `sections` lists the
 * ids of the sections that show those states, and `adds` describes the behavior the engine adds.
 *
 * @example
 * ```ts
 * const row: EngineRow = {
 * 	module: 'Button',
 * 	classes: ['active'],
 * 	sections: ['buttons'],
 * 	adds: 'Toggles active and aria-pressed on a toggle button.',
 * }
 * ```
 */
export interface EngineRow {
	readonly module: string
	readonly classes: readonly string[]
	readonly sections: readonly string[]
	readonly adds: string
}

/**
 * Lays out one class family as rows of values against columns of infixes.
 *
 * @remarks
 * `columns` lists the base column as `undefined` and then each infix the family ships, in
 * `BREAKPOINTS` order. `rows` lists each value in the order the family first names it.
 *
 * @example
 * ```ts
 * const matrix: Matrix = {
 * 	columns: [undefined, 'md'],
 * 	rows: [{ value: 'none', names: ['d-none', 'd-md-none'] }],
 * }
 * ```
 */
export interface Matrix {
	readonly columns: ReadonlyArray<Breakpoint | undefined>
	readonly rows: readonly MatrixRow[]
}

/**
 * Holds one matrix row: its value and, per column, the class at that infix or `undefined`.
 *
 * @example
 * ```ts
 * const row: MatrixRow = { value: 'block', names: ['d-block', undefined] }
 * ```
 */
export interface MatrixRow {
	readonly value: string
	readonly names: ReadonlyArray<string | undefined>
}

/**
 * Supplies the parts of one specimen figure.
 *
 * @remarks
 * `id` names the figure, and its title span takes `ID-title`. `title` is the visible caption title,
 * `code` lists the classes shown, and `body` is the node the card body holds. `note`, when
 * present, is the sentence the caption states after the class list, each backticked span a class or
 * element name.
 *
 * @example
 * ```ts
 * const input: FigureInput = {
 * 	id: 'display-d',
 * 	title: 'd-*',
 * 	code: 'd-{breakpoint}-{value}',
 * 	body: document.createElement('div'),
 * }
 * ```
 */
export interface FigureInput {
	readonly id: string
	readonly title: string
	readonly code: string
	readonly body: Node
	readonly note?: string
}
